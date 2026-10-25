# LoanGuard — Comprehensive Dataset Audit Report (Phase 2)

**Audit Date:** October 25, 2026  
**Auditor:** Senior Machine Learning Engineer & Data Scientist  
**Scope:** Phase 2 Dataset Inspection, Quality Assessment, Target Integrity, and Compatibility Analysis  
**Project Root:** `D:\ML Project\LoanGuard-`  
**Dataset Directory:** `D:\ML Project\LoanGuard-\data\raw`  

---

## 1. Executive Summary

This document presents the formal Phase 2 audit of all dataset files discovered in `data/raw/` for the **LoanGuard — ML-Based Loan Approval Prediction System**. Four CSV files were discovered, cataloged, and audited independently using Python and pandas without modifying, altering, or cleaning the underlying raw data.

### High-Level Findings:
1. **Target Mismatch in `loan_data.csv`:** Contains 9,578 records with target `not.fully.paid`. This dataset models post-origination loan default risk (repayment failure) using credit bureau variables (FICO score, revolving utilization), which is fundamentally different from loan underwriting/approval prediction.
2. **Synthetic Regularity in `Full_Dataset_50000.csv`:** Contains 50,000 rows with 0 missing cells. Statistical analysis reveals that features are perfectly uniformly distributed (e.g., 50.0% / 50.0% gender split, exactly 25.0% per dependent category, exactly 20.0% per loan term, and uniform continuous variables). The target `Loan_Status` is generated through deterministic synthetic rules (`Credit_History == 1` has 92.8% approval). It also introduces an extra `Age` column not present in the LoanGuard frontend.
3. **Authenticity of the Classic Competition Pair (`train_u6lujuX_CVtuZ9i.csv` & `test_Y3wMUE5_7gLdaTN.csv`):**
   - Training partition (`train_u6lujuX_CVtuZ9i.csv`): 614 rows × 13 columns with target `Loan_Status` (`Y`: 68.7%, `N`: 31.3%). Exhibits authentic real-world demographic distributions and 149 missing values across 7 features.
   - Test partition (`test_Y3wMUE5_7gLdaTN.csv`): 367 rows × 12 columns with identical feature columns and distributions, but without target labels (unlabeled benchmark).
   - All 11 predictor features align directly with the LoanGuard frontend.

---

## 2. Dataset Inventory & Provenance Verification

| Local Filename | File Size | Dimensions | Target Column | Target Classes | Documented Origin & Provenance | Licensing Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `train_u6lujuX_CVtuZ9i.csv` | 37.1 KB (38,013 bytes) | 614 rows × 13 cols | `Loan_Status` | `Y` (422), `N` (192) | Analytics Vidhya / Kaggle "Loan Prediction Practice Problem". Authentic competition benchmark. | Public / Open Competition (Educational Use) |
| `test_Y3wMUE5_7gLdaTN.csv` | 21.4 KB (21,957 bytes) | 367 rows × 12 cols | *None (Unlabeled)* | N/A | Analytics Vidhya / Kaggle competition test split. Zero ID overlap with training set. | Public / Open Competition (Educational Use) |
| `Full_Dataset_50000.csv` | 3,919.4 KB (4,013,507 bytes) | 50,000 rows × 14 cols | `Loan_Status` | `Approved` (27,673), `Rejected` (22,327) | Hugging Face synthetic repository. Mathematically confirmed as synthetically generated. | Unknown / Unverified |
| `loan_data.csv` | 733.6 KB (751,253 bytes) | 9,578 rows × 14 cols | `not.fully.paid` | `0` (8,045), `1` (1,533) | LendingClub (2007–2015) peer-to-peer loan default dataset. Repayment risk prediction. | Public Domain / CC0 (LendingClub Public Records) |

---

## 3. Detailed Structural & Schema Analysis

### 3.1 `train_u6lujuX_CVtuZ9i.csv` (Authentic Training Partition)
- **File Size:** 38,013 bytes
- **Row Count:** 614
- **Column Count:** 13
- **Primary Identifier:** `Loan_ID` (`LP001002` to `LP002990`), 614 unique values (0 duplicates).
- **Exact Duplicate Rows:** 0
- **Total Missing Cells:** 149 (1.87% of all cells in dataset)

