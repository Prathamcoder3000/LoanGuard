"""
Unit tests for LoanGuard Backend Health Endpoint (Phase 5).
"""

from pathlib import Path
import sys
import unittest
from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.main import app


class TestHealthEndpoint(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_health_success(self):
        """Verify /health returns status 200 and reports model readiness."""
        with TestClient(app) as client:
            response = client.get("/health")
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertEqual(data["status"], "ok")
            self.assertTrue(data["model_loaded"])
            self.assertIn("timestamp", data)
            self.assertIsNotNone(data["model_version"])

    def test_api_health_alias(self):
        """Verify /api/health returns identical status."""
        with TestClient(app) as client:
            response = client.get("/api/health")
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertEqual(data["status"], "ok")
            self.assertTrue(data["model_loaded"])

    def test_health_degraded_when_model_missing(self):
        """Verify /health gracefully reports degraded when model pipeline is not loaded."""
        with TestClient(app) as client:
            original_pipeline = app.state.pipeline
            try:
                app.state.pipeline = None
                response = client.get("/health")
                self.assertEqual(response.status_code, 200)
                data = response.json()
                self.assertEqual(data["status"], "degraded")
                self.assertFalse(data["model_loaded"])
            finally:
                app.state.pipeline = original_pipeline


if __name__ == "__main__":
    unittest.main()
