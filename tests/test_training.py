#!/usr/bin/env python3
"""
Unit tests for LoanGuard Model Training, Evaluation, and Inference (Phase 4).
=============================================================================
Uses Python standard library `unittest` with isolated synthetic fixtures and
temporary files to verify:
  - Dataset loading and validation contracts
  - Exclusion of identifier column (Loan_ID)
  - Deterministic training reproducibility (fixed random seed)
  - Pipeline prediction output shape, valid labels, and probability bounds
  - Model serialization and deserialization (joblib save/load)
  - End-to-end single applicant prediction from frontend payload
  - Candidate model cross-validation runner
  - Decision threshold sweep logic
  - Demographic fairness evaluation
"""

from pathlib import Path
import sys
import tempfile
import unittest

import joblib
import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# Add project root and ml/ directory to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))
sys.path.insert(0, str(PROJECT_ROOT / "ml"))

from ml.evaluate import (
    evaluate_pipeline_on_data,
    load_model_and_metadata,
    predict_single_applicant,
)
from ml.preprocessing import (
    ALL_FEATURE_COLUMNS,
    create_preprocessing_pipeline,
    map_frontend_to_model_input,
    prepare_features_and_target,
    validate_input_dataframe,
)
from ml.train import (
    analyze_decision_thresholds,
    evaluate_models_cross_validation,
    load_and_split_data,
    perform_fairness_audit,
    save_final_pipeline_and_metadata,
    tune_best_model,
)


