# LoanGuard — Dataset Selection & Recommendation Document (Phase 2)

**Document Date:** October 25, 2026  
**Author:** Senior Machine Learning Engineer & Data Scientist  
**Scope:** Phase 2 Dataset Comparative Evaluation & Selection Recommendation  
**Project:** LoanGuard — ML-Based Loan Approval Prediction System  

---

## 1. Objective & Decision Criteria

LoanGuard's primary objective is to predict **whether a retail loan application is likely to be approved or rejected at the point of underwriting**, based on applicant demographics, financial profile, loan parameters, credit history, and property location.

To select the most defensible dataset, four candidate datasets were evaluated against nine objective criteria:

1. **Objective Alignment:** Direct representation of the loan approval decision ($Y$ vs. $N$).
2. **Target Integrity:** Presence and validity of ground-truth target labels.
3. **Frontend Schema Compatibility:** Degree of concordance with the existing LoanGuard form fields without requiring form redesign.
4. **Data Authenticity:** Real-world variance and realistic correlations versus artificial/synthetic regularities.
5. **Sample Size & Manageability:** Adequate statistical power for a college-level project without bloated synthetic noise.
6. **Data Quality & Completeness:** Transparent missingness requiring industry-standard imputation vs. unrealistic perfection.
7. **Leakage & Bias Risks:** Absence of target-leaking identifiers or trivial rule-based dependencies.
8. **Provenance & Licensing Confidence:** Verifiable educational or open competition dataset origin.
9. **Academic & Viva Defensibility:** Defensibility before college evaluators, viva panels, and external reviewers.

---

## 2. Comparative Evaluation Matrix (Including New Datasets)

| Evaluation Criterion | Candidate A: `train_u6lujuX_CVtuZ9i.csv` | Candidate B: `loan_prediction.csv` (New) | Candidate C: `Loan Approval Dataset.csv` (New) | Candidate D: `Loan Approval Dataset Cleaned.csv` (New) | Candidate E: `Full_Dataset_50000.csv` | Candidate F: `loan_approval_dataset_clean.xlsx` | Candidate G: `loan_data.csv` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Prediction Target** | `Loan_Status` (`Y`/`N`) | `Loan_Status` (`Y`/`N`) | `Loan_Status` (367 missing NaNs) | `Loan_Status` (`Y`/`N`) | `Loan_Status` (App/Rej) | `loan_status` (App/Rej) | `not.fully.paid` (`0`/`1`) |
| **Objective Alignment** | **100% High** (Approval) | **100% High** (Approval) | **Compromised** (37.3% unlabelled) | **Moderate** (56 rows lost) | **High** (Approval) | **Moderate** (Asset-backed) | **Zero** (Default risk) |
| **Data Authenticity** | **Authentic** (Real noise) | **Authentic** (Identical) | **Corrupted / Dirty Practice** | **Ad-hoc Lossy Cleanup** | **Synthetic** (Uniform) | **Authentic** (Asset records) | **Authentic** (P2P Default) |
| **Frontend Compatibility**| **100% Match** (11/11) | **100% Match** (11/11) | **Partial** (8/11 + severe noise) | **Partial** (9/11 - collapsed income) | **Partial** (Contains Age) | **Low** (55% - assets/CIBIL) | **Zero** (FICO/Revolving) |
| **Sample Size** | 614 labeled rows | 614 labeled rows | 983 rows (only 616 labeled) | 558 labeled rows | 50,000 rows | 4,269 rows | 9,578 rows |
| **Missing Cells** | 149 cells (7 features) | 149 cells (7 features) | 620 cells (10 features) | 98 cells (5 features) | 0 cells | 0 cells | 0 cells |
| **Target Distribution** | 68.7% Y / 31.3% N | 68.7% Y / 31.3% N | 43.0% Y / 19.6% N / 37.3% NaN | 67.9% Y / 32.1% N | 55.4% App / 44.6% Rej | 62.2% App / 37.8% Rej | 84.0% Paid / 16.0% Def |
| **Data Quality Issues** | Normal collection noise | Normal collection noise | Negative income/loan, 3.6M tenure, typos | 36,000-mo tenure, collapsed income | Artificial uniformity | 28 negative asset values | None |
| **Verdict** | **SELECTED PRIMARY** | **Exact Duplicate of Primary** | **REJECTED (Corrupted)** | **REJECTED (Lossy / Incomplete)**| **Secondary Benchmark** | **Secondary Collateral** | **Archived (Default)** |

