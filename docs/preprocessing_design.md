# LoanGuard: Machine Learning Preprocessing Pipeline Specification

**Document Version:** 1.0.0  
**Phase:** Phase 3 — Preprocessing Design & Evaluation Strategy  
**Implementation Source:** `ml/preprocessing.py`  
**Test Suite:** `tests/test_preprocessing.py`  
**Target Dataset:** `data/raw/train_u6lujuX_CVtuZ9i.csv` (614 rows × 13 columns)

---

## 1. Primary Dataset & Feature Taxonomy

### A. Primary Dataset Definition
- **File:** `data/raw/train_u6lujuX_CVtuZ9i.csv`
- **Total Records:** 614 rows
- **Total Columns:** 13 columns (1 identifier, 11 predictive features, 1 target)
- **Target Column:** `Loan_Status`
  - Positive Class (`Y` / Approved): 422 records (68.73%)
  - Negative Class (`N` / Rejected): 192 records (31.27%)
  - Missing Target Cells: 0 (100% complete)

### B. Feature Categorization Matrix

| Feature Name | Role | Data Type | Imputation Strategy | Encoding / Scaling | Rationale |
|---|---|---|---|---|---|
| `Loan_ID` | **Identifier** | String / Object | **Dropped (None)** | Excluded | Arbitrary identifier; including it induces overfitting and identifier leakage. |
| `ApplicantIncome` | **Predictive Feature** | Numerical (Continuous) | `SimpleImputer(strategy='median')` | `StandardScaler()` | Severely right-skewed ($\text{skew} = 6.54$, $\text{max} = ₹81,000$ vs $\text{median} = ₹3,812.5$). Median is outlier-resistant. |
| `CoapplicantIncome` | **Predictive Feature** | Numerical (Continuous) | `SimpleImputer(strategy='median')` | `StandardScaler()` | Right-skewed ($\text{skew} = 7.43$, 273 zero values). Median imputation preserves distribution integrity. |
| `LoanAmount` | **Predictive Feature** | Numerical (Continuous) | `SimpleImputer(strategy='median')` | `StandardScaler()` | Moderate positive skew ($\text{skew} = 2.68$, 22 missing cells). Median ($128.0$ thousand) represents central tendency. |
| `Loan_Amount_Term` | **Predictive Feature** | Numerical (Discrete) | `SimpleImputer(strategy='median')` | `StandardScaler()` | 14 missing cells. Heavily concentrated at 360 months (512 / 600 non-null rows). |
| `Gender` | **Predictive Feature** | Categorical (Nominal) | `SimpleImputer(strategy='most_frequent')` | `OneHotEncoder(handle_unknown='ignore')` | 13 missing cells. Mode is `'Male'` (489 / 601 rows). |
| `Married` | **Predictive Feature** | Categorical (Binary) | `SimpleImputer(strategy='most_frequent')` | `OneHotEncoder(handle_unknown='ignore')` | 3 missing cells. Mode is `'Yes'` (398 / 611 rows). |
| `Dependents` | **Predictive Feature** | Categorical (Discrete) | `SimpleImputer(strategy='most_frequent')` | `OneHotEncoder(handle_unknown='ignore')` | 15 missing cells. Mode is `'0'` (345 / 599 rows). Category `'3+'` encoded cleanly without ad-hoc integer truncation. |
| `Education` | **Predictive Feature** | Categorical (Binary) | `SimpleImputer(strategy='most_frequent')` | `OneHotEncoder(handle_unknown='ignore')` | 0 missing cells. Binary nominal: `'Graduate'` (480), `'Not Graduate'` (134). |
| `Self_Employed` | **Predictive Feature** | Categorical (Binary) | `SimpleImputer(strategy='most_frequent')` | `OneHotEncoder(handle_unknown='ignore')` | 32 missing cells. Mode is `'No'` (500 / 582 rows). |
| `Property_Area` | **Predictive Feature** | Categorical (Nominal) | `SimpleImputer(strategy='most_frequent')` | `OneHotEncoder(handle_unknown='ignore')` | 0 missing cells. 3 discrete zones: `'Semiurban'` (233), `'Urban'` (202), `'Rural'` (179). |
| `Credit_History` | **Predictive Feature** | Binary Indicator | `SimpleImputer(strategy='most_frequent')` | Passthrough (Binary numeric) | 50 missing cells. Mode is `1.0` (475 / 564 rows). Preserves fundamental $\{0.0, 1.0\}$ binary nature. |
| `Loan_Status` | **Target** | Binary Supervised Target | None (Must be complete) | Binarized: `'Y'` $\rightarrow 1$, `'N'` $\rightarrow 0$ | Supervised objective. Strictly isolated from input feature matrix $X$. |

---

## 2. Preprocessing Architecture & Pipeline Flow

The preprocessing pipeline is constructed via scikit-learn's `ColumnTransformer` composed of three specialized sub-pipelines:

