"""
Unit tests for LoanGuard Backend Model Info Endpoint (Phase 5).
"""

from pathlib import Path
import sys
import unittest
from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.main import app


class TestModelInfoEndpoint(unittest.TestCase):

    def test_model_info_success(self):
        """Verify /model-info returns metadata and verified test metrics."""
        with TestClient(app) as client:
            response = client.get("/model-info")
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertEqual(data["model_version"], "1.0.0")
            self.assertEqual(data["framework"], "scikit-learn")
            self.assertEqual(data["target_column"], "Loan_Status")
            self.assertTrue(data["model_ready"])
            self.assertIn("ApplicantIncome", data["feature_columns"])
            self.assertIn("Credit_History", data["feature_columns"])

            metrics = data["test_metrics_summary"]
            self.assertIn("test_accuracy", metrics)
            self.assertGreater(metrics["test_accuracy"], 0.80)
            self.assertIn("test_roc_auc", metrics)

    def test_model_info_alias(self):
        """Verify /api/model-info alias works identically."""
        with TestClient(app) as client:
            response = client.get("/api/model-info")
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertEqual(data["model_version"], "1.0.0")

    def test_model_info_503_when_uninitialized(self):
        """Verify /model-info returns 503 if model pipeline is uninitialized."""
        with TestClient(app) as client:
            orig = app.state.pipeline
            try:
                app.state.pipeline = None
                response = client.get("/model-info")
                self.assertEqual(response.status_code, 503)
                self.assertIn("not loaded", response.json()["detail"])
            finally:
                app.state.pipeline = orig


if __name__ == "__main__":
    unittest.main()
