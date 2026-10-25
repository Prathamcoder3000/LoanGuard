# LoanGuard: Frontend-to-Dataset Feature Mapping Contract

**Document Version:** 1.0.0  
**Phase:** Phase 3 — ML Preprocessing Design & Data Validation  
**Target Dataset:** `data/raw/train_u6lujuX_CVtuZ9i.csv` (614 rows × 13 columns)  
**Frontend Source Component:** `frontend/src/components/prediction/Prediction.tsx`  
**Frontend Types:** `frontend/src/types/index.ts`  
**Frontend Utilities:** `frontend/src/utils/finance.ts`

---

## 1. Executive Summary

This contract formalizes the exact data interchange specification between the LoanGuard React user interface and the machine learning feature extraction pipeline. It defines:
- Field-by-field schema alignments.
- Unit conversions (especially the Lakhs-to-Thousands scaling for loan amounts).
- Category value normalization (e.g., frontend `"Semi-Urban"` hyphenation versus dataset `"Semiurban"`).
- Safe handling strategies for options like `"Prefer not to say"` and `"Unknown"`.

---

## 2. Field-by-Field Specification Matrix

| Frontend Field | Dataset Column | Meaning / Business Interpretation | Data Type | Frontend Allowed Values | Dataset Allowed Values | Required Transformation | Missing / Edge Case Handling | Compatibility Status | Code & Dataset Evidence |
|---|---|---|---|---|---|---|---|---|---|
| **Gender** (`form.gender`) | `Gender` | Biological sex of primary applicant | Categorical (Nominal) | `'Male'`, `'Female'`, `'Prefer not to say'` | `'Male'` (489), `'Female'` (112), `NaN` (13) | Standardize casing. Map `'Prefer not to say'` to `np.nan`. | Missing/unselected imputed via mode (`'Male'`) inside pipeline. | **Transformed** | `Prediction.tsx:183`, `train_u6lujuX_CVtuZ9i.csv:Col 2` |
| **Marital Status** (`form.married`) | `Married` | Marital status of primary applicant | Categorical (Binary) | `'Married'`, `'Single'` | `'Yes'` (398), `'No'` (213), `NaN` (3) | Map `'Married'` $\rightarrow$ `'Yes'`, `'Single'` $\rightarrow$ `'No'`. | Missing imputed via mode (`'Yes'`) inside pipeline. | **Transformed** | `Prediction.tsx:190`, `train_u6lujuX_CVtuZ9i.csv:Col 3` |
| **Dependents** (`form.dependents`) | `Dependents` | Number of financially dependent family members | Categorical / Discrete | `'0'`, `'1'`, `'2'`, `'3+'` | `'0'` (345), `'1'` (102), `'2'` (101), `'3+'` (51), `NaN` (15) | Direct 1:1 match. Handled via One-Hot Encoding (`handle_unknown='ignore'`). | Missing imputed via mode (`'0'`). Novel inputs cleanly zeroed. | **Direct** | `Prediction.tsx:197`, `train_u6lujuX_CVtuZ9i.csv:Col 4` |
| **Education** (`form.education`) | `Education` | Highest formal educational qualification | Categorical (Binary) | `'Graduate'`, `'Not graduate'` | `'Graduate'` (480), `'Not Graduate'` (134) | Standardize casing: `'Not graduate'` $\rightarrow$ `'Not Graduate'`. | No missing values in primary dataset; mode imputed if missing. | **Transformed** | `Prediction.tsx:204`, `train_u6lujuX_CVtuZ9i.csv:Col 5` |
| **Self-Employed** (`form.selfEmployed`) | `Self_Employed` | Whether applicant is an entrepreneur / self-employed | Categorical (Binary) | `'Yes'`, `'No'` | `'No'` (500), `'Yes'` (82), `NaN` (32) | Direct 1:1 string match (`'Yes'`, `'No'`). | Missing imputed via mode (`'No'`). | **Direct** | `Prediction.tsx:211`, `train_u6lujuX_CVtuZ9i.csv:Col 6` |
| **Applicant Income** (`form.income`) | `ApplicantIncome` | Gross monthly earned income of primary applicant | Numerical (Continuous) | String/Number $\ge$ ₹1,000, $\le$ ₹1,00,00,000 | Non-negative integers [₹150 to ₹81,000 / mo] | Strip formatting (`₹`, `,`), cast to `float64`. Units match (Monthly INR). | Median imputed inside pipeline. Required on frontend. | **Direct** | `Prediction.tsx:220`, `finance.ts:6`, `train_u6lujuX_CVtuZ9i.csv:Col 7` |
| **Co-applicant Income** (`form.coIncome`) | `CoapplicantIncome` | Gross monthly income of secondary/co-applicant | Numerical (Continuous) | String/Number $\ge$ ₹0, $\le$ ₹1,00,00,000 (Optional) | Non-negative floats [₹0 to ₹41,667 / mo] | Strip formatting (`₹`, `,`), cast to `float64`. Default empty to `0.0`. | Empty or unprovided maps to `0.0` (indicates no co-applicant). | **Direct** | `Prediction.tsx:231`, `finance.ts:8`, `train_u6lujuX_CVtuZ9i.csv:Col 8` |
| **Loan Amount** (`form.amount`) | `LoanAmount` | Total principal credit amount requested | Numerical (Continuous) | String/Number $\in [1, 1000]$ **Lakhs** (₹1 Lakh to ₹10 Crore) | Floats $[9.0, 700.0]$ in **Thousands of INR** (₹9k to ₹700k) | **Critical unit conversion**: $\text{LoanAmount} = \text{amount (lakh)} \times 100$. | Median imputed if missing. Validated $> 0$. | **Transformed (Scale Factor $\times 100$)** | `Prediction.tsx:241`, `finance.ts:74`, `train_u6lujuX_CVtuZ9i.csv:Col 9` |
| **Loan Term** (`form.term`) | `Loan_Amount_Term` | Amortization schedule tenure in months | Numerical (Discrete) | `'60'`, `'120'`, `'180'`, `'240'`, `'360'` months | $[12, 480]$ months (512 rows are 360, 44 are 180, 14 NaN) | Parse string to `float64`. Units match (Months). | Median/Mode imputed (defaults to 360.0 months). | **Direct** | `Prediction.tsx:255`, `train_u6lujuX_CVtuZ9i.csv:Col 10` |
| **Credit History** (`form.credit`) | `Credit_History` | Credit bureau footprint & guidelines adherence | Binary Indicator | `'Good'`, `'Poor'`, `'Unknown'` | `1.0` (475 rows), `0.0` (89 rows), `NaN` (50 rows) | Map `'Good'` $\rightarrow 1.0$, `'Poor'` $\rightarrow 0.0$, `'Unknown'` $\rightarrow \text{np.nan}$. | Missing or `'Unknown'` imputed via mode (`1.0`) inside pipeline. | **Transformed** | `Prediction.tsx:275`, `train_u6lujuX_CVtuZ9i.csv:Col 11` |
| **Property Zone** (`form.zone`) | `Property_Area` | Geographic zone classification of property | Categorical (Nominal) | `'Urban'`, `'Semi-Urban'`, `'Rural'` | `'Semiurban'` (233), `'Urban'` (202), `'Rural'` (179) | **Hyphen normalization**: Map `'Semi-Urban'` $\rightarrow$ `'Semiurban'`. | Mode imputed (`'Semiurban'`) if missing. | **Transformed** | `Prediction.tsx:298`, `train_u6lujuX_CVtuZ9i.csv:Col 12` |
| *Identifier* | `Loan_ID` | Unique applicant loan account identifier | String Identifier | Not collected in form (auto-generated as UUID/LP prefix) | `LP001002` to `LP002990` (614 unique strings) | **Strictly excluded from feature matrix $X$**. | Dropped during preprocessing. Zero predictive feature value. | **Excluded** | `Prediction.tsx:148`, `train_u6lujuX_CVtuZ9i.csv:Col 1` |
| *Outcome* | `Loan_Status` | Target variable: approval decision | Binary Target | Displayed in Result page (`'Approved'` / `'Not approved'`) | `'Y'` (422, 68.7%), `'N'` (192, 31.3%) | Binarized: `'Y'` $\rightarrow 1$, `'N'` $\rightarrow 0$. | Supervised target only. Never included in feature matrix $X$. | **Target Only** | `Prediction.tsx:145`, `train_u6lujuX_CVtuZ9i.csv:Col 13` |

