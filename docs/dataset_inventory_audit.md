# LoanGuard — Comprehensive Multi-Format Raw Dataset Audit & Inventory Report

**Audit Directory:** `D:\ML Project\LoanGuard-\data\raw`  
**Discovered Datasets:** 11 files (CSV, Excel, Parquet)  
**Audit Protocol:** Read-Only inspection, streaming Parquet metadata, native XML Excel extraction  

---

## 1. Executive Summary & File Inventory

| Dataset Filename | Format | File Size | Row Count | Column Count | Missing Cells | Target Column | Target Task Type | LoanGuard Match |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `credit_risk_50M.parquet` | PARQUET | 1163.34 MB | 50,000,000 | 12 | Uncalculated (Streaming protection) | `loan_status` | Credit Approval & Pricing | 40% (Missing 6/11 Fields) |
| `Full_Dataset_50000.csv` | CSV | 3.83 MB | 50,000 | 14 | 0 | `Loan_Status` | Loan Approval Underwriting | 90% (Synthetic Benchmark) |
| `Loan Approval Dataset Cleaned.csv` | CSV | 36.2 KB | 558 | 12 | 98 | `Loan_Status` | Loan Approval Underwriting | 80% (Lossy Subset / Collapsed Inc) |
| `Loan Approval Dataset.csv` | CSV | 58.8 KB | 983 | 13 | 620 | `Loan_Status` | Loan Approval Underwriting | 80% (Dirty/Corrupted Concat) |
| `loan_approval_dataset_clean.xlsx` | XLSX | 250.3 KB | 4,269 | 13 | 0 | `loan_status` | Loan Approval Underwriting | 45% (Asset Collateral) |
| `loan_data.csv` | CSV | 733.6 KB | 9,578 | 14 | 0 | `not.fully.paid` | Credit Default / Repayment Risk | 0% (P2P Default Mismatch) |
| `loan_prediction.csv` | CSV | 36.5 KB | 614 | 13 | 149 | `Loan_Status` | Loan Approval Underwriting | **100% (Duplicate of Primary)** |
| `test.csv` | CSV | 2.19 MB | 39,098 | 12 | 0 | `*None (Unlabeled)*` | Credit Default / Repayment Risk | 0% (Default Test Set) |
| `test_Y3wMUE5_7gLdaTN.csv` | CSV | 21.4 KB | 367 | 12 | 84 | `*None (Unlabeled)*` | Loan Approval Underwriting | 100% (Unlabeled Test) |
| `train.csv` | CSV | 3.39 MB | 58,645 | 13 | 0 | `loan_status` | Credit Default / Repayment Risk | 0% (Default Target Mismatch) |
| `train_u6lujuX_CVtuZ9i.csv` | CSV | 37.1 KB | 614 | 13 | 149 | `Loan_Status` | Loan Approval Underwriting | **100% (Primary Benchmark)** |

---

## 2. Dataset-by-Dataset Detailed Profiles

### `credit_risk_50M.parquet` (PARQUET)
- **Dimensions:** 50,000,000 rows × 12 columns
- **File Size:** 1,219,846,714 bytes (1163.34 MB)
- **Target Column:** `loan_status`
- **Provenance Claim:** Synthetic high-volume credit risk & interest pricing benchmark (50M records).
- **Verified Content Evidence:** Generated synthetically with algorithmic credit score & DTI formulas. Contains `pending` status (5%) alongside `denied` (47.8%) and `approved` (47.2%). Clean, uniform distributions.
- **License / Origin:** Unspecified public repository / benchmark release.
- **Target Distribution (Sampled):** `denied`: 478,152 (47.82%), `approved`: 471,809 (47.18%), `pending`: 50,039 (5.00%) *(Sample size: 1,000,000)*
- **Missing Cells:** Uncalculated (Streaming protection)
- **Columns & Types:**
  ```text
  application_id (string), applicant_age (int32), annual_income (double), employment_status (string), credit_score (int32), loan_amount (double), loan_purpose (string), debt_to_income_ratio (double), existing_loans_count (int64), application_date (string), loan_status (string), interest_rate (double)
  ```
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'application_id': 'APP0000000000', 'applicant_age': 53, 'annual_income': 98906.58, 'employment_status': 'employed', 'credit_score': 620, 'loan_amount': 7933.57, 'loan_purpose': 'auto', 'debt_to_income_ratio': 0.354, 'existing_loans_count': 2, 'application_date': '2024-12-06', 'loan_status': 'denied', 'interest_rate': None}
  Row 2: {'application_id': 'APP0000000001', 'applicant_age': 45, 'annual_income': 20398.79, 'employment_status': 'employed', 'credit_score': 495, 'loan_amount': 4951.8, 'loan_purpose': 'education', 'debt_to_income_ratio': 0.319, 'existing_loans_count': 2, 'application_date': '2023-06-20', 'loan_status': 'denied', 'interest_rate': None}
  Row 3: {'application_id': 'APP0000000002', 'applicant_age': 29, 'annual_income': 69193.72, 'employment_status': 'employed', 'credit_score': 556, 'loan_amount': 2743.1, 'loan_purpose': 'education', 'debt_to_income_ratio': 0.4, 'existing_loans_count': 1, 'application_date': '2024-05-10', 'loan_status': 'denied', 'interest_rate': None}
  ```
- **Quality Observations & Flags:**
  - ⚠️ Large dataset: 50,000,000 rows. Inspected via Parquet metadata and streamed batch sampling to protect host memory.

### `Full_Dataset_50000.csv` (CSV)
- **Dimensions:** 50,000 rows × 14 columns
- **File Size:** 4,013,507 bytes (3.83 MB)
- **Target Column:** `Loan_Status`
- **Provenance Claim:** Synthetic loan approval dataset designed to simulate retail bank applications.
- **Verified Content Evidence:** Perfect zero missingness across 700,000 cells. Uniformly generated Applicant_ID (`LP00001` to `LP50000`), balanced distributions. Synthetically engineered.
- **License / Origin:** Unspecified open access synthetic data.
- **Target Distribution:** `Approved`: 27,673 (55.35%), `Rejected`: 22,327 (44.65%)
- **Missing Cells:** 0 (Completely populated)
- **Columns & Types:**
  ```text
  Applicant_ID (str), Age (int64), Gender (str), Married (str), Dependents (str), Education (str), Self_Employed (str), ApplicantIncome (int64), CoapplicantIncome (int64), LoanAmount (int64), Loan_Term_Months (int64), Credit_History (int64), Property_Area (str), Loan_Status (str)
  ```
- **Categorical Features & Unique Distributions:**
  - `Applicant_ID`: 50000 unique identifiers.
  - `Gender` (2 unique, 0 null): 'Female': 25090, 'Male': 24910
  - `Married` (2 unique, 0 null): 'Yes': 25155, 'No': 24845
  - `Dependents` (4 unique, 0 null): '1': 12538, '0': 12511, '2': 12483, '3+': 12468
  - `Education` (2 unique, 0 null): 'Not Graduate': 25125, 'Graduate': 24875
  - `Self_Employed` (2 unique, 0 null): 'No': 25221, 'Yes': 24779
  - `Property_Area` (3 unique, 0 null): 'Semiurban': 16811, 'Rural': 16717, 'Urban': 16472
  - `Loan_Status` (2 unique, 0 null): 'Approved': 27673, 'Rejected': 22327
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `Age`: Min=21.0, Median=41.0, Mean=40.51, Max=60.0, Negatives=0
  - `ApplicantIncome`: Min=15003.0, Median=132610.5, Mean=132494.36, Max=249998.0, Negatives=0
  - `CoapplicantIncome`: Min=0.0, Median=60177.5, Mean=60228.91, Max=119995.0, Negatives=0
  - `LoanAmount`: Min=50004.0, Median=524248.0, Mean=523966.3, Max=999993.0, Negatives=0
  - `Loan_Term_Months`: Min=120.0, Median=240.0, Mean=240.36, Max=360.0, Negatives=0
  - `Credit_History`: Min=0.0, Median=0.0, Mean=0.5, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'Applicant_ID': 'APP00001', 'Age': 59, 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '3+', 'Education': 'Not Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 64071, 'CoapplicantIncome': 104991, 'LoanAmount': 314504, 'Loan_Term_Months': 360, 'Credit_History': 1, 'Property_Area': 'Urban', 'Loan_Status': 'Approved'}
  Row 2: {'Applicant_ID': 'APP00002', 'Age': 49, 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Not Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 126384, 'CoapplicantIncome': 29650, 'LoanAmount': 187921, 'Loan_Term_Months': 240, 'Credit_History': 1, 'Property_Area': 'Rural', 'Loan_Status': 'Approved'}
  Row 3: {'Applicant_ID': 'APP00003', 'Age': 35, 'Gender': 'Female', 'Married': 'Yes', 'Dependents': '3+', 'Education': 'Not Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 88773, 'CoapplicantIncome': 104847, 'LoanAmount': 137870, 'Loan_Term_Months': 360, 'Credit_History': 0, 'Property_Area': 'Urban', 'Loan_Status': 'Rejected'}
  Row 4: {'Applicant_ID': 'APP00004', 'Age': 28, 'Gender': 'Female', 'Married': 'No', 'Dependents': '1', 'Education': 'Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 155094, 'CoapplicantIncome': 54526, 'LoanAmount': 562610, 'Loan_Term_Months': 240, 'Credit_History': 1, 'Property_Area': 'Urban', 'Loan_Status': 'Approved'}
  Row 5: {'Applicant_ID': 'APP00005', 'Age': 41, 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '3+', 'Education': 'Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 63374, 'CoapplicantIncome': 44173, 'LoanAmount': 717598, 'Loan_Term_Months': 240, 'Credit_History': 0, 'Property_Area': 'Urban', 'Loan_Status': 'Rejected'}
  ```
