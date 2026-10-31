"""
LoanGuard — Backend Authentication & Session Integration Tests (Phase 9)
========================================================================
Validates user registration, password hashing, constant-time verification,
credential validation, session issuance, HttpOnly cookie handling, and logout.
"""

import os
from pathlib import Path
import unittest

from fastapi.testclient import TestClient

# Ensure root is in sys.path
import sys
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from datetime import datetime, timedelta, timezone
import hashlib
import uuid

from backend.auth import (
    COOKIE_NAME,
    PBKDF2_ITERATIONS,
    hash_password,
    hash_session_token,
    validate_email,
    validate_password_strength,
    verify_password,
)
from backend.database import (
    create_session,
    create_user,
    get_db,
    get_user_by_email,
    init_db,
)
from backend.main import app


class TestAuthentication(unittest.TestCase):
    def setUp(self):
        init_db()
        self.client = TestClient(app)
        from backend.auth import clear_failed_attempts, clear_registration_attempts
        clear_failed_attempts("testclient")
        clear_failed_attempts("127.0.0.1")
        clear_registration_attempts("testclient")
        clear_registration_attempts("127.0.0.1")

    def test_password_hashing_and_verification(self):
        """Verify PBKDF2-HMAC-SHA256 password hashing at 600k iterations and constant-time verification."""
        password = "SecureFintechPass123!"
        hashed = hash_password(password)

        self.assertTrue(hashed.startswith("pbkdf2_sha256$600000$"))
        self.assertTrue(verify_password(password, hashed))
        self.assertFalse(verify_password("WrongPassword123!", hashed))
        self.assertFalse(verify_password("", hashed))

    def test_legacy_100k_hash_verification_and_rehash_migration(self):
        """
        Verify backward compatibility: an older 100,000-iteration PBKDF2 hash verifies successfully,
        and authenticating automatically upgrades (rehashes) the stored credential to 600,000 iterations.
        """
        salt = os.urandom(16)
        password = "LegacyPassword#2025"
        legacy_key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)
        legacy_hash = f"pbkdf2_sha256$100000${salt.hex()}${legacy_key.hex()}"

        # 1. Verification function directly verifies 100k hash
        self.assertTrue(verify_password(password, legacy_hash))

        # 2. Insert user directly with 100k hash
        legacy_email = f"legacy_{uuid.uuid4().hex[:8]}@bank.internal"
        create_user(
            email=legacy_email,
            full_name="Legacy Underwriter",
            password_hash=legacy_hash,
            role="underwriter",
        )
        pre_user = get_user_by_email(legacy_email)
        self.assertIsNotNone(pre_user)
        self.assertTrue(pre_user["password_hash"].startswith("pbkdf2_sha256$100000$"))

        # 3. Log in with legacy account
        resp = self.client.post(
            "/api/auth/login",
            json={"email": legacy_email, "password": password},
        )
        self.assertEqual(resp.status_code, 200)

        # 4. Check user record in database: password_hash must now be upgraded to 600,000 iterations
        updated_user = get_user_by_email(legacy_email)
        self.assertIsNotNone(updated_user)
        self.assertTrue(updated_user["password_hash"].startswith("pbkdf2_sha256$600000$"))
        self.assertTrue(verify_password(password, updated_user["password_hash"]))

    def test_session_token_stored_as_one_way_hash_in_database(self):
        """
        Verify database session storage security:
        The database stores the SHA-256 digest of the session token, NOT the plaintext token.
        If the database leaks, sessions cannot be hijacked.
        """
        test_email = f"hashsec_{uuid.uuid4().hex[:8]}@bank.internal"
        password = "SessionHashPass123!"

        reg_resp = self.client.post(
            "/api/auth/register",
            json={"email": test_email, "full_name": "Security Auditor", "password": password},
        )
        self.assertEqual(reg_resp.status_code, 200)
        raw_token = reg_resp.json()["session_token"]
        self.assertEqual(len(raw_token), 64)

        # Inspect database sessions table directly
        token_hash = hash_session_token(raw_token)
        with get_db() as conn:
            raw_match = conn.execute("SELECT session_id FROM sessions WHERE session_id = ?", (raw_token,)).fetchone()
            hash_match = conn.execute("SELECT session_id FROM sessions WHERE session_id = ?", (token_hash,)).fetchone()

        # The plaintext raw token must NEVER be found in the database session_id column
        self.assertIsNone(raw_match, "Plaintext session token was found in database! Must be hashed.")
        # The SHA-256 hash must be stored
        self.assertIsNotNone(hash_match, "SHA-256 session token digest was not found in database.")

        # Client can still authenticate via raw token (cookie or bearer)
        me_resp = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {raw_token}"},
        )
        self.assertEqual(me_resp.status_code, 200)

    def test_expired_session_rejected(self):
        """Verify that expired sessions are rejected with HTTP 401."""
        raw_token = uuid.uuid4().hex + uuid.uuid4().hex
        token_hash = hash_session_token(raw_token)
        past_time = (datetime.now(timezone.utc) - timedelta(hours=2))

        # Insert user and expired session
        test_email = f"expired_{uuid.uuid4().hex[:8]}@bank.internal"
        user = create_user(test_email, "Expired User", hash_password("Password123!"))
        create_session(
            session_id=token_hash,
            user_id=user["id"],
            expires_at=past_time,
        )

        resp = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {raw_token}"},
        )
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json()["detail"], "Authentication required.")

    def test_password_strength_validator(self):
        """Verify minimum length 8 requirements and guidance."""
        valid, msg = validate_password_strength("short")
        self.assertFalse(valid)
        self.assertIn("at least 8 characters", msg)

        valid, msg = validate_password_strength("validpass123")
        self.assertTrue(valid)
        self.assertIsNone(msg)

    def test_email_validation(self):
        """Verify email format validator."""
        self.assertTrue(validate_email("underwriter@loanguard.internal"))
        self.assertTrue(validate_email("arjun.sharma@bank.co.in"))
        self.assertFalse(validate_email("not-an-email"))
        self.assertFalse(validate_email(""))

    def test_user_registration_flow(self):
        """Verify successful user registration and subsequent duplicate rejection."""
        unique_email = f"test_{uuid.uuid4().hex[:8]}@loanguard.bank"
        reg_payload = {
            "email": unique_email,
            "full_name": "Test Underwriter",
            "password": "FintechSecretPass#2026",
        }

        # 1. Register new user
        resp = self.client.post("/api/auth/register", json=reg_payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["user"]["email"], unique_email)
        self.assertEqual(data["user"]["full_name"], "Test Underwriter")
        self.assertIn(COOKIE_NAME, resp.cookies)

        # 2. Duplicate registration attempt must fail with 400
        dup_resp = self.client.post("/api/auth/register", json=reg_payload)
        self.assertEqual(dup_resp.status_code, 400)
        self.assertIn("already exists", dup_resp.json()["detail"])

    def test_login_success_and_session_profile(self):
        """Verify user login establishes session and /api/auth/me returns identity."""
        email = f"auth_{uuid.uuid4().hex[:8]}@bank.com"
        password = "BankEmployeePassword99!"

        # Register
        self.client.post(
            "/api/auth/register",
            json={"email": email, "full_name": "Priya Patel", "password": password},
        )

        # Login
        login_resp = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": password},
        )
        self.assertEqual(login_resp.status_code, 200)
        login_data = login_resp.json()
        self.assertTrue(login_data["success"])
        self.assertEqual(login_data["user"]["email"], email)
        session_token = login_data["session_token"]
        self.assertTrue(bool(session_token))

        # Check /api/auth/me with Bearer token
        me_resp = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {session_token}"},
        )
        self.assertEqual(me_resp.status_code, 200)
        me_data = me_resp.json()
        self.assertEqual(me_data["email"], email)
        self.assertEqual(me_data["full_name"], "Priya Patel")

    def test_login_invalid_credentials(self):
        """Verify failed login returns sanitized 401 without user enumeration."""
        resp = self.client.post(
            "/api/auth/login",
            json={"email": "nonexistent@bank.com", "password": "WrongPassword!"},
        )
        self.assertEqual(resp.status_code, 401)
        self.assertEqual(resp.json()["detail"], "Invalid email or password.")

    def test_unauthenticated_me_rejected(self):
        """Verify /api/auth/me rejects requests without valid session."""
        resp = self.client.get("/api/auth/me")
        self.assertEqual(resp.status_code, 401)

    def test_logout_invalidates_session(self):
        """Verify logging out revokes the session on server."""
        email = f"logout_{uuid.uuid4().hex[:8]}@bank.com"
        password = "SignoutPassword123!"

        self.client.post(
            "/api/auth/register",
            json={"email": email, "full_name": "Rohan Verma", "password": password},
        )
        login_resp = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": password},
        )
        token = login_resp.json()["session_token"]

        # Logout
        logout_resp = self.client.post(
            "/api/auth/logout",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(logout_resp.status_code, 200)

        # Verify session is now rejected
        me_resp = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(me_resp.status_code, 401)

    def test_cross_origin_logout_csrf_forbidden(self):
        """Verify that cross-origin logout attempts from unapproved origins are rejected with HTTP 403."""
        email = f"csrf_{uuid.uuid4().hex[:8]}@bank.com"
        password = "SecurePassword123!"

        self.client.post(
            "/api/auth/register",
            json={"email": email, "full_name": "CSRF Target", "password": password},
        )

        # Malicious site attempts to trigger logout via script / cross-origin POST
        forbidden_resp = self.client.post(
            "/api/auth/logout",
            headers={"Origin": "https://malicious-external-site.com"},
        )
        self.assertEqual(forbidden_resp.status_code, 403)
        self.assertIn("forbidden", forbidden_resp.json()["detail"].lower())

    def test_login_rate_limiting(self):
        """Verify that 10 consecutive failed logins trigger HTTP 429 rate limit lockout."""
        from backend.auth import clear_failed_attempts

        clear_failed_attempts("testclient")
        try:
            # First 10 failed attempts should return 401
            for i in range(10):
                resp = self.client.post(
                    "/api/auth/login",
                    json={"email": f"victim_{i}@bank.com", "password": "WrongPassword!"},
                )
                self.assertEqual(resp.status_code, 401)

            # 11th attempt must be locked out with HTTP 429
            locked_resp = self.client.post(
                "/api/auth/login",
                json={"email": "victim_final@bank.com", "password": "WrongPassword!"},
            )
            self.assertEqual(locked_resp.status_code, 429)
            self.assertIn("Too many failed attempts", locked_resp.json()["detail"])
        finally:
            clear_failed_attempts("testclient")

    def test_trusted_proxy_and_secure_cookie_handling(self):
        """Verify that Secure cookie flag respects trusted proxies and does not trust arbitrary client headers."""
        from backend.main import is_cookie_secure
        from starlette.requests import Request

        # Case 1: Untrusted client sending X-Forwarded-Proto over HTTP
        scope_untrusted = {
            "type": "http",
            "method": "POST",
            "path": "/api/auth/login",
            "scheme": "http",
            "server": ("127.0.0.1", 8000),
            "headers": [(b"x-forwarded-proto", b"https"), (b"host", b"localhost:8000")],
            "client": ("203.0.113.195", 54321),  # Untrusted external IP
        }
        req_untrusted = Request(scope_untrusted)
        self.assertFalse(
            is_cookie_secure(req_untrusted),
            "Untrusted client sending X-Forwarded-Proto must NOT enable Secure cookies on HTTP",
        )

        # Case 2: Trusted proxy (127.0.0.1) forwarding HTTPS traffic
        scope_trusted = {
            "type": "http",
            "method": "POST",
            "path": "/api/auth/login",
            "scheme": "http",
            "server": ("127.0.0.1", 8000),
            "headers": [(b"x-forwarded-proto", b"https"), (b"host", b"localhost:8000")],
            "client": ("127.0.0.1", 54321),  # Trusted proxy IP
        }
        req_trusted = Request(scope_trusted)
        self.assertTrue(
            is_cookie_secure(req_trusted),
            "Trusted proxy forwarding https must enable Secure cookies",
        )

        # Case 3: Explicit SECURE_COOKIES=true environment variable
        os.environ["SECURE_COOKIES"] = "true"
        try:
            self.assertTrue(is_cookie_secure(req_untrusted))
        finally:
            del os.environ["SECURE_COOKIES"]

    def test_registration_rate_limiting(self):
        """Verify that excessive registration attempts from an IP trigger HTTP 429 rate limit."""
        from backend.auth import clear_registration_attempts
        clear_registration_attempts("testclient")

        try:
            reg_payload = {
                "email": f"ratelimit_reg_{uuid.uuid4().hex[:8]}@bank.com",
                "full_name": "Target Underwriter",
                "password": "SecureFintechPass123!",
            }
            # 1st attempt succeeds with 200
            r1 = self.client.post("/api/auth/register", json=reg_payload)
            self.assertEqual(r1.status_code, 200)

            # Next 9 attempts fail with 400 (duplicate email)
            for _ in range(9):
                resp = self.client.post("/api/auth/register", json=reg_payload)
                self.assertEqual(resp.status_code, 400)

            # 11th registration attempt must be locked out with HTTP 429
            locked_resp = self.client.post(
                "/api/auth/register",
                json={"email": f"locked_reg_{uuid.uuid4().hex[:8]}@bank.com", "full_name": "Locked User", "password": "ValidPassword123!"},
            )
            self.assertEqual(locked_resp.status_code, 429)
            self.assertIn("Too many registration attempts", locked_resp.json()["detail"])
        finally:
            clear_registration_attempts("testclient")

    def test_security_headers_present(self):
        """Verify that standard defensive HTTP headers are attached to API responses."""
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")
        self.assertEqual(resp.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin")

    def test_cross_origin_application_modification_csrf_forbidden(self):
        """Verify that cross-origin POST and DELETE on /api/applications are rejected with HTTP 403."""
        # 1. Register a valid user
        email = f"csrf_app_{uuid.uuid4().hex[:8]}@bank.com"
        reg = self.client.post(
            "/api/auth/register",
            json={"email": email, "full_name": "CSRF App Target", "password": "SecurePassword123!"},
        )
        self.assertEqual(reg.status_code, 200)
        token = reg.json()["session_token"]

        # 2. Cross-origin POST attempt with malicious Origin header
        post_csrf = self.client.post(
            "/api/applications",
            json={
                "amount": 20.0,
                "income": 60000,
                "outcome": "Approved",
                "risk": "Low",
                "score": 80,
                "zone": "Urban",
                "education": "Graduate",
                "credit": "Good",
                "term": 360,
            },
            headers={
                "Authorization": f"Bearer {token}",
                "Origin": "https://malicious-attacker-domain.com",
            },
        )
        self.assertEqual(post_csrf.status_code, 403)
        self.assertIn("forbidden", post_csrf.json()["detail"].lower())

        # 3. Cross-origin DELETE attempt
        del_csrf = self.client.delete(
            "/api/applications",
            headers={
                "Authorization": f"Bearer {token}",
                "Origin": "https://malicious-attacker-domain.com",
            },
        )
        self.assertEqual(del_csrf.status_code, 403)
        self.assertIn("forbidden", del_csrf.json()["detail"].lower())

    def test_client_ip_resolution_trusted_proxy(self):
        """Verify get_client_ip respects X-Forwarded-For only when peer is in TRUSTED_PROXIES."""
        from backend.main import get_client_ip
        from starlette.requests import Request

        # Peer is trusted proxy (127.0.0.1) -> should extract client IP from X-Forwarded-For
        scope_trusted = {
            "type": "http",
            "method": "GET",
            "path": "/",
            "headers": [(b"x-forwarded-for", b"198.51.100.42, 127.0.0.1")],
            "client": ("127.0.0.1", 12345),
        }
        req_trusted = Request(scope_trusted)
        self.assertEqual(get_client_ip(req_trusted), "198.51.100.42")

        # Peer is untrusted external IP -> must ignore spoofed X-Forwarded-For
        scope_untrusted = {
            "type": "http",
            "method": "GET",
            "path": "/",
            "headers": [(b"x-forwarded-for", b"198.51.100.42")],
            "client": ("203.0.113.88", 12345),
        }
        req_untrusted = Request(scope_untrusted)
        self.assertEqual(get_client_ip(req_untrusted), "203.0.113.88")


if __name__ == "__main__":
    unittest.main()
