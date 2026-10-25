# Backend Service Architecture (`backend/`)

This directory will contain the Python FastAPI inference server (Planned for Phase 6).

## Planned Structure
```text
backend/
├── app/
│   ├── main.py            # FastAPI application and CORS configuration
│   ├── schemas.py         # Pydantic request & response models
│   ├── services/
│   │   ├── predict.py     # Inference runner with loaded model pipeline
│   │   └── explain.py     # Feature attribution / rule explanation
│   └── core/
│       └── config.py      # App configuration and environment variables
├── model/
│   └── loan_model.joblib  # Serialized scikit-learn pipeline artifact
├── tests/
│   └── test_api.py        # API endpoint integration tests
├── requirements.txt       # fastapi, uvicorn, scikit-learn, pandas, joblib
└── .env.example
```

## API Contracts
- `GET /api/health` -> `{"status": "ok", "model_loaded": true}`
- `POST /api/predict` -> Evaluates applicant data against the trained scikit-learn pipeline and returns approval outcome, probability, risk tier, and key contributing factors.