---

## 3. Critical Data-Unit Analysis & Scaling Proof

### A. Loan Amount Unit Discrepancy & Resolution
1. **Frontend Contract:**
   - In `Prediction.tsx` line 242: Input has suffix `"lakh"`, placeholder `"25"`, with bounds `MIN_LOAN_AMOUNT_LAKH: 1` and `MAX_LOAN_AMOUNT_LAKH: 1000`.
   - In `finance.ts` line 74: EMI calculation is implemented as:
     $$\text{Estimated EMI} = \frac{\text{amountLakh} \times 100,000}{\text{term}}$$
     This explicitly proves the frontend represents requested loan amount in **Lakhs of INR** ($1\text{ Lakh} = ₹100,000$).
2. **Dataset Contract:**
   - In `train_u6lujuX_CVtuZ9i.csv`, `LoanAmount` has:
     - 25th percentile: $100.0$
     - Median: $128.0$
     - Mean: $146.4$
     - 75th percentile: $168.0$
     - Max: $700.0$
   - In retail Indian home and personal lending, a typical median retail loan is ₹12,80,000 (12.8 Lakhs) or ₹1,28,000 (1.28 Lakhs). The dataset convention established by Analytics Vidhya records loan amounts in **Thousands of INR** ($₹1,000\text{s}$). For example, $128 \times ₹1,000 = ₹1,28,000$.