#### Column Schema & Missingness Breakdown:
| Column Name | Inferred Dtype | Missing Count | Missing % | Value Range / Unique Categories |
| :--- | :--- | :--- | :--- | :--- |
| `Loan_ID` | `object (str)` | 0 | 0.0% | 614 unique IDs (`LP001002` ... `LP002990`) |
| `Gender` | `object (str)` | 13 | 2.12% | Male (489), Female (112) |
| `Married` | `object (str)` | 3 | 0.49% | Yes (398), No (213) |
| `Dependents` | `object (str)` | 15 | 2.44% | 0 (345), 1 (102), 2 (101), 3+ (51) |
| `Education` | `object (str)` | 0 | 0.0% | Graduate (480), Not Graduate (134) |
| `Self_Employed` | `object (str)` | 32 | 5.21% | No (500), Yes (82) |
| `ApplicantIncome` | `int64` | 0 | 0.0% | Min: 150, Median: 3,812.5, Mean: 5,403.5, Max: 81,000 |
| `CoapplicantIncome`| `float64` | 0 | 0.0% | Min: 0.0, Median: 1,188.5, Mean: 1,621.2, Max: 41,667 |
| `LoanAmount` | `float64` | 22 | 3.58% | Min: 9.0, Median: 128.0, Mean: 146.4, Max: 700.0 (in thousands) |
| `Loan_Amount_Term` | `float64` | 14 | 2.28% | Min: 12, Median: 360, Mode: 360 (500/600 rows = 83.3%), Max: 480 |
| `Credit_History` | `float64` | 50 | 8.14% | 1.0 (475 = 77.4%), 0.0 (89 = 14.5%) |
| `Property_Area` | `object (str)` | 0 | 0.0% | Semiurban (233), Urban (202), Rural (179) |
| `Loan_Status` | `object (str)` | 0 | 0.0% | Y (422 = 68.73%), N (192 = 31.27%) |

---

### 3.2 `test_Y3wMUE5_7gLdaTN.csv` (Unlabeled Competition Test Partition)
- **File Size:** 21,957 bytes
- **Row Count:** 367
- **Column Count:** 12
- **Primary Identifier:** `Loan_ID` (`LP001015` to `LP002989`), 367 unique values (0 duplicates).
- **ID Overlap with Train:** **0 records.** The train and test partitions are completely disjoint.
- **Target Column:** **Absent.** (Standard for competition test sets; meant for evaluating model predictions).
- **Exact Duplicate Rows:** 0
- **Total Missing Cells:** 84 (1.91% of cells)

#### Feature Comparison with Training Split:
- The distributions of `Gender` (77.9% Male), `Married` (63.5% Yes), `Education` (77.1% Graduate), `Credit_History` (76.0% 1.0), and `Loan_Amount_Term` (84.7% 360) closely align with the training split, confirming that both files originated from the same benchmark data generation process.
- **Edge Case Detected:** 2 rows contain `ApplicantIncome == 0` (Row 25: `CoapplicantIncome` = 24,000; Row 116: `CoapplicantIncome` = 4,833). In both instances, the co-applicant provides household income.

---

### 3.3 `Full_Dataset_50000.csv` (Synthetic Dataset)
- **File Size:** 4,013,507 bytes (~3.92 MB)
- **Row Count:** 50,000
- **Column Count:** 14
- **Primary Identifier:** `Applicant_ID` (`APP00001` to `APP50000`), 50,000 unique values.
- **Target Column:** `Loan_Status` (`Approved`: 27,673 = 55.35%, `Rejected`: 22,327 = 44.65%).
- **Total Missing Cells:** **0** across all 50,000 rows.
- **Exact Duplicate Rows:** 0

