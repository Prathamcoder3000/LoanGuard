# LoanGuard — Backend API Service

FastAPI-powered machine learning inference backend for LoanGuard. This service serves real-time loan approval predictions using the trained scikit-learn Random Forest model pipeline (`models/loan_approval_model.joblib`).

---

## 1. Prerequisites

- **Python**: Version 3.10 or higher (tested on Python 3.10 through 3.14).
- **Node.js**: Version 18+ (for running the React frontend).
- **Model Artifact**: Serialized scikit-learn pipeline located at `models/loan_approval_model.joblib` and metadata at `models/model_metadata.json`.

---

## 2. Installation & Setup

### 2.1 Backend Dependencies

From the repository root (`LoanGuard-/`), install the required Python dependencies:

```powershell
pip install -r backend/requirements.txt
```

Key dependencies:
- `fastapi` & `uvicorn`: Asynchronous web server framework
- `pydantic`: Strong request/response schema validation
- `scikit-learn` & `joblib`: Machine learning model deserialization and inference
- `pandas` & `numpy`: Tabular feature data structuring

### 2.2 Environment Configuration (Optional)

Default environment variables are automatically configured for local development:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `MODEL_PATH` | `<repo_root>/models/loan_approval_model.joblib` | Path to serialized pipeline artifact |
| `METADATA_PATH` | `<repo_root>/models/model_metadata.json` | Path to model metadata file |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:8443` | Comma-separated list of allowed frontend origins |
| `HOST` | `127.0.0.1` | Local bind address |
| `PORT` | `8000` | Port for the Uvicorn server |

---

## 3. Running the Backend

From the repository root directory (`LoanGuard-/`), run:

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

The server starts at `http://127.0.0.1:8000`.

- Interactive Swagger API Docs: `http://127.0.0.1:8000/docs`
- ReDoc Documentation: `http://127.0.0.1:8000/redoc`

---

## 4. Running the Frontend

In a separate terminal, from the repository root:

```powershell
npm install
npm run dev
```

By default, the Vite dev server runs on `http://localhost:5173` (or the port assigned by Figma Make, e.g. `8443`).

### Frontend Environment Configuration

