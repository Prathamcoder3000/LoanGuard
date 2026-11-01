"""
LoanGuard — FastAPI Backend Inference Server (Phase 5)
======================================================
Production-ready REST API exposing endpoints for health monitoring, model metadata,
and real-time loan approval prediction powered by the trained Random Forest pipeline.

Usage:
  python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
"""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Ensure project root is available in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))
if str(PROJECT_ROOT / "backend") not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT / "backend"))

from backend.auth import (
    COOKIE_NAME,
    SESSION_LIFETIME_DAYS,
    authenticate_user,
    clear_failed_attempts,
    clear_registration_attempts,
    is_registration_rate_limited,
    issue_session,
    record_registration_attempt,
    register_user,
    terminate_session,
    validate_session,
)
from backend.database import (
    delete_expired_sessions,
    delete_user_applications,
    get_user_applications,
    init_db,
    save_user_application,
)
from backend.schemas import (
    ApplicationCreateRequest,
    ApplicationDeleteResponse,
    ApplicationListResponse,
    ApplicationRecord,
    AuthResponse,
    HealthResponse,
    LoanPredictionRequest,
    LoanPredictionResponse,
    LoginRequest,
    ModelInfoResponse,
    RegisterRequest,
    UserProfileResponse,
)
from ml.preprocessing import (
    ALL_FEATURE_COLUMNS,
    map_frontend_to_model_input,
)
from ml.explain import (
    create_tree_explainer,
    explain_prediction,
)

MODEL_FILE_PATH = PROJECT_ROOT / "models" / "loan_approval_model.joblib"
METADATA_FILE_PATH = PROJECT_ROOT / "models" / "model_metadata.json"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan context manager:
    Loads the trained scikit-learn pipeline and operational metadata once on startup.
    Prunes expired sessions to maintain database hygiene.
    """
    app.state.pipeline = None
    app.state.metadata = {}
    app.state.explainer = None

    # 1. Load trained model pipeline
    if MODEL_FILE_PATH.exists():
        try:
            app.state.pipeline = joblib.load(MODEL_FILE_PATH)
            print(f"[LoanGuard API] Successfully loaded model artifact from {MODEL_FILE_PATH}")
            try:
                app.state.explainer = create_tree_explainer(app.state.pipeline)
                print("[LoanGuard API] Initialized TreeSHAP explanation engine.")
            except Exception as expl_init_err:
                print(f"[LoanGuard API WARNING] TreeExplainer initialization warning: {expl_init_err}")
        except Exception as e:
            print(f"[LoanGuard API ERROR] Failed to load model artifact: {e}")
    else:
        print(f"[LoanGuard API WARNING] Model artifact not found at {MODEL_FILE_PATH}")

    # 2. Load model metadata
    if METADATA_FILE_PATH.exists():
        try:
            with open(METADATA_FILE_PATH, "r", encoding="utf-8") as f:
                app.state.metadata = json.load(f)
            print(f"[LoanGuard API] Loaded metadata: version {app.state.metadata.get('model_version', '1.0.0')}")
        except Exception as e:
            print(f"[LoanGuard API WARNING] Failed to parse metadata file: {e}")

    # 3. Initialize authentication database and prune expired sessions
    try:
        init_db()
        pruned = delete_expired_sessions()
        print(f"[LoanGuard API] Authentication database initialized successfully. Pruned {pruned} expired sessions.")
    except Exception as e:
        print(f"[LoanGuard API ERROR] Failed to initialize authentication database: {e}")

    yield

    # Teardown logic
    app.state.pipeline = None
    app.state.metadata = {}
    app.state.explainer = None


app = FastAPI(
    title="LoanGuard Prediction API",
    description="Machine Learning Underwriting & Loan Approval Prediction Service",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS for local development environments
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8443",
    "http://127.0.0.1:8443",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
env_origins = os.getenv("ALLOWED_ORIGINS", "")
raw_origins = [o.strip() for o in env_origins.split(",") if o.strip()] if env_origins else default_origins

# Defense-in-depth: Never permit wildcard '*' when allow_credentials=True (CORS security standard)
allowed_origins = [o for o in raw_origins if o != "*"]
if not allowed_origins:
    allowed_origins = default_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """
    Appends standard defensive HTTP response headers to defend against MIME confusion,
    clickjacking, and referrer leakage across all endpoints.
    """
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Transforms Pydantic validation errors into readable client error messages."""
    errors = []
    for error in exc.errors():
        field = " -> ".join(str(loc) for loc in error["loc"] if loc != "body")
        errors.append(f"Field '{field}': {error['msg']}")
    return JSONResponse(
        status_code=422,
        content={
            "error": "Validation Error",
            "message": "Invalid applicant payload submitted.",
            "details": errors,
        },
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    """Prevents sensitive stack traces from leaking to clients on internal errors."""
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "message": "An unexpected error occurred during prediction processing.",
        },
    )