---

## 3. In-Depth Candidate Analysis

### 3.1 Candidate A: `train_u6lujuX_CVtuZ9i.csv` (Confirmed Primary Dataset)
- **Strengths:**
  - Matches the established Kaggle/Analytics Vidhya Loan Prediction Problem benchmark documented in `data/raw/README.md`.
  - All 11 predictor variables (`Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`, `Credit_History`, `Property_Area`) map 1-to-1 to the existing LoanGuard form fields.
  - Realistic feature correlations: `Credit_History` strongly predicts outcome (79.6% approval with credit history vs. 7.9% without), reflecting genuine credit underwriting principles.
  - Demographics show realistic variance (e.g. right-skewed income with median ₹3,812 and outliers up to ₹81,000).
  - The presence of 149 missing values provides a genuine opportunity to demonstrate proper preprocessing pipelines (`SimpleImputer` with `strategy='median'` for numeric, `strategy='most_frequent'` for categorical) without data leakage in Phase 3.
- **Trade-Offs & Limitations:**
  - Sample size is modest (614 rows). This requires stratified cross-validation (`StratifiedKFold`) and careful regularization to avoid overfitting.
  - `LoanAmount` is recorded in thousands, requiring a straightforward $100\times$ unit conversion from the frontend's Lakh input.

### 3.2 Candidate B: `loan_prediction.csv` (Exact Duplicate of Primary)
- **Investigation Finding:** Cell-by-cell comparison confirms `df.equals(train_u6lujuX_CVtuZ9i) == True`. It has the identical 614 rows, 13 columns, identical missing value counts (149 cells), and identical values. The only difference is Unix line breaks (`\n`) vs Windows line breaks (`\r\n`).
- **Verdict:** Functionally interchangeable with Candidate A, but redundant. Retain `train_u6lujuX_CVtuZ9i.csv` as the primary reference because it matches project documentation.

### 3.3 Candidate C: `Loan Approval Dataset.csv` (Rejected as Corrupted Practice Set)
- **Investigation Finding:** Formed by naively concatenating the 614-row training set and the 367-row unlabeled test set, plus 2 accidental duplicate rows at the end (`LP001028`, `LP001029`), totaling 983 rows.
- **Critical Flaws & Rejection Rationale:**
  - **Severe Target Contamination:** 367 rows (37.3%) have `Loan_Status` = NaN because test rows without ground-truth labels were blindly merged.
  - **Injected Outliers & Errors:** Negative income (`ApplicantIncome = -30`), negative loan amount (`LoanAmount = -115`), extreme tenure corruption (`Loan_Amount_Term = 36,000` and `3,600,000` months = 300,000 years).
  - **Dirty Categoricals:** Mixed casing and typos (`Male`, `male`, `M`, `graduate`, `Not-Graduate`, `rban`).
  - **Verdict:** Unfit for training.

### 3.4 Candidate D: `Loan Approval Dataset Cleaned.csv` (Rejected as Incomplete & Lossy)
- **Investigation Finding:** An ad-hoc attempt to clean `Loan Approval Dataset.csv`.
- **Critical Flaws & Rejection Rationale:**
  - **Information Loss (Collapsed Income):** Discarded separate `ApplicantIncome` and `CoapplicantIncome` columns and collapsed them into `Total_Income`. This directly breaks compatibility with the LoanGuard frontend, which collects both fields independently.
  - **Data Loss:** Dropped 56 valid training rows (reducing 614 rows to 558).
  - **Residual Corruption:** Failed to fix tenure outliers (`Loan_Amount_Term = 36000.0` is still present!). Still contains 98 missing cells.
  - **Deceptive Naming:** It is NOT a cleaned version of `loan_approval_dataset_clean.xlsx`.
  - **Verdict:** Unfit for training.

