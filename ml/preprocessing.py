#!/usr/bin/env python3
"""
LoanGuard — Phase 3: ML Preprocessing & Data Validation Pipeline
================================================================
Provides a production-grade, leakage-safe scikit-learn preprocessing pipeline
and data validation utilities for the LoanGuard loan approval prediction system.

Design Principles:
  1. Strict Feature/Target Separation: Excludes `Loan_ID` and separates `Loan_Status`.
  2. Leakage-Safe Imputation & Scaling: Pipeline is returned unfitted; fits strictly on
     training folds and transforms test/inference folds.
  3. Robust Encoding: OneHotEncoder with `handle_unknown='ignore'` prevents runtime crashes
     on novel or missing categories.
  4. Contract Alignment: Maps frontend form payloads (Lakhs -> Thousands, Semi-Urban normalization)
     directly into the pipeline's expected schema.
  5. Zero Predictive Classifier Code: In compliance with Phase 3 scope boundaries, no classifier
     is trained or evaluated here.
"""

from typing import Any, Dict, List, Optional, Tuple, Union
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Canonical feature schema for LoanGuard loan approval model
IDENTIFIER_COLUMNS: List[str] = ["Loan_ID"]
TARGET_COLUMN: str = "Loan_Status"

NUMERICAL_FEATURES: List[str] = [
    "ApplicantIncome",
    "CoapplicantIncome",
    "LoanAmount",
    "Loan_Amount_Term",
]

CATEGORICAL_FEATURES: List[str] = [
    "Gender",
    "Married",
    "Dependents",
    "Education",
    "Self_Employed",
    "Property_Area",
]

BINARY_INDICATOR_FEATURES: List[str] = [
    "Credit_History",
]

ALL_FEATURE_COLUMNS: List[str] = (
    NUMERICAL_FEATURES + CATEGORICAL_FEATURES + BINARY_INDICATOR_FEATURES
)

# Valid categorical domains observed in historical primary dataset
VALID_CATEGORIES: Dict[str, List[Any]] = {
    "Gender": ["Male", "Female"],
    "Married": ["Yes", "No"],
    "Dependents": ["0", "1", "2", "3+"],
    "Education": ["Graduate", "Not Graduate"],
    "Self_Employed": ["Yes", "No"],
    "Property_Area": ["Urban", "Semiurban", "Rural"],
    "Credit_History": [0.0, 1.0],
}


def prepare_features_and_target(
    df: pd.DataFrame,
    target_col: str = TARGET_COLUMN,
    id_cols: Optional[List[str]] = None,
) -> Tuple[pd.DataFrame, Optional[pd.Series]]:
    """
    Safely separates the feature matrix (X) and target vector (y).

    Guarantees:
      - Drops identifier columns (`Loan_ID`) to prevent identifier leakage.
      - Extracts and binarizes target column: 'Y' -> 1, 'N' -> 0.
      - Excludes target column from the feature matrix X.
      - Returns (X, None) if target column is absent (e.g. test set or inference).
    """
    if id_cols is None:
        id_cols = IDENTIFIER_COLUMNS

    df_copy = df.copy()

    # Drop identifier columns if present
    for id_col in id_cols:
        if id_col in df_copy.columns:
            df_copy = df_copy.drop(columns=[id_col])

    # Extract target if present
    y: Optional[pd.Series] = None
    if target_col in df_copy.columns:
        target_series = df_copy[target_col].dropna()
        # Standardize target binarization
        if set(target_series.unique()).issubset({"Y", "N"}):
            y = df_copy[target_col].map({"Y": 1, "N": 0}).astype("Int64")
        elif set(target_series.unique()).issubset({1, 0, 1.0, 0.0}):
            y = df_copy[target_col].astype("Int64")
        else:
            y = df_copy[target_col]

        X = df_copy.drop(columns=[target_col])
    else:
        X = df_copy

    return X, y