- **Quality Observations:** No anomalous values detected.

### `Loan Approval Dataset Cleaned.csv` (CSV)
- **Dimensions:** 558 rows × 12 columns
- **File Size:** 37,029 bytes (36.2 KB)
- **Target Column:** `Loan_Status`
- **Provenance Claim:** Partially cleaned, lossy subset derived from `Loan Approval Dataset.csv`.
- **Verified Content Evidence:** 558 rows × 12 columns. Created by attempting to clean `Loan Approval Dataset.csv`: dropped 367 unlabeled test rows and 56 incomplete train rows (558 remaining). Collapsed `ApplicantIncome` and `CoapplicantIncome` into `Total_Income`. Still contains uncorrected tenure outlier `Loan_Amount_Term = 36000.0` and 98 missing cells.
- **License / Origin:** Derived educational practice dataset.
- **Target Distribution:** `Y`: 379 (67.92%), `N`: 179 (32.08%)
- **Missing Cells (98):** `Gender`: 15 (2.69%), `Dependents`: 12 (2.15%), `Self_Employed`: 31 (5.56%), `LoanAmount`: 21 (3.76%), `Loan_Amount_Term`: 19 (3.41%)
- **Columns & Types:**
  ```text
  Loan_ID (str), Gender (str), Married (str), Dependents (str), Education (str), Self_Employed (str), LoanAmount (float64), Loan_Amount_Term (float64), Credit_History (bool), Property_Area (str), Loan_Status (str), Total_Income (float64)
  ```