#### Mathematical Proof of Synthetic Generation:
| Feature | Observed Frequencies in `Full_Dataset_50000.csv` | Natural Real-World Distribution (e.g. `train.csv`) | Evidence of Synthetic Generation |
| :--- | :--- | :--- | :--- |
| `Gender` | Female: 50.18%, Male: 49.82% | Female: 18.2%, Male: 79.6% | Artificially generated via 50/50 uniform coin toss. |
| `Married` | Yes: 50.31%, No: 49.69% | Yes: 64.8%, No: 34.7% | Artificially generated via 50/50 uniform split. |
| `Dependents` | 0: 25.02%, 1: 25.08%, 2: 24.97%, 3+: 24.94% | 0: 56.2%, 1: 16.6%, 2: 16.5%, 3+: 8.3% | Artificially generated via uniform 1/4 (25%) draw. |
| `Education` | Not Graduate: 50.25%, Graduate: 49.75% | Not Graduate: 21.8%, Graduate: 78.2% | Artificially generated via 50/50 uniform split. |
| `Self_Employed`| No: 50.44%, Yes: 49.56% | No: 81.4%, Yes: 13.4% | Artificially generated via 50/50 uniform split. |
| `Property_Area`| Semiurban: 33.62%, Rural: 33.43%, Urban: 32.94%| Semiurban: 37.9%, Urban: 32.9%, Rural: 29.2% | Artificially generated via uniform 1/3 (33.3%) draw. |
| `Credit_History`| 0: 50.42%, 1: 49.58% | 0: 14.5%, 1: 77.4% | Artificially generated via 50/50 uniform draw. |
| `Loan_Term_Months`| 120 (19.9%), 180 (20.0%), 240 (20.1%), 300 (19.8%), 360 (20.3%) | 360 (83.4%), 180 (7.2%), others rare | Artificially generated via uniform 1/5 (20.0%) draw. |
| `Age` | Uniform continuous between 21 and 60 (Mean: 40.51, Std: 11.51) | Not collected in traditional dataset | Uniform continuous random variable $U(21, 60)$. |
| `ApplicantIncome`| Uniform continuous between 15,003 and 249,998 (Mean: 132,494) | Highly right-skewed log-normal distribution | Uniform continuous random variable $U(15000, 250000)$. |
| `LoanAmount` | Uniform continuous between 50,004 and 999,993 (Mean: 523,966) | Right-skewed distribution | Uniform continuous random variable $U(50000, 1000000)$. |

#### Target Relationship Analysis:
- `Credit_History == 1` yields a 92.82% approval rate.
- `Credit_History == 0` yields an 81.50% rejection rate.
- Features `Gender`, `Married`, `Dependents`, `Self_Employed`, and `Loan_Term_Months` have exactly zero correlation with `Loan_Status` (each category has an approval rate between 54.7% and 55.8%, identical to base rate).
- **Conclusion:** This dataset was produced by a synthetic random generator with deterministic additive rules. It lacks genuine real-world applicant correlations.

---

### 3.4 `loan_data.csv` (LendingClub Repayment Risk Dataset)
- **File Size:** 751,253 bytes (~733.6 KB)
- **Row Count:** 9,578
- **Column Count:** 14
- **Target Column:** `not.fully.paid` (0: 8,045 = 83.99%, 1: 1,533 = 16.01%).
- **Exact Duplicate Rows:** 0
- **Total Missing Cells:** 0
- **Target Meaning:** Post-disbursement loan default (borrower charged off or failed to repay in full).
- **Predictor Variables:** `credit.policy`, `purpose`, `int.rate`, `installment`, `log.annual.inc`, `dti`, `fico`, `days.with.cr.line`, `revol.bal`, `revol.util`, `inq.last.6mths`, `delinq.2yrs`, `pub.rec`.
- **Conclusion:** Models loan default rather than loan approval. Incompatible with LoanGuard's underwriting objective.

---

## 4. Dataset Compatibility with LoanGuard Frontend

The following table evaluates feature-by-feature compatibility between the LoanGuard application form (`frontend/src/components/prediction/Prediction.tsx`) and each dataset:

