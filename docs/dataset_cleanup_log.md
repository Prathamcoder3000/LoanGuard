# LoanGuard — Dataset Cleanup and Archival Log

**Execution Date:** October 25, 2026  
**Auditor / Engineer:** Senior Machine Learning Engineer & QA Auditor  
**Scope:** Dataset Organization, Verification, and Archiving (Phase 2 Closeout)  
**Project:** LoanGuard — ML-Based Loan Approval Prediction System  

---

## 1. Executive Summary

In accordance with the LoanGuard Phase 2 Dataset Inventory Audit and Dataset Selection recommendations, a dataset cleanup and archival procedure was executed. 

- **Total Datasets Inspected:** 11 files across `data/raw/`.
- **Datasets Retained in `data/raw/`:** 8 files (active project benchmarks, research sets, and evaluation splits).
- **Datasets Archived to `data/archive/`:** 3 files (redundant duplicate, corrupted practice set, and incomplete lossy cleanup).
- **Files Deleted:** **0** (Zero permanent deletions; all files preserved with bit-level integrity).
- **Cryptographic Verification:** SHA-256 hashes were calculated before and after file operations to confirm zero data alteration or corruption.

---

## 2. Directory Structure After Organization

```text
data/
├── archive/                           # Reference archive for redundant or corrupted datasets
│   ├── Loan Approval Dataset Cleaned.csv  # Lossy 558-row subset with collapsed income
│   ├── Loan Approval Dataset.csv          # Corrupted 983-row practice set (367 null targets)
│   └── loan_prediction.csv                # Exact 100% duplicate of train_u6lujuX
├── processed/                         # Designated target for future Phase 3 preprocessing pipelines
└── raw/                               # Active original datasets for model development & research
    ├── Full_Dataset_50000.csv             # Secondary benchmark for throughput/scaling (50k rows)
    ├── README.md                          # Original dataset documentation
    ├── credit_risk_50M.parquet            # Large-scale credit pricing benchmark (50M rows)
    ├── loan_approval_dataset_clean.xlsx   # Secondary benchmark for asset/CIBIL modeling (4,269 rows)
    ├── loan_data.csv                      # LendingClub P2P default dataset (9,578 rows)
    ├── test.csv                           # Kaggle s4e10 unlabeled evaluation test set (39,098 rows)
    ├── test_Y3wMUE5_7gLdaTN.csv           # Analytics Vidhya unlabeled evaluation test set (367 rows)
    ├── train.csv                          # Kaggle s4e10 default risk training set (58,645 rows)
    └── train_u6lujuX_CVtuZ9i.csv          # PRIMARY DATASET: Loan approval underwriting (614 rows)
```

---

## 3. Archived Datasets Log & Evidence

| Original Path | Destination Path | File Size | SHA-256 Hash | Reason for Archiving |
| :--- | :--- | :--- | :--- | :--- |
| `data/raw/loan_prediction.csv` | `data/archive/loan_prediction.csv` | 37,397 bytes | `5d396b7cfe5721e032af65c50f1963ed72e5a2639546026130ab64dd76f4e38c` | **Redundant Duplicate:** Exact 1-to-1 data duplicate of `train_u6lujuX_CVtuZ9i.csv` (identical 614 rows, 13 cols, and missingness). Only line endings differ (LF vs CRLF). |
| `data/raw/Loan Approval Dataset.csv` | `data/archive/Loan Approval Dataset.csv` | 60,217 bytes | `29fe5f113e444b7de897b3172b74ac4797e396e37eee30c7469f4490c3713a5e` | **Corrupted Practice Set:** 983 rows containing 367 missing target values (unlabeled test rows blindly merged), 1 exact duplicate row, 2 duplicate `Loan_ID`s, negative income (`-30`), negative loan amount (`-115`), corrupted loan tenure (`3,600,000` months), and mixed-case typos. |
| `data/raw/Loan Approval Dataset Cleaned.csv` | `data/archive/Loan Approval Dataset Cleaned.csv` | 37,029 bytes | `3f39e66741bb3e8715e584d905d6631266394cf84e61798d039eb2cb477cf37d` | **Lossy / Incomplete Cleanup:** Dropped 56 valid training rows (558 remaining), collapsed `ApplicantIncome` + `CoapplicantIncome` into single `Total_Income` (breaking frontend compatibility), and failed to remove extreme tenure outlier (`36000.0` months). |

### Detailed Verification Evidence for Archiving