# --- Authentication Helpers & Security ---

# Trusted proxies list for reverse proxy forward header evaluation
DEFAULT_TRUSTED_PROXIES = {"127.0.0.1", "::1"}
env_trusted = os.getenv("TRUSTED_PROXIES", "")
TRUSTED_PROXIES = {p.strip() for p in env_trusted.split(",") if p.strip()} if env_trusted else DEFAULT_TRUSTED_PROXIES


def get_client_ip(request: Request) -> str:
    """
    Extracts the verified client IP address:
    - If the direct peer IP is in TRUSTED_PROXIES, inspects X-Forwarded-For (leftmost client IP).
    - Otherwise, returns direct peer IP (request.client.host) to prevent header spoofing.
    - Falls back to 127.0.0.1 if client is unavailable (e.g. direct test scopes).
    """
    direct_ip = request.client.host if request.client else "127.0.0.1"
    if direct_ip in TRUSTED_PROXIES:
        forwarded_for = request.headers.get("x-forwarded-for")
        if forwarded_for:
            candidate = forwarded_for.split(",")[0].strip()
            if candidate:
                return candidate
    return direct_ip


def verify_csrf_origin(request: Request) -> None:
    """
    Validates Origin header against allowed_origins for state-modifying requests.
    Defends against cross-site request forgery (CSRF) across cookie-authenticated endpoints.
    Allows same-origin and requests without Origin (e.g. non-browser API clients, curl, tests).
    """
    origin = request.headers.get("Origin")
    if origin and allowed_origins and origin not in allowed_origins:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cross-origin request forbidden.",
        )


def is_cookie_secure(request: Request) -> bool:
    """
    Determines whether the Secure cookie attribute must be set:
    - Enabled if SECURE_COOKIES environment variable is 'true' or '1'
    - Enabled if ENVIRONMENT is 'production'
    - Enabled if incoming direct connection scheme is HTTPS
    - Enabled if incoming request is from a TRUSTED reverse proxy AND X-Forwarded-Proto is https
    - Ignores arbitrary client-supplied X-Forwarded-Proto headers from untrusted hosts
    - Defaults to False for local HTTP development.
    """
    if os.getenv("SECURE_COOKIES", "").strip().lower() in ("true", "1", "yes"):
        return True
    if os.getenv("ENVIRONMENT", "").strip().lower() == "production":
        return True
    if request.url.scheme == "https":
        return True

    # Only trust forwarded protocol if the immediate client is a verified reverse proxy
    client_ip = request.client.host if request.client else None
    if client_ip and client_ip in TRUSTED_PROXIES:
        forwarded_proto = request.headers.get("x-forwarded-proto", "").strip().lower()
        if forwarded_proto == "https":
            return True

    return False


def get_session_token_from_request(request: Request) -> Optional[str]:
    """
    Extracts session token from request.
    Priority 1: HttpOnly cookie (primary security mechanism for browser sessions, immune to XSS).
    Priority 2: Authorization: Bearer <token> header (deliberate headless fallback for automated tests,
                CLI tools, and programmatic API clients. Browser web app strictly uses cookies).
    """
    cookie_token = request.cookies.get(COOKIE_NAME)
    if cookie_token:
        return cookie_token
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    return None


def get_current_user_from_request(request: Request) -> Optional[Dict[str, Any]]:
    """Returns validated user profile if request has a valid active session."""
    token = get_session_token_from_request(request)
    if not token:
        return None
    return validate_session(token)


# --- Authentication Routes ---

