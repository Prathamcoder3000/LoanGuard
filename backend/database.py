"""
LoanGuard — Persistent User & Session Database Layer (SQLite)
=============================================================
Thread-safe SQLite storage for user accounts, credentials, and active sessions.
Uses WAL mode for high concurrency and zero external database dependencies.
"""

from contextlib import contextmanager
from datetime import datetime, timezone
import os
from pathlib import Path
import secrets
import sqlite3
from typing import Any, Dict, Generator, List, Optional

# Locate project database path in data/
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = Path(os.getenv("LOANGUARD_DB_PATH", str(DATA_DIR / "loanguard_auth.db")))


def get_db_connection() -> sqlite3.Connection:
    """Creates a configured connection to the SQLite authentication database."""
    target_path = Path(os.getenv("LOANGUARD_DB_PATH", str(DB_PATH)))
    conn = sqlite3.connect(str(target_path), timeout=10.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    # Enable WAL mode and foreign keys
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def get_db() -> Generator[sqlite3.Connection, None, None]:
    """Context manager yielding an active database connection with automatic commit/rollback."""
    conn = get_db_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initializes authentication and session tables if they do not already exist."""
    with get_db() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL COLLATE NOCASE,
                full_name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'underwriter',
                created_at TEXT NOT NULL,
                last_login_at TEXT
            );

            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                is_revoked INTEGER NOT NULL DEFAULT 0,
                ip_address TEXT,
                user_agent TEXT,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS applications (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                amount REAL NOT NULL,
                income REAL NOT NULL,
                applicant_income REAL,
                coapplicant_income REAL,
                outcome TEXT NOT NULL,
                risk TEXT NOT NULL,
                score INTEGER NOT NULL,
                zone TEXT NOT NULL,
                education TEXT NOT NULL,
                credit TEXT NOT NULL,
                term INTEGER NOT NULL,
                approval_probability REAL,
                rejection_probability REAL,
                model_version TEXT,
                message TEXT,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
            CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
            CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
            CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at);
        """)


def create_user(email: str, full_name: str, password_hash: str, role: str = "underwriter") -> Dict[str, Any]:
    """Inserts a new user record into the database."""
    now_iso = datetime.now(timezone.utc).isoformat()
    clean_email = email.strip().lower()
    clean_name = full_name.strip()

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO users (email, full_name, password_hash, role, created_at, last_login_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (clean_email, clean_name, password_hash, role, now_iso, now_iso),
        )
        user_id = cursor.lastrowid

    return {
        "id": user_id,
        "email": clean_email,
        "full_name": clean_name,
        "role": role,
        "created_at": now_iso,
        "last_login_at": now_iso,
    }


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    """Retrieves a user record by email address (case-insensitive)."""
    clean_email = email.strip().lower()
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, email, full_name, password_hash, role, created_at, last_login_at FROM users WHERE email = ?",
            (clean_email,),
        ).fetchone()

        if row is None:
            return None
        return dict(row)


def get_user_by_id(user_id: int) -> Optional[Dict[str, Any]]:
    """Retrieves a user record by primary key ID."""
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, email, full_name, role, created_at, last_login_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()

        if row is None:
            return None
        return dict(row)


def update_user_last_login(user_id: int) -> None:
    """Updates the last_login_at timestamp for an active user."""
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        conn.execute(
            "UPDATE users SET last_login_at = ? WHERE id = ?",
            (now_iso, user_id),
        )


def update_user_password_hash(user_id: int, new_password_hash: str) -> None:
    """
    Updates the stored password hash for an existing user.
    Used for seamless rehash-on-success when upgrading algorithm work factors (e.g. 100k -> 600k PBKDF2).
    """
    with get_db() as conn:
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (new_password_hash, user_id),
        )


def create_session(
    session_id: str,
    user_id: int,
    expires_at: datetime,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    """
    Stores a session record tied to a user ID.
    The session_id stored here is a one-way cryptographic SHA-256 digest of the raw session token.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    exp_iso = expires_at.isoformat()

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO sessions (session_id, user_id, created_at, expires_at, is_revoked, ip_address, user_agent)
            VALUES (?, ?, ?, ?, 0, ?, ?)
            """,
            (session_id, user_id, now_iso, exp_iso, ip_address, user_agent),
        )


