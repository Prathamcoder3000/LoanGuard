# 🛡️ LoanGuard — ML-Based Loan Approval Prediction System

LoanGuard is an end-to-end machine-learning-powered financial decision-support system designed to evaluate loan applications against institutional underwriting standards. Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **FastAPI**, and **scikit-learn**, it provides real-time underwriting predictions, offline model governance metrics, portfolio analytics, and responsible AI disclosures.

---

## 🎯 Project Objectives & Problem Statement

### Problem Statement
In retail banking and institutional lending, manual underwriting assessments can be slow, inconsistent, and difficult to audit. Traditional approval workflows often face delays due to fragmented data validation, lack of standardized risk assessment, and limited visibility into model governance benchmarks.

### Project Objectives
1. **Automated Risk Assessment**: Deliver real-time, reproducible loan underwriting predictions using a trained scikit-learn machine learning pipeline.
2. **Leakage-Safe Data Engineering**: Implement robust, production-grade preprocessing with strict train/test separation, median imputation, standard scaling, and categorical one-hot encoding.
3. **Decoupled Architecture**: Provide a high-performance FastAPI REST API and a responsive React single-page interface inspired by Mercury's visual restraint and Stripe's financial data clarity.
4. **Transparent Governance & Responsible AI**: Surface offline evaluation metrics, confusion matrix analysis, and clear disclosures distinguishing loan approval likelihood from borrower default probability.

---

## 🏛️ System Architecture

```text
┌────────────────────────────────┐         REST API (HTTP/JSON)        ┌──────────────────────────────────┐
│        React Frontend          │ ──────────────────────────────────> │         FastAPI Backend          │
│   (Vite 8, TypeScript 5.7,     │                                     │   (Pydantic Schema Validation,   │
│     Tailwind CSS v4)           │ <────────────────────────────────── │     Lakh-to-Thousand Scaling)    │
└────────────────────────────────┘      Endpoints:                     └──────────────────────────────────┘
       │                                  /health                                        │
       │ LocalStorage (Client-Side)       /model-info                                    │ In-Memory Pipeline
       ▼                                  /predict                                       ▼
┌────────────────────────────────┐                                     ┌──────────────────────────────────┐
│     Browser Session Store      │                                     │     scikit-learn Pipeline        │
│  (Evaluations, Theme, Config)  │                                     │  (ColumnTransformer + RF Model)  │
└────────────────────────────────┘                                     └──────────────────────────────────┘
```

- **Frontend (`/frontend`)**: Single-page application built with React 19, TypeScript, and Tailwind CSS v4. Features responsive applicant input forms, real-time client-side validation, accessible progress indicators, theme switching (light/dark), application search and filtering, and interactive model governance dashboards.
- **Backend (`/backend`)**: Asynchronous FastAPI service enforcing strict Pydantic contract validation, Lakhs-to-Thousands currency scaling, sanitized client error messages (no stack trace leakage), and comprehensive CORS management.
- **Machine Learning (`/ml`, `/models`)**: Serialized `scikit-learn` pipeline (`ColumnTransformer` + regularized `RandomForestClassifier`) saved in `models/loan_approval_model.joblib` alongside structured metadata in `models/model_metadata.json`.

---

## 📊 Dataset & Feature Schema

| Attribute | Specification |
| :--- | :--- |
| **Primary Dataset** | `data/raw/train_u6lujuX_CVtuZ9i.csv` / `data/raw/loan_data.csv` (614 rows × 13 columns) |
| **Target Variable** | `Loan_Status` (Binary: `Y` / `1` = Approved, `N` / `0` = Rejected; baseline approval rate ~68.7%) |
| **Feature Schema (11)** | `ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`, `Credit_History`, `Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `Property_Area` |
| **Splitting Protocol** | 80/20 Stratified train/test split with seed `42` (`n_train=491`, `n_test=123`) |

---

## ⚙️ Data Preprocessing & Pipeline Design

Preprocessing is implemented via scikit-learn's `ColumnTransformer` to guarantee zero data leakage between training and evaluation:

1. **Numerical Features** (`ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`):
   - Missing values imputed using `SimpleImputer(strategy='median')`.
   - Features normalized using `StandardScaler()`.
2. **Categorical Features** (`Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `Property_Area`):
   - Missing values imputed using `SimpleImputer(strategy='most_frequent')`.
   - Encoded using `OneHotEncoder(handle_unknown='ignore', sparse_output=False)`.
3. **Binary Indicator** (`Credit_History`):
   - Missing values imputed using `SimpleImputer(strategy='most_frequent')`.
4. **Contract Unit Mapping**:
   - Frontend inputs loan amount in Lakhs (₹100,000s) for user convenience.
   - The backend contract mapper automatically converts requested amounts to Thousands (₹1,000s) to align with dataset training units ($1.5 \text{ Lakh} \rightarrow 150 \text{ Thousand}$).
   - Total household income is computed numerically (`ApplicantIncome + CoapplicantIncome`) with defensive parsing against string concatenation defects.

---

## 🔬 Model Training & Evaluation Methodology