class TestModelTrainingAndEvaluation(unittest.TestCase):

    def setUp(self):
        """Create a synthetic dataset fixture with known properties."""
        np.random.seed(42)
        n_samples = 60
        self.sample_df = pd.DataFrame({
            "Loan_ID": [f"LP{1000+i}" for i in range(n_samples)],
            "Gender": np.random.choice(["Male", "Female"], size=n_samples, p=[0.8, 0.2]),
            "Married": np.random.choice(["Yes", "No"], size=n_samples, p=[0.65, 0.35]),
            "Dependents": np.random.choice(["0", "1", "2", "3+"], size=n_samples),
            "Education": np.random.choice(["Graduate", "Not Graduate"], size=n_samples, p=[0.75, 0.25]),
            "Self_Employed": np.random.choice(["No", "Yes"], size=n_samples, p=[0.85, 0.15]),
            "ApplicantIncome": np.random.randint(2000, 15000, size=n_samples),
            "CoapplicantIncome": np.random.choice([0.0, 1500.0, 3000.0], size=n_samples),
            "LoanAmount": np.random.uniform(50.0, 300.0, size=n_samples),
            "Loan_Amount_Term": np.random.choice([180.0, 360.0], size=n_samples, p=[0.1, 0.9]),
            "Credit_History": np.random.choice([1.0, 0.0], size=n_samples, p=[0.8, 0.2]),
            "Property_Area": np.random.choice(["Urban", "Semiurban", "Rural"], size=n_samples),
            "Loan_Status": np.random.choice(["Y", "N"], size=n_samples, p=[0.7, 0.3]),
        })

    def test_load_and_split_data_integrity(self):
        """Verify load_and_split_data partitions dataset with stratification and no leakage."""
        X_dev, X_test, y_dev, y_test = load_and_split_data()

        # Total rows must sum to 614
        self.assertEqual(len(X_dev) + len(X_test), 614)
        self.assertEqual(len(X_dev), 491)
        self.assertEqual(len(X_test), 123)

        # Target must not be in feature sets
        self.assertNotIn("Loan_Status", X_dev.columns)
        self.assertNotIn("Loan_Status", X_test.columns)
        self.assertNotIn("Loan_ID", X_dev.columns)
        self.assertNotIn("Loan_ID", X_test.columns)

        # Stratification preserves class balance (~68.7% positive)
        dev_pos_ratio = (y_dev == 1).mean()
        test_pos_ratio = (y_test == 1).mean()
        self.assertAlmostEqual(dev_pos_ratio, 0.686, delta=0.02)
        self.assertAlmostEqual(test_pos_ratio, 0.691, delta=0.02)

    def test_reproducible_pipeline_training(self):
        """Verify fixed random seed produces identical model weights and predictions."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        pipe1 = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", RandomForestClassifier(n_estimators=30, max_depth=3, random_state=42)),
        ])
        pipe2 = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", RandomForestClassifier(n_estimators=30, max_depth=3, random_state=42)),
        ])

        pipe1.fit(X, y)
        pipe2.fit(X, y)

        preds1 = pipe1.predict(X)
        preds2 = pipe2.predict(X)
        np.testing.assert_array_equal(preds1, preds2)

        probs1 = pipe1.predict_proba(X)
        probs2 = pipe2.predict_proba(X)
        np.testing.assert_allclose(probs1, probs2, atol=1e-7)

    def test_prediction_shapes_and_probability_validity(self):
        """Verify prediction labels are binary {0, 1} and probabilities sum to 1.0 in [0, 1]."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", LogisticRegression(random_state=42)),
        ])
        pipe.fit(X, y)

        preds = pipe.predict(X)
        probs = pipe.predict_proba(X)

        self.assertEqual(len(preds), len(X))
        self.assertTrue(set(np.unique(preds)).issubset({0, 1}))

        self.assertEqual(probs.shape, (len(X), 2))
        self.assertTrue((probs >= 0.0).all() and (probs <= 1.0).all())
        np.testing.assert_allclose(probs.sum(axis=1), np.ones(len(X)), atol=1e-5)

    def test_model_artifact_save_and_load_roundtrip(self):
        """Verify saved joblib artifact loads and outputs identical predictions."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", RandomForestClassifier(n_estimators=20, max_depth=3, random_state=42)),
        ])
        pipe.fit(X, y)

        with tempfile.TemporaryDirectory() as tmp_dir:
            model_file = Path(tmp_dir) / "test_model.joblib"
            metadata_file = Path(tmp_dir) / "test_metadata.json"

            save_final_pipeline_and_metadata(
                pipeline=pipe,
                cv_summary=pd.DataFrame([{"model": "TestModel", "cv_accuracy_mean": 0.8}]),
                test_metrics={"accuracy": 0.85},
                best_params={"max_depth": 3},
                output_path=model_file,
                metadata_path=metadata_file,
            )

            self.assertTrue(model_file.exists())
            self.assertTrue(metadata_file.exists())

            loaded_pipe, metadata = load_model_and_metadata(model_file, metadata_file)
            self.assertEqual(metadata["model_version"], "1.0.0")

            loaded_preds = loaded_pipe.predict(X)
            loaded_probs = loaded_pipe.predict_proba(X)

            np.testing.assert_array_equal(pipe.predict(X), loaded_preds)
            np.testing.assert_allclose(pipe.predict_proba(X), loaded_probs, atol=1e-7)

    def test_single_applicant_inference_contract(self):
        """Verify predict_single_applicant maps frontend inputs and returns risk tier."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", RandomForestClassifier(n_estimators=30, max_depth=4, random_state=42)),
        ])
        pipe.fit(X, y)

        frontend_applicant = {
            "gender": "Male",
            "married": "Married",
            "dependents": "1",
            "education": "Graduate",
            "selfEmployed": "No",
            "income": "85,000",
            "coIncome": "25,000",
            "amount": "20",          # 20 Lakh
            "term": "360",
            "credit": "Good",
            "zone": "Semi-Urban",
        }

        res = predict_single_applicant(pipe, frontend_applicant)

        self.assertIn("prediction", res)
        self.assertIn(res["prediction"], ["Approved", "Not approved"])
        self.assertIn("approved", res)
        self.assertIsInstance(res["approved"], bool)
        self.assertIn("approval_probability", res)
        self.assertTrue(0.0 <= res["approval_probability"] <= 1.0)
        self.assertIn("risk_tier", res)
        self.assertIn(res["risk_tier"], ["Low", "Moderate", "High"])

    def test_cross_validation_evaluation_runner(self):
        """Verify evaluate_models_cross_validation computes metrics across all models."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        models = {
            "Baseline": DummyClassifier(strategy="most_frequent"),
            "LogReg": LogisticRegression(random_state=42),
        }

        res_df = evaluate_models_cross_validation(models, X, y, cv_splits=3)

        self.assertEqual(len(res_df), 2)
        self.assertIn("cv_accuracy_mean", res_df.columns)
        self.assertIn("cv_roc_auc_mean", res_df.columns)
        self.assertIn("cv_balanced_acc_mean", res_df.columns)

        # Baseline balanced accuracy on most frequent must be 0.50
        baseline_row = res_df[res_df["model"] == "Baseline"].iloc[0]
        self.assertEqual(baseline_row["cv_balanced_acc_mean"], 0.50)

    def test_decision_threshold_sweep(self):
        """Verify threshold sweep returns monotonic approval rate trend across thresholds."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", RandomForestClassifier(n_estimators=20, max_depth=3, random_state=42)),
        ])
        pipe.fit(X, y)

        thresh_df = analyze_decision_thresholds(pipe, X, y, cv_splits=3)

        self.assertGreaterEqual(len(thresh_df), 5)
        # Higher threshold must decrease or maintain approval rate
        app_rates = thresh_df["approval_rate"].values
        for i in range(len(app_rates) - 1):
            self.assertGreaterEqual(app_rates[i], app_rates[i + 1])

    def test_fairness_audit_subgroups(self):
        """Verify fairness audit extracts subgroup accuracy, approval rate, and TPR."""
        X, y = prepare_features_and_target(self.sample_df)
        y = y.astype(int)

        pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", LogisticRegression(random_state=42)),
        ])
        pipe.fit(X, y)

        fairness = perform_fairness_audit(pipe, X, y)

        self.assertIn("Gender", fairness)
        self.assertIn("Married", fairness)
        self.assertIn("Male", fairness["Gender"])
        self.assertIn("sample_size", fairness["Gender"]["Male"])
        self.assertIn("accuracy", fairness["Gender"]["Male"])
        self.assertIn("true_positive_rate", fairness["Gender"]["Male"])

    def test_class_ordering_and_positive_label_alignment(self):
        """Verify pipeline.classes_ has [0, 1] ordering where index 1 corresponds strictly to Approval."""
        pipeline, metadata = load_model_and_metadata()
        classes = list(pipeline.classes_)

        # Class labels must be integers [0, 1]
        self.assertEqual(classes, [0, 1])
        idx_approved = classes.index(1)
        idx_rejected = classes.index(0)
        self.assertEqual(idx_approved, 1)
        self.assertEqual(idx_rejected, 0)

        # Confirm mapping in metadata matches
        target_mapping = metadata.get("target_mapping", {})
        self.assertEqual(target_mapping.get("Approved"), 1)
        self.assertEqual(target_mapping.get("Rejected"), 0)

    def test_prediction_probabilities_calibration_and_bounds(self):
        """Verify prediction probabilities are strictly bounded in [0, 1], sum to 1.0, and show calibrated discrimination."""
        pipeline, _ = load_model_and_metadata()
        _, X_test, _, y_test = load_and_split_data()

        probs = pipeline.predict_proba(X_test)

        # Shape check: (123, 2)
        self.assertEqual(probs.shape, (len(X_test), 2))

        # Range bounds [0.0, 1.0]
        self.assertTrue((probs >= 0.0).all() and (probs <= 1.0).all())

        # Probabilities sum to 1.0 across rows
        np.testing.assert_allclose(probs.sum(axis=1), np.ones(len(X_test)), atol=1e-5)

        # Brier score calculation: must be strictly better than uninformative chance (0.25)
        from sklearn.metrics import brier_score_loss
        brier = brier_score_loss(y_test, probs[:, 1])
        self.assertLess(brier, 0.20)
        self.assertAlmostEqual(brier, 0.1393, places=3)

    def test_production_model_loading_and_metadata_contract(self):
        """Verify production model artifact and metadata schema fulfill backend API contracts."""
        pipeline, metadata = load_model_and_metadata()

        # Artifact integrity
        self.assertIsInstance(pipeline, Pipeline)
        self.assertIn("preprocessor", pipeline.named_steps)
        self.assertIn("classifier", pipeline.named_steps)

        # Preprocessor feature count check: 20 encoded features
        feature_names = pipeline.named_steps["preprocessor"].get_feature_names_out()
        self.assertEqual(len(feature_names), 20)

        # Metadata contract fields
        expected_meta_fields = [
            "model_name",
            "model_version",
            "framework",
            "primary_dataset",
            "target_column",
            "target_mapping",
            "feature_columns",
            "selected_hyperparameters",
            "held_out_test_metrics",
        ]
        for field in expected_meta_fields:
            self.assertIn(field, metadata, f"Metadata missing required key: {field}")

        # Feature columns list matches ALL_FEATURE_COLUMNS
        self.assertEqual(metadata["feature_columns"], ALL_FEATURE_COLUMNS)

    def test_held_out_test_metrics_exact_reproducibility(self):
        """Verify locked held-out test evaluation matches reported benchmark metrics exactly."""
        pipeline, _ = load_model_and_metadata()
        _, X_test, _, y_test = load_and_split_data()

        results = evaluate_pipeline_on_data(pipeline, X_test, y_test)

        self.assertAlmostEqual(results["accuracy"], 0.8537, places=4)
        self.assertAlmostEqual(results["balanced_accuracy"], 0.7704, places=4)
        self.assertAlmostEqual(results["roc_auc"], 0.8339, places=4)
        self.assertAlmostEqual(results["macro_f1"], 0.8016, places=4)
        self.assertAlmostEqual(results["brier_score"], 0.1393, places=4)

        # Exact confusion matrix: [[21, 17], [1, 84]]
        cm = results["confusion_matrix"]
        self.assertEqual(cm[0][0], 21)  # TN
        self.assertEqual(cm[0][1], 17)  # FP
        self.assertEqual(cm[1][0], 1)   # FN
        self.assertEqual(cm[1][1], 84)  # TP


if __name__ == "__main__":
    unittest.main()