The frontend looks for `VITE_API_BASE_URL`. If unset, it defaults to `http://127.0.0.1:8000`. To customize, create or edit `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

---

## 5. API Documentation

All routes are available at root paths (e.g. `/health`) and with the `/api` prefix (e.g. `/api/health`).

### 5.1 Health Check

- **Route:** `GET /health` or `GET /api/health`
- **Status Codes:** `200 OK` (healthy / model ready), `503 Service Unavailable` (model not loaded).

**Sample Response (`200 OK`):**
```json
{
  "status": "healthy",
  "model_ready": true,
  "model_version": "1.0.0",
  "detail": "Model loaded successfully and ready for inference."
}
```

---

### 5.2 Model Metadata

- **Route:** `GET /model-info` or `GET /api/model-info`
- **Status Codes:** `200 OK`, `503 Service Unavailable`.

**Sample Response (`200 OK`):**
```json
{
  "model_name": "RandomForestClassifier",
  "model_version": "1.0.0",
  "model_type": "Pipeline(SimpleImputer + OneHotEncoder + RobustScaler + RandomForestClassifier)",
  "features": [
    "Gender", "Married", "Dependents", "Education", "Self_Employed",
    "ApplicantIncome", "CoapplicantIncome", "LoanAmount", "Loan_Amount_Term",
    "Credit_History", "Property_Area"
  ],
  "target_classes": ["Rejected (0)", "Approved (1)"],
  "model_ready": true,
  "metrics": {
    "test_accuracy": 0.8537,
    "test_roc_auc": 0.8339,
    "test_f1_macro": 0.8016
  }
}
```

---

### 5.3 Prediction Endpoint

- **Route:** `POST /predict` or `POST /api/predict`
- **Status Codes:**
  - `200 OK`: Successful inference.
  - `422 Unprocessable Entity`: Input validation failure (missing required fields, negative income, invalid category).
  - `503 Service Unavailable`: Model artifact not loaded.
  - `500 Internal Server Error`: Unexpected inference error (safe message returned without trace leaks).

#### Request Schema & Field Specifications

| Field | Type | Required | Allowed Values / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `gender` | `string` | Yes | `"Male"`, `"Female"` | Applicant gender |
| `married` | `string` | Yes | `"Yes"`, `"No"` | Marital status |
| `dependents` | `string` | Yes | `"0"`, `"1"`, `"2"`, `"3+"` | Number of financial dependents |
| `education` | `string` | Yes | `"Graduate"`, `"Not Graduate"` | Applicant educational level |
| `self_employed` | `string` | Yes | `"Yes"`, `"No"` | Self-employment status |
| `applicant_income` | `number` | Yes | $\ge 0$ | Monthly primary applicant income (INR) |
| `coapplicant_income`| `number` | Yes | $\ge 0$ | Monthly co-applicant income (INR) |
| `loan_amount` | `number` | Yes | $> 0$ | Requested loan amount |
| `amount_in_lakhs` | `boolean` | No (default `true`) | `true`, `false` | When `true`, `loan_amount` is converted to Thousands ($₹ \times 100$) for model pipeline |
| `loan_term_months` | `number` | Yes | $> 0$ (typically 12 - 480) | Loan term duration in months |
| `credit_history` | `number` | Yes | `0.0`, `1.0`, or integer `0`, `1` | 1.0 = Meets credit guidelines, 0.0 = Default history |
| `property_area` | `string` | Yes | `"Urban"`, `"Semiurban"`, `"Rural"` | Property geographical zone |

#### Sample Request (`POST /predict`)

```json
{
  "gender": "Male",
  "married": "Yes",
  "dependents": "1",
  "education": "Graduate",
  "self_employed": "No",
  "applicant_income": 65000,
  "coapplicant_income": 25000,
  "loan_amount": 25,
  "amount_in_lakhs": true,
  "loan_term_months": 360,
  "credit_history": 1.0,
  "property_area": "Semiurban"
}
```

#### Sample Response (`200 OK`)

```json
{
  "prediction": "Approved",
  "is_approved": true,
  "approval_probability": 0.89,
  "rejection_probability": 0.11,
  "confidence_score": 89.0,
  "model_version": "1.0.0",
  "message": "Loan application is predicted to be Approved based on applicant financial profile and credit history."
}
```

---

## 6. Financial Units & Preprocessing

- **Loan Amount Scaling:**
  - The LoanGuard frontend collects loan amount in **Lakhs** (e.g., `25` representing ₹25,00,000).
  - The training dataset stores `LoanAmount` in **Thousands of INR** (`2500`).
  - The backend handles this conversion exactly once via `amount_in_lakhs: true` (multiplying by 100). If raw thousands are supplied, client passes `amount_in_lakhs: false`.
- **Pipeline Preservation:**
  - Feature values are packaged into a single-row `pandas.DataFrame` preserving exact dataset column names (`Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`, `ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`, `Credit_History`, `Property_Area`).
  - Feature transformation (imputation, one-hot encoding, robust scaling) is performed entirely inside the trained scikit-learn pipeline artifact without independent duplicate code.

---

## 7. Running Backend Automated Tests

To run the backend test suite:

```powershell
python -m unittest discover backend/tests -v
```

This verifies:
1. `test_health.py`: Health endpoint availability, readiness check, and degraded state simulation.
2. `test_model_info.py`: Model metadata exposure, feature schema contract, and error states.
3. `test_predict.py`: Prime vs subprime applicant inference, probability parity with direct model calls, input validation for missing fields, negative incomes, zero amounts, invalid categorical enums, and non-loaded model handling.

---

## 8. Responsible AI & Limitations

1. **Historical Label Inference:** The model predicts the historical approval outcome (`Loan_Status`) recorded by lenders. It does not predict future credit default probability, economic solvency, or guaranteed loan performance.
2. **Dataset Size:** The pipeline was trained and validated on a standard historical dataset (evaluation split: 123 rows). Performance in unseen demographic or macroeconomic regimes may vary.
3. **Credit History Weight:** In accordance with historical underwriting patterns, `Credit_History` has high feature importance.
4. **Advisory Tool:** LoanGuard is an educational and decision-support tool. It must not be used as an autonomous, sole credit underwriting engine without human oversight.
