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
import sqlite3
from typing import Any, Dict, Generator, List, Optional

# Locate project database path in data/
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "loanguard_auth.db"


def get_db_connection() -> sqlite3.Connection:
    """Creates a configured connection to the SQLite authentication database."""
    conn = sqlite3.connect(str(DB_PATH), timeout=10.0, check_same_thread=False)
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

            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
            CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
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


def create_session(session_id: str, user_id: int, expires_at: datetime, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> None:
    """Stores a cryptographically random session identifier tied to a user ID."""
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


def get_session(session_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves an active, unrevoked session if not expired."""
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT s.session_id, s.user_id, s.created_at, s.expires_at, s.is_revoked,
                   u.email, u.full_name, u.role
            FROM sessions s
            JOIN users u ON s.user_id = u.id
            WHERE s.session_id = ? AND s.is_revoked = 0 AND s.expires_at > ?
            """,
            (session_id, now_iso),
        ).fetchone()

        if row is None:
            return None
        return dict(row)


def revoke_session(session_id: str) -> bool:
    """Marks a session as revoked upon user sign-out."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE sessions SET is_revoked = 1 WHERE session_id = ?", (session_id,))
        return cursor.rowcount > 0


def delete_expired_sessions() -> int:
    """Cleans up expired or revoked sessions to maintain database hygiene."""
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM sessions WHERE expires_at <= ? OR is_revoked = 1", (now_iso,))
        return cursor.rowcount


# Ensure tables exist on import
try:
    init_db()
except Exception:
    pass

