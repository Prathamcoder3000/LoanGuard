# LoanGuard: Responsible AI Model Card — Random Forest Loan Approval Classifier

**Model Name:** LoanGuard Random Forest Loan Approval Pipeline  
**Model Version:** 1.0.0  
**Artifact Path:** `models/loan_approval_model.joblib`  
**Metadata Path:** `models/model_metadata.json`  
**Evaluation Date:** October 26, 2026 (Audited October 31, 2026)  
**License:** Educational, Academic Demonstration & Research Use Only  
**System Status:** **Academic Prototype — Strictly NOT Approved for Real-World Credit Origination**

---

## 1. Executive Summary & Critical Framing

**LoanGuard** is an academic machine learning prototype developed to explore leak-free tabular preprocessing, ensemble classification, model explainability (TreeSHAP), and responsible algorithmic governance.

> [!WARNING]
> **ACADEMIC PROTOTYPE NOTICE:**  
> This model was trained on a small, historical competition dataset ($N=614$) and predicts **historical human underwriter approval decisions**, NOT actual loan default or borrower repayment performance. It **must not** be deployed as an autonomous lending system, used for commercial credit origination, or relied upon as legal credit advice.

---

## 2. Model Details

- **Model Developers:** LoanGuard Machine Learning & Responsible AI Engineering Team
- **Model Architecture:** Scikit-learn Pipeline composing an unfitted `ColumnTransformer` (median numeric imputation, standard scaling, mode categorical imputation, and one-hot encoding) with a regularized `RandomForestClassifier`.
- **Target Variable:** `Loan_Status` (Binary classification: $1$ for Approved, $0$ for Rejected).
- **Core Dependencies:**
  - Python: `3.10+` (benchmarked on `3.14.0`)
  - scikit-learn: `>=1.5.0` (evaluated on `1.8.0`)
  - pandas: `>=2.2.0`
  - numpy: `>=1.26.0`
  - joblib: `>=1.3.0`
  - shap: `>=0.54.0`

---

## 3. Dataset Provenance, Scope & Limitations

### 3.1 Source & Origin Evidence
- **Primary Source (Canonical Labeled Training Dataset):** `data/raw/train_u6lujuX_CVtuZ9i.csv` (614 rows × 13 columns).
- **Official Unlabeled Competition Test Set:** `data/raw/test_Y3wMUE5_7gLdaTN.csv` (367 rows × 12 columns). Kept strictly unlabeled and isolated for unlabelled inference benchmarks; never mixed into training folds.
- **Audited Duplicate Derivative Dataset (`Loan Eligibility Prediction.csv`):**
  - Stored in `data/archive/Loan Eligibility Prediction.csv` as an audit fixture.
  - Row-level audit confirmed that all 614 records map 1-to-1 (`Customer_ID == index + 1`) to `train_u6lujuX_CVtuZ9i.csv` with 100% feature correspondence across all non-null entries.
  - The file contributes **0 independent records** and contains manual offline imputations that distort feature covariance.
  - It is strictly excluded from production training to avoid circular duplicate leakage, ensuring the baseline model trained on `train_u6lujuX_CVtuZ9i.csv` remains the sole production artifact.
- **Origin:** Originally hosted as the Analytics Vidhya "Loan Prediction Practice Problem" (circa 2014–2015) and subsequently mirrored on Kaggle.
- **Licensing & Restrictions:** Open practice competition dataset provided strictly for educational purposes and algorithmic benchmarking. It carries **no warranty, commercial endorsement, or institutional certification**.

### 3.2 Dataset Age & Temporal Invalidation
- **Vintage:** Approximately 10–12 years old (early 2010s).
- **Macroeconomic Shift:** Reported incomes (median applicant income ₹3,812/month) reflect historical nominal wage standards and cannot represent contemporary purchasing power, inflation, or current living costs.
- **Product Evolution:** Retail lending has evolved significantly since 2014; digital micro-lending, instant UPI transactions, and dynamic credit scoring are absent from this historical record.