1. **`loan_prediction.csv`:**
   - Evaluated via pandas equality check against `train_u6lujuX_CVtuZ9i.csv`: `df_lp.equals(df_train) == True`.
   - Feature columns, row counts, categorical frequencies, and null distributions are 100% identical.
   - Retaining both files in `data/raw/` caused confusion regarding primary dataset identity.

2. **`Loan Approval Dataset.csv`:**
   - 367 rows have `Loan_Status` = `NaN` because the unlabeled evaluation test set (`test_Y3wMUE5_7gLdaTN.csv`) was concatenated without ground truth labels.
   - Injected errors confirmed: Row 19 has `LoanAmount = -115.0`; Row 2 has `Loan_Amount_Term = 36000.0`; Row 21 has `Loan_Amount_Term = 3600000.0` (300,000 years); Row 0 has `Education = 'graduate'`; Row 3 has `Education = 'Not-Graduate'`; Row 4 has `Property_Area = 'rban'`.
   - Two duplicate row records confirmed at indices 981 and 982.

3. **`Loan Approval Dataset Cleaned.csv`:**
   - `ApplicantIncome` and `CoapplicantIncome` columns are missing; only `Total_Income` is present. The LoanGuard frontend requires separate inputs for applicant income and co-applicant income.
   - Row count is 558 (56 rows dropped during ad-hoc filtering).
   - Residual error confirmed: Row index 2 still contains `Loan_Amount_Term = 36000.0` months.

---

## 4. Retained Datasets in `data/raw/` Log

| Filename | Format | Size | Rows | Target Column | Lifecycle Role / Intended Use | Frontend Match |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`train_u6lujuX_CVtuZ9i.csv`** | CSV | 38,013 bytes | 614 | `Loan_Status` (`Y`/`N`) | **Primary Training Benchmark:** Official retail loan underwriting dataset documented in `README.md`. | **100% (11/11)** |
| **`test_Y3wMUE5_7gLdaTN.csv`** | CSV | 21,957 bytes | 367 | *None (Unlabeled)* | **Out-of-Sample Inference Verification:** Unlabeled test partition for pipeline stress-testing. | 100% (Unlabeled) |
| **`Full_Dataset_50000.csv`** | CSV | 4,013,507 bytes | 50,000 | `Loan_Status` (App/Rej) | **Secondary Benchmark (Scalability):** High-volume throughput and inference latency testing. | 90% (Contains Age) |
| **`loan_approval_dataset_clean.xlsx`** | XLSX | 256,310 bytes | 4,269 | `loan_status` (App/Rej) | **Secondary Benchmark (Collateral):** Asset-backed underwriting experiment with Indian CIBIL score. | 55% (Asset Focus) |
| **`credit_risk_50M.parquet`** | Parquet | 1,219,846,714 bytes | 50,000,000 | `loan_status` (3-class) | **Archival / Big-Data Research:** High-scale multi-outcome credit pricing benchmark. | 36% (Missing 6 cols) |
| **`train.csv`** | CSV | 3,559,302 bytes | 58,645 | `loan_status` (`0`/`1`) | **Archival (Default Risk):** Kaggle s4e10 borrower default prediction (distinct problem scope). | 0% (Inverted Target) |
| **`test.csv`** | CSV | 2,301,190 bytes | 39,098 | *None (Unlabeled)* | **Archival (Default Test):** Unlabeled test partition for Kaggle s4e10 default prediction. | 0% (Unlabeled) |
| **`loan_data.csv`** | CSV | 751,253 bytes | 9,578 | `not.fully.paid` (`0`/`1`) | **Archival (P2P Default):** LendingClub repayment default dataset (distinct problem scope). | 0% (P2P Default) |

---

## 5. Cryptographic Integrity Verification (SHA-256)

All 11 files were hashed before and after the cleanup operation. Zero hash discrepancies were detected.

### A. Archived Files (Pre vs Post Move)
- `loan_prediction.csv`:
  - Pre-move: `5d396b7cfe5721e032af65c50f1963ed72e5a2639546026130ab64dd76f4e38c`
  - Post-move: `5d396b7cfe5721e032af65c50f1963ed72e5a2639546026130ab64dd76f4e38c`
  - Status: **VERIFIED MATCH**
- `Loan Approval Dataset.csv`:
  - Pre-move: `29fe5f113e444b7de897b3172b74ac4797e396e37eee30c7469f4490c3713a5e`
  - Post-move: `29fe5f113e444b7de897b3172b74ac4797e396e37eee30c7469f4490c3713a5e`
  - Status: **VERIFIED MATCH**
