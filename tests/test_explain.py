#!/usr/bin/env python3
"""
Unit tests for LoanGuard Explainable AI (XAI) Module (ml/explain.py).
====================================================================
Tests:
  - TreeExplainer initialization and expected baseline calculation
  - Exact additivity of SHAP values to model approval probability
  - One-hot dummy aggregation into 11 canonical parent features
  - Favorable vs. unfavorable attribution directions for prime and subprime borrowers
  - Robust handling of missing, null, and unknown inputs
  - Robust handling of novel or unseen categorical values
  - Association vs. causation disclaimer completeness
"""

from pathlib import Path
import sys
import unittest
import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))
sys.path.insert(0, str(PROJECT_ROOT / "ml"))

from ml.evaluate import load_model_and_metadata
from ml.explain import (
    CAUSAL_DISCLAIMER,
    create_tree_explainer,
    explain_prediction,
    format_feature_display_value,
)
from ml.preprocessing import map_frontend_to_model_input


class TestExplainableAI(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.pipeline, cls.metadata = load_model_and_metadata()
        cls.explainer = create_tree_explainer(cls.pipeline)

    def setUp(self):
        self.prime_applicant = {
            "gender": "Male",
            "married": "Married",
            "dependents": "2",
            "education": "Graduate",
            "selfEmployed": "No",
            "income": "75,000",
            "coIncome": "25,000",
            "amount": "25",
            "term": "360",
            "credit": "Good",
            "zone": "Semi-Urban",
        }

        self.subprime_applicant = {
            "gender": "Female",
            "married": "Single",
            "dependents": "0",
            "education": "Not graduate",
            "selfEmployed": "Yes",
            "income": "20,000",
            "coIncome": "0",
            "amount": "40",
            "term": "180",
            "credit": "Poor",
            "zone": "Rural",
        }

    def test_tree_explainer_initialization_and_base_value(self):
        """Verify TreeExplainer initializes and produces valid baseline approval probability."""
        self.assertIsNotNone(self.explainer)
        base_val = self.explainer.expected_value
        if isinstance(base_val, (list, np.ndarray)):
            base_prob = float(base_val[1])
        else:
            base_prob = float(base_val)

        # Base portfolio approval probability in development partition is ~68.2%
        self.assertGreaterEqual(base_prob, 0.50)
        self.assertLessEqual(base_prob, 0.85)
        self.assertAlmostEqual(base_prob, 0.6823, delta=0.05)

    def test_exact_shap_additivity_to_model_probability(self):
        """Verify that sum(SHAP values) + base_value equals model approval probability with zero error."""
        mapped_df = map_frontend_to_model_input(self.prime_applicant)
        preprocessor = self.pipeline.named_steps["preprocessor"]
        classifier = self.pipeline.named_steps["classifier"]

        X_trans = preprocessor.transform(mapped_df)
        model_prob = float(classifier.predict_proba(X_trans)[0, 1])

        raw_shap = self.explainer.shap_values(X_trans)
        if isinstance(raw_shap, list):
            shap_vec = raw_shap[1][0]
        elif len(raw_shap.shape) == 3:
            shap_vec = raw_shap[0, :, 1]
        else:
            shap_vec = raw_shap[0]

        base_val = float(self.explainer.expected_value[1]) if isinstance(self.explainer.expected_value, (list, np.ndarray)) else float(self.explainer.expected_value)
        reconstructed_prob = float(np.sum(shap_vec) + base_val)

        # Must equal to floating-point precision
        self.assertAlmostEqual(model_prob, reconstructed_prob, places=7)

    def test_prime_applicant_explanation_structure_and_direction(self):
        """Verify prime applicant explanation highlights clean credit as favorable driver."""
        mapped_df = map_frontend_to_model_input(self.prime_applicant)
        res = explain_prediction(
            self.pipeline,
            mapped_df,
            raw_inputs=self.prime_applicant,
            explainer=self.explainer,
            approved=True,
            top_k=4,
        )

        self.assertIn("base_probability", res)
        self.assertIn("top_drivers", res)
        self.assertIn("summary", res)
        self.assertIn("causal_disclaimer", res)

        self.assertEqual(len(res["top_drivers"]), 4)

        # Credit History should be present and favorable
        driver_names = [d["feature"] for d in res["top_drivers"]]
        self.assertIn("Credit History", driver_names)

        ch_driver = next(d for d in res["top_drivers"] if d["feature"] == "Credit History")
        self.assertEqual(ch_driver["direction"], "favorable")
        self.assertGreater(ch_driver["contribution"], 0.0)
        self.assertIn("Good", ch_driver["value_display"])

        # Summary should mention positive influence
        self.assertIn("supporting the approval", res["summary"].lower())

    def test_subprime_applicant_explanation_structure_and_direction(self):
        """Verify subprime applicant explanation identifies poor credit as the dominant risk factor."""
        mapped_df = map_frontend_to_model_input(self.subprime_applicant)
        res = explain_prediction(
            self.pipeline,
            mapped_df,
            raw_inputs=self.subprime_applicant,
            explainer=self.explainer,
            approved=False,
            top_k=4,
        )

        top_driver = res["top_drivers"][0]
        self.assertEqual(top_driver["feature"], "Credit History")
        self.assertEqual(top_driver["direction"], "unfavorable")
        self.assertLess(top_driver["contribution"], -0.20)
        self.assertEqual(top_driver["impact_level"], "High")

        # Summary should identify credit as primary risk factor
        self.assertIn("primary risk factor", res["summary"].lower())

    def test_handling_of_missing_and_imputed_values(self):
        """Verify that inputs with null, empty, or unknown fields generate explanations safely."""
        incomplete_applicant = {
            "gender": "Prefer not to say",
            "married": "",
            "dependents": "3+",
            "education": "Graduate",
            "selfEmployed": "",
            "income": "",
            "coIncome": "",
            "amount": "15",
            "term": "360",
            "credit": "Unknown",
            "zone": "Semi-Urban",
        }

        mapped_df = map_frontend_to_model_input(incomplete_applicant)
        # Preprocessing imputes missing values
        self.assertTrue(pd.isna(mapped_df.at[0, "Gender"]))
        self.assertTrue(pd.isna(mapped_df.at[0, "Credit_History"]))

        # Explanation generation must succeed without crashing
        res = explain_prediction(
            self.pipeline,
            mapped_df,
            raw_inputs=incomplete_applicant,
            explainer=self.explainer,
            top_k=4,
        )

        self.assertIsNotNone(res)
        self.assertEqual(len(res["top_drivers"]), 4)
        for d in res["top_drivers"]:
            self.assertIn(d["direction"], ["favorable", "unfavorable", "neutral"])
            self.assertIn(d["impact_level"], ["High", "Moderate", "Low"])
            self.assertTrue(isinstance(d["description"], str) and len(d["description"]) > 10)

    def test_handling_of_unseen_categories(self):
        """Verify that novel/unseen categorical values produce valid explanations."""
        novel_df = pd.DataFrame([{
            "ApplicantIncome": 5000.0,
            "CoapplicantIncome": 1000.0,
            "LoanAmount": 150.0,
            "Loan_Amount_Term": 360.0,
            "Gender": "OtherCategory",
            "Married": "UnknownCivilStatus",
            "Dependents": "10+",
            "Education": "PostDoc",
            "Self_Employed": "Freelancer",
            "Property_Area": "InternationalTerritory",
            "Credit_History": 1.0,
        }])

        res = explain_prediction(
            self.pipeline,
            novel_df,
            explainer=self.explainer,
            top_k=4,
        )

        self.assertIsNotNone(res)
        self.assertEqual(len(res["top_drivers"]), 4)

    def test_causal_disclaimer_content(self):
        """Verify that explanation always embeds the explicit statistical correlation disclaimer."""
        mapped_df = map_frontend_to_model_input(self.prime_applicant)
        res = explain_prediction(self.pipeline, mapped_df, explainer=self.explainer)

        self.assertEqual(res["causal_disclaimer"], CAUSAL_DISCLAIMER)
        self.assertIn("not direct causal impact", res["causal_disclaimer"].lower())


if __name__ == "__main__":
    unittest.main()
