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

from backend.auth import (
    COOKIE_NAME,
    hash_password,
    validate_email,
    validate_password_strength,
    verify_password,
)
from backend.database import init_db
from backend.main import app


class TestAuthentication(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()
        cls.client = TestClient(app)

    def test_password_hashing_and_verification(self):
        """Verify PBKDF2-HMAC-SHA256 password hashing and timing-safe verification."""
        password = "SecureFintechPass123!"
        hashed = hash_password(password)

        self.assertTrue(hashed.startswith("pbkdf2_sha256$100000$"))
        self.assertTrue(verify_password(password, hashed))
        self.assertFalse(verify_password("WrongPassword123!", hashed))
        self.assertFalse(verify_password("", hashed))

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
        import uuid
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
        import uuid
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
        import uuid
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


if __name__ == "__main__":
    unittest.main()
