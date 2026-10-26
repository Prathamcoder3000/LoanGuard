# LoanGuard: Phase 4 Model Training, Comparative Evaluation & Explainability Plan

**Document Version:** 1.0.0  
**Phase:** Phase 4 — Model Training, Comparative Evaluation & Explainable AI  
**Author:** LoanGuard Engineering Team  
**Dataset:** `data/raw/train_u6lujuX_CVtuZ9i.csv` (614 rows × 13 columns)  
**Target:** `Loan_Status` (Binary: `Y` $\rightarrow 1$, `N` $\rightarrow 0$)  

---

## 1. Executive Overview & Objectives

The primary objective of Phase 4 is to build an academically defensible, leak-free, reproducible machine learning pipeline that trains, compares, tunes, interprets, and serializes a high-performing classification model for the **LoanGuard** loan approval prediction system.

### Core Goals:
1. Establish an empirical performance baseline using a `DummyClassifier`.
2. Train and systematically benchmark 5 diverse classification families:
   - Logistic Regression (regularized linear baseline)
   - Decision Tree Classifier (rule-based baseline)
   - Random Forest Classifier (bagged ensemble with balanced class weights)
   - Gradient Boosting Classifier (boosted ensemble)
   - Support Vector Classifier (kernel-based non-linear boundary)
3. Enforce strict leakage prevention via scikit-learn `Pipeline` objects and stratified data splitting.
4. Tune promising candidate models using stratified cross-validation on the development partition.
5. Provide Explainable AI (XAI) capabilities through feature importance analysis and SHAP (SHapley Additive exPlanations) for both global and local interpretability.
6. Assess decision threshold sensitivity and calibration trade-offs.
7. Conduct a responsible, educational fairness assessment across demographic slices (`Gender`, `Married`).
8. Export the optimal fitted pipeline to `models/loan_approval_model.joblib` accompanied by complete operational metadata (`models/model_metadata.json`).

---

## 2. Dataset & Target Specification

- **Primary Source:** `data/raw/train_u6lujuX_CVtuZ9i.csv`
- **Total Rows:** 614
- **Target Variable:** `Loan_Status`
  - Approved (`Y` / `1`): 422 rows (**68.73%**)
  - Rejected (`N` / `0`): 192 rows (**31.27%**)
  - Missing Target Cells: 0 (100% complete)
- **Class Imbalance Ratio:** $2.20 : 1$
- **Feature Set (11 Predictive Features):**
  - Continuous Financials: `ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`
  - Categorical Demographics: `Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `Property_Area`
  - Binary Indicator: `Credit_History`
- **Excluded Features:** `Loan_ID` (unique string identifier dropped prior to modeling to prevent identifier leakage).

---

## 3. Data Partitioning & Leakage Prevention Protocol

Data leakage occurs when information from test/evaluation data inappropriately influences model training or transformer fitting.

### Partitioning Design:
```mermaid
graph TD
    Raw[Raw Dataset: 614 rows] --> Split[Stratified Split 80/20, random_state=42]
    Split --> Dev[Development Partition: 491 rows, 80%]
    Split --> Test[Held-Out Test Partition: 123 rows, 20%]
    
    subgraph Model Exploration & Tuning
        Dev --> CV[5-Fold Stratified Cross-Validation]
        CV --> Folds[Train Fold: 393 rows / Val Fold: 98 rows]
        Folds --> Pipe[Full Pipeline: Preprocessing + Model Fit strictly on Train Fold]
        Pipe --> Grid[Hyperparameter Tuning via GridSearchCV]
    end
    
    subgraph Final Locked Evaluation
        Test --> FinalEval[Single Unbiased Final Evaluation on Best Model Pipeline]
        Grid --> BestModel[Best Pipeline Fitted on Full 491-row Dev Set]
        BestModel --> FinalEval
    end