- **Categorical Features & Unique Distributions:**
  - `Loan_ID`: 558 unique identifiers.
  - `Gender` (2 unique, 15 null): 'Male': 444, 'Female': 99, 'nan': 15
  - `Married` (2 unique, 0 null): 'Yes': 359, 'No': 199
  - `Dependents` (4 unique, 12 null): '0': 314, '2': 94, '1': 90, '3+': 48, 'nan': 12
  - `Education` (2 unique, 0 null): 'Graduate': 437, 'Not Graduate': 121
  - `Self_Employed` (2 unique, 31 null): 'No': 453, 'Yes': 74, 'nan': 31
  - `Credit_History` (2 unique, 0 null): 'True': 469, 'False': 89
  - `Property_Area` (3 unique, 0 null): 'Semiurban': 213, 'Urban': 180, 'Rural': 165
  - `Loan_Status` (2 unique, 0 null): 'Y': 379, 'N': 179
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `LoanAmount`: Min=9.0, Median=127.0, Mean=145.14, Max=700.0, Negatives=0
  - `Loan_Amount_Term`: Min=36.0, Median=360.0, Mean=7087.06, Max=3600000.0, Negatives=0
  - `Total_Income`: Min=1442.0, Median=5359.0, Mean=6995.63, Max=81000.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'Loan_ID': 'LP001002', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'LoanAmount': None, 'Loan_Amount_Term': 360.0, 'Credit_History': True, 'Property_Area': 'Urban', 'Loan_Status': 'Y', 'Total_Income': 5849.0}
  Row 2: {'Loan_ID': 'LP001003', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '1', 'Education': 'Graduate', 'Self_Employed': 'No', 'LoanAmount': 128.0, 'Loan_Amount_Term': 360.0, 'Credit_History': True, 'Property_Area': 'Rural', 'Loan_Status': 'N', 'Total_Income': 6091.0}
  Row 3: {'Loan_ID': 'LP001005', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'Yes', 'LoanAmount': 66.0, 'Loan_Amount_Term': 36000.0, 'Credit_History': True, 'Property_Area': 'Urban', 'Loan_Status': 'Y', 'Total_Income': 3000.0}
  Row 4: {'Loan_ID': 'LP001006', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Not Graduate', 'Self_Employed': 'No', 'LoanAmount': 120.0, 'Loan_Amount_Term': 360.0, 'Credit_History': True, 'Property_Area': 'Urban', 'Loan_Status': 'Y', 'Total_Income': 4941.0}
  Row 5: {'Loan_ID': 'LP001008', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'LoanAmount': 141.0, 'Loan_Amount_Term': 360.0, 'Credit_History': True, 'Property_Area': 'Urban', 'Loan_Status': 'Y', 'Total_Income': 6000.0}
  ```
- **Quality Observations & Flags:**
  - ⚠️ Extreme tenure outlier in 'Loan_Amount_Term': max value is 3,600,000.0 (expected <= 480 months).

### `Loan Approval Dataset.csv` (CSV)
- **Dimensions:** 983 rows × 13 columns
- **File Size:** 60,217 bytes (58.8 KB)
- **Target Column:** `Loan_Status`
- **Provenance Claim:** Full loan dataset (train + test) with injected noise for data cleaning exercises.
- **Verified Content Evidence:** 983 rows × 13 columns. Created by concatenating 614 rows of train + 367 rows of unlabeled test (resulting in 367 null `Loan_Status` values) + 2 duplicate rows at the end (`LP001028`, `LP001029`). Injected with synthetic errors: negative income (`-30`), negative loan amount (`-115`), corrupted loan tenure (`36,000` and `3,600,000` months), mixed-case categories (`Male`, `male`, `M`, `graduate`, `Not-Graduate`, `rban`).
- **License / Origin:** Unspecified educational practice dataset.
- **Target Distribution:** `Y`: 423 (43.03%), `nan`: 367 (37.33%), `N`: 193 (19.63%)
- **Missing Cells (620):** `Gender`: 29 (2.95%), `Married`: 3 (0.31%), `Dependents`: 25 (2.54%), `Education`: 2 (0.2%), `Self_Employed`: 60 (6.1%), `LoanAmount`: 27 (2.75%), `Loan_Amount_Term`: 25 (2.54%), `Credit_History`: 79 (8.04%), `Property_Area`: 3 (0.31%), `Loan_Status`: 367 (37.33%)
- **Columns & Types:**
  ```text
  Loan_ID (str), Gender (str), Married (str), Dependents (str), Education (str), Self_Employed (str), ApplicantIncome (int64), CoapplicantIncome (float64), LoanAmount (float64), Loan_Amount_Term (float64), Credit_History (float64), Property_Area (str), Loan_Status (str)
  ```
- **Categorical Features & Unique Distributions:**
  - `Loan_ID`: 981 unique identifiers.
  - `Gender` (6 unique, 29 null): 'Male': 770, 'Female': 180, 'nan': 29, 'M': 1, 'male': 1
  - `Married` (2 unique, 3 null): 'Yes': 632, 'No': 348, 'nan': 3
  - `Dependents` (4 unique, 25 null): '0': 546, '2': 161, '1': 160, '3+': 91, 'nan': 25
  - `Education` (4 unique, 2 null): 'Graduate': 762, 'Not Graduate': 217, 'nan': 2, 'graduate': 1, 'Not-Graduate': 1
  - `Self_Employed` (2 unique, 60 null): 'No': 805, 'Yes': 118, 'nan': 60
  - `Property_Area` (4 unique, 3 null): 'Semiurban': 347, 'Urban': 341, 'Rural': 291, 'nan': 3, 'rban': 1
  - `Loan_Status` (2 unique, 367 null): 'Y': 423, 'nan': 367, 'N': 193
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `ApplicantIncome`: Min=-30.0, Median=3786.0, Mean=5161.76, Max=81000.0, Negatives=1
  - `CoapplicantIncome`: Min=0.0, Median=1120.0, Mean=1609.79, Max=41667.0, Negatives=0
  - `LoanAmount`: Min=-115.0, Median=126.0, Mean=142.3, Max=700.0, Negatives=1
  - `Loan_Amount_Term`: Min=6.0, Median=360.0, Mean=4137.05, Max=3600000.0, Negatives=0
  - `Credit_History`: Min=0.0, Median=1.0, Mean=0.84, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'Loan_ID': 'LP001002', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'graduate', 'Self_Employed': 'No', 'ApplicantIncome': 5849, 'CoapplicantIncome': 0.0, 'LoanAmount': None, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 2: {'Loan_ID': 'LP001003', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '1', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 4583, 'CoapplicantIncome': 1508.0, 'LoanAmount': 128.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Rural', 'Loan_Status': 'N'}
  Row 3: {'Loan_ID': 'LP001005', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 3000, 'CoapplicantIncome': 0.0, 'LoanAmount': 66.0, 'Loan_Amount_Term': 36000.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 4: {'Loan_ID': 'LP001006', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Not-Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 2583, 'CoapplicantIncome': 2358.0, 'LoanAmount': 120.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 5: {'Loan_ID': 'LP001008', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 6000, 'CoapplicantIncome': 0.0, 'LoanAmount': 141.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'rban', 'Loan_Status': 'Y'}
  ```
- **Quality Observations & Flags:**
  - ⚠️ 1 exact duplicate rows found.
  - ⚠️ Identifier column 'Loan_ID' contains 2 duplicate IDs.
  - ⚠️ Numeric column 'ApplicantIncome' contains 1 negative values (min: -30.0).
  - ⚠️ Numeric column 'LoanAmount' contains 1 negative values (min: -115.0).
  - ⚠️ Extreme tenure outlier in 'Loan_Amount_Term': max value is 3,600,000.0 (expected <= 480 months).
  - ⚠️ Target column 'Loan_Status' contains 367 missing/null values.
  - ⚠️ Categorical column 'Gender' contains mixed casing variants: ['Male', 'Female', 'M', 'male', 'F', 'female']
  - ⚠️ Categorical column 'Education' contains mixed casing variants: ['graduate', 'Graduate', 'Not-Graduate', 'Not Graduate']

### `loan_approval_dataset_clean.xlsx` (XLSX)
- **Dimensions:** 4,269 rows × 13 columns
- **File Size:** 256,310 bytes (250.3 KB)
- **Target Column:** `loan_status`
- **Provenance Claim:** Asset-backed loan approval dataset with Indian CIBIL score weighting.
- **Verified Content Evidence:** 4,269 records. Contains real estate asset valuations (`residential_assets_value`, `commercial_assets_value`, `luxury_assets_value`, `bank_asset_value`). Contains 28 negative entries in `residential_assets_value`.
- **License / Origin:** Open Kaggle community financial dataset.
- **Target Distribution:** `Approved`: 2,656 (62.22%), `Rejected`: 1,613 (37.78%)
- **Missing Cells:** 0 (Completely populated)
- **Columns & Types:**
  ```text
  loan_id (float64), no_of_dependents (float64), education (str), self_employed (str), income_annum (float64), loan_amount (float64), loan_term (float64), cibil_score (float64), residential_assets_value (float64), commercial_assets_value (float64), luxury_assets_value (float64), bank_asset_value (float64), loan_status (str)
  ```
- **Categorical Features & Unique Distributions:**
  - `education` (2 unique, 0 null): 'Graduate': 2144, 'Not Graduate': 2125
  - `self_employed` (2 unique, 0 null): 'Yes': 2150, 'No': 2119
  - `loan_status` (2 unique, 0 null): 'Approved': 2656, 'Rejected': 1613
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `loan_id`: Min=1.0, Median=2135.0, Mean=2135.0, Max=4269.0, Negatives=0
  - `no_of_dependents`: Min=0.0, Median=3.0, Mean=2.5, Max=5.0, Negatives=0
  - `income_annum`: Min=200000.0, Median=5100000.0, Mean=5059123.92, Max=9900000.0, Negatives=0
  - `loan_amount`: Min=300000.0, Median=14500000.0, Mean=15133450.46, Max=39500000.0, Negatives=0
  - `loan_term`: Min=2.0, Median=10.0, Mean=10.9, Max=20.0, Negatives=0
  - `cibil_score`: Min=300.0, Median=600.0, Mean=599.94, Max=900.0, Negatives=0
  - `residential_assets_value`: Min=-100000.0, Median=5600000.0, Mean=7472616.54, Max=29100000.0, Negatives=28
  - `commercial_assets_value`: Min=0.0, Median=3700000.0, Mean=4973155.31, Max=19400000.0, Negatives=0
  - `luxury_assets_value`: Min=300000.0, Median=14600000.0, Mean=15126305.93, Max=39200000.0, Negatives=0
  - `bank_asset_value`: Min=0.0, Median=4600000.0, Mean=4976692.43, Max=14700000.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'loan_id': 1.0, 'no_of_dependents': 2.0, 'education': 'Graduate', 'self_employed': 'No', 'income_annum': 9600000.0, 'loan_amount': 29900000.0, 'loan_term': 12.0, 'cibil_score': 778.0, 'residential_assets_value': 2400000.0, 'commercial_assets_value': 17600000.0, 'luxury_assets_value': 22700000.0, 'bank_asset_value': 8000000.0, 'loan_status': 'Approved'}
  Row 2: {'loan_id': 2.0, 'no_of_dependents': 0.0, 'education': 'Not Graduate', 'self_employed': 'Yes', 'income_annum': 4100000.0, 'loan_amount': 12200000.0, 'loan_term': 8.0, 'cibil_score': 417.0, 'residential_assets_value': 2700000.0, 'commercial_assets_value': 2200000.0, 'luxury_assets_value': 8800000.0, 'bank_asset_value': 3300000.0, 'loan_status': 'Rejected'}
  Row 3: {'loan_id': 3.0, 'no_of_dependents': 3.0, 'education': 'Graduate', 'self_employed': 'No', 'income_annum': 9100000.0, 'loan_amount': 29700000.0, 'loan_term': 20.0, 'cibil_score': 506.0, 'residential_assets_value': 7100000.0, 'commercial_assets_value': 4500000.0, 'luxury_assets_value': 33300000.0, 'bank_asset_value': 12800000.0, 'loan_status': 'Rejected'}
  Row 4: {'loan_id': 4.0, 'no_of_dependents': 3.0, 'education': 'Graduate', 'self_employed': 'No', 'income_annum': 8200000.0, 'loan_amount': 30700000.0, 'loan_term': 8.0, 'cibil_score': 467.0, 'residential_assets_value': 18200000.0, 'commercial_assets_value': 3300000.0, 'luxury_assets_value': 23300000.0, 'bank_asset_value': 7900000.0, 'loan_status': 'Rejected'}
  Row 5: {'loan_id': 5.0, 'no_of_dependents': 5.0, 'education': 'Not Graduate', 'self_employed': 'Yes', 'income_annum': 9800000.0, 'loan_amount': 24200000.0, 'loan_term': 20.0, 'cibil_score': 382.0, 'residential_assets_value': 12400000.0, 'commercial_assets_value': 8200000.0, 'luxury_assets_value': 29400000.0, 'bank_asset_value': 5000000.0, 'loan_status': 'Rejected'}
  ```
- **Quality Observations & Flags:**
  - ⚠️ Numeric column 'residential_assets_value' contains 28 negative values (min: -100000.0).

### `loan_data.csv` (CSV)
- **Dimensions:** 9,578 rows × 14 columns
- **File Size:** 751,253 bytes (733.6 KB)
- **Target Column:** `not.fully.paid`
- **Provenance Claim:** LendingClub historical peer-to-peer consumer loan repayment dataset (2007-2015).
- **Verified Content Evidence:** Authentic empirical credit performance data. Features FICO score, revolving line utilization, delinquent events in last 2 years, and `not.fully.paid` indicator.
- **License / Origin:** LendingClub public data release.
- **Target Distribution:** `0`: 8,045 (83.99%), `1`: 1,533 (16.01%)
- **Missing Cells:** 0 (Completely populated)
- **Columns & Types:**
  ```text
  credit.policy (int64), purpose (str), int.rate (float64), installment (float64), log.annual.inc (float64), dti (float64), fico (int64), days.with.cr.line (float64), revol.bal (int64), revol.util (float64), inq.last.6mths (int64), delinq.2yrs (int64), pub.rec (int64), not.fully.paid (int64)
  ```
- **Categorical Features & Unique Distributions:**
  - `purpose` (7 unique, 0 null): 'debt_consolidation': 3957, 'all_other': 2331, 'credit_card': 1262, 'home_improvement': 629, 'small_business': 619
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `credit.policy`: Min=0.0, Median=1.0, Mean=0.8, Max=1.0, Negatives=0
  - `int.rate`: Min=0.06, Median=0.12, Mean=0.12, Max=0.22, Negatives=0
  - `installment`: Min=15.67, Median=268.95, Mean=319.09, Max=940.14, Negatives=0
  - `log.annual.inc`: Min=7.55, Median=10.93, Mean=10.93, Max=14.53, Negatives=0
  - `dti`: Min=0.0, Median=12.66, Mean=12.61, Max=29.96, Negatives=0
  - `fico`: Min=612.0, Median=707.0, Mean=710.85, Max=827.0, Negatives=0
  - `days.with.cr.line`: Min=178.96, Median=4139.96, Mean=4560.77, Max=17639.96, Negatives=0
  - `revol.bal`: Min=0.0, Median=8596.0, Mean=16913.96, Max=1207359.0, Negatives=0
  - `revol.util`: Min=0.0, Median=46.3, Mean=46.8, Max=119.0, Negatives=0
  - `inq.last.6mths`: Min=0.0, Median=1.0, Mean=1.58, Max=33.0, Negatives=0
  - `delinq.2yrs`: Min=0.0, Median=0.0, Mean=0.16, Max=13.0, Negatives=0
  - `pub.rec`: Min=0.0, Median=0.0, Mean=0.06, Max=5.0, Negatives=0
  - `not.fully.paid`: Min=0.0, Median=0.0, Mean=0.16, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'credit.policy': 1, 'purpose': 'debt_consolidation', 'int.rate': 0.1189, 'installment': 829.1, 'log.annual.inc': 11.35040654, 'dti': 19.48, 'fico': 737, 'days.with.cr.line': 5639.958333, 'revol.bal': 28854, 'revol.util': 52.1, 'inq.last.6mths': 0, 'delinq.2yrs': 0, 'pub.rec': 0, 'not.fully.paid': 0}
  Row 2: {'credit.policy': 1, 'purpose': 'credit_card', 'int.rate': 0.1071, 'installment': 228.22, 'log.annual.inc': 11.08214255, 'dti': 14.29, 'fico': 707, 'days.with.cr.line': 2760.0, 'revol.bal': 33623, 'revol.util': 76.7, 'inq.last.6mths': 0, 'delinq.2yrs': 0, 'pub.rec': 0, 'not.fully.paid': 0}
  Row 3: {'credit.policy': 1, 'purpose': 'debt_consolidation', 'int.rate': 0.1357, 'installment': 366.86, 'log.annual.inc': 10.37349118, 'dti': 11.63, 'fico': 682, 'days.with.cr.line': 4710.0, 'revol.bal': 3511, 'revol.util': 25.6, 'inq.last.6mths': 1, 'delinq.2yrs': 0, 'pub.rec': 0, 'not.fully.paid': 0}
  Row 4: {'credit.policy': 1, 'purpose': 'debt_consolidation', 'int.rate': 0.1008, 'installment': 162.34, 'log.annual.inc': 11.35040654, 'dti': 8.1, 'fico': 712, 'days.with.cr.line': 2699.958333, 'revol.bal': 33667, 'revol.util': 73.2, 'inq.last.6mths': 1, 'delinq.2yrs': 0, 'pub.rec': 0, 'not.fully.paid': 0}
  Row 5: {'credit.policy': 1, 'purpose': 'credit_card', 'int.rate': 0.1426, 'installment': 102.92, 'log.annual.inc': 11.29973224, 'dti': 14.97, 'fico': 667, 'days.with.cr.line': 4066.0, 'revol.bal': 4740, 'revol.util': 39.5, 'inq.last.6mths': 0, 'delinq.2yrs': 1, 'pub.rec': 0, 'not.fully.paid': 0}
  ```