def get_session(session_id: str, raw_token_fallback: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """
    Retrieves an active, unrevoked session if not expired.
    Matches session_id against the stored hash, or raw_token_fallback for backward-compatible migration.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    targets = [session_id]
    if raw_token_fallback and raw_token_fallback != session_id:
        targets.append(raw_token_fallback)

    placeholders = ",".join("?" for _ in targets)
    params = targets + [now_iso]

    with get_db() as conn:
        row = conn.execute(
            f"""
            SELECT s.session_id, s.user_id, s.created_at, s.expires_at, s.is_revoked,
                   u.email, u.full_name, u.role
            FROM sessions s
            JOIN users u ON s.user_id = u.id
            WHERE s.session_id IN ({placeholders}) AND s.is_revoked = 0 AND s.expires_at > ?
            """,
            params,
        ).fetchone()

        if row is None:
            return None
        return dict(row)


def revoke_session(session_id: str, raw_token_fallback: Optional[str] = None) -> bool:
    """Marks a session as revoked upon user sign-out."""
    targets = [session_id]
    if raw_token_fallback and raw_token_fallback != session_id:
        targets.append(raw_token_fallback)

    placeholders = ",".join("?" for _ in targets)
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            f"UPDATE sessions SET is_revoked = 1 WHERE session_id IN ({placeholders})",
            targets,
        )
        return cursor.rowcount > 0


def delete_expired_sessions() -> int:
    """Cleans up expired or revoked sessions to maintain database hygiene."""
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM sessions WHERE expires_at <= ? OR is_revoked = 1", (now_iso,))
        return cursor.rowcount


# --- Authenticated User Application History Functions ---

def _safe_float(val: Any, default: Optional[float] = None) -> Optional[float]:
    if val is None or val == "":
        return default
    try:
        return float(val)
    except (ValueError, TypeError):
        return default


def _safe_int(val: Any, default: int = 0) -> int:
    if val is None or val == "":
        return default
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return default


def save_user_application(user_id: int, app_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Saves a loan application record tied directly to an authenticated user_id.
    Accepts both camelCase (frontend format) and snake_case keys.
    """
    time_slice = datetime.now(timezone.utc).strftime("%H%M%S")
    rand_suffix = secrets.randbelow(900) + 100
    app_id = str(app_data.get("id") or f"LG-{time_slice}-{rand_suffix}")
    created_at = str(app_data.get("date") or app_data.get("created_at") or datetime.now(timezone.utc).isoformat())
    amount = _safe_float(app_data.get("amount"), 0.0) or 0.0
    income = _safe_float(app_data.get("income"), 0.0) or 0.0
    applicant_income = _safe_float(app_data.get("applicantIncome") if "applicantIncome" in app_data else app_data.get("applicant_income"))
    coapplicant_income = _safe_float(app_data.get("coApplicantIncome") if "coApplicantIncome" in app_data else app_data.get("coapplicant_income"))
    outcome = str(app_data.get("outcome") or "Not approved")
    risk = str(app_data.get("risk") or "High")
    score = _safe_int(app_data.get("score"), 0)
    zone = str(app_data.get("zone") or "")
    education = str(app_data.get("education") or "")
    credit = str(app_data.get("credit") or "")
    term = _safe_int(app_data.get("term"), 360)
    approval_prob = _safe_float(app_data.get("approvalProbability") if "approvalProbability" in app_data else app_data.get("approval_probability"))
    rejection_prob = _safe_float(app_data.get("rejectionProbability") if "rejectionProbability" in app_data else app_data.get("rejection_probability"))
    model_ver = str(app_data.get("modelVersion") or app_data.get("model_version") or "1.0.0")
    message = str(app_data.get("message") or "")

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO applications (
                id, user_id, created_at, amount, income, applicant_income, coapplicant_income,
                outcome, risk, score, zone, education, credit, term,
                approval_probability, rejection_probability, model_version, message
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                app_id,
                user_id,
                created_at,
                amount,
                income,
                applicant_income,
                coapplicant_income,
                outcome,
                risk,
                score,
                zone,
                education,
                credit,
                term,
                approval_prob,
                rejection_prob,
                model_ver,
                message,
            ),
        )

    return {
        "id": app_id,
        "date": created_at,
        "amount": amount,
        "income": income,
        "applicantIncome": applicant_income,
        "coApplicantIncome": coapplicant_income,
        "outcome": outcome,
        "risk": risk,
        "score": score,
        "zone": zone,
        "education": education,
        "credit": credit,
        "term": term,
        "approvalProbability": approval_prob,
        "rejectionProbability": rejection_prob,
        "modelVersion": model_ver,
        "message": message,
    }


def get_user_applications(user_id: int) -> List[Dict[str, Any]]:
    """
    Retrieves all loan applications owned by the authenticated user in reverse chronological order.
    Returns empty list if the user has created no applications.
    """
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, user_id, created_at, amount, income, applicant_income, coapplicant_income,
                   outcome, risk, score, zone, education, credit, term,
                   approval_probability, rejection_probability, model_version, message
            FROM applications
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user_id,),
        ).fetchall()

        applications = []
        for r in rows:
            applications.append({
                "id": r["id"],
                "date": r["created_at"],
                "amount": r["amount"],
                "income": r["income"],
                "applicantIncome": r["applicant_income"],
                "coApplicantIncome": r["coapplicant_income"],
                "outcome": r["outcome"],
                "risk": r["risk"],
                "score": r["score"],
                "zone": r["zone"],
                "education": r["education"],
                "credit": r["credit"],
                "term": r["term"],
                "approvalProbability": r["approval_probability"],
                "rejectionProbability": r["rejection_probability"],
                "modelVersion": r["model_version"],
                "message": r["message"],
            })
        return applications


def delete_user_applications(user_id: int) -> int:
    """Deletes all loan applications owned by the authenticated user."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM applications WHERE user_id = ?", (user_id,))
        return cursor.rowcount


def delete_user_application(user_id: int, app_id: str) -> bool:
    """Deletes a specific loan application, verifying ownership by user_id."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM applications WHERE user_id = ? AND id = ?", (user_id, app_id))
        return cursor.rowcount > 0


# Ensure tables exist on import
try:
    init_db()
except Exception:
    pass


