# LoanGuard: Phase 3 Exploratory Data Analysis, Data Validation & Preprocessing Report

**Document Title:** LoanGuard Phase 3 Comprehensive EDA & Preprocessing Specification  
**System Name:** LoanGuard — ML-Based Loan Approval Prediction System  
**Date:** October 26, 2026  
**Status:** Verified & Complete  
**Target Audience:** Academic Evaluators, Senior ML Engineers, and Data Scientists  

---

## 1. Executive Summary

Phase 3 of the **LoanGuard** project establishes the empirical data science foundation for automated loan approval prediction. Following the code and frontend stabilization completed in Phase 1 and dataset consolidation in Phase 2, this phase conducted:
1. In-depth statistical profiling and exploratory data analysis of the primary dataset (`data/raw/train_u6lujuX_CVtuZ9i.csv`, 614 rows × 13 columns).
2. Data quality, integrity, and anomaly screening across all 13 columns.
3. A formal contract mapping between the React prediction form inputs and dataset feature schemas (`docs/feature_mapping.md`).
4. Resolution of data-unit discrepancies (scaling loan amounts from Lakhs to Thousands).
5. Implementation of a leak-free scikit-learn preprocessing pipeline architecture (`ml/preprocessing.py`).
6. Automated test suite execution (`tests/test_preprocessing.py`) covering imputation, encoding, unseen categories, and leakage prevention.

**Strict Scope Boundary Adherence:** In accordance with Phase 3 constraints, **no predictive classifier was trained**, no hyperparameter tuning was performed, no predictive accuracy claims were fabricated, and raw datasets were left untouched.

---

## 2. Repository & Dataset Inventory

The repository data directory structure contains two active tiers: `data/raw/` for retained active datasets and `data/archive/` for redundant/defective legacy files.

| Dataset Path | Approximate Size | Rows | Columns | Purpose / Evaluation Assessment | Status |
|---|---|---:|---:|---|---|
| `data/raw/train_u6lujuX_CVtuZ9i.csv` | 38.0 KB | 614 | 13 | Primary supervised training dataset for loan approval | **Selected Primary** |
| `data/raw/test_Y3wMUE5_7gLdaTN.csv` | 22.0 KB | 367 | 12 | Corresponding unlabeled test set (no `Loan_Status`) | Retained (Evaluation benchmark) |
| `data/raw/Full_Dataset_50000.csv` | 4.0 MB | 50,000 | 26 | Different schema, banking domain; incompatible feature contract | Retained (Separate study) |
| `data/raw/loan_approval_dataset_clean.xlsx` | 256.3 KB | 4,269 | 13 | CIBIL score & asset-heavy schema; separate lending model | Retained (Separate study) |
| `data/raw/credit_risk_50M.parquet` | 1.22 GB | 50,000,000 | 11 | Synthetic credit risk benchmark; unsuited for college core task | Retained (Large benchmark) |
| `data/raw/train.csv` | 3.56 MB | 58,645 | 30 | Vehicle/personal loan default task (`loan_default`); different objective | Retained (Separate task) |
| `data/raw/test.csv` | 2.30 MB | 39,098 | 29 | Unlabeled test set for default prediction task | Retained (Separate task) |
| `data/raw/loan_data.csv` | 751.3 KB | 9,578 | 14 | Lending Club loan repayment task (`not.fully.paid`); different task | Retained (Separate task) |
| `data/archive/loan_prediction.csv` | 37.4 KB | 614 | 13 | 100% byte-for-byte duplicate of `train_u6lujuX_CVtuZ9i.csv` | Archived |
| `data/archive/Loan Approval Dataset.csv` | 60.2 KB | 983 | 11 | Data quality concerns; inconsistent schemas | Archived |
| `data/archive/Loan Approval Dataset Cleaned.csv` | 37.0 KB | 558 | 10 | Processed subset with lost raw feature semantics | Archived |

---

## 3. Primary Dataset Selection & Rationale