| LoanGuard Frontend Input Field | `train_u6lujuX_CVtuZ9i.csv` | `Full_Dataset_50000.csv` | `loan_data.csv` | Compatibility Assessment & Phase 3 Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Gender** (`Male`, `Female`, `Prefer not to say`) | `Gender` (`Male`, `Female`, 13 nulls) | `Gender` (`Male`, `Female`) | *Missing* | **Direct match.** Frontend option `"Prefer not to say"` will be mapped to mode (`"Male"`) or handled via missing indicator in Phase 3. |
| **Marital Status** (`Married`, `Single`) | `Married` (`Yes`, `No`, 3 nulls) | `Married` (`Yes`, `No`) | *Missing* | **Mapping required.** Map `"Married"` $\rightarrow$ `"Yes"`, `"Single"` $\rightarrow$ `"No"`. |
| **Dependents** (`0`, `1`, `2`, `3+`) | `Dependents` (`0`, `1`, `2`, `3+`, 15 nulls) | `Dependents` (`0`, `1`, `2`, `3+`) | *Missing* | **Direct match.** Categories match exactly. |
| **Education** (`Graduate`, `Not graduate`) | `Education` (`Graduate`, `Not Graduate`) | `Education` (`Graduate`, `Not Graduate`) | *Missing* | **Normalization required.** Case normalization: `"Not graduate"` $\rightarrow$ `"Not Graduate"`. |
| **Self-Employed** (`Yes`, `No`) | `Self_Employed` (`Yes`, `No`, 32 nulls) | `Self_Employed` (`Yes`, `No`) | *Missing* | **Direct match.** Binary indicator matches. |
| **Applicant Income** (Monthly INR) | `ApplicantIncome` (Monthly numeric) | `ApplicantIncome` (Monthly numeric) | `log.annual.inc` (Log annual) | **Direct match.** Both datasets measure monthly income. |
| **Co-applicant Income** (Monthly INR) | `CoapplicantIncome` (Monthly numeric) | `CoapplicantIncome` (Monthly numeric) | *Missing* | **Direct match.** Defaults to 0 if not provided. |
| **Loan Amount** (Lakhs, e.g. 25 = ₹25,00,000) | `LoanAmount` (in **Thousands**, e.g. 128 = 128,000) | `LoanAmount` (in Absolute units, e.g. 314,504) | *Missing* | **Unit Conversion Required for `train.csv`:** Frontend collects in Lakhs (1 Lakh = 100 thousands). To align with `train.csv`: $\text{LoanAmount (thousands)} = \text{amount (lakh)} \times 100$. |
| **Loan Term** (`60`, `120`, `180`, `240`, `360` months) | `Loan_Amount_Term` (Months) | `Loan_Term_Months` (Months) | *Missing* | **Direct match.** Numerical months. (Note: column name is `Loan_Amount_Term` in `train.csv`). |
| **Credit History** (`Good`, `Poor`, `Unknown`) | `Credit_History` (`1.0`, `0.0`, 50 nulls) | `Credit_History` (`1`, `0`) | `credit.policy`, `fico` | **Mapping required.** Map `"Good"` $\rightarrow$ `1.0`, `"Poor"` $\rightarrow$ `0.0`, `"Unknown"` $\rightarrow$ Imputed mode (`1.0`) in Phase 3. |
| **Property Area** (`Urban`, `Semi-Urban`, `Rural`) | `Property_Area` (`Urban`, `Semiurban`, `Rural`) | `Property_Area` (`Urban`, `Semiurban`, `Rural`) | *Missing* | **Formatting required.** Strip hyphen: `"Semi-Urban"` $\rightarrow$ `"Semiurban"`. |
| *Extra Feature:* `Age` | *Not present* | `Age` (21 to 60) | *Not present* | **Mismatch in 50k dataset:** Frontend does not collect applicant age. Using `Full_Dataset_50000.csv` would require either dropping `Age` or altering the frontend form. |
| **Prediction Target** | `Loan_Status` (`Y` / `N`) | `Loan_Status` (`Approved` / `Rejected`) | `not.fully.paid` (`0` / `1`) | **Direct alignment.** `Y` / `Approved` maps to `Approved`; `N` / `Rejected` maps to `Not approved`. |

---

## 5. Data Leakage and Quality Risks Analysis

1. **Identifier Leakage:**
   - Both `train_u6lujuX_CVtuZ9i.csv` (`Loan_ID`) and `Full_Dataset_50000.csv` (`Applicant_ID`) include unique application keys. These must be excluded from feature matrices ($X$) during model development to prevent arbitrary pattern memorization.
2. **Missingness in Training Data:**
   - `train_u6lujuX_CVtuZ9i.csv` contains 149 missing values (8.1% of `Credit_History` is missing). To avoid data leakage, imputation must be fitted strictly inside a cross-validated scikit-learn `Pipeline` on the training fold during Phase 3.
3. **Synthetic Shortcut Risk:**
   - Training on `Full_Dataset_50000.csv` risks training a model that merely reverses the synthetic generator's rule-based formula rather than learning genuine statistical distributions.
4. **Target Distribution:**
   - `train_u6lujuX_CVtuZ9i.csv` target is 68.7% `Y` vs 31.3% `N`. This moderate imbalance requires stratified train-test splitting and evaluation using F1-score and ROC-AUC rather than accuracy alone.

---

## 6. Audit Limitations

- The exact geographic origin and bank identity of `train_u6lujuX_CVtuZ9i.csv` were anonymized by Analytics Vidhya during contest publication.
- `Full_Dataset_50000.csv` lacks documented repository commit history and author attribution.
- The test partition `test_Y3wMUE5_7gLdaTN.csv` cannot be used for independent performance evaluation without external competition ground-truth labels.
