"""
LoanGuard — Backend Pydantic Schemas (Phase 5)
==============================================
Defines strict, validated data contracts for incoming prediction requests,
model responses, health checks, and metadata reporting.
"""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class LoanPredictionRequest(BaseModel):
    """
    Applicant financial and demographic payload matching the LoanGuard frontend form.
    Supports both camelCase frontend keys and snake_case Python conventions.
    """
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    gender: Optional[str] = Field(
        default="Male",
        description="Biological sex or applicant gender: 'Male', 'Female', or 'Prefer not to say'",
    )
    married: str = Field(
        ...,
        description="Marital status: 'Married', 'Single', 'Yes', or 'No'",
    )
    dependents: str = Field(
        ...,
        description="Number of financially dependent members: '0', '1', '2', or '3+'",
    )
    education: str = Field(
        ...,
        description="Educational qualification: 'Graduate' or 'Not graduate'",
    )
    self_employed: Optional[str] = Field(
        default="No",
        alias="selfEmployed",
        description="Self-employment status: 'Yes' or 'No'",
    )
    income: float = Field(
        ...,
        ge=0,
        description="Primary applicant gross monthly income in Indian Rupees (INR)",
    )
    co_income: Optional[float] = Field(
        default=0.0,
        ge=0,
        alias="coIncome",
        description="Co-applicant monthly income in Indian Rupees (INR), defaults to 0.0",
    )
    amount: float = Field(
        ...,
        gt=0,
        description="Requested loan principal amount. Defaults to units of Lakhs (₹100,000s) as entered in frontend UI.",
    )
    amount_in_lakhs: Optional[bool] = Field(
        default=True,
        description="True if amount is in Lakhs (frontend default: 25 lakh -> 2500 thousand in dataset units). Set False if already in thousands.",
    )
    term: Optional[float] = Field(
        default=360.0,
        gt=0,
        description="Loan tenure in months: 60, 120, 180, 240, 360",
    )
    credit: str = Field(
        ...,
        description="Credit history indicator: 'Good', 'Poor', 'Unknown', '1.0', or '0.0'",
    )
    zone: str = Field(
        ...,
        description="Geographic property zone: 'Urban', 'Semi-Urban', 'Semiurban', or 'Rural'",
    )

    @field_validator("dependents")
    @classmethod
    def validate_dependents(cls, v: str) -> str:
        clean = str(v).strip()
        if clean not in ["0", "1", "2", "3+", "3"]:
            raise ValueError(f"Invalid dependents value '{v}'. Must be one of: '0', '1', '2', '3+'")
        return clean

    @field_validator("credit")
    @classmethod
    def validate_credit(cls, v: str) -> str:
        clean = str(v).strip().title()
        if clean not in ["Good", "Poor", "Unknown", "1", "0", "1.0", "0.0"]:
            raise ValueError(f"Invalid credit history '{v}'. Expected 'Good', 'Poor', or 'Unknown'")
        return clean

    @field_validator("zone")
    @classmethod
    def validate_zone(cls, v: str) -> str:
        clean = str(v).strip().title()
        if clean not in ["Urban", "Semi-Urban", "Semiurban", "Rural"]:
            raise ValueError(f"Invalid property zone '{v}'. Expected 'Urban', 'Semi-Urban', or 'Rural'")
        return clean


class LoanPredictionResponse(BaseModel):
    """
    Standardized inference response returned to the LoanGuard frontend client.
    """
    outcome: Literal["Approved", "Not approved"] = Field(
        ..., description="Binary loan underwriting outcome"
    )
    approved: bool = Field(
        ..., description="True if loan application is approved"
    )
    approval_probability: float = Field(
        ..., ge=0.0, le=1.0, description="Calibrated model probability of loan approval"
    )
    rejection_probability: float = Field(
        ..., ge=0.0, le=1.0, description="Model probability of loan denial"
    )
    risk_tier: Literal["Low", "Moderate", "High"] = Field(
        ..., description="Assigned credit risk tier based on approval probability"
    )
    score: int = Field(
        ..., ge=0, le=100, description="Confidence score from 0 to 100 (e.g. probability * 100)"
    )
    model_version: str = Field(
        ..., description="Semantic version of the underlying machine learning model artifact"
    )
    message: str = Field(
        ..., description="Human-readable decision explanation for underwriting feedback"
    )


class HealthResponse(BaseModel):
    """Healthcheck endpoint response schema."""
    status: Literal["ok", "degraded", "error"]
    model_loaded: bool
    model_version: Optional[str] = None
    timestamp: str


class ModelInfoResponse(BaseModel):
    """Model metadata endpoint response schema."""
    model_name: str
    model_version: str
    framework: str
    target_column: str
    feature_columns: List[str]
    target_mapping: Dict[str, int]
    selected_hyperparameters: Dict[str, Any]
    test_metrics_summary: Dict[str, Any]
    model_ready: bool


class RegisterRequest(BaseModel):
    """Account registration payload."""
    email: str = Field(..., description="User email address")
    full_name: str = Field(..., min_length=2, max_length=100, description="Full name of underwriter")
    password: str = Field(..., min_length=8, max_length=128, description="Account password (min 8 characters)")


class LoginRequest(BaseModel):
    """Account sign-in payload."""
    email: str = Field(..., description="User email address")
    password: str = Field(..., description="Account password")


class UserProfileResponse(BaseModel):
    """Sanitized public profile of an authenticated user."""
    id: int
    email: str
    full_name: str
    role: str = "underwriter"
    created_at: Optional[str] = None


class AuthResponse(BaseModel):
    """Authentication outcome response."""
    success: bool
    user: Optional[UserProfileResponse] = None
    message: str
    session_token: Optional[str] = None


class ApplicationRecord(BaseModel):
    """Loan application record matching the frontend Application data model."""
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str
    date: str
    amount: float
    income: float
    applicantIncome: Optional[float] = None
    coApplicantIncome: Optional[float] = None
    outcome: str
    risk: str
    score: int
    zone: str
    education: str
    credit: str
    term: int
    approvalProbability: Optional[float] = None
    rejectionProbability: Optional[float] = None
    modelVersion: Optional[str] = None
    message: Optional[str] = None


class ApplicationListResponse(BaseModel):
    """List response for authenticated user's loan applications."""
    success: bool
    applications: List[ApplicationRecord]
    total: int


class ApplicationCreateRequest(BaseModel):
    """Payload for saving an evaluated loan application under an authenticated user."""
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: Optional[str] = None
    date: Optional[str] = None
    amount: float
    income: float
    applicantIncome: Optional[float] = None
    coApplicantIncome: Optional[float] = None
    outcome: str
    risk: str
    score: int
    zone: str
    education: str
    credit: str
    term: int
    approvalProbability: Optional[float] = None
    rejectionProbability: Optional[float] = None
    modelVersion: Optional[str] = None
    message: Optional[str] = None


class ApplicationDeleteResponse(BaseModel):
    """Response confirming deletion of applications."""
    success: bool
    deleted_count: int
    message: str