`data/raw/train_u6lujuX_CVtuZ9i.csv` was selected as the sole primary dataset for the initial LoanGuard model based on the following verified criteria:
1. **Target Alignment:** The target column `Loan_Status` explicitly captures loan approval decisions (`Y` for approved, `N` for rejected), matching the core product mission.
2. **Frontend Compatibility:** The 11 feature columns map 1:1 to the 11 input fields on the existing LoanGuard React prediction form.
3. **No Target Leakage:** Features represent information strictly available at the time of initial application underwriting.
4. **Appropriate College Scope:** 614 rows provide an ideal scale for thorough exploratory data analysis, pipeline debugging, and reproducible cross-validation without memory or computational overhead.
5. **No Artificial Merging:** In accordance with machine learning integrity principles, unrelated datasets (such as `train.csv` or `Full_Dataset_50000.csv`) were NOT combined with this dataset.

---

## 4. Dataset Dimensions & Target Distribution

- **Total Rows:** 614
- **Total Columns:** 13
- **Target Column:** `Loan_Status`
- **Class Breakdown:**
  - Approved (`Y`): 422 applicants (**68.73%**)
  - Rejected (`N`): 192 applicants (**31.27%**)
- **Class Imbalance Ratio:** $2.20 : 1$

```text
Target Class Distribution:
Y (Approved): [====================================] 422 (68.7%)
N (Rejected): [================] 192 (31.3%)
Total:        614 (100.0%)
```

**Evaluation Implication:** Because the baseline approval rate is $68.7\%$, a naive model predicting approval for all applicants would achieve $68.7\%$ raw accuracy. Therefore, future model evaluations in Phase 4 must emphasize ROC-AUC, Balanced Accuracy, Precision, Recall, and minority-class F1-score rather than raw accuracy.

---

## 5. Missing-Value Analysis

Seven of the 13 columns contain missing cells, totaling 149 missing values:

| Column Name | Missing Count | Missing Percentage | Data Type | Imputation Strategy in Pipeline |
|---|---:|---:|---|---|
| `Credit_History` | 50 | 8.14% | float64 (Binary indicator) | Most frequent (`1.0`) |
| `Self_Employed` | 32 | 5.21% | object (Binary string) | Most frequent (`'No'`) |
| `LoanAmount` | 22 | 3.58% | float64 (Thousands INR) | Median (`128.0`) |
| `Dependents` | 15 | 2.44% | object (Discrete string) | Most frequent (`'0'`) |
| `Loan_Amount_Term` | 14 | 2.28% | float64 (Months) | Median (`360.0`) |
| `Gender` | 13 | 2.12% | object (Categorical string) | Most frequent (`'Male'`) |
| `Married` | 3 | 0.49% | object (Binary string) | Most frequent (`'Yes'`) |
| `Loan_ID` | 0 | 0.00% | object (Identifier) | None (Dropped from $X$) |
| `Education` | 0 | 0.00% | object (Binary string) | None (Complete) |
| `ApplicantIncome` | 0 | 0.00% | int64 (Monthly INR) | None (Complete) |
| `CoapplicantIncome`| 0 | 0.00% | float64 (Monthly INR) | None (Complete) |
| `Property_Area` | 0 | 0.00% | object (Categorical string) | None (Complete) |
| `Loan_Status` | 0 | 0.00% | object (Target) | Complete (No imputation needed) |

**Key Finding:** The target variable `Loan_Status` has zero missing values. Imputation is required exclusively on predictive features within the scikit-learn preprocessing pipeline.

---

## 6. Duplicate & Identifier Analysis

- **Full Duplicate Rows:** 0 rows (0.0%). Every record is distinct.
- **Identifier Column:** `Loan_ID` contains 614 unique string identifiers starting with the prefix `LP` (from `LP001002` to `LP002990`).
- **Duplicate Identifiers:** 0 duplicate IDs.
- **Action Taken:** `Loan_ID` was explicitly excluded from the model feature matrix $X$ to prevent identifier overfitting.

---

## 7. Data Quality & Integrity Findings