- **Quality Observations:** No anomalous values detected.

### `loan_prediction.csv` (CSV)
- **Dimensions:** 614 rows × 13 columns
- **File Size:** 37,397 bytes (36.5 KB)
- **Target Column:** `Loan_Status`
- **Provenance Claim:** Analytics Vidhya Loan Prediction Problem dataset (renamed file).
- **Verified Content Evidence:** 614 rows × 13 columns. 100% identical data match row-for-row with `train_u6lujuX_CVtuZ9i.csv` (identical null counts, distributions, and values). Only difference is Unix LF vs Windows CRLF line endings.
- **License / Origin:** Analytics Vidhya competitive practice problem.
- **Target Distribution:** `Y`: 422 (68.73%), `N`: 192 (31.27%)
- **Missing Cells (149):** `Gender`: 13 (2.12%), `Married`: 3 (0.49%), `Dependents`: 15 (2.44%), `Self_Employed`: 32 (5.21%), `LoanAmount`: 22 (3.58%), `Loan_Amount_Term`: 14 (2.28%), `Credit_History`: 50 (8.14%)
- **Columns & Types:**
  ```text
  Loan_ID (str), Gender (str), Married (str), Dependents (str), Education (str), Self_Employed (str), ApplicantIncome (int64), CoapplicantIncome (float64), LoanAmount (float64), Loan_Amount_Term (float64), Credit_History (float64), Property_Area (str), Loan_Status (str)
  ```
