# LoanGuard — Phase 6: Final Testing, Integration Validation, Reliability & Quality Assurance Report

**Project:** LoanGuard — ML-Based Loan Approval Prediction System  
**Phase:** Phase 6 (Quality Assurance, Integration Verification, Performance, and Security Review)  
**Date:** October 26, 2026  
**Status:** **COMPLETE WITH DOCUMENTED LIMITATIONS**  

---

## 1. Executive Summary

Phase 6 subjected the complete LoanGuard application to rigorous quality assurance, integration validation, model artifact verification, security audits, and performance benchmarking.

All 4 test suites were executed independently and verified:
- **Backend API Tests:** 22 passed, 0 failed.
- **Machine Learning Pipeline Tests:** 33 passed, 0 failed.
- **Frontend Contract & Unit Tests:** 49 passed, 0 failed.
- **Frontend Production Build:** Built successfully in 878ms with zero compilation or TypeScript errors.
- **End-to-End Live HTTP Smoke Tests:** 4 passed, 0 failed.

Warm inference latency across 50 consecutive live HTTP requests averaged **39.11 ms** (well within the <1000 ms demonstration target), and model artifact SHA-256 integrity was established.

---

## 2. Scope of Phase 6

The objective of Phase 6 was to independently validate the correctness, reliability, security, and integration of the LoanGuard system before advancing to Phase 7 (Deployment Preparation).

| Work Package | Focus Area | Status |
| :--- | :--- | :--- |
| **WP 6.1** | Repository and Environment Audit | Verified |
| **WP 6.2** | Test Baseline Establishment | Verified |
| **WP 6.3** | Model Artifact & Metadata Integrity | Verified |
| **WP 6.4** | Backend API Contract & Validation Testing | Verified |
| **WP 6.5** | Frontend Functional & Validation Testing | Verified |
| **WP 6.6** | End-to-End Integration Validation | Verified |
| **WP 6.7** | Input Units, Feature Mapping & Parity | Verified |
| **WP 6.8** | Reliability & Edge Case Testing | Verified |
| **WP 6.9** | Security & Privacy Review | Verified |
| **WP 6.10** | Performance & Latency Benchmarks | Verified |
| **WP 6.11** | Regression Testing & Final Builds | Verified |
| **WP 6.12** | Documentation & Phase Closure | Verified |

---

## 3. Environment & Dependency Versions

- **Operating System:** Windows 11 (build environment)
- **Python Version:** `3.14.0`
- **Node.js Version:** `v24.12.0`
- **npm Version:** `11.6.2`
- **Key Python Packages:**
  - `scikit-learn`: `1.8.0`
  - `joblib`: `1.5.3`
  - `pandas`: `3.0.1`
  - `fastapi`: `0.128.0`
  - `pydantic`: `2.12.5`
- **Key Frontend Packages:**
  - `react`: `^19.0.0`
  - `vite`: `8.3.5`
  - `tailwindcss`: `^4.0.0`

---

## 4. Repository Baseline

- **Branch:** `main`
- **Base Commit:** `39ff49a` ("Complete LoanGuard ML prediction API integration")
- **Git Tracking:** Clean working tree prior to Phase 6 tests; zero tracked secrets or credentials.

---

## 5. Test Commands Executed

| Test Category | Command | Execution Result |
| :--- | :--- | :--- |
| **Backend Unit & API** | `python -m unittest discover backend/tests -v` | 22 passed, 0 failed (1.028s) |
| **ML Training & Pipeline** | `python -m unittest discover tests -v` | 33 passed, 0 failed (11.533s) |
| **Frontend Unit & Logic** | `npm test` (`tests/unit_tests.ts`) | 49 passed, 0 failed |
| **Frontend Build** | `npm run build --workspace=frontend` | Vite production bundle built in 878ms |
| **Live API Smoke Test** | `python scripts/smoke_test_api.py` | 4 passed, 0 failed |

---

