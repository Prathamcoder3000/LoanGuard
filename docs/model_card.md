# LoanGuard: Model Card — Random Forest Loan Approval Classifier

**Model Name:** LoanGuard Random Forest Loan Approval Pipeline  
**Model Version:** 1.0.0  
**Artifact Path:** `models/loan_approval_model.joblib`  
**Metadata Path:** `models/model_metadata.json`  
**Release Date:** October 26, 2026  
**License:** Educational & Academic Demonstration Use Only  

---

## 1. Model Details

- **Developer:** LoanGuard Machine Learning Engineering Team
- **Model Type:** Scikit-learn Pipeline composing an unfitted `ColumnTransformer` (median numeric imputation, standard scaling, mode categorical imputation, and one-hot encoding) with a tuned `RandomForestClassifier`.
- **Target Variable:** `Loan_Status` (Binary classification: $1$ for Approved, $0$ for Rejected).
- **Core Dependencies:**
  - Python: `3.14.0`
  - scikit-learn: `>=1.5.0` (evaluated on `1.8.0`)
  - pandas: `>=2.2.0` (evaluated on `3.0.1`)
  - numpy: `>=1.26.0` (evaluated on `2.4.4`)
  - joblib: `>=1.3.0` (evaluated on `1.5.3`)
  - shap: `>=0.54.0` (evaluated on `0.54.1`)

---

## 2. Intended Use

- **Primary Intended Use:** Educational demonstration of an end-to-end, leak-free machine learning underwriting system for a college capstone project.
- **Intended Users:** College professors, academic evaluators, student developers, and frontend/backend engineers testing automated inference integration.
- **Out-of-Scope / Prohibited Uses:**
  - Real-world production credit origination or automated loan approval without human underwriting oversight.
  - Deployment in commercial banking environments without comprehensive fair lending audits, disparate impact verification, and regulatory compliance reviews (FCRA, ECOA).

---

## 3. Training & Evaluation Data

- **Source Dataset:** `data/raw/train_u6lujuX_CVtuZ9i.csv` (Historical retail loan underwriting records, 614 rows × 13 columns).
- **Partitioning:**
  - **Development Set (80%, 491 rows):** 337 Approved (68.64%), 154 Rejected (31.36%). Stratified 5-Fold Cross-Validation was used for algorithm benchmarking and grid search tuning.
  - **Held-Out Test Set (20%, 123 rows):** 85 Approved (69.11%), 38 Rejected (30.89%). Strictly locked until final benchmarking.
- **Feature Schema (11 Predictive Features):**
  - Continuous Financials: `ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`
  - Categorical Demographics: `Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `Property_Area`
  - Binary Indicator: `Credit_History`
- **Dropped Features:** `Loan_ID` (unique identifier excluded to prevent leakage).

---

## 4. Hyperparameters & Pipeline Architecture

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

## 5. Performance Metrics

### A. 5-Fold Stratified Cross-Validation (Development Partition)
- **Mean Accuracy:** $0.7616 \pm 0.0514$
- **Mean Balanced Accuracy:** $0.6679 \pm 0.0633$
- **Mean Macro F1:** $0.6785$
- **Tuned Mean ROC-AUC:** $\mathbf{0.7615 \pm 0.0820}$

### B. Final Held-Out Test Evaluation (123 Rows)
- **Test Accuracy:** **85.37%** (105 of 123 correct classifications)
- **Balanced Accuracy:** **77.04%**
- **Test ROC-AUC:** **0.8339**
- **Brier Loss Score:** **0.1393**
- **Rejected Class (0) Performance:**
  - Precision: **95.45%** (21 / 22 predicted rejections were genuine defaults)
  - Recall: **55.26%** (21 / 38 defaults caught)
  - F1-Score: **0.7000**
- **Approved Class (1) Performance:**
  - Precision: **83.17%** (84 / 101 predicted approvals were genuine creditworthy borrowers)
  - Recall: **98.82%** (84 / 85 creditworthy borrowers approved)
  - F1-Score: **0.9032**
- **Confusion Matrix:**
  - True Negatives: $21$
  - False Positives: $17$
  - False Negatives: $1$
  - True Positives: $84$

---

## 6. Explainability Summary

- **Dominant Feature:** `Credit_History` accounts for **51.7% of Gini importance** and has the highest average absolute SHAP value ($0.28$).
- **Secondary Features:** `ApplicantIncome` ($13.4\%$), `LoanAmount` ($10.8\%$), and `CoapplicantIncome` ($6.8\%$).
- **Demographics:** `Gender` and `Married` contribute less than $1.5\%$ combined to the decision forest.
- **Directional Impact:** Having a credit history meeting guidelines ($1.0$) strongly shifts predicted approval probability upward ($+0.25$ to $+0.35$ SHAP value). Prior defaults ($0.0$) shift probabilities decisively downward ($-0.40$ to $-0.55$).

---

## 7. Limitations & Caveats

1. **Small Sample Size:** Trained on 491 instances and tested on 123 instances. Small datasets exhibit higher metric variance.
2. **Simplified Credit Signal:** Uses binary credit history ($1.0/0.0$) rather than continuous credit scores (e.g. CIBIL/Experian 300–900).
3. **Temporal Deflation:** Incomes reflect historical salary standards (early 2010s) rather than current nominal wages.
4. **False Positive Exposure:** While False Negatives are minimal ($1$ instance), $17$ high-risk applicants were approved, representing credit default exposure. Threshold adjustment ($\tau = 0.60$) can mitigate this depending on institutional risk appetite.

---

## 8. Integration Contract (Backend & Frontend)

To execute predictions in future FastAPI/Flask backend services:

```python
import joblib
import pandas as pd
from ml.preprocessing import map_frontend_to_model_input

# 1. Load pipeline once at server startup
pipeline = joblib.load("models/loan_approval_model.joblib")

# 2. Receive JSON payload from React frontend
frontend_request = {
    "gender": "Male",
    "married": "Married",
    "dependents": "2",
    "education": "Graduate",
    "selfEmployed": "No",
    "income": "75,000",
    "coIncome": "25,000",
    "amount": "25",         # In Lakhs
    "term": "360",          # In Months
    "credit": "Good",       # 'Good' -> 1.0, 'Poor' -> 0.0, 'Unknown' -> NaN
    "zone": "Semi-Urban"    # Normalized to 'Semiurban'
}

# 3. Transform contract into pipeline DataFrame
input_df = map_frontend_to_model_input(frontend_request)

# 4. Predict
decision = int(pipeline.predict(input_df)[0])  # 1 (Approved) or 0 (Not approved)
probabilities = pipeline.predict_proba(input_df)[0]
approval_prob = float(probabilities[1])
risk_tier = "Low" if approval_prob >= 0.70 else ("Moderate" if approval_prob >= 0.45 else "High")

# 5. Return JSON response to frontend
response = {
    "outcome": "Approved" if decision == 1 else "Not approved",
    "probability": round(approval_prob, 4),
    "risk": risk_tier,
}
```