@app.post("/api/auth/register", response_model=AuthResponse, tags=["Authentication"])
def register_account(request: Request, response: Response, payload: RegisterRequest) -> AuthResponse:
    """
    Registers a new underwriter account and issues an authenticated session.
    Sets secure HttpOnly session cookie and returns sanitized user profile.
    Enforces IP-based rate limiting to prevent account creation spam and PBKDF2 CPU exhaustion.
    """
    client_ip = get_client_ip(request)
    if is_registration_rate_limited(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many registration attempts. Please wait 5 minutes before trying again.",
        )

    record_registration_attempt(client_ip)

    user, err = register_user(
        email=payload.email,
        full_name=payload.full_name,
        password=payload.password,
    )
    if err or user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err or "Registration failed. Please check your details.",
        )

    # Issue session
    user_agent = request.headers.get("User-Agent")
    session_id, expires_at = issue_session(
        user_id=user["id"],
        ip_address=client_ip,
        user_agent=user_agent,
    )

    # Set secure HttpOnly cookie
    secure_flag = is_cookie_secure(request)
    response.set_cookie(
        key=COOKIE_NAME,
        value=session_id,
        max_age=SESSION_LIFETIME_DAYS * 86400,
        httponly=True,
        samesite="lax",
        secure=secure_flag,
        path="/",
    )

    return AuthResponse(
        success=True,
        user=UserProfileResponse(
            id=user["id"],
            email=user["email"],
            full_name=user["full_name"],
            role=user["role"],
            created_at=user.get("created_at"),
        ),
        message="Account registered successfully.",
        session_token=session_id,
    )


@app.post("/api/auth/login", response_model=AuthResponse, tags=["Authentication"])
def login_account(request: Request, response: Response, payload: LoginRequest) -> AuthResponse:
    """
    Verifies user credentials, handles rate limiting, and establishes an authenticated session.
    Sets secure HttpOnly session cookie.
    """
    client_ip = get_client_ip(request)
    user, err = authenticate_user(
        email=payload.email,
        password=payload.password,
        ip_address=client_ip,
    )

    if err or user is None:
        if err and "Too many failed attempts" in err:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=err,
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user_agent = request.headers.get("User-Agent")
    session_id, expires_at = issue_session(
        user_id=user["id"],
        ip_address=client_ip,
        user_agent=user_agent,
    )

    secure_flag = is_cookie_secure(request)
    response.set_cookie(
        key=COOKIE_NAME,
        value=session_id,
        max_age=SESSION_LIFETIME_DAYS * 86400,
        httponly=True,
        samesite="lax",
        secure=secure_flag,
        path="/",
    )

    return AuthResponse(
        success=True,
        user=UserProfileResponse(
            id=user["id"],
            email=user["email"],
            full_name=user["full_name"],
            role=user["role"],
            created_at=user.get("created_at"),
        ),
        message="Signed in successfully.",
        session_token=session_id,
    )


@app.post("/api/auth/logout", tags=["Authentication"])
def logout_account(request: Request, response: Response) -> Dict[str, Any]:
    """
    Revokes the current session server-side and clears the HttpOnly cookie.
    Validates Origin header if present to defend against cross-site CSRF logout triggers.
    """
    verify_csrf_origin(request)

    token = get_session_token_from_request(request)
    if token:
        terminate_session(token)

    secure_flag = is_cookie_secure(request)
    response.delete_cookie(
        key=COOKIE_NAME,
        httponly=True,
        samesite="lax",
        path="/",
        secure=secure_flag,
    )
    return {"success": True, "message": "Signed out successfully."}


@app.get("/api/auth/me", response_model=UserProfileResponse, tags=["Authentication"])
def get_current_user(request: Request) -> UserProfileResponse:
    """
    Returns the authenticated user's profile for session validation.
    Returns HTTP 401 if not authenticated or session expired.
    """
    user = get_current_user_from_request(request)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    return UserProfileResponse(
        id=user["id"],
        email=user["email"],
        full_name=user["full_name"],
        role=user["role"],
        created_at=user.get("created_at"),
        session_token=get_session_token_from_request(request),
    )


# --- Authenticated User Application History Routes ---

