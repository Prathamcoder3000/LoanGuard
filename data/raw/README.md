# Raw Data Directory (`data/raw/`)

This directory is designated for original, immutable dataset files acquired for model training.

## Expected Dataset
- **File Name:** `loan_data.csv` (or Kaggle `train.csv`)
- **Source:** Kaggle Loan Prediction Problem (`train_u6lujuX_CVtuZ9i.csv`)
- **Target Feature:** `Loan_Status` (`Y` / `N`)
- **Key Features:**
  - `Loan_ID`
  - `Gender` (`Male` / `Female`)
  - `Married` (`Yes` / `No`)
  - `Dependents` (`0`, `1`, `2`, `3+`)
  - `Education` (`Graduate` / `Not Graduate`)
  - `Self_Employed` (`Yes` / `No`)
  - `ApplicantIncome` (Numeric)
  - `CoapplicantIncome` (Numeric)
  - `LoanAmount` (Numeric, in thousands)
  - `Loan_Amount_Term` (Numeric, in months)
  - `Credit_History` (`1.0` / `0.0`)
  - `Property_Area` (`Urban` / `Semiurban` / `Rural`)

> **Note:** Raw data files should remain untouched. All transformations and cleanings will be performed programmatically via reproducible scripts in `ml/` and saved to `data/processed/`.