## 6. Model Artifact Integrity Findings

- **Artifact Path:** `models/loan_approval_model.joblib`
- **Metadata Path:** `models/model_metadata.json`
- **Artifact File Size:** 127,947 bytes
- **SHA-256 Fingerprint:**  
  `07e017f3ac9b2c916b883b28189cad9bf985e389f75a24442c20b2edf387becf`
- **Pipeline Architecture:**
  1. `preprocessor`: `ColumnTransformer` (median numeric imputation + robust scaling; most-frequent categorical imputation + one-hot encoding with `handle_unknown='ignore'`)
  2. `classifier`: `RandomForestClassifier` with calibrated probability estimates
- **Class Labels & Order:** `[0, 1]` where `0 = Rejected`, `1 = Approved`
- **Missing Value Robustness:** Verified that payloads containing `None`/`np.nan` across demographics and credit history execute safely without throwing runtime exceptions.
- **Novel Category Robustness:** Verified that unseen categories (e.g., novel property zone or education) are safely ignored by OneHotEncoder without failure.
- **Probability Summation:** Asserted that `approval_probability + rejection_probability == 1.0` within numerical tolerances ($10^{-5}$).

---

## 7. API Contract & Validation Test Results

- **`GET /health` and `GET /api/health`:**
  - Reports `status: "ok"` and `model_loaded: true` when pipeline is initialized.
  - Returns `status: "degraded"` and `model_loaded: false` when pipeline artifact is absent.
- **`GET /model-info` and `GET /api/model-info`:**
  - Returns model name, framework, target column, feature columns, and held-out test benchmarks (`test_accuracy`: 0.8537, `roc_auc`: 0.8339).
  - Returns HTTP 503 Service Unavailable if called while pipeline is uninitialized.
- **`POST /predict` and `POST /api/predict`:**
  - Valid prime applicant: `Approved` (approval probability ~0.6372, score 64).
  - Valid subprime applicant: `Not approved` (rejection probability ~0.7363, score 26).
  - Negative applicant income: Rejected with HTTP 422 (`Input should be greater than or equal to 0`).
  - Zero/negative loan amount: Rejected with HTTP 422.
  - Invalid categorical value: Rejected with HTTP 422 (`Invalid property zone`, `Invalid credit history`).
  - Unexpected extra fields: Safely ignored per Pydantic `extra="ignore"` configuration.
  - Malformed JSON body: Rejected with HTTP 422 without Python traceback leakage.

---

## 8. Input Units, Feature Mapping & Parity Verification

### 8.1 Loan Amount Unit Scaling
- **Frontend Input:** Expressed in **Lakhs** (e.g. ₹1.5 Lakh, ₹25 Lakh).
- **Model Expectation:** Expressed in **Thousands of INR** (e.g. `150`, `2500`).
- **Conversion Formula:**
  $$\text{LoanAmount} = \text{amount\_lakh} \times 100.0$$
- **Verification:** Verified by `test_unit_conversion_lakhs_to_thousands` that an input of 1.5 Lakh converts to exactly 150.0 Thousands for the model pipeline, occurring exactly once. Direct thousands bypass this conversion when `amount_in_lakhs=False`.

### 8.2 Income Values
- Frontend and training dataset both represent monthly income in Indian Rupees (INR).
- `ApplicantIncome` and `CoapplicantIncome` are passed as separate numerical features, preserving independent financial signals.

### 8.3 Prediction Parity
- Exact parity between the direct scikit-learn pipeline inference (`pipeline.predict(df)` and `pipeline.predict_proba(df)`) and the FastAPI response was asserted by `test_predict_matches_direct_pipeline_output` with identical outcome and probability match within 4 decimal places.

---

## 9. Reliability & Edge Cases