```mermaid
graph TD
    Raw[Raw Applicant Input DataFrame] --> Split[prepare_features_and_target]
    Split --> DropID[Drop Loan_ID]
    Split --> TargetVec[Extract y: Loan_Status -> 1/0]
    
    DropID --> FeatX[Feature Matrix X]
    FeatX --> CT[ColumnTransformer]
    
    subgraph Numerical Sub-Pipeline
        CT --> NumBranch[Numerical Features: ApplicantIncome, CoapplicantIncome, LoanAmount, Loan_Amount_Term]
        NumBranch --> NumImp[SimpleImputer: strategy='median']
        NumImp --> Scaler[StandardScaler: zero mean, unit variance]
    end
    
    subgraph Categorical Sub-Pipeline
        CT --> CatBranch[Categorical Features: Gender, Married, Dependents, Education, Self_Employed, Property_Area]
        CatBranch --> CatImp[SimpleImputer: strategy='most_frequent']
        CatImp --> OHE[OneHotEncoder: handle_unknown='ignore', sparse_output=False]
    end
    
    subgraph Binary Sub-Pipeline
        CT --> BinBranch[Binary Features: Credit_History]
        BinBranch --> BinImp[SimpleImputer: strategy='most_frequent']
    end
    
    Scaler --> Concat[Dense Processed Feature Matrix X_transformed]
    OHE --> Concat
    BinImp --> Concat
```

### Key Architectural Safeguards:
1. **`remainder='drop'`**: Discards any rogue, unexpected, or client-injected columns without breaking matrix algebra.
2. **`handle_unknown='ignore'`**: When OneHotEncoder encounters a category during test/production inference that was never present during training (e.g., `"Non-Binary"`, `"Divorced"`), it generates a row of zeros across that categorical sub-vector instead of raising a runtime `ValueError`.
3. **`sparse_output=False`**: Emits a standard contiguous dense numpy array for deterministic downstream inference.

---

## 3. Leakage Prevention Protocol

Data leakage occurs when information from outside the training dataset is used to create or fit model parameters. In loan credit scoring, leakage causes artificially optimistic evaluation scores and disastrous real-world performance degradation.

### Strict Protocol Enforcement:
1. **Unfitted Instantiation:**
   `create_preprocessing_pipeline()` returns an uninitialized, unfitted `ColumnTransformer`. No dataset means, medians, or category frequencies are computed at declaration time.
2. **Split Before Fit:**
   In Phase 4, the dataset must be partitioned strictly before fitting:
   ```python
   # Correct Phase 4 Workflow
   X, y = prepare_features_and_target(raw_df)
   X_train, X_test, y_train, y_test = train_test_split(
       X, y, test_size=0.2, random_state=42, stratify=y
   )
   
   pipeline = create_preprocessing_pipeline(scale_numeric=True)
   
   # FIT ONLY ON TRAINING FOLD
   X_train_trans = pipeline.fit_transform(X_train)
   
   # TRANSFORM TEST FOLD USING TRAINING STATISTICS
   X_test_trans = pipeline.transform(X_test)
   ```
3. **Automated Verification:**
   The test [`tests/test_preprocessing.py:test_leakage_safe_transformation`](file:///d:/ML%20Project/LoanGuard-/tests/test_preprocessing.py#L123-L175) mathematically verifies that when a test fold containing missing values is transformed, the imputed values are drawn strictly from the training fold median, not the test fold.

---

## 4. Evaluation Strategy for Phase 4

### A. Class Imbalance Assessment
- **Observed Distribution:** Approved (`Y`): 422 ($68.73\%$), Rejected (`N`): 192 ($31.27\%$).
- **Imbalance Ratio:** $2.20 : 1$.
- **Consequence:** A naive majority-class baseline classifier that approves every applicant achieves $68.73\%$ raw accuracy. Therefore, **raw accuracy is an invalid benchmark for LoanGuard**.

### B. Cross-Validation Framework
- **Primary Framework:** 5-Fold Stratified Cross-Validation (`StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`).
- **Rationale:** 
  1. 614 rows is a relatively small dataset. A single $80/20$ train/test split isolates only 122 test samples ($84$ approvals, $38$ rejections), which produces wide confidence intervals ($\pm 7\%$) on evaluation metrics.
  2. Stratification ensures every fold maintains the exact $68.73\% / 31.27\%$ class proportion, preventing unrepresentative folds.

### C. Recommended Metric Suite for Phase 4
1. **ROC-AUC (Receiver Operating Characteristic - Area Under Curve):** Primary discrimination metric; threshold-independent measure of ranking quality.
2. **Balanced Accuracy:** Average recall obtained on each class: $\frac{1}{2}(\text{Recall}_Y + \text{Recall}_N)$.
3. **Minority Class Precision & Recall (`Loan_Status == 0` / Rejections):** Identifies credit risk without false-rejection bias.
4. **F1-Score (Macro and Weighted):** Balances precision and recall across both lending decisions.

---

## 5. Dataset Limitations & Risks

1. **Sample Size:** 614 records is modest for production deep learning, but well-suited for regularized linear models (Logistic Regression) and ensemble trees (Random Forest, Gradient Boosting).
2. **Temporal Vintage:** Historical data from the early 2010s reflects lower nominal income levels and credit landscape conventions.
3. **Credit History Simplification:** Real-world credit evaluation uses continuous bureau scores (e.g., CIBIL / FICO $300 - 900$) and delinquency histories, whereas this dataset uses a coarse binary indicator ($1.0$ vs $0.0$).
4. **Demographic Representation:** Gender distribution is heavily skewed ($81.4\%$ Male vs $18.6\%$ Female). Fairness metrics and disparate impact analyses should be considered during Phase 4 model selection.