### 3.3 Target Definition & Semantics
- **Target Meaning:** `Loan_Status` records whether a historical underwriter **decided to approve (`Y`) or reject (`N`)** the application file.
- **Critical Semantic Distinction:**
  - **Approval Probability $P(\text{Approved} \mid X)$:** The model's statistical estimate that an applicant's attributes match historical institutional approval criteria.
  - **Default Probability $P(\text{Default} \mid X)$:** The likelihood that a disbursed loan experiences delinquency (e.g., 90+ days past due or charge-off). **The dataset contains ZERO post-disbursement repayment or default data.**
  - **Repayment Probability $1 - P(\text{Default})$:** The probability of timely, complete debt service.
  - **Creditworthiness:** A holistic capacity and willingness to repay. A high approval probability in this model merely indicates similarity to past approved cases, NOT guaranteed creditworthiness.

### 3.4 Representativeness & Structural Limitations
- **Sample Size:** Extremely small for enterprise credit risk modeling (only 614 rows total: 491 development, 123 held-out test).
- **Evaluation Methodology Scope:** Reported benchmark metrics (85.37% test accuracy, 0.8339 ROC-AUC) reflect evaluation on the internal locked 123-record held-out test split of the canonical dataset, **not** an external out-of-domain validation dataset.
- **Demographic Skew:**
  - `Gender`: 81.4% Male (489) vs 18.6% Female (112) among recorded instances.
  - `Married`: 64.8% Married (398) vs 35.2% Single (213).
  - `Credit_History`: 77.4% Good (475) vs 14.5% Poor (89), with 8.1% (50) unrecorded/missing.
- **Unobserved Risk Confounders:** The dataset lacks essential credit underwriting variables, including continuous credit bureau scores (e.g., CIBIL/Experian 300–900), debt-to-income (DTI) ratio, total existing liabilities, liquid reserves, employment stability, collateral valuation, and interest rate terms.

---

## 4. Historical Bias & Social Disparities

Because `Loan_Status` is a human decision label, it inherently captures historical underwriting practices, institutional risk preferences, and existing societal disparities:
1. **Wage & Wealth Disparities:** Female applicants in this dataset reflect lower average personal and co-applicant incomes, which heavily correlates with lower baseline approval rates ($56.0\%$ actual female approval vs $72.9\%$ male approval in the test partition).
2. **Dual-Income Household Advantage:** Married applicants frequently report co-applicant income, yielding substantially higher historical approval rates ($75.95\%$ actual married vs $56.82\%$ single).
3. **Replication of Past Policies:** A supervised model trained on historical decisions learns to reproduce past lending patterns. If past loan officers favored certain borrower profiles, the model will codify those preferences into its learned weights.

---

## 5. Model Architecture & Hyperparameters

The deployable pipeline enforces strict encapsulation to guarantee leak-free evaluation:

```text
Pipeline(steps=[
  ('preprocessor', ColumnTransformer(transformers=[
    ('num', Pipeline([
      ('imputer', SimpleImputer(strategy='median')),
      ('scaler', StandardScaler())
    ]), ['ApplicantIncome', 'CoapplicantIncome', 'LoanAmount', 'Loan_Amount_Term']),
    ('cat', Pipeline([
      ('imputer', SimpleImputer(strategy='most_frequent')),
      ('onehot', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
    ]), ['Gender', 'Married', 'Dependents', 'Education', 'Self_Employed', 'Property_Area']),
    ('bin', Pipeline([
      ('imputer', SimpleImputer(strategy='most_frequent'))
    ]), ['Credit_History'])
  ], remainder='drop')),
  ('classifier', RandomForestClassifier(
    n_estimators=50,
    max_depth=4,
    min_samples_split=2,
    min_samples_leaf=2,
    class_weight=None,
    random_state=42
  ))
])
```