- `Loan Approval Dataset Cleaned.csv`:
  - Pre-move: `3f39e66741bb3e8715e584d905d6631266394cf84e61798d039eb2cb477cf37d`
  - Post-move: `3f39e66741bb3e8715e584d905d6631266394cf84e61798d039eb2cb477cf37d`
  - Status: **VERIFIED MATCH**

### B. Retained Files (Post-Cleanup Verification)
- `train_u6lujuX_CVtuZ9i.csv`: `8c2cc67a13279ec746b15f76f14e8503154274ef7f221d2437033b4407c80ca8` (Unchanged)
- `test_Y3wMUE5_7gLdaTN.csv`: `4ba7bffc5494bc02d426ace6d1ea39cff7f2ef82674632ae2f53c4c07866642c` (Unchanged)
- `Full_Dataset_50000.csv`: `c13d9be6dd8528d44c12557a82f492583fbca0b747bab912030153620dada466` (Unchanged)
- `loan_approval_dataset_clean.xlsx`: `021a2e84b529c90bc4717fbd79b7bcef61f697702b66d7f7d605d10f72b11630` (Unchanged)
- `credit_risk_50M.parquet`: `882cb162f8ef7edcaa996f12273c9feb36698146324decc832ce0778ad72ff03` (Unchanged)
- `train.csv`: `c72f7a150c1a0fabc779b041bcd19e80d918f32bcbaafbba76e0775f25b76d2a` (Unchanged)
- `test.csv`: `c72f13dc637880e494ca43bfacfe7c7909aff3ac1aba3c6b6869ba3500212d4e` (Unchanged)
- `loan_data.csv`: `91969386d42aa27a910a464b7987a9b225451282fa2934baf2c1afb9ef6480c7` (Unchanged)

---

## 6. Target and Problem Formulation Separation

To maintain rigorous scientific standards, datasets representing different stages of the credit lifecycle remain strictly isolated:

1. **Pre-Disbursement Retail Loan Approval Underwriting:**
   - Active in `data/raw/`: `train_u6lujuX_CVtuZ9i.csv` (Primary), `test_Y3wMUE5_7gLdaTN.csv`, `Full_Dataset_50000.csv`, `loan_approval_dataset_clean.xlsx`.
   - Archived in `data/archive/`: `loan_prediction.csv` (duplicate), `Loan Approval Dataset.csv` (corrupted), `Loan Approval Dataset Cleaned.csv` (lossy).
   - Target: `Loan_Status` = `Y`/`N` or `Approved`/`Rejected`.

2. **Post-Disbursement Credit Default / Repayment Risk:**
   - Retained separately in `data/raw/`: `loan_data.csv` (`not.fully.paid`), `train.csv` (`loan_status` = 1 for default), `test.csv`.
   - Reason for Separation: These datasets model borrower default probability after a loan has already been disbursed. Merging them with loan approval data would cause target leakage and conceptual invalidity.

---

## 7. Automated Test Suite Results

Following dataset reorganization, automated test suites were updated and executed:

1. **Python Inspection & Integrity Suite (`tests/test_inspect_datasets.py`):**
   - Command: `python tests/test_inspect_datasets.py`
   - Test Count: **14 tests passed, 0 failed** (Ran in 2.912s).
   - Verifications covered:
     - Inspection of CSV, Excel, and Parquet formats.
     - Outlier and missingness detection.
     - Verified `test_loan_prediction_exact_duplicate` using `data/archive/loan_prediction.csv`.
     - Verified `test_loan_approval_dataset_corrupted_structure` using `data/archive/Loan Approval Dataset.csv`.
     - Verified `test_loan_approval_dataset_cleaned_structure` using `data/archive/Loan Approval Dataset Cleaned.csv`.
     - Verified `test_all_raw_datasets_immutability`: Exactly 8 retained raw files in `data/raw/`, with zero modifications to size or mtime.
     - Verified `test_archived_datasets_integrity`: Exactly 3 archived files in `data/archive/` with intact content.

2. **Frontend Financial Calculation Test Suite (`tests/unit_tests.ts`):**
   - Command: `npm test`
   - Test Count: **30 tests passed, 0 failed**.
   - Confirmed frontend calculations, form validation, and storage utilities remain 100% functional.

---

## 8. Unresolved Issues & Uncertainties

- **None.** All 11 files in `data/raw/` have been verified, categorized, and accounted for. 
- The repository is now clean, organized, and fully prepared for Phase 3 (Data Preprocessing and Scikit-Learn Pipelines).