1. **Dependents Formatting (`'3+'`):** The `Dependents` column represents count of dependents but stores the string `'3+'` for 51 applicants (8.3%). In `ml/preprocessing.py`, this is treated categorically with One-Hot Encoding, which preserves the distinct non-linear signal without ad-hoc numeric conversions.
2. **Coapplicant Income Zeros:** 273 applicants (44.5%) have `CoapplicantIncome == 0.0`. This is valid and reflects single-income households rather than missing data.
3. **Severe Income Skewness:**
   - `ApplicantIncome` ranges from ₹150 to ₹81,000, with a mean of ₹5,403.5 and median of ₹3,812.5 (positive skewness = 6.54).
   - `CoapplicantIncome` ranges from ₹0 to ₹41,667, with a mean of ₹1,621.2 and median of ₹1,188.5 (positive skewness = 7.43).
   - Consequently, median imputation was implemented rather than mean imputation to protect against outlier distortion.
4. **Loan Amount Distribution:**
   - `LoanAmount` ranges from $9.0$ to $700.0$ (thousands of INR), with a median of $128.0$ and mean of $146.4$.
5. **Loan Tenure Dominance:**
   - 512 out of 600 non-null records (85.3%) have `Loan_Amount_Term == 360` (30 years). Only 44 have 180 months (15 years), and 15 have 480 months (40 years).
6. **No Corrupted Characters:** No trailing whitespace or broken encoding was detected in categorical columns.

---

## 8. Exploratory Analysis & Visualization Interpretations

All 8 figures were generated programmatically by `ml/eda.py` and saved to `reports/figures/`.

### Chart 1: Target Distribution (`reports/figures/01_target_distribution.png`)
- **Visual:** Side-by-side bar chart and pie chart displaying class counts and percentages.
- **Interpretation:** The dataset contains 422 approvals (68.7%) and 192 rejections (31.3%). Class imbalance is moderate ($2.2:1$). Stratified sampling must be enforced during cross-validation.

### Chart 2: Missing Values Summary (`reports/figures/02_missing_values.png`)
- **Visual:** Horizontal bar chart listing the 7 features with missing data and their respective counts and percentages.
- **Interpretation:** `Credit_History` has the highest missing rate (8.14%, 50 cells), followed by `Self_Employed` (5.21%, 32 cells). Imputation strategies are critical, especially for credit history.

### Chart 3: Categorical Feature Distributions (`reports/figures/03_categorical_features.png`)
- **Visual:** 6-panel grid displaying counts for `Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, and `Property_Area`.
- **Interpretation:**
  - `Gender`: 489 Male (79.6%), 112 Female (18.2%), 13 missing (2.1%).
  - `Married`: 398 Married (64.8%), 213 Single (34.7%), 3 missing (0.5%).
  - `Dependents`: 0 dependents is most common (345, 56.2%), followed by 1 (102), 2 (101), and 3+ (51).
  - `Education`: 480 Graduates (78.2%) vs 134 Not Graduate (21.8%).
  - `Self_Employed`: 500 Salaried/No (81.4%) vs 82 Self-Employed (13.4%).
  - `Property_Area`: Well balanced across Semiurban (233, 38.0%), Urban (202, 32.9%), and Rural (179, 29.2%).

### Chart 4: Numerical Distributions & Outliers (`reports/figures/04_numerical_distributions.png`)
- **Visual:** Histograms with KDE curves (top row) and horizontal boxplots (bottom row) for `ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, and `Loan_Amount_Term`.
- **Interpretation:** Highlights severe positive skewness in applicant income and coapplicant income with extensive outlier points above ₹20,000/mo. Loan amounts show moderate right skewness up to ₹7,00,000.

