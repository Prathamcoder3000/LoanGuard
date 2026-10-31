"""
Unit and integration tests for LoanGuard Backend Prediction Endpoint (Phase 5).
==============================================================================
Validates:
  - Prime and subprime applicant prediction execution
  - Probabilities in valid bounds [0, 1] and matching risk tiers
  - Parity between backend API prediction and direct pipeline output
  - Validation rejections for missing fields, negative incomes, non-positive amounts,
    invalid zones, and malformed credit flags.
  - Safe 503 response if model is unavailable.
"""

from pathlib import Path
import sys
import unittest
from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.main import app
from ml.preprocessing import map_frontend_to_model_input


class TestPredictEndpoint(unittest.TestCase):

    def setUp(self):
        self.prime_applicant = {
            "gender": "Male",
            "married": "Married",
            "dependents": "2",
            "education": "Graduate",
            "selfEmployed": "No",
            "income": 75000.0,
            "coIncome": 25000.0,
            "amount": 25.0,  # 25 Lakh
            "term": 360.0,
            "credit": "Good",
            "zone": "Semi-Urban",
        }

        self.subprime_applicant = {
            "gender": "Female",
            "married": "Single",
            "dependents": "0",
            "education": "Not graduate",
            "selfEmployed": "Yes",
            "income": 20000.0,
            "coIncome": 0.0,
            "amount": 40.0,  # 40 Lakh
            "term": 180.0,
            "credit": "Poor",
            "zone": "Rural",
        }

    def test_predict_prime_applicant(self):
        """Verify prime applicant receives Approved outcome with valid probabilities and explanation."""
        with TestClient(app) as client:
            response = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertEqual(data["outcome"], "Approved")
            self.assertTrue(data["approved"])
            self.assertGreaterEqual(data["approval_probability"], 0.50)
            self.assertLessEqual(data["approval_probability"], 1.0)
            self.assertAlmostEqual(data["approval_probability"] + data["rejection_probability"], 1.0, places=4)
            self.assertIn(data["risk_tier"], ["Low", "Moderate"])
            self.assertTrue(0 <= data["score"] <= 100)
            self.assertEqual(data["model_version"], "1.0.0")

            # XAI Explanation verification
            self.assertIn("explanation", data)
            self.assertIsNotNone(data["explanation"])
            expl = data["explanation"]
            self.assertIn("base_probability", expl)
            self.assertIn("top_drivers", expl)
            self.assertIn("summary", expl)
            self.assertIn("causal_disclaimer", expl)
            self.assertGreater(len(expl["top_drivers"]), 0)
            self.assertIn("statistical associations", expl["causal_disclaimer"].lower())

    def test_predict_subprime_applicant(self):
        """Verify subprime applicant receives Not approved outcome with High risk tier and unfavorable drivers."""
        with TestClient(app) as client:
            response = client.post("/predict", json=self.subprime_applicant)
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertEqual(data["outcome"], "Not approved")
            self.assertFalse(data["approved"])
            self.assertLess(data["approval_probability"], 0.50)
            self.assertGreater(data["rejection_probability"], 0.50)
            self.assertEqual(data["risk_tier"], "High")

            # XAI Explanation verification
            self.assertIn("explanation", data)
            self.assertIsNotNone(data["explanation"])
            expl = data["explanation"]
            # Credit history should be among unfavorable drivers
            unfavorable = [d for d in expl["top_drivers"] if d["direction"] == "unfavorable"]
            self.assertGreater(len(unfavorable), 0)
            credit_drivers = [d for d in unfavorable if "Credit" in d["feature"]]
            self.assertGreater(len(credit_drivers), 0)

    def test_prediction_explanation_driver_schema(self):
        """Verify feature driver schema details within explanation."""
        with TestClient(app) as client:
            response = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(response.status_code, 200)
            data = response.json()
            drivers = data["explanation"]["top_drivers"]
            for d in drivers:
                self.assertIn("feature", d)
                self.assertIn("feature_key", d)
                self.assertIn("value_display", d)
                self.assertIn("contribution", d)
                self.assertIn("direction", d)
                self.assertIn(d["direction"], ["favorable", "unfavorable", "neutral"])
                self.assertIn("impact_level", d)
                self.assertIn(d["impact_level"], ["High", "Moderate", "Low"])
                self.assertIn("description", d)

    def test_predict_matches_direct_pipeline_output(self):
        """Integration verification: API output matches direct scikit-learn pipeline inference."""
        with TestClient(app) as client:
            # 1. API Call
            response = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(response.status_code, 200)
            api_data = response.json()

            # 2. Direct pipeline call on equivalent input
            pipeline = app.state.pipeline
            mapped_df = map_frontend_to_model_input(self.prime_applicant)
            direct_pred = int(pipeline.predict(mapped_df)[0])
            direct_probs = pipeline.predict_proba(mapped_df)[0]

            classes_list = list(pipeline.classes_)
            idx_1 = classes_list.index(1)
            direct_prob_approved = float(direct_probs[idx_1])

            # 3. Assert parity
            expected_outcome = "Approved" if direct_pred == 1 else "Not approved"
            self.assertEqual(api_data["outcome"], expected_outcome)
            self.assertAlmostEqual(api_data["approval_probability"], direct_prob_approved, places=4)

    def test_api_predict_alias(self):
        """Verify /api/predict alias route works identically."""
        with TestClient(app) as client:
            response = client.post("/api/predict", json=self.prime_applicant)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["outcome"], "Approved")

    def test_validation_rejects_missing_required_field(self):
        """Verify missing required field (e.g. income) triggers 422 Unprocessable Entity."""
        with TestClient(app) as client:
            incomplete = self.prime_applicant.copy()
            del incomplete["income"]
            response = client.post("/predict", json=incomplete)
            self.assertEqual(response.status_code, 422)
            self.assertIn("Validation Error", response.json()["error"])

    def test_validation_rejects_negative_income(self):
        """Verify negative applicant income triggers 422."""
        with TestClient(app) as client:
            bad_income = self.prime_applicant.copy()
            bad_income["income"] = -5000.0
            response = client.post("/predict", json=bad_income)
            self.assertEqual(response.status_code, 422)

    def test_validation_rejects_zero_loan_amount(self):
        """Verify non-positive loan amount triggers 422."""
        with TestClient(app) as client:
            zero_loan = self.prime_applicant.copy()
            zero_loan["amount"] = 0.0
            response = client.post("/predict", json=zero_loan)
            self.assertEqual(response.status_code, 422)

    def test_validation_rejects_invalid_credit_category(self):
        """Verify unrecognized credit indicator triggers 422."""
        with TestClient(app) as client:
            bad_credit = self.prime_applicant.copy()
            bad_credit["credit"] = "SuperExcellent"
            response = client.post("/predict", json=bad_credit)
            self.assertEqual(response.status_code, 422)

    def test_validation_rejects_invalid_zone(self):
        """Verify unrecognized property zone triggers 422."""
        with TestClient(app) as client:
            bad_zone = self.prime_applicant.copy()
            bad_zone["zone"] = "Subterranean"
            response = client.post("/predict", json=bad_zone)
            self.assertEqual(response.status_code, 422)

    def test_predict_returns_503_when_model_missing(self):
        """Verify /predict returns safe 503 if pipeline is uninitialized."""
        with TestClient(app) as client:
            orig = app.state.pipeline
            try:
                app.state.pipeline = None
                response = client.post("/predict", json=self.prime_applicant)
                self.assertEqual(response.status_code, 503)
                self.assertIn("not currently loaded", response.json()["detail"])
            finally:
                app.state.pipeline = orig

    def test_unit_conversion_lakhs_to_thousands(self):
        """Verify 1.5 Lakhs converts to exactly 150.0 Thousands for the model pipeline."""
        payload = self.prime_applicant.copy()
        payload["amount"] = 1.5
        payload["amount_in_lakhs"] = True

        df = map_frontend_to_model_input(payload)
        self.assertEqual(df.at[0, "LoanAmount"], 150.0)

        with TestClient(app) as client:
            resp = client.post("/predict", json=payload)
            self.assertEqual(resp.status_code, 200)
            self.assertIn(resp.json()["outcome"], ["Approved", "Not approved"])

    def test_unit_conversion_direct_thousands(self):
        """Verify amount_in_lakhs=False passes thousands directly without double conversion."""
        payload = self.prime_applicant.copy()
        payload["amount"] = 150.0
        payload["amount_in_lakhs"] = False

        with TestClient(app) as client:
            resp = client.post("/predict", json=payload)
            self.assertEqual(resp.status_code, 200)
            self.assertIn(resp.json()["outcome"], ["Approved", "Not approved"])

    def test_approval_indicator_message_wording(self):
        """Verify decision messages use approval indicator terminology, not misleading default risk."""
        with TestClient(app) as client:
            resp_prime = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(resp_prime.status_code, 200)
            self.assertIn("Moderate approval indicators", resp_prime.json()["message"])
            self.assertNotIn("risk tier", resp_prime.json()["message"])

            resp_sub = client.post("/predict", json=self.subprime_applicant)
            self.assertEqual(resp_sub.status_code, 200)
            self.assertIn("Unfavorable approval indicators", resp_sub.json()["message"])
            self.assertNotIn("risk tier", resp_sub.json()["message"])

    def test_extra_fields_ignored_safely(self):
        """Verify unexpected/extra request fields are safely ignored without error."""
        with TestClient(app) as client:
            extra_payload = self.prime_applicant.copy()
            extra_payload["unauthorized_field"] = "malicious_attempt"
            extra_payload["nested_extra"] = {"a": 1}
            resp = client.post("/predict", json=extra_payload)
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.json()["outcome"], "Approved")

    def test_extreme_valid_financial_boundaries(self):
        """Verify boundary inputs (high income, long tenure) execute safely."""
        with TestClient(app) as client:
            extreme_payload = self.prime_applicant.copy()
            extreme_payload["income"] = 10_000_000.0  # ₹1 Crore monthly income
            extreme_payload["coIncome"] = 5_000_000.0
            extreme_payload["amount"] = 500.0         # ₹5 Crore loan
            extreme_payload["term"] = 480.0           # 40-year term
            resp = client.post("/predict", json=extreme_payload)
            self.assertEqual(resp.status_code, 200)
            self.assertIn(resp.json()["outcome"], ["Approved", "Not approved"])
            self.assertTrue(0.0 <= resp.json()["approval_probability"] <= 1.0)

    def test_malformed_json_payload(self):
        """Verify raw malformed JSON body triggers clean 422 error without stack trace."""
        with TestClient(app) as client:
            resp = client.post(
                "/predict",
                content="{broken: json",
                headers={"Content-Type": "application/json"},
            )
            self.assertEqual(resp.status_code, 422)
            self.assertIn("Validation Error", resp.json()["error"])


if __name__ == "__main__":
    unittest.main()