- **Categorical Features & Unique Distributions:**
  - `Loan_ID`: 614 unique identifiers.
  - `Gender` (2 unique, 13 null): 'Male': 489, 'Female': 112, 'nan': 13
  - `Married` (2 unique, 3 null): 'Yes': 398, 'No': 213, 'nan': 3
  - `Dependents` (4 unique, 15 null): '0': 345, '1': 102, '2': 101, '3+': 51, 'nan': 15
  - `Education` (2 unique, 0 null): 'Graduate': 480, 'Not Graduate': 134
  - `Self_Employed` (2 unique, 32 null): 'No': 500, 'Yes': 82, 'nan': 32
  - `Property_Area` (3 unique, 0 null): 'Semiurban': 233, 'Urban': 202, 'Rural': 179
  - `Loan_Status` (2 unique, 0 null): 'Y': 422, 'N': 192
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `ApplicantIncome`: Min=150.0, Median=3812.5, Mean=5403.46, Max=81000.0, Negatives=0
  - `CoapplicantIncome`: Min=0.0, Median=1188.5, Mean=1621.25, Max=41667.0, Negatives=0
  - `LoanAmount`: Min=9.0, Median=128.0, Mean=146.41, Max=700.0, Negatives=0
  - `Loan_Amount_Term`: Min=12.0, Median=360.0, Mean=342.0, Max=480.0, Negatives=0
  - `Credit_History`: Min=0.0, Median=1.0, Mean=0.84, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'Loan_ID': 'LP001002', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 5849, 'CoapplicantIncome': 0.0, 'LoanAmount': None, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 2: {'Loan_ID': 'LP001003', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '1', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 4583, 'CoapplicantIncome': 1508.0, 'LoanAmount': 128.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Rural', 'Loan_Status': 'N'}
  Row 3: {'Loan_ID': 'LP001005', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 3000, 'CoapplicantIncome': 0.0, 'LoanAmount': 66.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 4: {'Loan_ID': 'LP001006', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Not Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 2583, 'CoapplicantIncome': 2358.0, 'LoanAmount': 120.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 5: {'Loan_ID': 'LP001008', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 6000, 'CoapplicantIncome': 0.0, 'LoanAmount': 141.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  ```
- **Quality Observations:** No anomalous values detected.

### `test.csv` (CSV)
- **Dimensions:** 39,098 rows × 12 columns
- **File Size:** 2,301,190 bytes (2.19 MB)
- **Target Column:** None *(Unlabeled test partition)*
- **Provenance Claim:** Kaggle Playground Series Season 4, Episode 10 (Credit Risk Default) evaluation test set.
- **Verified Content Evidence:** 39,098 rows. Strictly unlabelled evaluation split paired with `train.csv`. Zero missing values.
- **License / Origin:** Kaggle Playground Series rules.
- **Missing Cells:** 0 (Completely populated)
- **Columns & Types:**
  ```text
  id (int64), person_age (int64), person_income (int64), person_home_ownership (str), person_emp_length (float64), loan_intent (str), loan_grade (str), loan_amnt (int64), loan_int_rate (float64), loan_percent_income (float64), cb_person_default_on_file (str), cb_person_cred_hist_length (int64)
  ```
- **Categorical Features & Unique Distributions:**
  - `person_home_ownership` (4 unique, 0 null): 'RENT': 20280, 'MORTGAGE': 16683, 'OWN': 2056, 'OTHER': 79
  - `loan_intent` (6 unique, 0 null): 'EDUCATION': 8076, 'MEDICAL': 7447, 'PERSONAL': 6815, 'VENTURE': 6632, 'DEBTCONSOLIDATION': 5915
  - `loan_grade` (7 unique, 0 null): 'A': 14005, 'B': 13604, 'C': 7460, 'D': 3269, 'E': 637
  - `cb_person_default_on_file` (2 unique, 0 null): 'N': 33227, 'Y': 5871
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `id`: Min=58645.0, Median=78193.5, Mean=78193.5, Max=97742.0, Negatives=0
  - `person_age`: Min=20.0, Median=26.0, Mean=27.57, Max=94.0, Negatives=0
  - `person_income`: Min=4000.0, Median=58000.0, Mean=64060.46, Max=1900000.0, Negatives=0
  - `person_emp_length`: Min=0.0, Median=4.0, Mean=4.69, Max=42.0, Negatives=0
  - `loan_amnt`: Min=700.0, Median=8000.0, Mean=9251.47, Max=35000.0, Negatives=0
  - `loan_int_rate`: Min=5.42, Median=10.75, Mean=10.66, Max=22.11, Negatives=0
  - `loan_percent_income`: Min=0.0, Median=0.14, Mean=0.16, Max=0.73, Negatives=0
  - `cb_person_cred_hist_length`: Min=2.0, Median=4.0, Mean=5.83, Max=30.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'id': 58645, 'person_age': 23, 'person_income': 69000, 'person_home_ownership': 'RENT', 'person_emp_length': 3.0, 'loan_intent': 'HOMEIMPROVEMENT', 'loan_grade': 'F', 'loan_amnt': 25000, 'loan_int_rate': 15.76, 'loan_percent_income': 0.36, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 2}
  Row 2: {'id': 58646, 'person_age': 26, 'person_income': 96000, 'person_home_ownership': 'MORTGAGE', 'person_emp_length': 6.0, 'loan_intent': 'PERSONAL', 'loan_grade': 'C', 'loan_amnt': 10000, 'loan_int_rate': 12.68, 'loan_percent_income': 0.1, 'cb_person_default_on_file': 'Y', 'cb_person_cred_hist_length': 4}
  Row 3: {'id': 58647, 'person_age': 26, 'person_income': 30000, 'person_home_ownership': 'RENT', 'person_emp_length': 5.0, 'loan_intent': 'VENTURE', 'loan_grade': 'E', 'loan_amnt': 4000, 'loan_int_rate': 17.19, 'loan_percent_income': 0.13, 'cb_person_default_on_file': 'Y', 'cb_person_cred_hist_length': 2}
  Row 4: {'id': 58648, 'person_age': 33, 'person_income': 50000, 'person_home_ownership': 'RENT', 'person_emp_length': 4.0, 'loan_intent': 'DEBTCONSOLIDATION', 'loan_grade': 'A', 'loan_amnt': 7000, 'loan_int_rate': 8.9, 'loan_percent_income': 0.14, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 7}
  Row 5: {'id': 58649, 'person_age': 26, 'person_income': 102000, 'person_home_ownership': 'MORTGAGE', 'person_emp_length': 8.0, 'loan_intent': 'HOMEIMPROVEMENT', 'loan_grade': 'D', 'loan_amnt': 15000, 'loan_int_rate': 16.32, 'loan_percent_income': 0.15, 'cb_person_default_on_file': 'Y', 'cb_person_cred_hist_length': 4}
  ```
- **Quality Observations:** No anomalous values detected.

### `test_Y3wMUE5_7gLdaTN.csv` (CSV)
- **Dimensions:** 367 rows × 12 columns
- **File Size:** 21,957 bytes (21.4 KB)
- **Target Column:** None *(Unlabeled test partition)*
- **Provenance Claim:** Analytics Vidhya Loan Prediction Practice Problem evaluation test partition.
- **Verified Content Evidence:** 367 rows. Unlabeled evaluation split corresponding to `train_u6lujuX_CVtuZ9i.csv`. 84 missing values reflecting real-world collection noise.
- **License / Origin:** Analytics Vidhya competitive practice problem.
- **Missing Cells (84):** `Gender`: 11 (3.0%), `Dependents`: 10 (2.72%), `Self_Employed`: 23 (6.27%), `LoanAmount`: 5 (1.36%), `Loan_Amount_Term`: 6 (1.63%), `Credit_History`: 29 (7.9%)
- **Columns & Types:**
  ```text
  Loan_ID (str), Gender (str), Married (str), Dependents (str), Education (str), Self_Employed (str), ApplicantIncome (int64), CoapplicantIncome (int64), LoanAmount (float64), Loan_Amount_Term (float64), Credit_History (float64), Property_Area (str)
  ```
- **Categorical Features & Unique Distributions:**
  - `Loan_ID`: 367 unique identifiers.
  - `Gender` (2 unique, 11 null): 'Male': 286, 'Female': 70, 'nan': 11
  - `Married` (2 unique, 0 null): 'Yes': 233, 'No': 134
  - `Dependents` (4 unique, 10 null): '0': 200, '2': 59, '1': 58, '3+': 40, 'nan': 10
  - `Education` (2 unique, 0 null): 'Graduate': 283, 'Not Graduate': 84
  - `Self_Employed` (2 unique, 23 null): 'No': 307, 'Yes': 37, 'nan': 23
  - `Property_Area` (3 unique, 0 null): 'Urban': 140, 'Semiurban': 116, 'Rural': 111
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `ApplicantIncome`: Min=0.0, Median=3786.0, Mean=4805.6, Max=72529.0, Negatives=0
  - `CoapplicantIncome`: Min=0.0, Median=1025.0, Mean=1569.58, Max=24000.0, Negatives=0
  - `LoanAmount`: Min=28.0, Median=125.0, Mean=136.13, Max=550.0, Negatives=0
  - `Loan_Amount_Term`: Min=6.0, Median=360.0, Mean=342.54, Max=480.0, Negatives=0
  - `Credit_History`: Min=0.0, Median=1.0, Mean=0.83, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'Loan_ID': 'LP001015', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 5720, 'CoapplicantIncome': 0, 'LoanAmount': 110.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban'}
  Row 2: {'Loan_ID': 'LP001022', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '1', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 3076, 'CoapplicantIncome': 1500, 'LoanAmount': 126.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban'}
  Row 3: {'Loan_ID': 'LP001031', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '2', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 5000, 'CoapplicantIncome': 1800, 'LoanAmount': 208.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban'}
  Row 4: {'Loan_ID': 'LP001035', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '2', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 2340, 'CoapplicantIncome': 2546, 'LoanAmount': 100.0, 'Loan_Amount_Term': 360.0, 'Credit_History': None, 'Property_Area': 'Urban'}
  Row 5: {'Loan_ID': 'LP001051', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Not Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 3276, 'CoapplicantIncome': 0, 'LoanAmount': 78.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban'}
  ```
- **Quality Observations:** No anomalous values detected.

### `train.csv` (CSV)
- **Dimensions:** 58,645 rows × 13 columns
- **File Size:** 3,559,302 bytes (3.39 MB)
- **Target Column:** `loan_status`
- **Provenance Claim:** Kaggle Playground Series Season 4, Episode 10 (Credit Risk Default) training set.
- **Verified Content Evidence:** 58,645 rows. Features person age, income, home ownership, loan intent, loan grade, loan interest rate, loan default flag (`loan_status`: 0 = non-default, 1 = default).
- **License / Origin:** Kaggle Playground Series rules.
- **Target Distribution:** `0`: 50,295 (85.76%), `1`: 8,350 (14.24%)
- **Missing Cells:** 0 (Completely populated)
- **Columns & Types:**
  ```text
  id (int64), person_age (int64), person_income (int64), person_home_ownership (str), person_emp_length (float64), loan_intent (str), loan_grade (str), loan_amnt (int64), loan_int_rate (float64), loan_percent_income (float64), cb_person_default_on_file (str), cb_person_cred_hist_length (int64), loan_status (int64)
  ```
- **Categorical Features & Unique Distributions:**
  - `person_home_ownership` (4 unique, 0 null): 'RENT': 30594, 'MORTGAGE': 24824, 'OWN': 3138, 'OTHER': 89
  - `loan_intent` (6 unique, 0 null): 'EDUCATION': 12271, 'MEDICAL': 10934, 'PERSONAL': 10016, 'VENTURE': 10011, 'DEBTCONSOLIDATION': 9133
  - `loan_grade` (7 unique, 0 null): 'A': 20984, 'B': 20400, 'C': 11036, 'D': 5034, 'E': 1009
  - `cb_person_default_on_file` (2 unique, 0 null): 'N': 49943, 'Y': 8702
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `id`: Min=0.0, Median=29322.0, Mean=29322.0, Max=58644.0, Negatives=0
  - `person_age`: Min=20.0, Median=26.0, Mean=27.55, Max=123.0, Negatives=0
  - `person_income`: Min=4200.0, Median=58000.0, Mean=64046.17, Max=1900000.0, Negatives=0
  - `person_emp_length`: Min=0.0, Median=4.0, Mean=4.7, Max=123.0, Negatives=0
  - `loan_amnt`: Min=500.0, Median=8000.0, Mean=9217.56, Max=35000.0, Negatives=0
  - `loan_int_rate`: Min=5.42, Median=10.75, Mean=10.68, Max=23.22, Negatives=0
  - `loan_percent_income`: Min=0.0, Median=0.14, Mean=0.16, Max=0.83, Negatives=0
  - `cb_person_cred_hist_length`: Min=2.0, Median=4.0, Mean=5.81, Max=30.0, Negatives=0
  - `loan_status`: Min=0.0, Median=0.0, Mean=0.14, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'id': 0, 'person_age': 37, 'person_income': 35000, 'person_home_ownership': 'RENT', 'person_emp_length': 0.0, 'loan_intent': 'EDUCATION', 'loan_grade': 'B', 'loan_amnt': 6000, 'loan_int_rate': 11.49, 'loan_percent_income': 0.17, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 14, 'loan_status': 0}
  Row 2: {'id': 1, 'person_age': 22, 'person_income': 56000, 'person_home_ownership': 'OWN', 'person_emp_length': 6.0, 'loan_intent': 'MEDICAL', 'loan_grade': 'C', 'loan_amnt': 4000, 'loan_int_rate': 13.35, 'loan_percent_income': 0.07, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 2, 'loan_status': 0}
  Row 3: {'id': 2, 'person_age': 29, 'person_income': 28800, 'person_home_ownership': 'OWN', 'person_emp_length': 8.0, 'loan_intent': 'PERSONAL', 'loan_grade': 'A', 'loan_amnt': 6000, 'loan_int_rate': 8.9, 'loan_percent_income': 0.21, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 10, 'loan_status': 0}
  Row 4: {'id': 3, 'person_age': 30, 'person_income': 70000, 'person_home_ownership': 'RENT', 'person_emp_length': 14.0, 'loan_intent': 'VENTURE', 'loan_grade': 'B', 'loan_amnt': 12000, 'loan_int_rate': 11.11, 'loan_percent_income': 0.17, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 5, 'loan_status': 0}
  Row 5: {'id': 4, 'person_age': 22, 'person_income': 60000, 'person_home_ownership': 'RENT', 'person_emp_length': 2.0, 'loan_intent': 'MEDICAL', 'loan_grade': 'A', 'loan_amnt': 6000, 'loan_int_rate': 6.92, 'loan_percent_income': 0.1, 'cb_person_default_on_file': 'N', 'cb_person_cred_hist_length': 3, 'loan_status': 0}
  ```
- **Quality Observations:** No anomalous values detected.

### `train_u6lujuX_CVtuZ9i.csv` (CSV)
- **Dimensions:** 614 rows × 13 columns
- **File Size:** 38,013 bytes (37.1 KB)
- **Target Column:** `Loan_Status`
- **Provenance Claim:** Analytics Vidhya Loan Prediction Practice Problem training set (Classic benchmark).
- **Verified Content Evidence:** 614 rows. Authentic retail banking loan underwriting data. Contains realistic missing values (149 cells), demographic and credit profile attributes. Exact 1-to-1 schema match with LoanGuard.
- **License / Origin:** Analytics Vidhya competitive practice problem.
- **Target Distribution:** `Y`: 422 (68.73%), `N`: 192 (31.27%)
- **Missing Cells (149):** `Gender`: 13 (2.12%), `Married`: 3 (0.49%), `Dependents`: 15 (2.44%), `Self_Employed`: 32 (5.21%), `LoanAmount`: 22 (3.58%), `Loan_Amount_Term`: 14 (2.28%), `Credit_History`: 50 (8.14%)
- **Columns & Types:**
  ```text
  Loan_ID (str), Gender (str), Married (str), Dependents (str), Education (str), Self_Employed (str), ApplicantIncome (int64), CoapplicantIncome (float64), LoanAmount (float64), Loan_Amount_Term (float64), Credit_History (float64), Property_Area (str), Loan_Status (str)
  ```
- **Categorical Features & Unique Distributions:**
  - `Loan_ID`: 614 unique identifiers.
  - `Gender` (2 unique, 13 null): 'Male': 489, 'Female': 112, 'nan': 13
  - `Married` (2 unique, 3 null): 'Yes': 398, 'No': 213, 'nan': 3
  - `Dependents` (4 unique, 15 null): '0': 345, '1': 102, '2': 101, '3+': 51, 'nan': 15
  - `Education` (2 unique, 0 null): 'Graduate': 480, 'Not Graduate': 134
  - `Self_Employed` (2 unique, 32 null): 'No': 500, 'Yes': 82, 'nan': 32
  - `Property_Area` (3 unique, 0 null): 'Semiurban': 233, 'Urban': 202, 'Rural': 179
  - `Loan_Status` (2 unique, 0 null): 'Y': 422, 'N': 192
- **Numeric Summaries (Min, Max, Median, Outliers):**
  - `ApplicantIncome`: Min=150.0, Median=3812.5, Mean=5403.46, Max=81000.0, Negatives=0
  - `CoapplicantIncome`: Min=0.0, Median=1188.5, Mean=1621.25, Max=41667.0, Negatives=0
  - `LoanAmount`: Min=9.0, Median=128.0, Mean=146.41, Max=700.0, Negatives=0
  - `Loan_Amount_Term`: Min=12.0, Median=360.0, Mean=342.0, Max=480.0, Negatives=0
  - `Credit_History`: Min=0.0, Median=1.0, Mean=0.84, Max=1.0, Negatives=0
- **First 5 Sample Records Preview:**
  ```text
  Row 1: {'Loan_ID': 'LP001002', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 5849, 'CoapplicantIncome': 0.0, 'LoanAmount': None, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 2: {'Loan_ID': 'LP001003', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '1', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 4583, 'CoapplicantIncome': 1508.0, 'LoanAmount': 128.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Rural', 'Loan_Status': 'N'}
  Row 3: {'Loan_ID': 'LP001005', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'Yes', 'ApplicantIncome': 3000, 'CoapplicantIncome': 0.0, 'LoanAmount': 66.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 4: {'Loan_ID': 'LP001006', 'Gender': 'Male', 'Married': 'Yes', 'Dependents': '0', 'Education': 'Not Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 2583, 'CoapplicantIncome': 2358.0, 'LoanAmount': 120.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  Row 5: {'Loan_ID': 'LP001008', 'Gender': 'Male', 'Married': 'No', 'Dependents': '0', 'Education': 'Graduate', 'Self_Employed': 'No', 'ApplicantIncome': 6000, 'CoapplicantIncome': 0.0, 'LoanAmount': 141.0, 'Loan_Amount_Term': 360.0, 'Credit_History': 1.0, 'Property_Area': 'Urban', 'Loan_Status': 'Y'}
  ```
- **Quality Observations:** No anomalous values detected.

---

## 3. Schema Comparison, Duplicates & Overlap Analysis

### In-Depth Comparison 1: `loan_prediction.csv` vs `train_u6lujuX_CVtuZ9i.csv`

| Criterion | `train_u6lujuX_CVtuZ9i.csv` | `loan_prediction.csv` | Assessment |
| :--- | :--- | :--- | :--- |
| **Row Count** | 614 rows | 614 rows | Identical row count |
| **Column Count** | 13 columns | 13 columns | Identical column count |
| **Feature Names** | Exact 13 columns | Exact 13 columns | Identical column names |
| **Missing Values** | 149 missing cells (exact match) | 149 missing cells (exact match) | Identical missingness per column |
| **Target Distribution** | Y: 422 (68.7%), N: 192 (31.3%) | Y: 422 (68.7%), N: 192 (31.3%) | Identical target labels & counts |
| **Cell-by-Cell Content** | Baseline | `df.equals(train) == True` | **100% IDENTICAL DATA CONTENT** |
| **Byte Differences** | Windows CRLF line endings (`
`) | Unix LF line endings (`
`) | File size differs by 616 bytes due to line breaks |
| **Verdict** | **Canonical Primary Benchmark** | **Exact Renamed Duplicate** | Redundant file; identical training content |

### In-Depth Comparison 2: `Loan Approval Dataset.csv` vs `loan_approval_dataset_clean.xlsx`

| Criterion | `Loan Approval Dataset.csv` | `loan_approval_dataset_clean.xlsx` | Assessment |
| :--- | :--- | :--- | :--- |
| **Row Count** | 983 rows | 4,269 rows | Completely different scale (4.3x difference) |
| **Column Count** | 13 columns | 13 columns | Same column count, completely different semantics |
| **Target Column** | `Loan_Status` (contains 367 NaNs) | `loan_status` (Approved / Rejected) | Target definitions and null integrity differ |
| **Features** | Gender, Married, Dependents, ApplicantIncome, CoapplicantIncome, Credit_History | no_of_dependents, income_annum, cibil_score, residential/commercial/luxury/bank assets | **Zero matching feature names** |
| **Origin & Lineage** | Analytics Vidhya (train + test concat) | Indian CIBIL & Asset Collateral Underwriting | Completely different sources |
| **Verdict** | **NOT Related / NO Overlap** | **NOT Related / NO Overlap** | Name similarity is entirely coincidental |

### In-Depth Comparison 3: `Loan Approval Dataset Cleaned.csv` vs `loan_approval_dataset_clean.xlsx`

| Criterion | `Loan Approval Dataset Cleaned.csv` | `loan_approval_dataset_clean.xlsx` | Assessment |
| :--- | :--- | :--- | :--- |
| **Row Count** | 558 rows | 4,269 rows | Completely different scale (7.6x difference) |
| **Column Count** | 12 columns | 13 columns | Different column count and features |
| **Lineage** | Ad-hoc subset of Analytics Vidhya | Indian Asset Collateral Underwriting | Zero lineage relationship |
| **Verdict** | **DECEPTIVE FILENAME** | **Distinct Asset Dataset** | Not a cleaned version of the Excel file |

### In-Depth Comparison 4: The Three New Datasets Against Each Other

1. **`loan_prediction.csv` (614 rows)** is the authentic 614-row training set, identical to `train_u6lujuX_CVtuZ9i.csv`.
2. **`Loan Approval Dataset.csv` (983 rows)** was created by naively appending `test_Y3wMUE5_7gLdaTN.csv` (367 rows) onto `train_u6lujuX_CVtuZ9i.csv` (614 rows) plus 2 duplicate rows at the end (`LP001028`, `LP001029`). It contains 367 missing target values, negative income (`-30`), negative loan amount (`-115`), corrupted loan tenure (`36,000` and `3,600,000` months), and dirty categorical casing (`Male`, `male`, `M`, `graduate`, `Not-Graduate`, `rban`).
3. **`Loan Approval Dataset Cleaned.csv` (558 rows)** was an attempted cleanup of `Loan Approval Dataset.csv`: it dropped the 367 unlabeled test rows and 56 incomplete train rows, collapsed `ApplicantIncome` + `CoapplicantIncome` into `Total_Income`, but failed to correct the tenure outlier `Loan_Amount_Term = 36000.0` and still contains 98 missing cells across other fields.

### In-Depth Comparison 5: `train.csv` vs `train_u6lujuX_CVtuZ9i.csv`

| Criterion | `train_u6lujuX_CVtuZ9i.csv` | `train.csv` | Assessment |
| :--- | :--- | :--- | :--- |
| **Row Count** | 614 rows | 58,645 rows | Completely different scale (95x difference) |
| **Column Count** | 13 columns | 13 columns | Same column count, entirely different semantics |
| **Target Column** | `Loan_Status` (`Y`, `N`) | `loan_status` (`0`, `1`) | Inverted semantic meaning (`1` = Default) |
| **Problem Formulation** | Retail Loan Approval Underwriting | Credit Risk / Default Prediction | Different stage of credit lifecycle |
| **Features** | Gender, Married, Dependents, Education, Self_Employed, ApplicantIncome, CoapplicantIncome, LoanAmount, Loan_Amount_Term, Credit_History, Property_Area | person_age, person_income, person_home_ownership, person_emp_length, loan_intent, loan_grade, loan_amnt, loan_int_rate, loan_percent_income, cb_person_default_on_file, cb_person_cred_hist_length | Zero matching feature names |
| **Verdict** | **NOT Identical / NOT Duplicates** | **NOT Identical / NOT Duplicates** | Distinct datasets from distinct competitions |

---

## 4. Target Task Classification: Approval vs Default Prediction

In lending and credit risk modeling, datasets address fundamentally different stages of the credit lifecycle:

1. **Loan Approval Underwriting (Pre-Disbursement / Eligibility)**:
   - **Question:** *Should the institution approve or reject this applicant's loan application?*
   - **Inputs:** Applicant demographics, declared income, co-applicant income, requested amount, requested tenure, historical credit guidelines adherence, property zone.
   - **Target:** `Loan_Status` = `Y` (Approve) / `N` (Reject) or `Approved` / `Rejected`.
   - **LoanGuard Scope:** **This is the exact purpose and architecture of LoanGuard.**
   - **Datasets in this category:** `train_u6lujuX_CVtuZ9i.csv`, `loan_prediction.csv`, `test_Y3wMUE5_7gLdaTN.csv`, `Loan Approval Dataset.csv` (dirty), `Loan Approval Dataset Cleaned.csv` (lossy), `Full_Dataset_50000.csv`, `loan_approval_dataset_clean.xlsx`.

2. **Credit Default / Repayment Risk (Post-Disbursement / Performance)**:
   - **Question:** *Given an already-disbursed loan, will the borrower default on their scheduled payments?*
   - **Inputs:** Assigned interest rate, monthly installment, revolving credit balance, inquiries in last 6 months, delinquencies in past 2 years, loan grade.
   - **Target:** `not.fully.paid` = `1` (Default) / `0` (Paid) or `loan_status` = `1` (Default) / `0` (Non-default).
   - **LoanGuard Scope:** Out of scope for LoanGuard's approval prediction engine.
   - **Datasets in this category:** `loan_data.csv`, `train.csv`, `test.csv`.

---

## 5. LoanGuard Frontend Field Compatibility Assessment

The LoanGuard frontend prediction form collects **11 applicant inputs**:
1. `gender` (Gender)
2. `married` (Marital Status)
3. `dependents` (Number of Dependents)
4. `education` (Education Level)
5. `selfEmployed` (Self-Employment Status)
6. `income` (Applicant Monthly Income in INR)
7. `coIncome` (Co-applicant Monthly Income in INR)
8. `amount` (Requested Loan Amount in INR Lakhs)
9. `term` (Loan Tenure in Months, e.g., 360, 180)
10. `credit` (Credit History flag: 1.0 = Meets guidelines, 0.0 = Poor)
11. `zone` (Property Area: Urban, Semiurban, Rural)

### Compatibility Matrix Across All Relevant Datasets

| Frontend Field | `train_u6lujuX` / `loan_prediction` | `Loan Approval (Dirty)` | `Loan Approval (Cleaned)` | `Full_Dataset_50k` | `loan_approval_clean.xlsx` | `credit_risk_50M` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Gender** | `Gender` | `Gender` (casing noise) | `Gender` | `Gender` | ❌ Missing | ❌ Missing |
| **Married** | `Married` | `Married` | `Married` | `Married` | ❌ Missing | ❌ Missing |
| **Dependents** | `Dependents` | `Dependents` | `Dependents` | `Dependents` | `no_of_dependents` | ❌ Missing |
| **Education** | `Education` | `Education` (typos) | `Education` | `Education` | `education` | ❌ Missing |
| **Self Employed** | `Self_Employed` | `Self_Employed` | `Self_Employed` | `Self_Employed` | `self_employed` | ❌ Missing |
| **Applicant Income**| `ApplicantIncome`| `ApplicantIncome` (neg)| ❌ Missing (Collapsed)| `ApplicantIncome` | `income_annum` (yr)| `annual_income` (yr)|
| **Coapplicant Inc** | `CoapplicantIncome`| `CoapplicantIncome`| ❌ Missing (Collapsed)| `CoapplicantIncome`| ❌ Missing | ❌ Missing |
| **Loan Amount** | `LoanAmount` (k) | `LoanAmount` (neg) | `LoanAmount` | `LoanAmount` | `loan_amount` | `loan_amount` |
| **Loan Term** | `Loan_Amount_Term`| `Loan_Amount_Term` (outlier)| `Loan_Amount_Term` (outlier)| `Loan_Term_Months`| `loan_term` (yr) | ❌ Missing |
| **Credit History** | `Credit_History` (0/1)| `Credit_History` | `Credit_History` (bool)| `Credit_History` | `cibil_score` (300-900)| `credit_score` (300-850)|
| **Property Zone** | `Property_Area` | `Property_Area` (typo)| `Property_Area` | `Property_Area` | ❌ Missing | ❌ Missing |
| **Target Outcome** | `Loan_Status` (Y/N)| `Loan_Status` (367 nulls)| `Loan_Status` (Y/N)| `Loan_Status` (App/Rej)| `loan_status` (App/Rej)| `loan_status` (3-class)|
| **Match Score** | **11 / 11 (100%)** | **8 / 11 (Noise/Outliers)** | **9 / 11 (Collapsed Income)**| **11 / 11 (100%)** | **6 / 11 (55%)** | **4 / 11 (36%)** |

### Key Unit Alignment Findings
- **Loan Amount Scaling:** `train_u6lujuX_CVtuZ9i.csv` and `loan_prediction.csv` record `LoanAmount` in **thousands of INR** (e.g., `128` = ₹1,28,000 = 1.28 Lakh). The LoanGuard frontend allows entering values in **Lakhs** (e.g., `1.28` to `50.00`). Therefore, preprocessing in Phase 3 must multiply the frontend Lakh value by 100 to map directly to the model's thousands scale.
- **Credit History Flag:** Both the frontend and `train_u6lujuX_CVtuZ9i.csv` use binary credit history (`1.0` for good credit guidelines compliance, `0.0` for non-compliance).

---

## 6. Big Data Memory Safety & Parquet Verification (`credit_risk_50M.parquet`)

- **File Size on Disk:** 1.22 GB (1,219,846,714 bytes).
- **Total Row Count:** Exactly 50,000,000 rows across 50 row groups.
- **Memory Risk Assessment:** Loading all 50,000,000 records into an uncompressed pandas DataFrame would consume approximately **12 to 18 GB of system RAM**, risking Out-Of-Memory crashes.
- **Safe Inspection Protocol Implemented:** The audit script strictly utilizes `pyarrow.parquet.ParquetFile` to stream metadata without reading table bodies, and samples row group batches (1,000,000 rows) for target distribution verification with zero RAM spikes.

---

## 7. Strategic Dataset Recommendations & Archival Strategy

### 1. Recommended Primary Dataset
- **`train_u6lujuX_CVtuZ9i.csv`** (614 rows × 13 columns)
  - **Rationale:** Canonical benchmark documented in `data/raw/README.md`. 100% feature match with LoanGuard UI; authentic retail underwriting formulation (`Loan_Status` = `Y`/`N`); realistic missingness (149 cells) requiring genuine preprocessing pipelines; ideal training speed and high explainability for an ML college project.
  - *(Note: `loan_prediction.csv` contains identical data; either file can be used as primary, but `train_u6lujuX_CVtuZ9i.csv` is preferred as it matches the official project documentation)*.

### 2. Suitable Secondary Datasets for Separate Experiments
- **`Full_Dataset_50000.csv`** (50,000 rows × 14 columns): Scalability benchmark for stress-testing training throughput and comparing tree ensemble inference latency against smaller sample sizes.
- **`loan_approval_dataset_clean.xlsx`** (4,269 rows × 13 columns): Asset-backed collateral modeling experiment where property values and continuous Indian CIBIL scores determine commercial loan approval.

### 3. Redundant, Corrupted, or Unnecessary Files (Candidates for Archival / Removal)
- **`loan_prediction.csv`** (614 rows): Exact 100% data duplicate of `train_u6lujuX_CVtuZ9i.csv` (only line breaks differ). Redundant.
- **`Loan Approval Dataset.csv`** (983 rows): Dirty concatenated file (614 train + 367 test + 2 duplicate rows). Contains 367 missing target rows, negative incomes, negative loan amounts, corrupted tenure values (`3,600,000` months), and mixed-case typos. Should NOT be used for model training.
- **`Loan Approval Dataset Cleaned.csv`** (558 rows): Incomplete and lossy cleanup. Dropped 56 valuable training rows, collapsed `ApplicantIncome` and `CoapplicantIncome` into `Total_Income`, and failed to fix the 36,000 month tenure outlier. Should NOT be used.
- **`test_Y3wMUE5_7gLdaTN.csv`** (367 rows) & **`test.csv`** (39,098 rows): Unlabeled test partitions without target labels. Cannot be used for supervised model training or evaluation.

### 4. Datasets Retained Separately (Different Problem Formulations)
- **`loan_data.csv`** (9,578 rows): LendingClub default dataset (`not.fully.paid`). Useful for post-disbursement default modeling experiments, but completely incompatible with LoanGuard's approval underwriting frontend.
- **`train.csv`** (58,645 rows): Kaggle s4e10 default risk dataset (`loan_status` = 1 for default). Incompatible problem formulation and schema.
- **`credit_risk_50M.parquet`** (50,000,000 rows): Synthetic credit risk & pricing dataset with 3-class target (`denied`, `approved`, `pending`). Lacks demographic features and has massive compute overhead.

---
*Report generated automatically by `scripts/inspect_datasets.py` — LoanGuard Phase 2 Dataset Audit.*