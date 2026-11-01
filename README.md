# 🛡️ LoanGuard — Enterprise ML-Powered Loan Approval & Underwriting System

[![Python Version](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.0-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.4+-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![Security: OWASP PBKDF2](https://img.shields.io/badge/Security-OWASP_PBKDF2_600k-green?logo=auth0&logoColor=white)](https://cheatsheetseries.owasp.org/)
[![Test Status](https://img.shields.io/badge/Tests-164%20Passed%20%7C%200%20Failed-success?logo=pytest&logoColor=white)](#-testing-validation--qa-matrix)
[![License: Academic](https://img.shields.io/badge/License-Academic_Research-blue.svg)](#-responsible-ai--ethical-disclosures)

**LoanGuard** is an end-to-end, production-grade financial decision-support system engineered to evaluate retail loan applications against institutional credit underwriting benchmarks. Integrating a regularized **scikit-learn** machine learning pipeline with a high-performance **FastAPI** microservice and a responsive **React 19** frontend, LoanGuard balances risk detection, governance transparency, and explainable AI.

---

## 📑 Table of Contents

- [🛡️ LoanGuard — Enterprise ML-Powered Loan Approval & Underwriting System](#️-loanguard--enterprise-ml-powered-loan-approval--underwriting-system)
  - [📑 Table of Contents](#-table-of-contents)
  - [✨ Key System Highlights](#-key-system-highlights)
  - [🎥 System Demonstration \& Video Walkthrough](#-system-demonstration--video-walkthrough)
  - [📸 User Interface \& Visual Inspection (Screenshots)](#-user-interface--visual-inspection-screenshots)
    - [1. Executive Landing \& Risk Analytics Dashboard](#1-executive-landing--risk-analytics-dashboard)
    - [2. Institutional Underwriting Evaluation Form](#2-institutional-underwriting-evaluation-form)
    - [3. Real-Time Risk Scoring \& Decision Banner](#3-real-time-risk-scoring--decision-banner)
    - [4. Explainable AI \& Model Governance Benchmarks](#4-explainable-ai--model-governance-benchmarks)
  - [🎯 Problem Statement \& Objectives](#-problem-statement--objectives)
  - [🏛️ System Architecture \& Data Flow](#️-system-architecture--data-flow)
  - [📊 Dataset Audit, Preprocessing \& Leakage Prevention](#-dataset-audit-preprocessing--leakage-prevention)
  - [🔬 Model Development, Cross-Validation \& Held-Out Evaluation](#-model-development-cross-validation--held-out-evaluation)
  - [🔌 API Specifications \& Interactive Documentation](#-api-specifications--interactive-documentation)
  - [🔒 Security, Session Management \& Cryptographic Rigor](#-security-session-management--cryptographic-rigor)
  - [📂 Comprehensive Project Directory Layout](#-comprehensive-project-directory-layout)
  - [🚀 Quickstart \& Step-by-Step Installation Guide](#-quickstart--step-by-step-installation-guide)
  - [🧪 Testing, Validation \& QA Matrix](#-testing-validation--qa-matrix)
  - [⚖️ Responsible AI & Ethical Disclosures](#️-responsible-ai--ethical-disclosures)
  - [👥 Authors \& Project Credits](#-authors--project-credits)

---

## ✨ Key System Highlights

- ⚡ **Real-Time Underwriting Engine**: Predicts loan approval probability in under 50ms with calibrated risk tier stratification (`Low`, `Moderate`, `High`).
- 🛡️ **Leakage-Safe Preprocessing Pipeline**: Built on scikit-learn's `ColumnTransformer` with train-fitted median imputation, standard scaling, and one-hot encoding.
- 🔐 **Bank-Grade Authentication**: OWASP-compliant `PBKDF2-HMAC-SHA256` password hashing (600,000 iterations), one-way SHA-256 session token hashing, SQLite WAL storage, IP rate-limiting, and `SameSite=Lax`, `HttpOnly` cookie protection.
- 📈 **Explainable AI (XAI) & Governance**: Integrated ROC-AUC curve visualizers, confusion matrix diagnostics, feature importance breakdowns, and SHAP summary plots.
- 🎨 **Modern Institutional UX**: Mercury & Stripe-inspired UI built with React 19, TypeScript, and Tailwind CSS v4, supporting dark/light mode toggle, guest exploration, and client-isolated application history.

---

## 🎥 System Demonstration & Video Walkthrough

Watch the complete end-to-end workflow walkthrough showcasing user authentication, applicant evaluation, real-time risk decisioning, and model governance telemetry.

| Demonstration | Description | Resource Link |
| :--- | :--- | :--- |
| 🎬 **Full Platform Video Walkthrough (Google Drive)** | Complete live demo covering Underwriter Authentication, Real-Time Applicant Evaluation, Risk Tier Decisioning, and Model Governance Diagnostics | [▶️ Watch Full Walkthrough Video](https://drive.google.com/file/d/14qk9_tz19s5lsreDrifHpDvMi6uJOV5s/view?usp=drive_link) |
| ⚡ **Interactive Application Demo** | Running local demo on Vite & FastAPI services | [Launch Localhost App](http://localhost:8443) *(or [http://localhost:5173](http://localhost:5173))* |
| 📑 **Interactive Swagger API Explorer** | Live OpenAPI 3.0 contract docs for all REST routes | [Open FastAPI Swagger UI](http://127.0.0.1:8000/docs) |

> 📹 **Direct Video Link**: [https://drive.google.com/file/d/14qk9_tz19s5lsreDrifHpDvMi6uJOV5s/view?usp=drive_link](https://drive.google.com/file/d/14qk9_tz19s5lsreDrifHpDvMi6uJOV5s/view?usp=drive_link)  
> *(Click the link above to view or download the high-resolution demonstration recording).*

---

## 📸 User Interface & Visual Inspection (Screenshots)

### 1. Public Institutional Landing Page (Light & Dark Mode)
The landing page communicates institutional governance metrics (85.4% test accuracy, 0.8339 ROC-AUC), multi-feature underwriting disclosures, interactive scenario cards, and responsive light/dark theme synchronization.

| Light Mode Interface | Dark Mode Interface |
| :---: | :---: |
| ![LoanGuard Landing Page - Light Mode](docs/assets/screenshots/01_landing_page_light.png) | ![LoanGuard Landing Page - Dark Mode](docs/assets/screenshots/02_landing_page_dark.png) |
| *Executive landing page in light theme featuring illustrative scenario evaluations* | *High-contrast sleek dark theme with real-time model benchmark highlights* |

---

### 2. Enterprise Authentication & Underwriter Security Portal
Features OWASP-standard PBKDF2 authentication (600,000 iterations), one-way SHA-256 session token hashing, timing attack mitigation, and guest exploration fallback.

<p align="center">
  <img src="docs/assets/screenshots/03_auth_login_portal.png" alt="LoanGuard Enterprise Authentication Portal" width="90%">
</p>
<p align="center"><em>Enterprise underwriter authentication portal with security specifications and benchmark transparency.</em></p>

---

### 3. Underwriter Risk Intelligence Dashboard & Portfolio Management
The operational underwriting cockpit displays analyzed loan volumes, live portfolio approval ratios, recent applicant evaluations with INR currency formatting, and quick-action assessment triggers.

| Guest Exploration Session (Arjun Sharma) | Active Officer Session (Prathamesh) |
| :---: | :---: |
| ![Underwriter Dashboard Guest Mode](docs/assets/screenshots/04_underwriter_dashboard_guest.png) | ![Underwriter Dashboard Active Officer](docs/assets/screenshots/05_underwriter_dashboard_active.png) |
| *Guest underwriter mode with pre-seeded demo applications and 40% approval rate* | *Authenticated underwriter session showing 100% active approvals & connected ML engine* |

---

### 4. Machine Learning Underwriting Evaluation Intake Form
Structured applicant profile intake featuring real-time INR currency validation, defensive numeric input parsing, Lakhs-to-Thousands scaling, and instant eligibility assessment.

<p align="center">
  <img src="docs/assets/screenshots/06_new_loan_prediction_form.png" alt="LoanGuard New Loan Prediction Form" width="90%">
</p>
<p align="center"><em>Applicant intake form with profile categorization, household financials in INR, and live ML engine connection indicator.</em></p>

---

### 5. Prediction History & Client-Side Audit Trail
Browser-isolated audit records storing recent underwriting decisions with search filters, property zone tags, loan amounts, and risk profiles.

<p align="center">
  <img src="docs/assets/screenshots/07_prediction_history_table.png" alt="LoanGuard Prediction History Audit Trail" width="90%">
</p>
<p align="center"><em>Searchable historical evaluations table with client-isolated localStorage persistence and status tags.</em></p>

---

### 6. Live Model Insights & Operational Governance Telemetry
In-app governance console displaying live model specifications, held-out evaluation benchmarks (85.4% Accuracy, 0.8339 ROC-AUC), feature schemas, and property zone portfolio distribution.

<p align="center">
  <img src="docs/assets/screenshots/08_model_insights_governance.png" alt="LoanGuard Model Insights Governance Dashboard" width="90%">
</p>
<p align="center"><em>Interactive model governance dashboard inspecting offline test metrics, hyperparameters, and geographic distribution.</em></p>

---

### 7. System Settings & Inference Diagnostics
System preferences managing UI themes (light/dark), underwriter profile attributes, and real-time inference latency diagnostics (health check & round-trip ping).

<p align="center">
  <img src="docs/assets/screenshots/09_system_settings_diagnostics.png" alt="LoanGuard System Settings & Diagnostics" width="90%">
</p>
<p align="center"><em>System settings interface with appearance preferences and live API backend connection diagnostics (32ms latency).</em></p>

---

### 8. Explainable AI & Offline Benchmark Diagnostics

Offline model inspection exposes actual held-out test confusion matrices, multi-algorithm cross-validation ROC curves, and global feature importance rankings:

| Confusion Matrix Diagnostics | Multi-Model ROC-AUC Comparison |
| :---: | :---: |
| ![Confusion Matrices](docs/assets/screenshots/confusion_matrices.png) | ![ROC Curves](docs/assets/screenshots/roc_curves.png) |
| *Held-Out Test Set ($n=123$): 84 True Positives, 21 True Negatives, 85.37% Accuracy* | *5-Fold Stratified Cross-Validation ROC curves across all candidate algorithms* |

| Feature Importance Ranking | SHAP Global Attribution Summary |
| :---: | :---: |
| ![Feature Importance](docs/assets/screenshots/feature_importance.png) | ![SHAP Summary](docs/assets/screenshots/shap_summary.png) |
| *Top contributing features: Credit History, Total Income, Loan Amount* | *SHAP value impact across individual applicant feature values* |

---

## 🎯 Problem Statement & Objectives

### Problem Statement
In retail financial institutions, legacy loan underwriting workflows suffer from:
1. **Prolonged Turnaround Times**: Manual document and credit reviews delay loan approvals by days or weeks.
2. **Subjective Assessment Inconsistency**: Different loan officers may evaluate identical financial profiles inconsistently.
3. **Black-Box Skepticism & Compliance Risks**: Without auditable model cards, confusion matrices, and explainability disclosures, financial institutions risk non-compliance with fair lending standards.

### System Objectives
- **Automated Underwriting**: Provide instant, reproducible approval decisions backed by probabilistic risk scoring.
- **Leakage-Free ML Architecture**: Maintain strict isolation between training and test sets using scikit-learn transformers.
- **Production Decoupling**: Separate concerns cleanly between a stateless FastAPI backend and a reactive React/Vite interface.
- **Ethical AI & Model Governance**: Demystify statistical predictions through built-in diagnostic dashboards, clear probability semantics, and transparent model cards.

---

## 🏛️ System Architecture & Data Flow

```text
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       CLIENT TIER (React 19 + TypeScript)                             │
│   Landing Page  │  Underwriter Auth  │  Intake Form  │  Decision Banner  │  Governance Analytics       │
└───────────────────────────────────────────────────┬───────────────────────────────────────────────────┘
                                                    │ HTTP POST /predict (JSON Payload)
                                                    │ SameSite=Lax HttpOnly Cookie
                                                    ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                      SERVICE TIER (FastAPI on Uvicorn)                                │
│   ├── CORS Middleware & Security Headers                                                              │
│   ├── Session Token Hash Verification (SQLite WAL Database: data/loanguard_auth.db)                   │
│   ├── Input Validation & Unit Normalization (Lakhs to Thousands, Currency Boundary Checks)            │
│   └── Model Orchestrator (ml/preprocessing.py)                                                        │
└───────────────────────────────────────────────────┬───────────────────────────────────────────────────┘
                                                    │ In-Memory Pipeline Execution
                                                    ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                     MACHINE LEARNING PIPELINE (scikit-learn)                           │
│   ├── Step 1: ColumnTransformer                                                                       │
│   │     • Numerical (Income, Amount, Term): SimpleImputer(median) + StandardScaler                    │
│   │     • Categorical (Gender, Married, Education, Zone): SimpleImputer(mode) + OneHotEncoder         │
│   │     • Binary (Credit_History): SimpleImputer(mode)                                                │
│   └── Step 2: Regularized Random Forest Classifier (n_estimators=50, max_depth=4, seed=42)           │
│                                                                                                       │
│   Artifacts: models/loan_approval_model.joblib  |  models/model_metadata.json                             │
└───────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📊 Dataset Audit, Preprocessing & Leakage Prevention

### Dataset Specifications
- **Canonical Production Dataset**: `data/raw/train_u6lujuX_CVtuZ9i.csv` (614 rows × 13 columns). The sole ground-truth labeled dataset used for production model training (`ml/train.py`), model evaluation (`ml/evaluate.py`), and exploratory data analysis.
- **Target Variable**: `Loan_Status` (Binary: `Y` / `1` = Approved, `N` / `0` = Rejected; baseline approval rate ~68.7%).
- **Split Protocol**: Deterministic 80/20 Stratified train/test split with locked seed `42` (`n_train=491`, `n_test=123`).
- **Official Unlabeled Competition Test Set**: `data/raw/test_Y3wMUE5_7gLdaTN.csv` (367 rows × 12 columns). Used strictly for unlabelled batch inference diagnostic tests (`ml/evaluate.py`). It is never labeled, pseudo-labeled, or combined with training data.
- **Dataset Architecture & Governance Quarantine**:
  - `data/raw/`: Strictly hosts the two canonical production files (`train_u6lujuX_CVtuZ9i.csv` and `test_Y3wMUE5_7gLdaTN.csv`).
  - `data/archive/`: Houses historical audit and duplicate verification fixtures:
    - `Loan Eligibility Prediction.csv` (Audited duplicate derivative; contributes 0 independent records; excluded from training).
    - `loan_prediction.csv` (100% identical duplicate of `train_u6lujuX_CVtuZ9i.csv`).
    - `Loan Approval Dataset Cleaned.csv` (Obsolete 558-row pre-filtered subset missing `ApplicantIncome`).
    - `Loan Approval Dataset.csv` (Historical 983-row concatenated file with 367 unlabelled null target rows).
  - `data/backup/`: Quarantined out-of-scope and incompatible datasets (`credit_risk_50M.parquet`, `Full_Dataset_50000.csv`, `loan_approval_dataset_clean.xlsx`, `train.csv`, `test.csv`, `loan_data.csv`).
- **Audited Duplicate Dataset (`Loan Eligibility Prediction.csv`) Policy**:
  - Audit revealed that all 614 rows correspond 1-to-1 (`Customer_ID == index + 1`) to the applicants in `train_u6lujuX_CVtuZ9i.csv` with identical non-null financial and demographic attributes.
  - The file contributes **0 independent records** and features offline arbitrary imputations for missing values.
  - Merging this file does **not** increase the independent sample size and introduces duplicate data leakage. Consequently, it is strictly excluded from model training, and the baseline model remains the production standard.

### Preprocessing Strategy
1. **Zero Data Leakage Guarantee**: The `ColumnTransformer` is fitted exclusively on the training split ($n=491$). Imputation medians and scaling parameters are never computed across the test partition.
2. **Defensive Parsing & Unit Mapping**:
   - Applicant inputs loan amount in Lakhs (₹100,000s) for natural readability.
   - The backend converts Lakhs to Thousands (₹1,000s) ($25.0 \text{ Lakh} \rightarrow 250 \text{ Thousand}$) to align with the historical training distribution.
   - Household income is computed as `ApplicantIncome + CoapplicantIncome` with defensive float conversions to prevent string concatenation defects.

---

## 🔬 Model Development, Cross-Validation & Held-Out Evaluation

### 5-Fold Stratified Cross-Validation on Training Split ($n=491$)

| Candidate Algorithm | CV Accuracy (Mean ± Std) | CV Balanced Accuracy | CV Macro F1 | CV ROC-AUC | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Logistic Regression** | 79.83% ± 4.38% | 69.10% | 0.7091 | 0.7272 | Baseline Linear |
| **Support Vector Machine (RBF)** | 79.01% ± 4.80% | 67.98% | 0.6952 | 0.7215 | Candidate |
| **Gradient Boosting** | 77.38% ± 4.10% | 66.96% | 0.6840 | 0.7415 | Candidate |
| **Random Forest (Selected)** | **76.16% ± 5.14%** | **66.79%** | **0.6785** | **0.7360** | **Production Artifact** |
| **Decision Tree** | 76.16% ± 6.04% | 67.71% | 0.6866 | 0.7109 | Baseline Non-Linear |
| **Zero-Rule Baseline** | 68.64% ± 0.40% | 50.00% | 0.4070 | 0.5000 | Trivial Majority Class |

### Final Hyperparameter Configuration
The production model artifact (`models/loan_approval_model.joblib`) uses a regularized **Random Forest Classifier**:
- `n_estimators`: `50`
- `max_depth`: `4` (preventing branch memorization on small sample size)
- `min_samples_split`: `2`
- `min_samples_leaf`: `2`
- `random_state`: `42`

### Canonical Held-Out Evaluation Benchmarks (Locked Test Partition $n=123$)
> **Note on Evaluation Methodology**: These benchmark figures represent performance on the locked 123-record held-out test split of the canonical dataset (`train_u6lujuX_CVtuZ9i.csv`), not an external out-of-domain validation dataset.

| Metric | Score | Underwriting Context |
| :--- | :---: | :--- |
| **Test Accuracy** | **85.37%** | 105 out of 123 held-out applications classified correctly |
| **ROC-AUC** | **0.8339** | Strong discrimination across varying threshold cutoffs |
| **Macro F1 Score** | **0.8016** | Robust unweighted harmonic mean across Approved and Rejected classes |
| **Balanced Accuracy** | **77.04%** | High average recall across classes (Approved: 98.8%, Rejected: 55.3%) |
| **Brier Score** | **0.1393** | Well-calibrated probabilistic output |

---

## 🔌 API Specifications & Interactive Documentation

### Interactive Docs
When the FastAPI server is running, explore and test routes interactively:
- **Swagger UI**: `http://127.0.0.1:8000/docs`
- **ReDoc UI**: `http://127.0.0.1:8000/redoc`

### Core Endpoints

#### 1. System Health (`GET /health` or `/api/health`)
Verifies service uptime, model deserialization state, and server time.
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "1.0.0",
  "timestamp": "2026-10-27T21:40:56.123456+00:00"
}
```

#### 2. Model Metadata (`GET /model-info` or `/api/model-info`)
Exposes feature schemas, training hyperparameters, and benchmark summaries.

#### 3. Real-Time Inference (`POST /predict` or `/api/predict`)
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

#### 4. Authentication Endpoints
- `POST /api/auth/register`: Create underwriter account with 600,000 PBKDF2 iterations.
- `POST /api/auth/login`: Authenticate credentials, rate-limit brute force, and set `HttpOnly` cookie.
- `GET /api/auth/me`: Validate session and return sanitized officer profile.
- `POST /api/auth/logout`: Revoke session in SQLite and clear client cookie with CSRF origin checks.

---

## 🔒 Security, Session Management & Cryptographic Rigor

| Security Layer | Implementation Detail | Institutional Standard |
| :--- | :--- | :--- |
| **Password Storage** | PBKDF2-HMAC-SHA256 with 600,000 iterations & 16-byte cryptographically secure salt | OWASP Password Storage Guidelines (2024+) |
| **Session Architecture** | 256-bit cryptographically random tokens stored solely as SHA-256 digests in SQLite | Defense-in-depth against database leak |
| **Cookie Hardening** | `HttpOnly`, `SameSite=Lax`, dynamic `Secure` enforcement | XSS & CSRF Mitigation |
| **Brute Force Protection** | Sliding-window IP rate limiting with exponential lockout after 10 failed attempts | Anti-Credential Stuffing |
| **CORS Governance** | Strict origin whitelisting (`ALLOWED_ORIGINS`) with credential exchange permissions | Strict Origin Isolation |
| **Error Sanitization** | Generic exception masking to eliminate database schema or stack trace leakage | Safe Production Failure Mode |

---

## 📂 Comprehensive Project Directory Layout

```text
LoanGuard/
├── backend/                        # FastAPI High-Performance Inference Service
│   ├── __init__.py
│   ├── auth.py                     # PBKDF2 600k hashing, session token verification & rate limiting
│   ├── database.py                 # SQLite persistence layer with WAL mode concurrency
│   ├── main.py                     # FastAPI application router, CORS, and endpoint controllers
│   ├── schemas.py                  # Pydantic v2 validation contracts and boundary rules
│   └── tests/                      # Backend Automated Test Suite
│       ├── __init__.py
│       ├── test_api.py             # 17 API endpoint and contract tests
│       └── test_auth.py            # 19 cryptographic security and session tests
├── data/                           # Data Storage Tier
│   ├── raw/                        # Raw training and evaluation datasets
│   │   ├── train_u6lujuX_CVtuZ9i.csv
│   │   └── loan_data.csv
│   └── loanguard_auth.db           # SQLite persistent store for underwriter credentials
├── docs/                           # Technical Governance & Architecture Documentation
│   ├── assets/                     # Media documentation assets
│   │   ├── screenshots/            # UI captures, confusion matrices, and ROC curves
│   │   └── videos/                 # Video walkthroughs and interactive screencasts
│   ├── dataset_audit.md            # Detailed data quality, missingness, and cardinality review
│   ├── model_card.md               # Standardized ML model card and performance bounds
│   ├── model_evaluation_report.md  # Detailed benchmark metrics across all candidate models
│   ├── model_interpretation.md     # Feature importance and SHAP analysis documentation
│   └── system-architecture.md      # Comprehensive technical integration design
├── frontend/                       # Modern React 19 Frontend Application
│   ├── src/
│   │   ├── components/             # Reusable UI component libraries
│   │   │   ├── auth/               # Login, Register, and Account modal dialogs
│   │   │   ├── common/             # Badges, Buttons, Tooltips, Navigation headers
│   │   │   ├── dashboard/          # Risk metrics, KPI cards, and portfolio trends
│   │   │   ├── forms/              # Real-time validated applicant intake form
│   │   │   ├── history/            # Isolated localStorage evaluation history table
│   │   │   ├── insights/           # Model governance charts and diagnostics panel
│   │   │   ├── landing/            # High-conversion institutional landing page
│   │   │   ├── layout/             # Master header, sidebar, footer, and theme toggle
│   │   │   └── result/             # Decision banner, score gauge, and risk tier badges
│   │   ├── context/                # AuthContext providing reactive user session state
│   │   ├── services/               # REST API clients (predictionService.ts, authService.ts)
│   │   ├── utils/                  # Currency formatting (INR), EMI calculator, and storage
│   │   ├── App.tsx                 # Core single-page view router and state coordinator
│   │   ├── index.css               # Tailwind CSS v4 design system, font variables, and theme layers
│   │   └── main.tsx                # React DOM mounting entry point
│   ├── index.html                  # HTML5 shell with responsive viewports
│   ├── package.json                # Frontend package dependencies and scripts
│   └── vite.config.ts              # Vite 8 configuration with React & Tailwind plugins
├── ml/                             # Machine Learning Training & Pipeline Pipeline
│   ├── __init__.py
│   ├── evaluate.py                 # Multi-algorithm cross-validation and metrics generator
│   ├── preprocessing.py            # ColumnTransformer definition and input mapping
│   └── train.py                    # Grid search hyperparameter tuning and model export
├── models/                         # Serialized Model Artifacts
│   ├── loan_approval_model.joblib  # Production-ready scikit-learn pipeline
│   └── model_metadata.json         # JSON metadata with test benchmarks and training params
├── reports/                        # Visual Diagnostics & Benchmark Figures
│   ├── confusion_matrices.png      # Multi-model confusion matrix comparisons
│   ├── roc_curves.png              # Multi-model ROC curves
│   ├── feature_importance.png      # Global Random Forest feature weights
│   ├── shap_summary.png            # SHAP beeswarm attribution plot
│   └── figures/                    # Exploratory Data Analysis (EDA) distribution figures
├── scripts/                        # Automated Smoke and End-to-End Verification Tools
│   ├── smoke_test_api.py           # 8 automated live HTTP endpoint smoke tests
│   └── verify_e2e_scenarios.py     # 20 full-stack user journey scenario tests
├── tests/                          # Root ML & Data Pipeline Unit Tests
│   ├── test_data_integrity.py      # Feature distribution and missingness validation
│   ├── test_ml_pipeline.py         # scikit-learn pipeline integration and serialization
│   └── test_preprocessing.py       # ColumnTransformer mapping and encoding unit tests
├── .env.example                    # Template environment variables for local & production setups
├── AGENTS.md                       # Repository guidelines and workspace rules
└── README.md                       # Comprehensive Project Documentation
```

---

## 🚀 Quickstart & Step-by-Step Installation Guide

Follow this step-by-step procedure to set up and run LoanGuard locally.

### Prerequisites
- **Python**: Version `3.10`, `3.11`, or `3.12` installed with `pip`
- **Node.js**: Version `18.0.0` or higher with `npm`

---

### Step 1: Clone Repository & Configure Environment

```bash
git clone https://github.com/swarangisavekar07-cmd/LoanGuard-.git
cd LoanGuard-
```

Create a local environment configuration file:
```bash
cp .env.example .env
```

---

### Step 2: Set Up Backend Inference Engine

1. Create and activate a Python virtual environment:
   ```powershell
   # Windows (PowerShell)
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # Windows (CMD)
   .\venv\Scripts\activate.bat

   # Linux / macOS
   python3 -m venv venv
   source venv/bin/activate
   ```

2. Install backend Python dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```

3. Start the FastAPI development server:
   ```bash
   python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
   ```

4. **Verify Backend Health**:
   Open [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) in your browser.  
   Expected JSON response: `{"status": "ok", "model_loaded": true, "model_version": "1.0.0"}`.

---

### Step 3: Set Up Frontend React Application

1. Open a new terminal window in the project root:
   ```bash
   npm install
   ```

2. Start the Vite development server:
   ```bash
   npm run dev
   ```

3. Access the application in your browser:
   - **Local URL**: [http://localhost:8443](http://localhost:8443) *(or [http://localhost:5173](http://localhost:5173))*

---

## 🧪 Testing, Validation & QA Matrix

LoanGuard includes a comprehensive 5-layer automated testing matrix covering frontend unit logic, backend cryptographic security, ML pipeline serialization, and full-stack end-to-end user journeys:

```bash
# 1. Frontend Unit, Contract & Financial Math Tests (67 passed)
npm test

# 2. Frontend Production Bundle Build Verification
npm run build

# 3. Backend FastAPI Integration, Auth & Cryptographic Security Tests (36 passed)
python -m unittest discover backend/tests -v

# 4. ML Preprocessing, Data Integrity & Training Pipeline Tests (33 passed)
python -m unittest discover tests -p "test_*.py" -v

# 5. Live Backend API Smoke Test Runner (8 passed)
python scripts/smoke_test_api.py

# 6. Full-Stack End-to-End 20 User Journey Scenarios Verification (20 passed)
python scripts/verify_e2e_scenarios.py
```

### Automated QA Test Breakdown

| Test Suite | File Scope | Tests Passed | Status |
| :--- | :--- | :---: | :---: |
| **Frontend Unit & Financial Math** | `frontend/src/**/*.test.ts(x)` | 67 | ✅ Passed |
| **Backend API & Cryptographic Auth** | `backend/tests/test_*.py` | 36 | ✅ Passed |
| **ML Data Integrity & Pipeline** | `tests/test_*.py` | 33 | ✅ Passed |
| **End-to-End User Journeys** | `scripts/verify_e2e_scenarios.py` | 20 | ✅ Passed |
| **Live API Smoke Tests** | `scripts/smoke_test_api.py` | 8 | ✅ Passed |
| **Total Automated Tests** | **Full Repository Coverage** | **164** | **100% Passed (0 Failures)** |

---

## ⚖️ Responsible AI & Ethical Disclosures

### 1. Academic Prototype & Non-Commercial Scope
LoanGuard is strictly an **academic machine learning prototype** designed for educational demonstrations of leak-free pipelines, ensemble modeling, and explainable AI (TreeSHAP). It is **not a validated commercial lending system** and **must not be used as an autonomous underwriting arbiter or for real-world credit origination**.

### 2. Dataset Provenance & Known Limitations
- **Source & Age:** Trained on the Analytics Vidhya / Kaggle "Loan Prediction Practice Problem" dataset (`train_u6lujuX_CVtuZ9i.csv`, 614 rows × 13 columns, ~2014 vintage).
- **Macroeconomic Invalidation:** Salary standards (median monthly income ₹3,812) reflect historical nominal wages in early 2010s India and cannot represent modern cost of living or inflation.
- **Simplified Credit Footprint:** Features a binary credit indicator (`Credit_History`: 1.0 or 0.0) rather than continuous credit bureau scores (e.g., CIBIL/Experian 300–900).
- **Target Semantics:** The target `Loan_Status` records historical **human underwriter approval decisions**, NOT post-disbursement default, delinquency, or repayment rates.

### 3. Crucial Probability & Semantic Distinctions
- **Approval Probability ($P(\text{Approved} \mid X)$):** Statistical likelihood that an applicant's credentials match historical institutional approval criteria. *(What this model outputs)*.
- **Default Probability ($P(\text{Default} \mid X)$):** The likelihood that a disbursed loan experiences delinquency or default. *(The dataset contains ZERO post-disbursement repayment data)*.
- **Repayment Probability ($1 - P(\text{Default})$):** The likelihood of timely, complete loan repayment.
- **Creditworthiness:** A holistic financial capacity and willingness to repay. A high approval score indicates consistency with past approvals, NOT guaranteed creditworthiness.

### 4. Asymmetric Costs of Classification Errors
- **False Positive (False Approval — 17 instances in test set):** Over-extends credit to high-risk applicants, creating borrower over-indebtedness, potential default, credit destruction, and institutional capital losses.
- **False Negative (False Rejection — 1 instance in test set):** Denies financing to creditworthy borrowers, creating economic exclusion, pushing borrowers to predatory informal lenders, and forfeiting institutional interest revenue.

### 5. Responsible Fairness Assessment & Feasibility
- **Small-Sample Feasibility:** In the held-out test split ($N=123$), there are only 25 female applicants and 11 rejected female applicants. A single prediction change alters subgroup false positive rates by $\approx 9.1\%$.
- **No Single-Metric Absolution:** The model **cannot be declared "fair"** simply because disparate impact or equal opportunity metrics look acceptable. Different mathematical definitions of fairness (demographic parity vs equalized odds vs calibration) are inherently mutually incompatible when base rates differ (Kleinberg's Impossibility Theorem).
- **Refusal to Infer Sensitive Attributes:** LoanGuard strictly does not infer race, caste, religion, or sexual orientation from names or proxies.

### 6. Association vs. Causation in Explanations
- **Global Feature Importance:** Tree Gini MDI reveals overall splitting reliance (`Credit_History`: 51.7%, `ApplicantIncome`: 13.4%, `LoanAmount`: 10.8%).
- **Local Prediction Explanations:** TreeSHAP attributions show how specific attributes shifted probability relative to the baseline.
- **Causality Warning:** SHAP values represent statistical associations within historical records; they **do not imply causal interventions**. Changing an attribute on an application does not causally alter creditworthiness.

### 7. Prohibited Uses & Mandatory Human Oversight
- ❌ **Prohibited:** Autonomous credit disbursement/denial, commercial credit scoring, automated adverse action generation.
- ✅ **Mandatory Protocol:** Human-in-the-Loop (HITL). Certified human loan officers retain sole legal authority for any lending decision.

---

## 👥 Authors & Project Credits

Developed by:
- **Prathamesh Shelar** ([@Prathamcoder3000](https://github.com/Prathamcoder3000))
- **Swarangi Savekar** ([@swarangisavekar07-cmd](https://github.com/swarangisavekar07-cmd))
- **Ketaki Patil** ([@Ketaki2006](https://github.com/Ketaki2006))

*Academic Machine Learning Project — 2026.*