@app.get("/api/applications", response_model=ApplicationListResponse, tags=["Applications"])
def list_user_applications(request: Request) -> ApplicationListResponse:
    """
    Retrieves all loan applications owned strictly by the authenticated user.
    Returns HTTP 401 if unauthenticated or session expired.
    Guarantees strict account data isolation.
    """
    user = get_current_user_from_request(request)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required to view loan application history.",
        )
    apps = get_user_applications(user["id"])
    return ApplicationListResponse(
        success=True,
        applications=apps,
        total=len(apps),
    )


@app.post("/api/applications", response_model=Dict[str, Any], tags=["Applications"])
def create_user_application(request: Request, payload: ApplicationCreateRequest) -> Dict[str, Any]:
    """
    Persists an evaluated loan application linked strictly to the authenticated user's database ID.
    Returns HTTP 401 if unauthenticated or session expired.
    Validates Origin header against allowed_origins for CSRF mitigation.
    """
    verify_csrf_origin(request)
    user = get_current_user_from_request(request)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required to save loan application.",
        )
    saved = save_user_application(user["id"], payload.model_dump(by_alias=True))
    return {
        "success": True,
        "application": saved,
        "message": "Application saved successfully.",
    }


@app.delete("/api/applications", response_model=ApplicationDeleteResponse, tags=["Applications"])
def clear_user_applications(request: Request) -> ApplicationDeleteResponse:
    """
    Clears all loan applications owned strictly by the authenticated user.
    Does not affect any other user's application history or guest data.
    Validates Origin header against allowed_origins for CSRF mitigation.
    """
    verify_csrf_origin(request)
    user = get_current_user_from_request(request)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required to clear application history.",
        )
    deleted_count = delete_user_applications(user["id"])
    return ApplicationDeleteResponse(
        success=True,
        deleted_count=deleted_count,
        message=f"Cleared {deleted_count} application records.",
    )


# --- System & Model Routes ---

@app.get("/health", response_model=HealthResponse, tags=["System"])
@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def get_health(request: Request) -> HealthResponse:
    """
    Liveness and readiness health check endpoint.
    Reports whether the ML pipeline is loaded and ready for inference.
    """
    model_loaded = getattr(request.app.state, "pipeline", None) is not None
    metadata = getattr(request.app.state, "metadata", {})
    version = metadata.get("model_version", "1.0.0") if model_loaded else None
    current_time = datetime.now(timezone.utc).isoformat()

    return HealthResponse(
        status="ok" if model_loaded else "degraded",
        model_loaded=model_loaded,
        model_version=version,
        timestamp=current_time,
    )


@app.get("/model-info", response_model=ModelInfoResponse, tags=["Model"])
@app.get("/api/model-info", response_model=ModelInfoResponse, tags=["Model"])
def get_model_info(request: Request) -> ModelInfoResponse:
    """
    Returns public metadata and verified performance benchmarks for the loaded model artifact.
    """
    if getattr(request.app.state, "pipeline", None) is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Machine learning model pipeline is not loaded.",
        )

    meta = getattr(request.app.state, "metadata", {})
    test_metrics = meta.get("held_out_test_metrics", {})
    summary_metrics = {
        "test_accuracy": test_metrics.get("accuracy", 0.8537),
        "test_balanced_accuracy": test_metrics.get("balanced_accuracy", 0.7704),
        "test_roc_auc": test_metrics.get("roc_auc", 0.8339),
        "macro_f1": test_metrics.get("macro_f1", 0.8016),
        "evaluation_sample_size": 123,
    }

    return ModelInfoResponse(
        model_name=meta.get("model_name", "LoanGuard Random Forest Loan Approval Pipeline"),
        model_version=meta.get("model_version", "1.0.0"),
        framework=meta.get("framework", "scikit-learn"),
        target_column=meta.get("target_column", "Loan_Status"),
        feature_columns=meta.get("feature_columns", ALL_FEATURE_COLUMNS),
        target_mapping=meta.get("target_mapping", {"Rejected": 0, "Approved": 1}),
        selected_hyperparameters=meta.get("selected_hyperparameters", {}),
        test_metrics_summary=summary_metrics,
        model_ready=True,
    )