---

## 6. Verified Performance Benchmark

All metrics below represent verified empirical results on the development set ($N=491$) and the locked, single-run held-out test partition ($N=123$):

### 6.1 5-Fold Stratified Cross-Validation (Development Partition, N=491)
- **Mean Accuracy:** $0.7616 \pm 0.0514$
- **Mean Balanced Accuracy:** $0.6679 \pm 0.0633$
- **Mean Macro F1-Score:** $0.6785$
- **Mean ROC-AUC:** $0.7615 \pm 0.0820$

### 6.2 Held-Out Test Evaluation (Locked Benchmark, N=123)
- **Test Accuracy:** **85.37%** (105 of 123 correct classifications)
- **Balanced Accuracy:** **77.04%**
- **Test ROC-AUC:** **0.8339**
- **Brier Loss Score:** **0.1393**
- **Macro F1-Score:** **0.8016**

#### Detailed Class Breakdown:
| Class | Precision | Recall | F1-Score | Support |
| :--- | :---: | :---: | :---: | :---: |
| **Rejected (0)** | **95.45%** (21 / 22) | **55.26%** (21 / 38) | **0.7000** | 38 |
| **Approved (1)** | **83.17%** (84 / 101) | **98.82%** (84 / 85) | **0.9032** | 85 |

#### Test Confusion Matrix:
```text
                         Predicted Rejected (0)    Predicted Approved (1)
Actual Rejected (0):          21 (TN)                    17 (FP)
Actual Approved (1):           1 (FN)                    84 (TP)
```

---

## 7. Asymmetric Costs of Errors

Classification errors in lending carry divergent human, economic, and institutional consequences:

### 7.1 False Positive (False Approval / Erroneous Approval — 17 cases)
- **Impact on Borrower:** Extends credit beyond repayment capacity, increasing the risk of delinquency, debt spirals, asset repossession, severe credit bureau damage, and personal bankruptcy.
- **Impact on Lender:** Principal default, legal recovery costs, charge-offs, and risk of regulatory penalties for predatory lending.

### 7.2 False Negative (False Rejection / Erroneous Denial — 1 case)
- **Impact on Borrower:** Deprives a creditworthy applicant of financing for housing or capital, potentially forcing them into predatory, high-interest informal lenders and perpetuating socioeconomic exclusion.
- **Impact on Lender:** Forfeited net interest margin (NIM), lost customer lifetime value, and vulnerability to fair lending scrutiny.

---

## 8. Responsible Fairness Evaluation & Subgroup Analysis

### 8.1 Empirical Subgroup Performance on Held-Out Test Split ($N=123$)

| Sensitive Attribute | Demographic Subgroup | Sample Size ($N$) | Ground Truth Approval Rate | Model Predicted Approval Rate | Subgroup Accuracy | True Positive Rate (Equal Opportunity) | False Positive Rate (Risk Exposure) |
|---|---|---:|---:|---:|---:|---:|---:|
| **Gender** | **Male** | 96 (78.0%) | 72.92% (70 / 96) | 84.38% (81 / 96) | **86.46%** | **98.57%** (69 / 70) | 46.15% (12 / 26) |
| | **Female** | 25 (20.3%) | 56.00% (14 / 25) | 72.00% (18 / 25) | **84.00%** | **100.00%** (14 / 14) | 36.36% (4 / 11) |
| | *Unrecorded* | 2 (1.6%) | 50.00% (1 / 2) | 50.00% (1 / 2) | 100.00% | 100.00% (1 / 1) | 0.00% (0 / 1) |
| **Marital Status** | **Married (Yes)** | 79 (64.2%) | 75.95% (60 / 79) | 87.34% (69 / 79) | **88.61%** | **100.00%** (60 / 60) | 47.37% (9 / 19) |
| | **Single (No)** | 44 (35.8%) | 56.82% (25 / 44) | 72.73% (32 / 44) | **79.55%** | **96.00%** (24 / 25) | 42.11% (8 / 19) |

