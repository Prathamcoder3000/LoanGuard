"""
LoanGuard — Authentication & Security Service (Phase 9)
======================================================
Implements adaptive PBKDF2-HMAC-SHA256 password hashing, constant-time verification,
cryptographic session token generation, in-memory rate limiting, and session management.
"""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import os
import re
import secrets
import time
from typing import Dict, List, Optional, Tuple

from backend.database import (
    create_session,
    create_user,
    get_session,
    get_user_by_email,
    get_user_by_id,
    revoke_session,
    update_user_last_login,
)

# Configuration Constants
PBKDF2_ITERATIONS = 100_000
SALT_SIZE_BYTES = 16
SESSION_LIFETIME_DAYS = 7
COOKIE_NAME = "loanguard_session"

# Email validation regex (RFC 5322 compatible)
EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")

# In-memory rate limiting: ip_address -> list of recent timestamp floats
_FAILED_ATTEMPTS: Dict[str, List[float]] = defaultdict(list)
RATE_LIMIT_WINDOW_SECONDS = 300  # 5 minutes
MAX_FAILED_ATTEMPTS = 10


def is_rate_limited(ip_address: str) -> bool:
    """Returns True if the IP address has exceeded the maximum allowed failed attempts."""
    now = time.time()
    cutoff = now - RATE_LIMIT_WINDOW_SECONDS
    # Filter attempts within window
    recent = [t for t in _FAILED_ATTEMPTS[ip_address] if t > cutoff]
    _FAILED_ATTEMPTS[ip_address] = recent
    return len(recent) >= MAX_FAILED_ATTEMPTS


def record_failed_attempt(ip_address: str) -> None:
    """Records a failed authentication attempt timestamp for rate limiting."""
    now = time.time()
    _FAILED_ATTEMPTS[ip_address].append(now)


def clear_failed_attempts(ip_address: str) -> None:
    """Clears failed attempts upon successful login."""
    if ip_address in _FAILED_ATTEMPTS:
        del _FAILED_ATTEMPTS[ip_address]


def validate_email(email: str) -> bool:
    """Validates email format."""
    if not email or len(email) > 254:
        return False
    return bool(EMAIL_REGEX.match(email.strip()))


def validate_password_strength(password: str) -> Tuple[bool, Optional[str]]:
    """
    Enforces modern NIST password guidance:
    - Minimum 8 characters, maximum 128 characters.
    - Allows all Unicode characters, symbols, and spaces (password manager friendly).
    """
    if not password:
        return False, "Password is required."
    if len(password) < 8:
        return False, "Password must be at least 8 characters in length."
    if len(password) > 128:
        return False, "Password cannot exceed 128 characters."
    return True, None


def hash_password(password: str) -> str:
    """
    Hashes a plaintext password using PBKDF2-HMAC-SHA256 with a unique 16-byte random salt.
    Format: pbkdf2_sha256$<iterations>$<salt_hex>$<hash_hex>
    """
    salt = os.urandom(SALT_SIZE_BYTES)
    derived_key = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${derived_key.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """
    Verifies a password against the stored PBKDF2-HMAC-SHA256 hash using constant-time comparison.
    Defends against timing side-channel attacks.
    """
    try:
        parts = stored_hash.split("$")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            return False

        iterations = int(parts[1])
        salt = bytes.fromhex(parts[2])
        expected_key = bytes.fromhex(parts[3])

        candidate_key = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt,
            iterations,
        )
        return hmac.compare_digest(candidate_key, expected_key)
    except Exception:
        return False


def register_user(email: str, full_name: str, password: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """
    Registers a new user account if the email is not already registered.
    Returns (user_dict, error_message).
    """
    clean_email = email.strip().lower()
    if not validate_email(clean_email):
        return None, "Please provide a valid email address."

    is_valid, err = validate_password_strength(password)
    if not is_valid:
        return None, err

    clean_name = full_name.strip()
    if not clean_name or len(clean_name) < 2:
        return None, "Please provide a full name with at least 2 characters."

    existing = get_user_by_email(clean_email)
    if existing is not None:
        return None, "An account with this email address already exists."

    pwd_hash = hash_password(password)
    user = create_user(
        email=clean_email,
        full_name=clean_name,
        password_hash=pwd_hash,
        role="underwriter",
    )
    return user, None


def authenticate_user(email: str, password: str, ip_address: str = "127.0.0.1") -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """
    Authenticates a user by email and password.
    Returns (user_dict, error_message).
    """
    if is_rate_limited(ip_address):
        return None, "Too many failed attempts. Please wait 5 minutes before trying again."

    clean_email = email.strip().lower()
    user = get_user_by_email(clean_email)

    # Constant-time mitigation against user enumeration
    dummy_hash = "pbkdf2_sha256$100000$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000"
    if user is None:
        verify_password(password, dummy_hash)
        record_failed_attempt(ip_address)
        return None, "Invalid email or password."

    if not verify_password(password, user["password_hash"]):
        record_failed_attempt(ip_address)
        return None, "Invalid email or password."

    clear_failed_attempts(ip_address)
    update_user_last_login(user["id"])
    return user, None


def issue_session(user_id: int, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Tuple[str, datetime]:
    """Generates a cryptographically random session token and persists it in SQLite."""
    session_id = secrets.token_hex(32)  # 64 hex characters (256 bits of entropy)
    expires_at = datetime.now(timezone.utc) + timedelta(days=SESSION_LIFETIME_DAYS)
    create_session(
        session_id=session_id,
        user_id=user_id,
        expires_at=expires_at,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    return session_id, expires_at


def validate_session(session_id: str) -> Optional[Dict[str, Any]]:
    """Checks session validity and returns the associated user if valid."""
    if not session_id or len(session_id) != 64:
        return None
    session = get_session(session_id)
    if session is None:
        return None
    return {
        "id": session["user_id"],
        "email": session["email"],
        "full_name": session["full_name"],
        "role": session["role"],
    }


def terminate_session(session_id: str) -> bool:
    """Revokes an active session."""
    if not session_id:
        return False
    return revoke_session(session_id)