@app.post("/predict", response_model=LoanPredictionResponse, tags=["Prediction"])
@app.post("/api/predict", response_model=LoanPredictionResponse, tags=["Prediction"])
def predict_loan(request: Request, payload: LoanPredictionRequest) -> LoanPredictionResponse:
    """
    Evaluates an applicant against the trained scikit-learn machine learning pipeline.

    Process:
      1. Validates input schema via Pydantic.
      2. Converts units (Lakhs to Thousands) and normalizes categories.
      3. Passes structured DataFrame into pipeline.
      4. Calculates approval probability and assigns credit risk tier.
      5. Emits structured JSON response with decision explanation.
    """
    pipeline = request.app.state.pipeline
    if pipeline is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Machine learning model pipeline is not currently loaded.",
        )

    # Convert Pydantic request to dictionary format expected by contract mapper
    form_dict = {
        "gender": payload.gender,
        "married": payload.married,
        "dependents": payload.dependents,
        "education": payload.education,
        "selfEmployed": payload.self_employed,
        "income": payload.income,
        "coIncome": payload.co_income,
        "amount": payload.amount,
        "term": payload.term,
        "credit": payload.credit,
        "zone": payload.zone,
    }

    try:
        # map_frontend_to_model_input handles Lakhs -> Thousands scaling and normalization
        mapped_df = map_frontend_to_model_input(form_dict)

        # If user explicitly marked amount_in_lakhs as False, override with direct thousands
        if not payload.amount_in_lakhs:
            mapped_df.at[0, "LoanAmount"] = float(payload.amount)

        # Run model inference
        pred_label = int(pipeline.predict(mapped_df)[0])
        probabilities = pipeline.predict_proba(mapped_df)[0]

        # Locate class indices dynamically without assuming class order
        classes_list = list(pipeline.classes_)
        idx_approved = classes_list.index(1) if 1 in classes_list else 1
        idx_rejected = classes_list.index(0) if 0 in classes_list else 0

        prob_approval = float(probabilities[idx_approved])
        prob_rejection = float(probabilities[idx_rejected])

        approved = bool(pred_label == 1)
        outcome = "Approved" if approved else "Not approved"

        # Determine risk tier based on approval probability
        if prob_approval >= 0.70:
            risk_tier = "Low"
        elif prob_approval >= 0.45:
            risk_tier = "Moderate"
        else:
            risk_tier = "High"

        # Score on a 0-100 scale directly reflecting approval confidence
        score = int(round(prob_approval * 100))
        score = max(5, min(95, score))

        model_version = request.app.state.metadata.get("model_version", "1.0.0")

        indicator_label = (
            "Favorable approval indicators"
            if risk_tier == "Low"
            else ("Unfavorable approval indicators" if risk_tier == "High" else "Moderate approval indicators")
        )
        if approved:
            message = (
                f"Applicant satisfies underwriting criteria with {prob_approval*100:.1f}% "
                f"approval confidence ({indicator_label})."
            )
        else:
            message = (
                f"Applicant does not satisfy current underwriting threshold. "
                f"Assessed rejection likelihood is {prob_rejection*100:.1f}% ({indicator_label})."
            )

        # Authenticated vs Guest Tier Access Control:
        # Full SHAP feature attribution, portfolio baseline, and key model driver analysis
        # are reserved exclusively for authenticated users with a verified server session.
        # Guest/demo callers receive the core predictions (outcome, probabilities, risk tier,
        # score, decision indicators) with explanation=None and tier="guest".
        current_user = get_current_user_from_request(request)
        is_authenticated_user = current_user is not None
        tier = "authenticated" if is_authenticated_user else "guest"

        explanation_payload = None
        if is_authenticated_user:
            try:
                explanation_payload = explain_prediction(
                    pipeline=pipeline,
                    mapped_df=mapped_df,
                    raw_inputs=form_dict,
                    explainer=getattr(request.app.state, "explainer", None),
                    approved=approved,
                    top_k=4,
                )
            except Exception as expl_err:
                print(f"[LoanGuard API WARNING] Local explanation generation error: {expl_err}")

        return LoanPredictionResponse(
            outcome=outcome,
            approved=approved,
            approval_probability=round(prob_approval, 4),
            rejection_probability=round(prob_rejection, 4),
            risk_tier=risk_tier,
            score=score,
            model_version=model_version,
            message=message,
            explanation=explanation_payload,
            tier=tier,
        )

    except Exception as e:
        print(f"[LoanGuard API ERROR] Prediction processing error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred during prediction processing.",
        )