def validate_input_dataframe(
    df: pd.DataFrame,
    is_training: bool = False,
    target_col: str = TARGET_COLUMN,
) -> Dict[str, Any]:
    """
    Validates input dataset structure, data types, and value boundaries.

    Checks:
      - Presence of required feature columns.
      - Presence and non-null status of target column if is_training=True.
      - Duplicate rows and duplicate identifier values.
      - Non-negative financial metrics (Income >= 0, CoapplicantIncome >= 0, LoanAmount > 0).
      - Category integrity and out-of-domain categorical values.
    """
    issues: List[str] = []
    warnings: List[str] = []

    # 1. Column presence check
    missing_features = [col for col in ALL_FEATURE_COLUMNS if col not in df.columns]
    if missing_features:
        issues.append(f"Missing required feature columns: {missing_features}")

    # 2. Target validation if training
    if is_training:
        if target_col not in df.columns:
            issues.append(f"Training mode requires target column '{target_col}'.")
        else:
            null_targets = df[target_col].isnull().sum()
            if null_targets > 0:
                issues.append(f"Target column contains {null_targets} null values.")
            valid_targets = {"Y", "N", 1, 0, 1.0, 0.0}
            unrecognized = set(df[target_col].dropna().unique()) - valid_targets
            if unrecognized:
                issues.append(f"Unrecognized target values: {unrecognized}")

    # 3. Duplicate checks
    if "Loan_ID" in df.columns:
        dup_ids = df["Loan_ID"].duplicated().sum()
        if dup_ids > 0:
            warnings.append(f"Detected {dup_ids} duplicate Loan_ID entries.")

    full_dups = df.duplicated().sum()
    if full_dups > 0:
        warnings.append(f"Detected {full_dups} completely duplicate rows.")

    # 4. Numeric boundary checks
    for num_col in ["ApplicantIncome", "CoapplicantIncome"]:
        if num_col in df.columns:
            neg_count = (pd.to_numeric(df[num_col], errors="coerce") < 0).sum()
            if neg_count > 0:
                issues.append(f"Column '{num_col}' contains {neg_count} negative values.")

    if "LoanAmount" in df.columns:
        invalid_loan = (pd.to_numeric(df["LoanAmount"], errors="coerce") <= 0).sum()
        if invalid_loan > 0:
            issues.append(f"Column 'LoanAmount' contains {invalid_loan} non-positive values.")

    if "Loan_Amount_Term" in df.columns:
        invalid_term = (pd.to_numeric(df["Loan_Amount_Term"], errors="coerce") <= 0).sum()
        if invalid_term > 0:
            issues.append(f"Column 'Loan_Amount_Term' contains {invalid_term} non-positive values.")

    # 5. Categorical domain checks
    for cat_col, valid_vals in VALID_CATEGORIES.items():
        if cat_col in df.columns:
            series = df[cat_col].dropna()
            # Normalize strings for comparison
            if cat_col == "Credit_History":
                series_vals = set(pd.to_numeric(series, errors="coerce").unique())
            else:
                series_vals = set(series.astype(str).str.strip().unique())

            expected_vals = set(str(v) if not isinstance(v, float) else v for v in valid_vals)
            unexpected = series_vals - expected_vals
            if unexpected:
                warnings.append(
                    f"Column '{cat_col}' has unexpected categories: {unexpected}"
                )

    status = "invalid" if issues else ("warning" if warnings else "valid")
    return {
        "status": status,
        "is_valid": len(issues) == 0,
        "issues": issues,
        "warnings": warnings,
        "total_records": len(df),
    }


def create_preprocessing_pipeline(
    scale_numeric: bool = True,
    numerical_features: Optional[List[str]] = None,
    categorical_features: Optional[List[str]] = None,
    binary_features: Optional[List[str]] = None,
) -> ColumnTransformer:
    """
    Constructs an unfitted scikit-learn ColumnTransformer for loan applicant preprocessing.

    Architecture:
      - Numerical:
          * SimpleImputer(strategy='median'): Robust against strong positive skewness.
          * StandardScaler(): Zero-mean, unit-variance normalization (optional).
      - Categorical:
          * SimpleImputer(strategy='most_frequent'): Mode imputation.
          * OneHotEncoder(handle_unknown='ignore', sparse_output=False): Leakage-safe,
            generates dense arrays, safely zeroes out novel categories during inference.
      - Binary Indicator (Credit_History):
          * SimpleImputer(strategy='most_frequent'): Preserves binary 0.0/1.0 nature.

    Returns:
      An unfitted `ColumnTransformer` ready to be fitted strictly on training data.
    """
    if numerical_features is None:
        numerical_features = NUMERICAL_FEATURES
    if categorical_features is None:
        categorical_features = CATEGORICAL_FEATURES
    if binary_features is None:
        binary_features = BINARY_INDICATOR_FEATURES

    # Numerical Transformer Pipeline
    num_steps: List[Tuple[str, Any]] = [
        ("imputer", SimpleImputer(strategy="median")),
    ]
    if scale_numeric:
        num_steps.append(("scaler", StandardScaler()))
    numerical_pipeline = Pipeline(steps=num_steps)

    # Categorical Transformer Pipeline
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    # Binary Indicator Pipeline (Credit_History)
    binary_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
        ]
    )

    # Full Composition
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numerical_pipeline, numerical_features),
            ("cat", categorical_pipeline, categorical_features),
            ("bin", binary_pipeline, binary_features),
        ],
        remainder="drop",  # Drop any unexpected or extra columns safely
        verbose_feature_names_out=False,
    )

    return preprocessor