```

### Protocol Safeguards:
1. **Isolated Held-Out Test Set (20%, 123 rows):**
   - 84 approved applicants, 39 rejected applicants (preserves exact 68.7% / 31.3% ratio).
   - This set is locked and untouched during baseline checks, model comparisons, and hyperparameter tuning.
2. **5-Fold Stratified Cross-Validation on Development Set (80%, 491 rows):**
   - Each fold contains approximately 393 training rows and 98 validation rows.
   - Stratification prevents folds from suffering class distribution shifts.
3. **Pipeline Encapsulation:**
   - Preprocessing (`ColumnTransformer` from `ml/preprocessing.py`) and estimator are wrapped in a unified `sklearn.pipeline.Pipeline`.
   - Feature imputers and scalers are calculated strictly from the training slice of each fold, ensuring zero leakage of test fold statistics.

---

## 4. Candidate Model Suite & Justification

| Model Name | Estimator Class | Key Hyperparameters / Constraints | Academic & Practical Rationale |
|---|---|---|---|
| **Baseline** | `DummyClassifier` | `strategy='most_frequent'` | Establishes the floor: predicts majority class (`1`) for every applicant. Proves why $68.7\%$ raw accuracy is a misleading metric with $0\%$ recall on credit rejections. |
| **Logistic Regression** | `LogisticRegression` | `C=1.0, max_iter=1000, random_state=42` | Highly interpretable generalized linear model; provides odds-ratio coefficients and smooth calibrated probabilities. |
| **Decision Tree** | `DecisionTreeClassifier` | `max_depth=4, min_samples_leaf=10, random_state=42` | Generates transparent if-then decision boundaries; constrained to prevent memorization of noise in a 614-row dataset. |
| **Random Forest** | `RandomForestClassifier` | `n_estimators=100, max_depth=5, class_weight='balanced', random_state=42` | Ensemble of de-correlated trees; reduces variance and handles the 2.2:1 class imbalance via balanced sample weighting. |
| **Gradient Boosting** | `GradientBoostingClassifier` | `n_estimators=100, learning_rate=0.05, max_depth=3, random_state=42` | Sequentially minimizes loss; captures complex feature interactions with conservative learning rate. |
| **Support Vector Machine** | `SVC` | `kernel='rbf', C=1.0, probability=True, random_state=42` | Non-linear boundary projection; utilizes Platt scaling (`probability=True`) for downstream probability calibration. |

---

## 5. Comprehensive Evaluation Metrics

In retail credit risk modeling, evaluation must account for asymmetric misclassification costs:
- **False Positive (Type I Error):** Approving a high-risk applicant who subsequently defaults. Leads directly to capital loss, collection expenses, and non-performing asset (NPA) accrual.
- **False Negative (Type II Error):** Rejecting a creditworthy applicant. Leads to lost interest revenue, lost loan origination fees, and degraded customer relationship.

### Metrics Tracked:
1. **ROC-AUC (Area Under ROC Curve):** Threshold-independent measure of discriminative ranking power across all cutoffs.
2. **Balanced Accuracy:** Macro-average of recall across both classes: $\frac{1}{2}(\text{Recall}_{\text{Approved}} + \text{Recall}_{\text{Rejected}})$.
3. **Class 0 (Rejected) Precision, Recall, F1-Score:** Directly measures ability to protect the lender from credit default.
4. **Class 1 (Approved) Precision, Recall, F1-Score:** Measures throughput of genuine borrowers.
5. **Confusion Matrix:** Explicit breakdown of True Negatives, False Positives, False Negatives, and True Positives.
6. **Brier Score / Log Loss:** Measures quality and sharpness of predicted probabilities.

---

## 6. Hyperparameter Tuning Protocol

- **Target Candidate:** Promising models identified during cross-validation (e.g. Random Forest and Logistic Regression).
- **Tool:** `GridSearchCV` executed strictly on the 491-row development partition.
- **Scoring Function:** `roc_auc` (complemented by balanced accuracy inspection) to maximize ranking separation without threshold bias.
- **Search Space:** Constrained deliberately to avoid overfitting the modest 491-sample training set (e.g., `max_depth` $\in [3, 4, 5, 6]$, `n_estimators` $\in [50, 100, 200]$, `C` $\in [0.01, 0.1, 1.0, 10.0]$).

---

## 7. Explainable AI (XAI) Strategy

Explainability is a legal and ethical requirement in automated lending (e.g., Fair Credit Reporting Act, Equal Credit Opportunity Act):
1. **Global Feature Importance:**
   - Mean Decrease in Impurity (MDI) from Random Forest.
   - Mean absolute SHAP values across all development instances.
   - Identifies which applicant attributes most heavily govern overall portfolio decisions.
2. **Local Interpretability (SHAP Waterfall / Force):**
   - Individual explanation for specific applicants (e.g. why an approved applicant was granted credit vs why a borderline applicant was denied).
3. **Causality vs Association Disclaimer:**
   - High feature importance reflects strong statistical association within this dataset, **not causal proof**. For instance, property zone correlation does not prove that moving to a semiurban area causes loan approval.

---

## 8. Decision Threshold & Calibration Analysis

- Default classification threshold is $0.50$.
- In underwriting, risk tolerance may dictate shifting the threshold (e.g. lowering threshold to approve more loans during economic growth or raising threshold to $0.60+$ to minimize default risk).
- Threshold sensitivity ($0.30 \le \tau \le 0.70$) will be evaluated on out-of-fold development probabilities.
- Probability calibration will be evaluated using Brier Score Loss and reliability curve inspection.

---

## 9. Responsible Fairness Assessment

Automated lending systems risk propagating historical demographic bias:
- **Subgroups Analyzed:**
  - `Gender`: Male ($N \approx 390$) vs Female ($N \approx 90$) in training data.
  - `Married`: Married ($N \approx 320$) vs Single ($N \approx 170$).
- **Metrics Evaluated by Group:** Approval Rate (Demographic Parity ratio), True Positive Rate (Equal Opportunity), and False Positive Rate.
- **Academic Caution:** Subgroup sample sizes (especially Female rejections) are small, making point estimates sensitive to minor sample fluctuations. This analysis is educational and descriptive, not a certified regulatory audit.

---

## 10. Model Artifact & Reproducibility Contract

1. **Artifact Destination:** `models/loan_approval_model.joblib`
2. **Metadata Destination:** `models/model_metadata.json`
3. **Reproducibility Guarantee:** All scripts use `random_state=42`. All random splits, CV folds, and estimators are deterministic.
4. **Git Policy:** `.gitignore` explicitly excludes `*.joblib` binary artifacts, preserving a lightweight source code repository while metadata JSON tracks full provenance.
