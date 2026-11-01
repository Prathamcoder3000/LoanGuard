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

import uuid
from backend.auth import clear_failed_attempts, clear_registration_attempts
from backend.database import init_db
from backend.main import app
from ml.preprocessing import map_frontend_to_model_input


class TestPredictEndpoint(unittest.TestCase):

    def setUp(self):
        init_db()
        clear_failed_attempts("testclient")
        clear_failed_attempts("127.0.0.1")
        clear_registration_attempts("testclient")
        clear_registration_attempts("127.0.0.1")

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

    def _get_authenticated_client(self):
        """Helper returning TestClient with a verified active user session."""
        client = TestClient(app)
        email = f"underwriter_{uuid.uuid4().hex[:8]}@bank.internal"
        reg_resp = client.post(
            "/api/auth/register",
            json={
                "email": email,
                "full_name": "Verified Underwriter",
                "password": "SecurePassword123!",
            },
        )
        assert reg_resp.status_code == 200
        token = reg_resp.json()["session_token"]
        client.headers.update({"Authorization": f"Bearer {token}"})
        return client

    def test_predict_prime_applicant(self):
        """Verify prime applicant receives Approved outcome with valid probabilities and explanation when authenticated."""
        with self._get_authenticated_client() as client:
            response = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertEqual(data["outcome"], "Approved")
            self.assertTrue(data["approved"])
            self.assertEqual(data.get("tier"), "authenticated")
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
        """Verify subprime applicant receives Not approved outcome with High risk tier and unfavorable drivers when authenticated."""
        with self._get_authenticated_client() as client:
            response = client.post("/predict", json=self.subprime_applicant)
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertEqual(data["outcome"], "Not approved")
            self.assertFalse(data["approved"])
            self.assertEqual(data.get("tier"), "authenticated")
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
        """Verify feature driver schema details within explanation for authenticated request."""
        with self._get_authenticated_client() as client:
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

    def test_guest_receives_limited_result_data(self):
        """Verify guest user receives core prediction metrics without restricted SHAP explanation payload."""
        with TestClient(app) as client:
            response = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(response.status_code, 200)
            data = response.json()

            # Required guest fields
            self.assertEqual(data["outcome"], "Approved")
            self.assertTrue(data["approved"])
            self.assertGreaterEqual(data["approval_probability"], 0.50)
            self.assertIn(data["risk_tier"], ["Low", "Moderate"])
            self.assertTrue(0 <= data["score"] <= 100)
            self.assertIn("message", data)
            self.assertEqual(data.get("tier"), "guest")

            # Restricted fields must NOT be returned in guest API response
            self.assertIsNone(data["explanation"], "Guest API response must not return restricted SHAP explanation")

    def test_guest_cannot_retrieve_shap_details(self):
        """Verify guest requests to both /predict and /api/predict cannot access SHAP drivers or baseline."""
        with TestClient(app) as client:
            for endpoint in ["/predict", "/api/predict"]:
                resp = client.post(endpoint, json=self.subprime_applicant)
                self.assertEqual(resp.status_code, 200)
                body = resp.json()
                self.assertEqual(body.get("tier"), "guest")
                self.assertIsNone(body.get("explanation"))

    def test_registered_user_receives_full_shap_details(self):
        """Verify authenticated session receives complete premium TreeSHAP attribution and key model driver."""
        with self._get_authenticated_client() as client:
            resp = client.post("/predict", json=self.prime_applicant)
            self.assertEqual(resp.status_code, 200)
            data = resp.json()
            self.assertEqual(data.get("tier"), "authenticated")
            self.assertIsNotNone(data.get("explanation"))
            self.assertIn("base_probability", data["explanation"])
            self.assertIn("top_drivers", data["explanation"])
            self.assertGreaterEqual(len(data["explanation"]["top_drivers"]), 3)
            self.assertIn("summary", data["explanation"])

    def test_unauthenticated_requests_cannot_impersonate_registered_users(self):
        """Verify fabricated, expired, or invalid session tokens are treated strictly as guest without SHAP."""
        fake_tokens = [
            "invalid_fake_token_1234567890",
            uuid.uuid4().hex + uuid.uuid4().hex,
            "Bearer evil_token",
        ]
        with TestClient(app) as client:
            for fake in fake_tokens:
                client.headers.update({"Authorization": f"Bearer {fake}"})
                client.cookies.set("loanguard_session", fake)
                resp = client.post("/predict", json=self.prime_applicant)
                self.assertEqual(resp.status_code, 200)
                body = resp.json()
                self.assertEqual(body.get("tier"), "guest")
                self.assertIsNone(body.get("explanation"), f"Forged token {fake} improperly unlocked SHAP details!")

    def test_parity_of_predictions_between_guest_and_authenticated(self):
        """Verify identical applicant payload produces identical probabilities, risk tier, score, and decision."""
        # 1. Guest request
        with TestClient(app) as guest_client:
            guest_resp = guest_client.post("/predict", json=self.prime_applicant)
            self.assertEqual(guest_resp.status_code, 200)
            guest_data = guest_resp.json()

        # 2. Authenticated request
        with self._get_authenticated_client() as auth_client:
            auth_resp = auth_client.post("/predict", json=self.prime_applicant)
            self.assertEqual(auth_resp.status_code, 200)
            auth_data = auth_resp.json()

        # Core predictions must match with complete mathematical parity
        self.assertEqual(guest_data["outcome"], auth_data["outcome"])
        self.assertEqual(guest_data["approved"], auth_data["approved"])
        self.assertEqual(guest_data["approval_probability"], auth_data["approval_probability"])
        self.assertEqual(guest_data["rejection_probability"], auth_data["rejection_probability"])
        self.assertEqual(guest_data["risk_tier"], auth_data["risk_tier"])
        self.assertEqual(guest_data["score"], auth_data["score"])
        self.assertEqual(guest_data["message"], auth_data["message"])

        # Access tier and explanation differentiation
        self.assertEqual(guest_data["tier"], "guest")
        self.assertIsNone(guest_data["explanation"])
        self.assertEqual(auth_data["tier"], "authenticated")
        self.assertIsNotNone(auth_data["explanation"])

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


    def test_regression_guest_to_authenticated_transition_upgrades_shap_report(self):
        """Regression Test: Preserves applicant inputs across guest-to-authenticated transition and upgrades to genuine TreeSHAP."""
        applicant_payload = self.prime_applicant.copy()

        # Step 1: Guest evaluates application unauthenticated
        with TestClient(app) as guest_client:
            guest_resp = guest_client.post("/predict", json=applicant_payload)
            self.assertEqual(guest_resp.status_code, 200)
            guest_data = guest_resp.json()
            self.assertEqual(guest_data["tier"], "guest")
            self.assertIsNone(guest_data["explanation"])

        # Step 2: User registers an account to unlock report
        with TestClient(app) as auth_client:
            reg_resp = auth_client.post(
                "/api/auth/register",
                json={
                    "email": f"transition_{uuid.uuid4().hex[:8]}@bank.internal",
                    "full_name": "Transition Underwriter",
                    "password": "StrongPassword123!",
                },
            )
            self.assertEqual(reg_resp.status_code, 200)
            token = reg_resp.json()["session_token"]
            auth_client.headers.update({"Authorization": f"Bearer {token}"})

            # Step 3: Authenticated user re-submits the preserved applicant inputs
            upgraded_resp = auth_client.post("/predict", json=applicant_payload)
            self.assertEqual(upgraded_resp.status_code, 200)
            upgraded_data = upgraded_resp.json()

            # Mathematical parity on decision & probability
            self.assertEqual(upgraded_data["outcome"], guest_data["outcome"])
            self.assertEqual(upgraded_data["approved"], guest_data["approved"])
            self.assertEqual(upgraded_data["approval_probability"], guest_data["approval_probability"])
            self.assertEqual(upgraded_data["score"], guest_data["score"])

            # Genuinely upgraded to authenticated tier with full TreeSHAP
            self.assertEqual(upgraded_data["tier"], "authenticated")
            self.assertIsNotNone(upgraded_data["explanation"])
            expl = upgraded_data["explanation"]
            self.assertIn("base_probability", expl)
            self.assertIn("top_drivers", expl)
            self.assertGreaterEqual(len(expl["top_drivers"]), 3)
            self.assertIn("summary", expl)

    def test_regression_session_restoration_authenticates_predict_report(self):
        """Regression Test: Session restoration via /api/auth/me preserves authenticated SHAP access."""
        with TestClient(app) as client:
            # 1. Register account
            reg_resp = client.post(
                "/api/auth/register",
                json={
                    "email": f"restore_{uuid.uuid4().hex[:8]}@bank.internal",
                    "full_name": "Restore Underwriter",
                    "password": "StrongPassword123!",
                },
            )
            self.assertEqual(reg_resp.status_code, 200)
            token = reg_resp.json()["session_token"]

            # 2. Simulate session restoration on fresh client via session token
            restore_client = TestClient(app)
            restore_client.headers.update({"Authorization": f"Bearer {token}"})
            me_resp = restore_client.get("/api/auth/me")
            self.assertEqual(me_resp.status_code, 200)
            me_data = me_resp.json()
            self.assertEqual(me_data["email"], reg_resp.json()["user"]["email"])
            self.assertEqual(me_data["session_token"], token)

            # 3. Restored session receives authenticated SHAP report
            predict_resp = restore_client.post("/predict", json=self.prime_applicant)
            self.assertEqual(predict_resp.status_code, 200)
            self.assertEqual(predict_resp.json()["tier"], "authenticated")
            self.assertIsNotNone(predict_resp.json()["explanation"])

            # 4. User logs out -> session revoked
            logout_resp = restore_client.post("/api/auth/logout")
            self.assertEqual(logout_resp.status_code, 200)

            # 5. Revoked session correctly falls back to restricted guest tier
            after_logout_resp = restore_client.post("/predict", json=self.prime_applicant)
            self.assertEqual(after_logout_resp.status_code, 200)
            self.assertEqual(after_logout_resp.json()["tier"], "guest")
            self.assertIsNone(after_logout_resp.json()["explanation"])


if __name__ == "__main__":
    unittest.main()