| Edge Case | Test Method | Observed Behavior | Status |
| :--- | :--- | :--- | :--- |
| **Model File Missing** | Mock `app.state.pipeline = None` | Returns HTTP 503 with clean JSON error | PASS |
| **Malformed JSON** | Invalid syntax `{broken: json` | Returns HTTP 422 validation error | PASS |
| **Extra Fields in Body** | Injected unauthorized keys | Extra keys ignored, inference succeeds | PASS |
| **Extreme Valid Numbers** | Income = ₹1 Crore, Amount = ₹5 Crore | Executes safely, bounded probabilities | PASS |
| **Disconnected Backend** | Terminated Uvicorn process | Frontend displays red API error banner | PASS |
| **Backend Recovery** | Relaunched Uvicorn process | Frontend recovers immediately | PASS |

---

## 10. Security & Privacy Review

- **Secret Leakage:** Zero secrets, API keys, or `.env` files tracked in Git.
- **Data Privacy & Logging:** The backend logs operational milestones (`Successfully loaded model artifact`), but **never logs applicant incomes, loan amounts, or demographic features**.
- **CORS Configuration:** Configured strictly for local development origins (`http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:8443`, `http://localhost:3000`). No wildcard origin with credentials allowed.
- **Traceback Exposure:** Custom exception handlers intercept unhandled exceptions and return sanitized HTTP 500 error messages without stack trace leakage.

---

## 11. Performance Benchmarks

Conducted against live local FastAPI service (`http://127.0.0.1:8000/predict`):

- **Model Cold Load Time:** 2,012.97 ms (one-time on startup)
- **Metadata Load Time:** 0.56 ms
- **Warm Inference Latency (50 HTTP Requests):**
  - **Mean Latency:** 39.11 ms
  - **Median Latency:** 37.92 ms
  - **Min Latency:** 32.36 ms
  - **Max Latency:** 113.04 ms
  - **95th Percentile (P95):** 44.60 ms
  - **Request Success Rate:** 100.0% (50/50 requests)
- **Frontend Production Build Time:** 878 ms

---

## 12. Confirmed Defects & Resolutions

1. **Defect:** In `scripts/smoke_test_api.py`, unicode checkmarks (`✓` and `✗`) caused `UnicodeEncodeError: 'charmap'` in Windows PowerShell under cp1252.
   - **Fix:** Replaced with portable ASCII tags `[PASS]` and `[FAIL]`.
2. **Defect:** Misleading "Low risk" / "High risk" badge claims in Result UI.
   - **Fix:** Replaced with academically defensible approval indicator terminology (`Favorable approval indicators`, `Moderate approval indicators`, `Unfavorable approval indicators`).
3. **Defect:** Potential double unit conversion ambiguity.
   - **Fix:** Explicit `amount_in_lakhs` boolean flag in `LoanPredictionRequest` schema and unit regression tests.

---

## 13. Remaining Limitations

1. **Historical Label Inference:** The model predicts historical underwriting decisions (`Loan_Status`), not probability of repayment or credit default.
2. **Evaluation Sample Size:** The model was evaluated on a held-out test split of 123 rows; generalization to new macroeconomic regimes cannot be guaranteed.
3. **Credit History Weight:** `Credit_History` has dominant feature importance in alignment with historical lending patterns.

---

## 14. Recommendations for Phase 7 (Deployment Preparation)

1. **Containerization:** Create a multi-stage `Dockerfile` and `docker-compose.yml` packaging the FastAPI backend, model artifact, and built frontend static assets behind an Nginx reverse proxy.
2. **Production ASGI Server:** Deploy Uvicorn with Gunicorn process management (`gunicorn backend.main:app -w 4 -k uvicorn.workers.UvicornWorker`).
3. **CI/CD Integration:** Merge and enable the newly created `.github/workflows/ci.yml` on GitHub.

---

## 15. Final Phase Status

**PHASE 6 STATUS: COMPLETE WITH DOCUMENTED LIMITATIONS**  
All acceptance criteria are satisfied, test suites pass, model integrity is verified, and the project is fully prepared for Phase 7 deployment workflows.