### Chart 5: Target Relationships (`reports/figures/05_target_relationships.png`)
- **Visual:** Bar charts depicting empirical loan approval percentages across each categorical predictor, plotted against the overall 68.7% base rate.
- **Interpretation:**
  - `Credit_History`: **The single strongest empirical predictor in the dataset.** Applicants meeting guidelines (`1.0`) have a **79.58%** approval rate (378 approved, 97 rejected). Applicants not meeting guidelines (`0.0`) have only a **7.87%** approval rate (7 approved, 82 rejected).
  - `Property_Area`: Semiurban properties achieve the highest approval rate (**76.82%**), followed by Urban (**65.84%**) and Rural (**61.45%**).
  - `Education`: Graduates achieve **70.83%** approval vs Not Graduate at **61.19%**.
  - `Married`: Married applicants achieve **71.61%** approval vs Single at **62.91%**.
  - `Gender`: Male (**69.33%**) vs Female (**66.96%**) shows negligible difference (~2.4%).
  - `Self_Employed`: No (**68.60%**) vs Yes (**68.29%**) shows virtually zero empirical difference.

### Chart 6: Financial Metrics by Approval Outcome (`reports/figures/06_financial_by_target.png`)
- **Visual:** Boxplots comparing `ApplicantIncome`, `CoapplicantIncome`, `TotalIncome`, and `LoanAmount` between approved and rejected applicants.
- **Interpretation:**
  - Approved applicants have a median applicant income of ₹3,812.5, whereas rejected applicants have a median of ₹3,833.5. Counterintuitively, raw applicant income does not separate approvals from rejections.
  - However, median **co-applicant income** is ₹1,239.5 for approved applicants compared to only ₹268.0 for rejected applicants. Secondary income presence provides critical underwriting support.
  - Median loan amounts are virtually identical: ₹1,26,000 (approved) vs ₹1,29,000 (rejected).

### Chart 7: Numerical Correlation Heatmap (`reports/figures/07_numerical_correlation.png`)
- **Visual:** Correlation matrix strictly across continuous financial features (`ApplicantIncome`, `CoapplicantIncome`, `TotalIncome`, `LoanAmount`, `Loan_Amount_Term`). Identifier strings and nominal category codes were strictly excluded.
- **Interpretation:**
  - `ApplicantIncome` and `LoanAmount` have a moderate positive correlation ($r = 0.571$). Higher earners request larger principal amounts.
  - `CoapplicantIncome` and `LoanAmount` have a mild positive correlation ($r = 0.189$).
  - `Loan_Amount_Term` has virtually zero linear correlation with income or loan amount ($|r| < 0.06$).

### Chart 8: Household Income vs Loan Amount (`reports/figures/08_income_vs_loanamount.png`)
- **Visual:** Scatter plot of household total income versus requested loan amount, color-coded by loan status.
- **Interpretation:** Illustrates that rejections occur across all income levels and loan sizes, reinforcing that approval is governed primarily by credit history adherence rather than raw requested amount.

---

## 9. Feature Relationships & Descriptive vs Causal Distinctions

**Critical Methodological Principle:** All observed associations are strictly descriptive statistical correlations within this sample, not causal proofs.
- The strong association between `Credit_History` and `Loan_Status` reflects bank underwriting policy criteria (i.e., non-performing loans disqualify applicants by rule), rather than an abstract probabilistic propensity.
- The slight gender approval difference ($69.3\%$ Male vs $66.9\%$ Female) must not be interpreted as causal bias without controlling for confounding variables (such as co-applicant income and credit history).

---

## 10. Frontend-to-Dataset Compatibility Findings

The complete contract is formalized in `docs/feature_mapping.md`. Key findings:
1. **Field Completeness:** All 11 inputs collected on the React prediction form correspond directly to features in the primary dataset.
2. **Category Harmonization:**
   - Frontend `"Semi-Urban"` requires hyphen stripping to match dataset `"Semiurban"`.
   - Frontend `"Single"` maps to dataset `Married == "No"`.
   - Frontend `"Prefer not to say"` (Gender) and `"Unknown"` (Credit) map cleanly to `np.nan` for pipeline imputation.
3. **Zero Frontend Modifying Required:** Transformations are handled inside the Python pipeline mapper `map_frontend_to_model_input()`, preserving existing frontend stability.

---

## 11. Data-Unit Verification

