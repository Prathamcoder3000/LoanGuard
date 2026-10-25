# LoanGuard System Architecture

## Overview
LoanGuard is an intelligent loan eligibility and risk assessment system developed for academic and fintech prototyping. It combines a modern React frontend with a planned Python FastAPI backend serving scikit-learn machine learning classification models.

---

## Architecture Flow

```
[ Frontend: React 19 + TypeScript + Tailwind CSS ]
   │
   │ 1. User inputs applicant & financial data (monthly income, loan amount in lakh, credit, zone)
   │ 2. Client validates ranges, required fields, and prevents malformed inputs
   │ 3. Phase 1: Local deterministic evaluation via evaluateDemoLoan()
   │    Phase 6: Async HTTP POST /api/predict
   ▼
[ Backend: Python FastAPI Service (Future Phase 6) ]
   │
   │ 4. Request validation via Pydantic schemas (LoanApplicationSchema)
   │ 5. Feature transformation (Lakh to thousands conversion, category mapping)
   │ 6. scikit-learn Pipeline (Imputation -> Encoding -> Classifier)
   │ 7. Model evaluation (predict & predict_proba)
   │ 8. Attribution & risk profiling
   ▼
[ Response Payload ]
   {
     "applicationId": "LG-938210-482",
     "outcome": "Approved",
     "confidenceScore": 86,
     "probability": 0.864,
     "riskTier": "Low",
     "factors": [...]
   }
   │
   ▼
[ Frontend: Result Presentation ]
   - Outcome Banner (Approved / Declined)
   - Risk Badge (Low / Moderate / High)
   - Contributor Factors
   - Persistent History (localStorage)
```

---

## Strategy B1: Guest Access First
In Phase 1, the user enters directly into the operational dashboard without sign-in hurdles. Future authentication (JWT / OAuth2) will wrap around this core application shell in Phase 9 without requiring UI rewrites.

---

## Project Structure
```text
LoanGuard/
├── src/                # Modular React application
│   ├── components/     # Reusable UI, forms, and page views
│   ├── types/          # TypeScript definitions
│   ├── utils/          # Finance math, formatting, storage
│   └── services/       # Prediction service abstraction
├── backend/            # FastAPI service (Planned Phase 6)
├── ml/                 # Model training and notebook research (Planned Phases 3-5)
├── data/               # Raw and processed datasets (Planned Phases 2-3)
├── tests/              # Automated unit tests
├── docs/               # System architecture and specifications
└── package.json        # Frontend configuration and npm scripts
```