### 3.5 Candidate E: `Full_Dataset_50000.csv` (Retained as Secondary Scalability Benchmark)
- **Strengths:** 50,000 rows, useful for stress-testing pipeline throughput, inference latency, and batch processing.
- **Role:** Kept in `data/raw/` strictly for secondary large-scale tabular benchmarking experiments.

### 3.6 Candidate F: `loan_approval_dataset_clean.xlsx` (Retained as Secondary Collateral Experiment)
- **Strengths:** 4,269 rows with Indian CIBIL scores (300-900) and real-estate asset valuations.
- **Role:** Useful for alternative research into asset-backed commercial loan underwriting, but incompatible with the current demographic-focused frontend.

### 3.7 Candidate G: `loan_data.csv` & `train.csv` (Archived — Problem Mismatch)
- **Rejection Rationale:** Both datasets predict post-disbursement default (`not.fully.paid` / `loan_status` = 1 for default), which represents a different stage of the credit lifecycle. Retain strictly as archival references.

---

## 4. Role of the Unlabeled Test Split (`test_Y3wMUE5_7gLdaTN.csv`)

- The test set contains 367 applications with the identical 12-feature schema as `train_u6lujuX_CVtuZ9i.csv`, but lacks target labels (`Loan_Status`).
- **Strict Rule for Phase 3:** This test file must **never** be merged with the training set, nor should pseudo-labels be fabricated.
- **Intended Role:** In Phase 4/5, it can serve as an out-of-sample batch inference verification set to test pipeline robustness on unseen real-world records.

---

## 5. Formal Recommendation Summary

### 1. Primary Dataset:
**`data/raw/train_u6lujuX_CVtuZ9i.csv` is selected as the Primary Dataset for LoanGuard.**
*(Alternatively, `loan_prediction.csv` may be used as a drop-in alias since its data is 100% identical)*.

### 2. Secondary Datasets:
- **`Full_Dataset_50000.csv`**: Large-scale throughput and inference speed benchmark.
- **`loan_approval_dataset_clean.xlsx`**: Asset-backed underwriting experiment.

### 3. Files to Archive / Exclude:
- `Loan Approval Dataset.csv`: Corrupted practice set.
- `Loan Approval Dataset Cleaned.csv`: Incomplete lossy cleanup.
- `loan_data.csv` & `train.csv`: Default risk datasets.
- `credit_risk_50M.parquet`: 50M synthetic multi-outcome benchmark.

---

## 6. Preprocessing Strategy Documented for Phase 3

When Phase 3 begins (upon user approval), the following reconciliation rules will be implemented in the scikit-learn preprocessing pipeline:

1. **Identifier Exclusion:** Drop `Loan_ID` from the feature matrix $X$.
2. **Target Encoding:** Map `Loan_Status`: `Y` $\rightarrow$ `1`, `N` $\rightarrow$ `0`.
3. **Categorical Imputation:** Impute `Gender`, `Married`, `Dependents`, `Self_Employed`, and `Credit_History` using mode (`SimpleImputer(strategy='most_frequent')`).
4. **Numerical Imputation:** Impute `LoanAmount` and `Loan_Amount_Term` using median (`SimpleImputer(strategy='median')`).
5. **Loan Amount Unit Alignment:** Apply $\text{LoanAmount (thousands)} = \text{amount (lakh)} \times 100$ during inference.
6. **Category Encoding:** One-Hot Encode categorical features (`Gender`, `Married`, `Education`, `Self_Employed`, `Property_Area`) with `handle_unknown='ignore'`.
7. **Ordinal / Pass-Through:** `Dependents` mapped to integers (`0, 1, 2, 3`), `Credit_History` retained as binary float.
8. **Pipeline Encapsulation:** Bundle all transformations into a single `ColumnTransformer` fit strictly on the training fold within a stratified split (`StratifiedKFold(n_splits=5)` or 80/20 `train_test_split(stratify=y)`).

