# LoanGuard System Architecture

## Overview
LoanGuard is an intelligent loan eligibility and risk assessment system developed for academic demonstration and financial underwriting decision support. It features a modern React 19 + TypeScript frontend, a Python FastAPI REST API backend, persistent SQLite-based authentication with OWASP-compliant PBKDF2-HMAC-SHA256 password security, and an offline-trained scikit-learn Random Forest classification pipeline.

---

## Architectural Flow & Integration Map

```text
[ Client Tier: React 19 + TypeScript + Tailwind CSS v4 ]
   │
   ├── Public Landing Page: Model benchmarks, governance, and institutional capabilities
   ├── Authentication Layer: Login and Registration with HttpOnly cookie credentials
   ├── Guest Mode: Direct exploration option for seamless evaluation
   ├── Prediction Form: Real-time INR financial validation & numeric range checks
   │
   │ 1. User submits applicant profile (11 features: income, amount in lakhs, credit, zone, etc.)
   │ 2. Client parses numbers, prevents string concatenation bugs, formats payload
   │ 3. Asynchronous HTTP POST /predict (with credentials: 'include')
   ▼
[ Service Tier: Python FastAPI REST API (port 8000) ]
   │
   ├── CORS Middleware: Configured origin whitelist with credentials support
   ├── Security Headers: HttpOnly, SameSite=Lax, dynamic Secure cookie handling
   ├── Authentication & Rate Limiting: 600,000-iteration PBKDF2 with SHA-256 session token hashing
   ├── Request Validation: Pydantic v2 schemas validating ranges and enumerations
   ├── Unit Conversion: Lakhs (₹) to thousands (₹'000) matching dataset distribution
   │
   │ 4. Invokes ml.preprocessing.map_frontend_to_model_input
   │ 5. Executes Scikit-learn Pipeline (SimpleImputer -> OneHotEncoder -> StandardScaler -> Classifier)
   │ 6. Computes predict() outcome and predict_proba() approval probability
   │ 7. Evaluates underwriting risk tier (Low, Moderate, High) and calibrated confidence score [0-100]
   ▼
[ Response Payload ]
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
   │
   ▼
[ Presentation & Client State ]
   - Result Presentation: Visual outcome banner, probability metric, score progressbar
   - Local Record Storage: Browser localStorage isolation (`loanguard-applications`)
   - Diagnostics: Live backend health check (`/health`) and model metadata inspection (`/model-info`)
```

---

## Data & Persistence Strategy

1. **User Credentials & Sessions (Server-Side Persistence):**
   - Stored in SQLite (`data/loanguard_auth.db`) with WAL mode for concurrency.
   - Passwords stored as `pbkdf2_sha256$600000$<salt>$<hash>`.
   - Active session tokens stored only as one-way SHA-256 digests.
   - Full server-side revocation on sign-out.

2. **Prediction Applications (Client-Side Isolation):**
   - Stored in browser `localStorage` (`loanguard-applications`).
   - Ensures zero cross-tenant data leakage between client workstations in shared lab environments.

3. **Machine Learning Model Artifacts (Serialized Pipelines):**
   - Preprocessing + tuned Random Forest saved in `models/loan_approval_model.joblib`.
   - Benchmark performance and metadata recorded in `models/model_metadata.json`.

---

## Project Directory Structure

```text
LoanGuard/
├── backend/            # FastAPI inference service, auth engine, SQLite storage
│   ├── auth.py         # PBKDF2-HMAC-SHA256 (600k iterations) & session management
│   ├── database.py     # SQLite connection, WAL mode, user & session persistence
│   ├── main.py         # FastAPI app, CORS, reverse proxy trust, REST endpoints
│   ├── schemas.py      # Pydantic v2 data models & validation schemas
│   └── tests/          # 36 automated unit & integration tests
├── data/               # Raw and processed historical loan datasets
│   ├── raw/            # train_u6lujuX_CVtuZ9i.csv (614 rows × 13 columns)
│   └── loanguard_auth.db # SQLite authentication database
├── docs/               # System architecture, model card, EDA, and audit reports
├── frontend/           # React 19 + TypeScript 5.7 + Tailwind CSS v4
│   ├── src/
│   │   ├── components/ # Landing, auth, dashboard, prediction, result, history, insights
│   │   ├── context/    # AuthContext providing session state & refresh
│   │   ├── services/   # REST client API services (authService, predictionService)
│   │   └── utils/      # Financial math (INR formatting, EMI), localStorage helpers
│   └── package.json    # Frontend dependencies and build scripts
├── ml/                 # Machine learning pipeline training, preprocessing, evaluation
│   ├── evaluate.py     # Model evaluation and metric benchmarking
│   ├── preprocessing.py# Scikit-learn ColumnTransformer definition
│   └── train.py        # Stratified split, grid search, and joblib export
├── models/             # Trained artifacts (loan_approval_model.joblib, metadata)
├── reports/            # Confusion matrices, ROC curves, and metric summaries
├── scripts/            # API smoke tests and dataset inspection utilities
└── tests/              # 33 Python ML/data tests & 67 TypeScript frontend tests
```