1. **Loan Amount Unit Scaling:**
   - Frontend input specifies `"lakh"` (e.g., 25 lakh = ₹25,00,000).
   - Primary dataset specifies loan amounts in **Thousands of INR** (median = 128 = ₹1,28,000).
   - **Conversion Formula:** $\text{LoanAmount} = \text{amount (lakh)} \times 100$.
   - *Example:* A 25 lakh request converts to $2,500$ in dataset units.
2. **Income Currency & Frequency:**
   - Both systems operate on **monthly INR**.
3. **Amortization Tenure:**
   - Both systems operate on **months** (`60`, `120`, `180`, `240`, `360`).

---

## 12. Preprocessing Pipeline Architecture

The reusable preprocessing module is implemented in `ml/preprocessing.py`:
- **Function:** `create_preprocessing_pipeline(scale_numeric=True)`
- **Structure:** `ColumnTransformer` composed of:
  1. `numerical_pipeline`: `SimpleImputer(strategy='median')` followed by `StandardScaler()`.
  2. `categorical_pipeline`: `SimpleImputer(strategy='most_frequent')` followed by `OneHotEncoder(handle_unknown='ignore', sparse_output=False)`.
  3. `binary_pipeline`: `SimpleImputer(strategy='most_frequent')` for `Credit_History`.
- **Output:** Dense NumPy matrix, dimension-stable, resistant to missing cells and unseen categories.

---

## 13. Leakage Prevention Strategy

To ensure zero data leakage between development phases:
1. **Pipeline Instantiation:** The returned pipeline is strictly **UNFITTED**.
2. **Feature Separation:** Target column `Loan_Status` and identifier `Loan_ID` are excluded before transformation.
3. **Split Protocol for Phase 4:** The dataset must be partitioned using `StratifiedKFold` or `train_test_split(stratify=y)` *before* calling `fit()` on the pipeline.
4. **Automated Verification:** Verified by unit test `test_leakage_safe_transformation`, confirming test fold imputation derives strictly from training fold parameters.

---

## 14. Known Limitations & Project Risks

1. **Dataset Size:** 614 rows is small for high-capacity non-linear models. Complex gradient boosting algorithms risk overfitting; regularized linear baselines and shallow random forests are recommended.
2. **Simplified Credit Metric:** `Credit_History` is binary ($0/1$). Real-world underwriting incorporates continuous credit scores and debt-to-income (DTI) ratios.
3. **Historical Wage Deflation:** Early-2010s incomes in the dataset are lower than current 2026 salary scales.

---

## 15. Recommended Next Steps for Phase 4

When Phase 4 begins:
1. Implement a cross-validated model benchmarking script (`ml/train.py`).
2. Train baseline classifiers:
   - Logistic Regression (with $L_2$ regularization)
   - Decision Tree Classifier (max depth constrained)
   - Random Forest Classifier (balanced class weights)
3. Evaluate models strictly on 5-Fold Stratified Cross-Validation using ROC-AUC, Balanced Accuracy, Precision, Recall, and minority-class F1-score.
4. Serialize the best-performing pipeline into `backend/model/loan_model.joblib`.

---

## 16. Reproduction Commands

All Phase 3 analyses and tests can be reproduced using these commands:

```bash
# 1. Run the dataset inspection utility
python scripts/inspect_datasets.py

# 2. Generate all 8 exploratory data analysis figures
python ml/eda.py

# 3. Execute Phase 3 unit tests
python tests/test_preprocessing.py

# 4. Execute the full Python test suite
python -m unittest discover tests

# 5. Verify frontend unit test suite remains green
npm test --prefix frontend
```

---

## 17. Automated Test Results

The full test suite was executed in the workspace environment:

```text
> python -m unittest discover tests
.........................
----------------------------------------------------------------------
Ran 25 tests in 3.220s

OK (25 passed, 0 failed, 0 errors)
```

- **Preprocessing & Validation Tests:** 11 / 11 passed (`tests/test_preprocessing.py`).
- **Dataset Inspection Tests:** 14 / 14 passed (`tests/test_inspect_datasets.py`).
- **Frontend TypeScript Tests:** 30 / 30 passed (`npm test --prefix frontend`).
- **Total Workspace Automated Tests:** 55 / 55 passed.