3. **Mathematical Equivalence & Conversion Formula:**
   $$1\text{ Lakh INR} = ₹100,000 = 100 \times ₹1,000 = 100\text{ Thousands}$$
   $$\text{LoanAmount (dataset units)} = \text{amount (frontend lakh)} \times 100$$
   *Verification Example:* A frontend input of `25 lakh` converts to $25 \times 100 = 2,500$ (thousand INR).

### B. Income Currency & Frequency Verification
1. **Frontend Contract:**
   - `Prediction.tsx` line 218 explicitly documents:
     `"All income fields use monthly values in Indian Rupees (INR)."`
   - Placeholder for applicant income: `50,000` (₹50,000 / month).
2. **Dataset Contract:**
   - Median `ApplicantIncome`: 3,812.5.
   - Mean `ApplicantIncome`: 5,403.5.
   - 75th percentile: 5,795.0.
   - Historical dataset documentation establishes that incomes represent **monthly income in INR** during the early 2010s lending period.
3. **Conclusion:** Both systems operate on **monthly INR**. No scaling multiplier is required, but historical deflation/inflation differences exist between modern typical wages (₹50k/mo) and dataset figures (~₹5k/mo). This is documented as a dataset vintage limitation.

### C. Amortization Tenure
- Both frontend options (`['60', '120', '180', '240', '360']`) and dataset values (`360`, `180`, `240`, `120`, `60`) represent amortization tenure in **months**. Direct 1:1 compatibility.

---

## 4. Categorical Discrepancy & Normalization Strategy

| Feature | Frontend Value | Dataset Value | Pipeline Normalization Strategy | Rationale |
|---|---|---|---|---|
| **Property Area** | `"Semi-Urban"` | `"Semiurban"` | Strip hyphen and title-case: `"Semi-Urban".replace("-", "")` $\rightarrow$ `"Semiurban"` | Dataset uses single-word `"Semiurban"`. Prevents OneHotEncoder from creating an accidental unmatched dummy column. |
| **Credit History** | `"Unknown"` | `NaN` | Map `"Unknown"` $\rightarrow \text{np.nan}$ | The dataset has 50 records with missing `Credit_History`. Imputer handles `NaN` via most frequent mode (`1.0`) or neutral imputation. |
| **Gender** | `"Prefer not to say"` | `NaN` | Map `"Prefer not to say"` $\rightarrow \text{np.nan}$ | Ensures applicant privacy preference does not crash the model; treated as unobserved category for imputation. |
| **Education** | `"Not graduate"` | `"Not Graduate"` | Title-case: `"Not graduate".title()` $\rightarrow$ `"Not Graduate"` | Eliminates casing mismatch. |
| **Marital Status**| `"Single"` | `"No"` | Map `"Single"` $\rightarrow$ `"No"` | Dataset uses binary Yes/No format for `Married`. |

---

## 5. Verification Function Reference

The normalization and conversion rules formalized above are directly implemented and verified in:
- Preprocessing module: [`ml/preprocessing.py`](file:///d:/ML%20Project/LoanGuard-/ml/preprocessing.py) $\to$ `map_frontend_to_model_input()`
- Automated test suite: [`tests/test_preprocessing.py`](file:///d:/ML%20Project/LoanGuard-/tests/test_preprocessing.py) $\to$ `test_frontend_payload_mapping_contract()`