During Phase 4 model experimentation, six candidate algorithms were evaluated across 5-fold stratified cross-validation on the training set ($n=491$):

| Candidate Algorithm | CV Accuracy (Mean ± Std) | CV Balanced Accuracy | CV Macro F1 | CV ROC-AUC |
| :--- | :--- | :--- | :--- | :--- |
| **Logistic Regression** | 79.83% ± 4.38% | 69.10% | 0.7091 | 0.7272 |
| **Support Vector Machine** | 79.01% ± 4.80% | 67.98% | 0.6952 | 0.7215 |
| **Gradient Boosting** | 77.38% ± 4.10% | 66.96% | 0.6840 | 0.7415 |
| **Random Forest (Selected)** | 76.16% ± 5.14% | 66.79% | 0.6785 | 0.7360 |
| **Decision Tree** | 76.16% ± 6.04% | 67.71% | 0.6866 | 0.7109 |
| **Zero-Rule Baseline** | 68.64% ± 0.40% | 50.00% | 0.4070 | 0.5000 |

### Final Selected Model Architecture
The production model artifact uses a regularized **Random Forest Classifier** tuned via grid search to prevent overfitting on the modest sample size:
- `n_estimators`: `50`
- `max_depth`: `4`
- `min_samples_split`: `2`
- `min_samples_leaf`: `2`
- `class_weight`: `None`
- `random_state`: `42`

### Held-Out Evaluation Benchmarks (Test Set $n=123$)

Evaluated on the un-seen 20% stratified test split ($n=123$; 38 Rejected, 85 Approved):

| Metric | Score | Interpretation |
| :--- | :--- | :--- |
| **Test Accuracy** | **85.37%** | Overall correct classifications across both classes (105 / 123) |
| **ROC-AUC** | **0.8339** | High ranking capability across varying discrimination thresholds |
| **Macro F1 Score** | **0.8016** | Unweighted harmonic mean of F1 across minority and majority classes |
| **Balanced Accuracy** | **77.04%** | Average recall across Rejected (55.3%) and Approved (98.8%) |
| **Brier Score** | **0.1393** | Mean squared difference between predicted probabilities and outcomes |

#### Test Confusion Matrix ($n=123$)
- **True Negatives (Rejected correctly)**: 21
- **False Positives (Rejected predicted as Approved)**: 17
- **False Negatives (Approved predicted as Rejected)**: 1
- **True Positives (Approved correctly)**: 84
- **Precision (Approved)**: 83.17% | **Recall (Approved)**: 98.82%
- **Precision (Rejected)**: 95.45% | **Recall (Rejected)**: 55.26%

> **Important**: Offline test metrics represent aggregate performance on historical evaluation data. They do not represent a guarantee of individual prediction accuracy or individual creditworthiness.

---

## 🔌 API Endpoints & Contract Specifications

The FastAPI backend exposes the following RESTful routes:

### 1. `GET /health` (Alias: `/api/health`)
Liveness and readiness check reporting service uptime and model loading state.
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "1.0.0",
  "timestamp": "2026-10-27T00:23:57.123456+00:00"
}
```

### 2. `GET /model-info` (Alias: `/api/model-info`)
Returns model architecture, features, hyperparameter configuration, and test benchmarks.
```json
{
  "model_name": "LoanGuard Random Forest Loan Approval Pipeline",
  "model_version": "1.0.0",
  "framework": "scikit-learn",
  "target_column": "Loan_Status",
  "feature_columns": ["ApplicantIncome", "CoapplicantIncome", "LoanAmount", "Loan_Amount_Term", "Credit_History", "Gender", "Married", "Dependents", "Education", "Self_Employed", "Property_Area"],
  "target_mapping": {"Rejected": 0, "Approved": 1},
  "selected_hyperparameters": {"classifier__max_depth": 4, "classifier__n_estimators": 50, "classifier__min_samples_split": 2, "classifier__min_samples_leaf": 2},
  "test_metrics_summary": {"test_accuracy": 0.8537, "test_balanced_accuracy": 0.7704, "test_roc_auc": 0.8339, "macro_f1": 0.8016, "evaluation_sample_size": 123},
  "model_ready": true
}
```

### 3. `POST /predict` (Alias: `/api/predict`)
Evaluates an applicant against the trained pipeline.
- **Request Payload**:
  ```json
  {
    "gender": "Male",
    "married": "Married",
    "dependents": "2",
    "education": "Graduate",
    "selfEmployed": "No",
    "income": 75000.0,
    "coIncome": 25000.0,
    "amount": 25.0,
    "amount_in_lakhs": true,
    "term": 360.0,
    "credit": "Good",
    "zone": "Semi-Urban"
  }
  ```
- **Response Payload**:
  ```json
  {
    "outcome": "Approved",
    "approved": true,
    "approval_probability": 0.6372,
    "rejection_probability": 0.3628,
    "risk_tier": "Moderate",
    "score": 64,
    "model_version": "1.0.0",
    "message": "Applicant satisfies underwriting criteria with 63.7% approval confidence (Moderate approval indicators)."
  }
  ```

### 4. `POST /api/auth/register`
Registers a new underwriter account, hashes password via PBKDF2-HMAC-SHA256 (600,000 iterations), issues a 256-bit cryptographically random session, stores its SHA-256 digest in SQLite, and sets a secure `HttpOnly`, `SameSite=Lax` session cookie.

### 5. `POST /api/auth/login`
Validates credentials against stored hash (with automatic rehash migration for legacy work factors), applies IP-based rate limiting, stores the session token's SHA-256 hash in SQLite, and sets the `HttpOnly` session cookie.

### 6. `POST /api/auth/logout`
Revokes the active session server-side (`is_revoked = 1`), validates request origin against allowed origins to prevent cross-site logout CSRF, and clears the session cookie.

### 7. `GET /api/auth/me`
Protected session verification endpoint. Returns sanitized underwriter identity (`id`, `email`, `full_name`, `role`). Returns HTTP 401 if unauthenticated or expired.

---

## 🚀 Reproducible Startup Procedure

Follow the documented startup sequence to launch the system locally.

### Prerequisites
- **Python**: Version 3.10, 3.11, or 3.12 (with `venv` support)
- **Node.js**: Version 18.0.0 or higher with `npm`

### Step 1: Start the Backend Inference Server
1. Open a terminal in the project root directory (`LoanGuard-`).
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On Windows (cmd):
   .\venv\Scripts\activate.bat
   # On Linux/macOS:
   source venv/bin/activate
   ```