### 8.2 Crucial Caveats & Why the Model Cannot Be Declared "Fair"
1. **Small Subgroup Sample Sizes:**  
   The held-out test partition includes only **11 rejected female applicants** and **14 approved female applicants**. Because of this tiny sample, a single classification shift swings the female False Positive Rate by $\pm 9.1\%$. The 95% Wilson score confidence interval for the female False Positive Rate spans from $15.2\%$ to $64.6\%$. Point estimates carry extreme statistical uncertainty.
2. **Incompatibility of Fairness Criteria (Kleinberg's Theorem):**  
   Demographic Parity ($P(\hat{Y}=1 \mid \text{Male}) \neq P(\hat{Y}=1 \mid \text{Female})$: $84.4\%$ vs $72.0\%$) and Equal Opportunity (TPR parity: $98.6\%$ vs $100.0\%$) cannot simultaneously balance when baseline ground truth approval rates differ ($72.9\%$ vs $56.0\%$).
3. **No Metric-Based Absolution:**  
   The model **must not be declared "fair"** simply because the Disparate Impact ratio ($72.0 / 84.4 = 0.853$) exceeds the traditional 0.80 four-fifths rule threshold. True algorithmic fairness requires comprehensive credit policy reviews, continuous disparate impact monitoring across massive production portfolios, and deep causal investigations.
4. **No Sensitive Characteristic Inference:**  
   In compliance with AI ethics best practices, the LoanGuard system **strictly does not infer** race, religion, caste, sexual orientation, or other unrecorded protected attributes from names, applicant IDs, or proxy variables.

---

## 9. Feature Importance, Individual Explanations & Causality

| Concept | Scope | Methodology in LoanGuard | Key Operational Meaning |
| :--- | :--- | :--- | :--- |
| **Global Feature Importance** | Entire Model / Population | Tree Gini Mean Decrease in Impurity (MDI) & Mean Absolute SHAP | Identifies which features the trees split on most frequently across all applicants (`Credit_History`: 51.7%, `ApplicantIncome`: 13.4%, `LoanAmount`: 10.8%). |
| **Local Prediction Explanations** | Single Individual Prediction | Local TreeSHAP Additive Feature Attributions | Decomposes exactly how an individual applicant's specific values shifted their approval probability from the baseline ($68.6\%$). |
| **Statistical Association** | Empirical Correlation | Supervised classification on historical data | The model captures historical co-occurrence patterns in past lending decisions. |
| **Causation** | Real-World Intervention | Counterfactual causal inference | **TreeSHAP values DO NOT imply causal intervention.** Artificially modifying an applicant's marital status or income on paper does not causally alter their real-world ability to repay. |

---

## 10. Intended Use, Prohibited Uses & Governance

### 10.1 Primary Intended Use
- **Academic Demonstration:** Capstone project, university research, and engineering coursework demonstrating leak-free ML pipelines, XAI integration, and responsible model cards.
- **Decision-Support Research:** Benchmarking ensemble classification against baseline heuristics.

### 10.2 Strictly Prohibited Uses
- ❌ **Autonomous Lending Decisions:** Autonomous approval or denial of consumer credit without human intervention.
- ❌ **Commercial Production Deployment:** Use in commercial banking, micro-finance, or peer-to-peer lending without extensive disparate impact audits and regulatory validation.
- ❌ **Automated Adverse Action Issuance:** Issuing legal adverse action notices based solely on model outputs.
- ❌ **Inferring Sensitive Characteristics:** Predicting protected demographic variables from names, emails, or proxies.

### 10.3 Mandatory Human Oversight ("Human-in-the-Loop")
All algorithmic recommendations generated by LoanGuard are advisory only. A certified human underwriter must review all applicant files, verify source financial documentation, evaluate qualitative credit factors, and retain final legal authority for any lending decision.
