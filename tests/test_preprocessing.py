#!/usr/bin/env python3
"""
Unit tests for LoanGuard Preprocessing Pipeline & Validation (Phase 3).
========================================================================
Uses Python standard library `unittest` with isolated synthetic fixtures.
Validates:
  - Feature and target separation (X and y)
  - Exclusion of identifier column (Loan_ID)
  - Imputation of missing numerical and categorical values
  - One-hot encoding of categorical features
  - Graceful handling of unseen categories
  - Output dimensionality and dtype consistency
  - Leakage-safe behavior (train fit, test transform)
  - Frontend contract payload conversion (unit scaling and normalization)
  - Data validation rules and boundary checking
"""

import sys
import unittest
from pathlib import Path
import numpy as np
import pandas as pd

# Add project root and ml/ directory to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "ml"))

from preprocessing import (
    ALL_FEATURE_COLUMNS,
    BINARY_INDICATOR_FEATURES,
    CATEGORICAL_FEATURES,
    NUMERICAL_FEATURES,
    TARGET_COLUMN,
    create_preprocessing_pipeline,
    map_frontend_to_model_input,
    prepare_features_and_target,
    validate_input_dataframe,
)


class TestPreprocessingPipeline(unittest.TestCase):

    def setUp(self):
        """Create representative synthetic fixtures with nulls and varied values."""
        self.sample_train_data = pd.DataFrame({
            "Loan_ID": ["LP001", "LP002", "LP003", "LP004", "LP005"],
            "Gender": ["Male", "Female", "Male", np.nan, "Female"],
            "Married": ["No", "Yes", "Yes", "Yes", "No"],
            "Dependents": ["0", "1", "2", "3+", np.nan],
            "Education": ["Graduate", "Graduate", "Not Graduate", "Graduate", "Not Graduate"],
            "Self_Employed": ["No", "Yes", "No", "No", np.nan],
            "ApplicantIncome": [5000, 3000, 8000, 4500, 2500],
            "CoapplicantIncome": [0.0, 1500.0, 2500.0, 0.0, 1200.0],
            "LoanAmount": [100.0, 150.0, np.nan, 200.0, 80.0],
            "Loan_Amount_Term": [360.0, 360.0, 180.0, np.nan, 360.0],
            "Credit_History": [1.0, 0.0, 1.0, 1.0, np.nan],
            "Property_Area": ["Urban", "Rural", "Semiurban", "Urban", "Rural"],
            "Loan_Status": ["Y", "N", "Y", "Y", "N"],
        })

    def test_prepare_features_and_target_separation(self):
        """Verify target and identifier columns are excluded from feature matrix X."""
        X, y = prepare_features_and_target(self.sample_train_data)

        # 1. Identifier must be dropped
        self.assertNotIn("Loan_ID", X.columns)

        # 2. Target must be dropped from X
        self.assertNotIn("Loan_Status", X.columns)

        # 3. Target y must be extracted and binarized (Y -> 1, N -> 0)
        self.assertIsNotNone(y)
        self.assertEqual(len(y), 5)
        self.assertListEqual(list(y), [1, 0, 1, 1, 0])

        # 4. Feature matrix must contain expected features
        self.assertEqual(len(X.columns), len(ALL_FEATURE_COLUMNS))
        for col in ALL_FEATURE_COLUMNS:
            self.assertIn(col, X.columns)

    def test_prepare_features_without_target(self):
        """Verify inference/test data without target returns (X, None)."""
        df_unlabeled = self.sample_train_data.drop(columns=["Loan_Status"])
        X, y = prepare_features_and_target(df_unlabeled)

        self.assertIsNone(y)
        self.assertNotIn("Loan_ID", X.columns)
        self.assertEqual(len(X), 5)

    def test_pipeline_instantiation_is_unfitted(self):
        """Verify that create_preprocessing_pipeline returns an unfitted transformer."""
        preprocessor = create_preprocessing_pipeline()
        # scikit-learn transformers are unfitted if they don't have trailing underscores on attributes
        self.assertFalse(hasattr(preprocessor, "transformers_"))

    def test_pipeline_handles_missing_values(self):
        """Verify pipeline imputes missing numerical and categorical values without raising errors."""
        X, _ = prepare_features_and_target(self.sample_train_data)
        preprocessor = create_preprocessing_pipeline(scale_numeric=True)

        # Fit and transform
        X_trans = preprocessor.fit_transform(X)

        # Result must not contain any NaN or inf
        self.assertFalse(np.isnan(X_trans).any())
        self.assertFalse(np.isinf(X_trans).any())
        self.assertEqual(X_trans.shape[0], len(X))

    def test_pipeline_handles_unseen_categories(self):
        """Verify OneHotEncoder handle_unknown='ignore' does not crash on unseen categories."""
        X_train, _ = prepare_features_and_target(self.sample_train_data)
        preprocessor = create_preprocessing_pipeline(scale_numeric=True)
        preprocessor.fit(X_train)

        # Create test instance with unseen category values
        unseen_test = pd.DataFrame([{
            "ApplicantIncome": 4000,
            "CoapplicantIncome": 1000.0,
            "LoanAmount": 120.0,
            "Loan_Amount_Term": 360.0,
            "Gender": "Non-Binary",       # Unseen
            "Married": "Divorced",        # Unseen
            "Dependents": "5+",           # Unseen
            "Education": "Doctorate",     # Unseen
            "Self_Employed": "Contract",  # Unseen
            "Property_Area": "Suburban",  # Unseen
            "Credit_History": 1.0,
        }])

        # Transforming must succeed and produce identical number of output columns
        transformed = preprocessor.transform(unseen_test)
        self.assertEqual(transformed.shape[0], 1)
        self.assertEqual(transformed.shape[1], preprocessor.transform(X_train).shape[1])
        self.assertFalse(np.isnan(transformed).any())

    def test_leakage_safe_transformation(self):
        """
        Verify that preprocessing fits strictly on training data
        and uses training statistics on test data (no data leakage).
        """
        train_df = pd.DataFrame({
            "Loan_ID": ["LP1", "LP2", "LP3"],
            "Gender": ["Male", "Male", "Female"],
            "Married": ["Yes", "Yes", "No"],
            "Dependents": ["0", "1", "0"],
            "Education": ["Graduate", "Graduate", "Not Graduate"],
            "Self_Employed": ["No", "No", "Yes"],
            "ApplicantIncome": [1000.0, 2000.0, 3000.0],  # Median = 2000
            "CoapplicantIncome": [0.0, 0.0, 0.0],
            "LoanAmount": [100.0, np.nan, 200.0],        # Median = 150
            "Loan_Amount_Term": [360.0, 360.0, 360.0],
            "Credit_History": [1.0, 1.0, 0.0],
            "Property_Area": ["Urban", "Urban", "Rural"],
            "Loan_Status": ["Y", "Y", "N"]
        })

        test_df = pd.DataFrame({
            "Loan_ID": ["LP4"],
            "Gender": ["Male"],
            "Married": ["Yes"],
            "Dependents": ["0"],
            "Education": ["Graduate"],
            "Self_Employed": ["No"],
            "ApplicantIncome": [10000.0],
            "CoapplicantIncome": [0.0],
            "LoanAmount": [np.nan],  # Must be imputed with train median (150), NOT test value
            "Loan_Amount_Term": [360.0],
            "Credit_History": [1.0],
            "Property_Area": ["Urban"],
            "Loan_Status": ["Y"]
        })

        X_train, _ = prepare_features_and_target(train_df)
        X_test, _ = prepare_features_and_target(test_df)

        # Create unscaled pipeline to directly inspect imputed numeric values
        pipeline = create_preprocessing_pipeline(scale_numeric=False)
        pipeline.fit(X_train)

        # Inspect the numeric imputer's learned statistics
        num_imputer = pipeline.named_transformers_["num"].named_steps["imputer"]
        # Learned median for LoanAmount (index 2) must be 150.0
        self.assertEqual(num_imputer.statistics_[2], 150.0)

        # Transform test set and verify test LoanAmount was imputed with 150.0
        transformed_test = pipeline.transform(X_test)
        # Column 2 in transformed_test corresponds to LoanAmount
        self.assertEqual(transformed_test[0, 2], 150.0)

    def test_frontend_payload_mapping_contract(self):
        """Verify frontend form payload maps cleanly to dataset schema and correct units."""
        frontend_input = {
            "gender": "Male",
            "married": "Married",
            "dependents": "2",
            "education": "Graduate",
            "selfEmployed": "No",
            "income": "65,000",
            "coIncome": "25,000",
            "amount": "30",          # 30 Lakhs
            "term": "360",
            "credit": "Good",
            "zone": "Semi-Urban",     # Hyphenated frontend value
        }

        mapped_df = map_frontend_to_model_input(frontend_input)

        # 1. Unit conversion: 30 Lakh * 100 = 3000 Thousands
        self.assertEqual(mapped_df.at[0, "LoanAmount"], 3000.0)

        # 2. Income parsing (stripping commas and whitespace)
        self.assertEqual(mapped_df.at[0, "ApplicantIncome"], 65000.0)
        self.assertEqual(mapped_df.at[0, "CoapplicantIncome"], 25000.0)

        # 3. Credit history mapping ('Good' -> 1.0)
        self.assertEqual(mapped_df.at[0, "Credit_History"], 1.0)

        # 4. Property Area normalization ('Semi-Urban' -> 'Semiurban')
        self.assertEqual(mapped_df.at[0, "Property_Area"], "Semiurban")

        # 5. Marital status ('Married' -> 'Yes')
        self.assertEqual(mapped_df.at[0, "Married"], "Yes")

        # 6. Education ('Graduate' -> 'Graduate')
        self.assertEqual(mapped_df.at[0, "Education"], "Graduate")

    def test_frontend_payload_optional_and_unknown_fields(self):
        """Verify 'Prefer not to say' and 'Unknown' credit map safely to NaN for imputation."""
        frontend_input = {
            "gender": "Prefer not to say",
            "married": "Single",
            "dependents": "0",
            "education": "Not graduate",
            "selfEmployed": "Yes",
            "income": "40000",
            "coIncome": "",          # Empty optional field
            "amount": "15",
            "term": "240",
            "credit": "Unknown",      # Unknown credit bureau
            "zone": "Rural",
        }

        mapped_df = map_frontend_to_model_input(frontend_input)
        self.assertTrue(pd.isna(mapped_df.at[0, "Gender"]))
        self.assertTrue(pd.isna(mapped_df.at[0, "Credit_History"]))
        self.assertEqual(mapped_df.at[0, "CoapplicantIncome"], 0.0)
        self.assertEqual(mapped_df.at[0, "Married"], "No")
        self.assertEqual(mapped_df.at[0, "Education"], "Not Graduate")

    def test_data_validation_valid_input(self):
        """Verify data validator approves valid dataframes."""
        res = validate_input_dataframe(self.sample_train_data, is_training=True)
        self.assertTrue(res["is_valid"])
        self.assertEqual(len(res["issues"]), 0)

    def test_data_validation_catches_negative_financials(self):
        """Verify data validator detects negative income and loan amounts."""
        invalid_data = self.sample_train_data.copy()
        invalid_data.at[0, "ApplicantIncome"] = -5000
        invalid_data.at[1, "LoanAmount"] = 0

        res = validate_input_dataframe(invalid_data, is_training=True)
        self.assertFalse(res["is_valid"])
        self.assertTrue(any("negative values" in issue for issue in res["issues"]))
        self.assertTrue(any("non-positive values" in issue for issue in res["issues"]))

    def test_data_validation_catches_missing_columns(self):
        """Verify data validator flags missing feature columns."""
        incomplete_df = self.sample_train_data.drop(columns=["Property_Area", "Credit_History"])
        res = validate_input_dataframe(incomplete_df, is_training=False)
        self.assertFalse(res["is_valid"])
        self.assertTrue(any("Property_Area" in issue for issue in res["issues"]))


if __name__ == "__main__":
    unittest.main()