3. Install backend dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
4. Start the FastAPI application via Uvicorn:
   ```bash
   python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
   ```
5. **Verify Backend Health**: Open `http://127.0.0.1:8000/health` in your browser or curl it. Expected response: `{"status": "ok", "model_loaded": true}`.
   *(Interactive Swagger API docs available at `http://127.0.0.1:8000/docs`)*.

### Step 2: Start the Frontend Application
1. In a second terminal window, navigate to the project root:
   ```bash
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open the application in your browser:
   - In Figma Make environment: `http://localhost:8443`
   - In standard standalone Vite: `http://localhost:5173`

### Step 3: Stopping the Services
To stop either service gracefully:
- Press `Ctrl + C` in the respective terminal window.
- Confirm termination if prompted (`Y`).

### Environment Variables (.env)
A `.env.example` file is included in the project root. Key configuration options:
- `VITE_API_BASE_URL`: Base URL for backend calls (default: `http://127.0.0.1:8000`).
- `PORT`: Frontend development server port (default: `8443` in Figma Make, `5173` in Vite).
- `ALLOWED_ORIGINS`: Comma-separated CORS origins allowed by FastAPI (e.g. `http://localhost:5173,http://localhost:8443`).
- `SECURE_COOKIES`: Set `true` in production to enforce `Secure` attribute on HttpOnly cookies.
- `TRUSTED_PROXIES`: Comma-separated list of trusted reverse proxy IPs (default: `127.0.0.1,::1`). Forwarded `X-Forwarded-Proto` headers are only evaluated when coming from trusted proxies.
- `ENVIRONMENT`: Set to `production` in production deployment.

---

## 🧪 Automated Testing & Verification

The project includes four automated test suites verifying all layers from unit contracts to end-to-end inference:

```bash
# 1. Frontend Unit, Contract & Financial Regression Tests (67 passed)
npm test

# 2. Frontend Production Bundle Build Verification
npm run build

# 3. Backend FastAPI Integration, Auth & Security Tests (36 passed)
python -m unittest discover backend/tests -v

# 4. ML Preprocessing, Data Integrity & Training Pipeline Tests (33 passed)
python -m unittest discover tests -p "test_*.py" -v

# 5. Live Backend API Smoke Test Runner (8 passed)
python scripts/smoke_test_api.py

# 6. End-to-End 20 User Journey Scenarios Verification (20 passed)
python scripts/verify_e2e_scenarios.py
```

**Total Verified Automated Tests**: 136 core unit, integration, and security tests + 20 E2E journey scenario checks + 8 live API smoke tests passing with 0 failures across all test suites.

---

## ⚖️ Responsible AI & Ethical Disclosures

1. **Decision-Support Scope**: LoanGuard is developed as an academic machine learning prototype. Underwriting recommendations reflect historical patterns in the training dataset and **do not constitute a binding legal credit decision, financial advice, or an official credit score**.
2. **Probability Semantics**:
   - `Approval Probability` represents statistical consistency with historical institutional approvals.
   - It is **not borrower default risk or probability of delinquency**.
3. **Credit History Reliance**: Consistent with retail credit dynamics, `Credit_History` is the dominant feature in the dataset. Applications with missing or poor credit history will receive conservative scoring.
4. **Transparent Governance**: The Model Insights and Diagnostics interfaces expose actual offline evaluation metrics, training dataset characteristics, and server telemetry without simulated values.

---

## 👥 Project Team & Authors

Developed by **Prathamesh Shelar**, **Swarangi Savekar** ([@swarangisavekar07-cmd](https://github.com/swarangisavekar07-cmd)) & **Ketaki Patil**.
*Academic Machine Learning Project — 2026.*