def map_frontend_to_model_input(form_data: Dict[str, Any]) -> pd.DataFrame:
    """
    Transforms a raw frontend form payload into a model-compatible single-row DataFrame.

    Contract Transformations:
      1. `amount` (Frontend unit: Lakhs) -> `LoanAmount` (Dataset unit: Thousands).
         Formula: LoanAmount = amount_in_lakh * 100  (e.g., 25 lakh * 100 = 2500 thousand).
      2. `income` -> `ApplicantIncome` (Monthly INR numeric).
      3. `coIncome` -> `CoapplicantIncome` (Monthly INR numeric, defaults to 0.0 if empty).
      4. `term` -> `Loan_Amount_Term` (Tenure in months: 60, 120, 180, 240, 360).
      5. `credit`:
         - 'Good' -> 1.0 (Bureau guidelines met)
         - 'Poor' -> 0.0 (Prior delinquencies)
         - 'Unknown' -> np.nan (Missing bureau record; will be imputed)
      6. `zone`:
         - 'Semi-Urban' -> 'Semiurban' (Normalizes frontend hyphen to dataset standard)
         - 'Urban' -> 'Urban'
         - 'Rural' -> 'Rural'
      7. `gender`:
         - 'Male' -> 'Male'
         - 'Female' -> 'Female'
         - 'Prefer not to say' -> np.nan (Treated safely as missing category)
      8. `married`:
         - 'Married' -> 'Yes'
         - 'Single' -> 'No'
      9. `education`:
         - 'Graduate' -> 'Graduate'
         - 'Not graduate' -> 'Not Graduate'
      10. `selfEmployed`:
         - 'Yes' -> 'Yes'
         - 'No' -> 'No'
      11. `dependents`:
         - Direct passthrough: '0', '1', '2', '3+'
    """
    # 1. Parse and scale financial numbers
    def _parse_num(val: Any, default: float = 0.0) -> float:
        if val is None or val == "":
            return default
        try:
            return float(str(val).replace(",", "").replace("₹", "").strip())
        except (ValueError, TypeError):
            return default

    applicant_income = _parse_num(form_data.get("income"), default=0.0)
    coapplicant_income = _parse_num(form_data.get("coIncome"), default=0.0)
    loan_amount_lakh = _parse_num(form_data.get("amount"), default=0.0)
    # Unit conversion: 1 Lakh = 100 Thousands
    loan_amount_thousands = loan_amount_lakh * 100.0 if loan_amount_lakh > 0 else np.nan

    term_val = _parse_num(form_data.get("term"), default=360.0)
    term = term_val if term_val > 0 else 360.0

    # 2. Map Credit History
    raw_credit = str(form_data.get("credit", "")).strip().title()
    if raw_credit == "Good":
        credit_history = 1.0
    elif raw_credit == "Poor":
        credit_history = 0.0
    else:  # 'Unknown' or unselected
        credit_history = np.nan

    # 3. Map Property Area (hyphen normalization)
    raw_zone = str(form_data.get("zone", "")).strip()
    if raw_zone.lower() in ["semi-urban", "semiurban"]:
        property_area = "Semiurban"
    elif raw_zone.lower() == "urban":
        property_area = "Urban"
    elif raw_zone.lower() == "rural":
        property_area = "Rural"
    else:
        property_area = raw_zone

    # 4. Map Demographics
    raw_gender = str(form_data.get("gender", "")).strip()
    if raw_gender.lower() == "male":
        gender = "Male"
    elif raw_gender.lower() == "female":
        gender = "Female"
    else:
        gender = np.nan  # 'Prefer not to say' -> NaN

    raw_married = str(form_data.get("married", "")).strip().lower()
    if raw_married in ["married", "yes"]:
        married = "Yes"
    elif raw_married in ["single", "no"]:
        married = "No"
    else:
        married = np.nan

    raw_education = str(form_data.get("education", "")).strip().lower()
    if raw_education in ["graduate"]:
        education = "Graduate"
    elif raw_education in ["not graduate", "notgraduate"]:
        education = "Not Graduate"
    else:
        education = np.nan

    raw_self_emp = str(form_data.get("selfemployed", form_data.get("selfEmployed", ""))).strip().lower()
    if raw_self_emp in ["yes", "true", "1"]:
        self_employed = "Yes"
    elif raw_self_emp in ["no", "false", "0"]:
        self_employed = "No"
    else:
        self_employed = np.nan

    raw_dependents = str(form_data.get("dependents", "")).strip()
    if raw_dependents in ["0", "1", "2", "3+"]:
        dependents = raw_dependents
    else:
        dependents = np.nan

    row = {
        "ApplicantIncome": applicant_income,
        "CoapplicantIncome": coapplicant_income,
        "LoanAmount": loan_amount_thousands,
        "Loan_Amount_Term": term,
        "Gender": gender,
        "Married": married,
        "Dependents": dependents,
        "Education": education,
        "Self_Employed": self_employed,
        "Property_Area": property_area,
        "Credit_History": credit_history,
    }

    return pd.DataFrame([row])
