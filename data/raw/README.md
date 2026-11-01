# Raw Data Directory (`data/raw/`)

This directory is strictly designated for original, immutable dataset files acquired for production training and formal evaluation.

## Active Production Datasets

### 1. `train_u6lujuX_CVtuZ9i.csv` (Primary Production Training Dataset)
- **Status:** **ACTIVE & REQUIRED (Canonical Labeled Dataset)**
- **Size:** 38,013 bytes (614 rows, 13 columns)
- **Target Feature:** `Loan_Status` (`Y`: 422 [68.7%], `N`: 192 [31.3%])
- **Source:** Kaggle Loan Prediction Problem
- **Description:** Ground-truth training dataset used for production model training (`ml/train.py`), model evaluation (`ml/evaluate.py`), exploratory data analysis (`ml/eda.py`), and test assertions. Partitioned using a locked 80/20 stratified split (`random_state=42`) into 491 development rows and 123 held-out test rows.
- **Key Features:**
  - `Loan_ID` (Identifier: LP001002 - LP002990)
  - `Gender` (`Male` / `Female`)
  - `Married` (`Yes` / `No`)
  - `Dependents` (`0`, `1`, `2`, `3+`)
  - `Education` (`Graduate` / `Not Graduate`)
  - `Self_Employed` (`Yes` / `No`)
  - `ApplicantIncome` (Numeric, monthly income in ₹)
  - `CoapplicantIncome` (Numeric, monthly co-income in ₹)
  - `LoanAmount` (Numeric, requested loan principal in Thousands of ₹)
  - `Loan_Amount_Term` (Numeric, tenure in months)
  - `Credit_History` (`1.0` [clean] / `0.0` [delinquent/untested])
  - `Property_Area` (`Urban` / `Semiurban` / `Rural`)
  - `Loan_Status` (`Y` / `N`)

### 2. `test_Y3wMUE5_7gLdaTN.csv` (Official Competition Test Set)
- **Status:** **REQUIRED (Official Unlabeled Test)**
- **Size:** 21,957 bytes (367 rows, 12 columns)
- **Description:** Official held-out test set matching `train_u6lujuX_CVtuZ9i.csv`. Does not contain `Loan_Status`. Used exclusively for batch unlabelled inference evaluation (`ml/evaluate.py`). It is strictly never labeled or mixed into training data.

---

## Directory Organization & Dataset Hygiene

- **`data/raw/`**: Retains strictly the two canonical production files:
  1. `train_u6lujuX_CVtuZ9i.csv`
  2. `test_Y3wMUE5_7gLdaTN.csv`
- **`data/archive/`**: Contains immutable historical audit fixtures:
  1. `Loan Eligibility Prediction.csv` (Audited duplicate derivative; contributes 0 independent records; excluded from training)
  2. `Loan Approval Dataset Cleaned.csv` (Historical 558-row pre-filtered subset)
  3. `Loan Approval Dataset.csv` (Historical 983-row concatenated file with 367 null target rows)
  4. `loan_prediction.csv` (Historical 100% duplicate of `train_u6lujuX_CVtuZ9i.csv`)
- **`data/backup/`**: Separate quarantine/backup directory housing incompatible, synthetic, and out-of-scope non-production datasets:
  - `credit_risk_50M.parquet` (1.14 GB synthetic fintech dataset)
  - `Full_Dataset_50000.csv` (Synthetic dataset with incompatible ₹ currency units)
  - `loan_approval_dataset_clean.xlsx` (CIBIL/asset-based dataset)
  - `train.csv` & `test.csv` (Kaggle credit default datasets with default 0/1 target)
  - `loan_data.csv` (LendingClub default dataset with `not.fully.paid` target)
- **`data/processed/`**: Designated for processed output artifacts generated programmatically.
