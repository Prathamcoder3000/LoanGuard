"""
LoanGuard — Authenticated Application History & Data Isolation Tests
=====================================================================
Verifies server-side account-isolated prediction storage:
  1. Unauthorized access to /api/applications rejected with HTTP 401.
  2. Newly registered user starts with exactly 0 applications.
  3. User A can save and retrieve their own loan applications.
  4. User B cannot access or view User A's applications.
  5. User B cannot delete or modify User A's applications.
  6. Expired sessions are rejected with HTTP 401.
  7. Clearing user history deletes only the requesting user's applications.
"""

from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import tempfile
import unittest
import uuid

# Isolate SQLite database for tests
temp_db_fd, temp_db_path = tempfile.mkstemp(suffix=".db", prefix="loanguard_apps_test_")
os.close(temp_db_fd)
os.environ["LOANGUARD_DB_PATH"] = temp_db_path

from starlette.testclient import TestClient

from backend import database
from backend.main import app

# Ensure tables exist
database.DB_PATH = Path(temp_db_path)
database.init_db()


class TestApplicationDataIsolation(unittest.TestCase):
    @classmethod
    def tearDownClass(cls):
        try:
            if os.path.exists(temp_db_path):
                os.remove(temp_db_path)
        except Exception:
            pass

    def setUp(self):
        # Reset DB state per test
        database.init_db()

    def test_unauthenticated_access_rejected_with_401(self):
        """Verify unauthenticated requests cannot access, create, or delete history."""
        with TestClient(app) as client:
            res_get = client.get("/api/applications")
            self.assertEqual(res_get.status_code, 401)
            self.assertIn("Authentication required", res_get.json().get("detail", ""))

            res_post = client.post("/api/applications", json={
                "amount": 25.0,
                "income": 75000,
                "outcome": "Approved",
                "risk": "Low",
                "score": 85,
                "zone": "Urban",
                "education": "Graduate",
                "credit": "Good",
                "term": 360,
            })
            self.assertEqual(res_post.status_code, 401)

            res_del = client.delete("/api/applications")
            self.assertEqual(res_del.status_code, 401)

    def test_new_user_starts_with_zero_applications(self):
        """Rule 4: A newly registered account must start with an empty history."""
        email = f"newuser_{uuid.uuid4().hex[:8]}@bank.internal"
        with TestClient(app) as client:
            reg_res = client.post("/api/auth/register", json={
                "email": email,
                "full_name": "New Underwriter",
                "password": "SecurePassword123",
            })
            self.assertEqual(reg_res.status_code, 200)

            # Check history
            apps_res = client.get("/api/applications")
            self.assertEqual(apps_res.status_code, 200)
            data = apps_res.json()
            self.assertTrue(data.get("success"))
            self.assertEqual(data.get("total"), 0)
            self.assertEqual(data.get("applications"), [])

    def test_user_a_history_isolated_from_user_b(self):
        """Rules 1, 2, 3: Every authenticated user's history is strictly isolated from others."""
        email_a = f"usera_{uuid.uuid4().hex[:8]}@bank.internal"
        email_b = f"userb_{uuid.uuid4().hex[:8]}@bank.internal"

        # Client A registers and creates 2 applications
        with TestClient(app) as client_a:
            reg_a = client_a.post("/api/auth/register", json={
                "email": email_a,
                "full_name": "User Alpha",
                "password": "PasswordAlpha123",
            })
            self.assertEqual(reg_a.status_code, 200)

            app1 = client_a.post("/api/applications", json={
                "id": "LG-USERA-001",
                "amount": 30.0,
                "income": 80000,
                "outcome": "Approved",
                "risk": "Low",
                "score": 88,
                "zone": "Semi-Urban",
                "education": "Graduate",
                "credit": "Good",
                "term": 360,
            })
            self.assertEqual(app1.status_code, 200)

            app2 = client_a.post("/api/applications", json={
                "id": "LG-USERA-002",
                "amount": 50.0,
                "income": 45000,
                "outcome": "Not approved",
                "risk": "High",
                "score": 30,
                "zone": "Rural",
                "education": "Not graduate",
                "credit": "Poor",
                "term": 180,
            })
            self.assertEqual(app2.status_code, 200)

            # Verify User A has 2 applications
            list_a = client_a.get("/api/applications").json()
            self.assertEqual(list_a["total"], 2)
            self.assertEqual(list_a["applications"][0]["id"], "LG-USERA-002")
            self.assertEqual(list_a["applications"][1]["id"], "LG-USERA-001")

        # Client B registers in an independent session
        with TestClient(app) as client_b:
            reg_b = client_b.post("/api/auth/register", json={
                "email": email_b,
                "full_name": "User Beta",
                "password": "PasswordBeta123",
            })
            self.assertEqual(reg_b.status_code, 200)

            # Verify User B sees 0 applications (NEVER sees User A's applications)
            list_b = client_b.get("/api/applications").json()
            self.assertEqual(list_b["total"], 0)
            self.assertEqual(list_b["applications"], [])

            # User B creates 1 application
            app_b = client_b.post("/api/applications", json={
                "id": "LG-USERB-001",
                "amount": 15.0,
                "income": 65000,
                "outcome": "Approved",
                "risk": "Moderate",
                "score": 72,
                "zone": "Urban",
                "education": "Graduate",
                "credit": "Good",
                "term": 240,
            })
            self.assertEqual(app_b.status_code, 200)

            # Verify User B sees only their 1 application
            updated_b = client_b.get("/api/applications").json()
            self.assertEqual(updated_b["total"], 1)
            self.assertEqual(updated_b["applications"][0]["id"], "LG-USERB-001")

        # Re-login as User A and verify User A's applications are intact and not modified by B
        with TestClient(app) as client_a_again:
            login_a = client_a_again.post("/api/auth/login", json={
                "email": email_a,
                "password": "PasswordAlpha123",
            })
            self.assertEqual(login_a.status_code, 200)
            recheck_a = client_a_again.get("/api/applications").json()
            self.assertEqual(recheck_a["total"], 2)
            ids_a = [a["id"] for a in recheck_a["applications"]]
            self.assertIn("LG-USERA-001", ids_a)
            self.assertIn("LG-USERA-002", ids_a)
            self.assertNotIn("LG-USERB-001", ids_a)

    def test_clearing_history_is_user_isolated(self):
        """Verify deleting history only clears the authenticated user's records."""
        email_1 = f"clear1_{uuid.uuid4().hex[:8]}@bank.internal"
        email_2 = f"clear2_{uuid.uuid4().hex[:8]}@bank.internal"

        with TestClient(app) as client_1:
            client_1.post("/api/auth/register", json={"email": email_1, "full_name": "One", "password": "PassWord1234"})
            client_1.post("/api/applications", json={"id": "LG-1-1", "amount": 10.0, "income": 50000, "outcome": "Approved", "risk": "Low", "score": 80, "zone": "Urban", "education": "Graduate", "credit": "Good", "term": 360})

        with TestClient(app) as client_2:
            client_2.post("/api/auth/register", json={"email": email_2, "full_name": "Two", "password": "PassWord1234"})
            client_2.post("/api/applications", json={"id": "LG-2-1", "amount": 20.0, "income": 60000, "outcome": "Approved", "risk": "Low", "score": 80, "zone": "Urban", "education": "Graduate", "credit": "Good", "term": 360})

            # User 2 clears history
            del_res = client_2.delete("/api/applications")
            self.assertEqual(del_res.status_code, 200)
            self.assertEqual(del_res.json()["deleted_count"], 1)

            # User 2 now has 0
            self.assertEqual(client_2.get("/api/applications").json()["total"], 0)

        # Re-check User 1: User 1 still has their 1 application!
        with TestClient(app) as client_1_check:
            client_1_check.post("/api/auth/login", json={"email": email_1, "password": "PassWord1234"})
            list_1 = client_1_check.get("/api/applications").json()
            self.assertEqual(list_1["total"], 1)
            self.assertEqual(list_1["applications"][0]["id"], "LG-1-1")

    def test_expired_session_cannot_access_applications(self):
        """Rule 11: Expired sessions cannot access authenticated history."""
        email = f"expuser_{uuid.uuid4().hex[:8]}@bank.internal"
        with TestClient(app) as client:
            reg = client.post("/api/auth/register", json={"email": email, "full_name": "Exp User", "password": "Password123"})
            self.assertEqual(reg.status_code, 200)

            # Manually expire session in DB
            user = database.get_user_by_email(email)
            past_iso = (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
            with database.get_db() as conn:
                conn.execute("UPDATE sessions SET expires_at = ? WHERE user_id = ?", (past_iso, user["id"]))

            # Now /api/applications must return 401
            res = client.get("/api/applications")
            self.assertEqual(res.status_code, 401)


if __name__ == "__main__":
    unittest.main()
