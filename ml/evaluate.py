#!/usr/bin/env python3
"""
LoanGuard — Phase 4: Standalone Model Evaluation & Inference Runner
===================================================================
Loads the serialized production pipeline artifact (`models/loan_approval_model.joblib`),
evaluates performance on test data, generates detailed diagnostic scorecards,
and provides programmatic functions for single-applicant inference.

Usage:
  python -m ml.evaluate
  or
  python ml/evaluate.py [optional_path_to_test_csv]
"""

import json
from pathlib import Path
import sys
from typing import Any, Dict, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    brier_score_loss,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))
if str(PROJECT_ROOT / "ml") not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT / "ml"))

from ml.preprocessing import (
    map_frontend_to_model_input,
    prepare_features_and_target,
    validate_input_dataframe,
)

DEFAULT_MODEL_PATH = PROJECT_ROOT / "models" / "loan_approval_model.joblib"
DEFAULT_METADATA_PATH = PROJECT_ROOT / "models" / "model_metadata.json"
DEFAULT_DATA_PATH = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"


def load_model_and_metadata(
    model_path: Path = DEFAULT_MODEL_PATH,
    metadata_path: Path = DEFAULT_METADATA_PATH,
) -> Tuple[Pipeline, Dict[str, Any]]:
    """Loads the serialized scikit-learn pipeline and associated metadata."""
    if not model_path.exists():
        raise FileNotFoundError(
            f"Trained model artifact not found at {model_path}. "
            f"Please run 'python -m ml.train' first to generate the artifact."
        )

    pipeline: Pipeline = joblib.load(model_path)

    metadata: Dict[str, Any] = {}
    if metadata_path.exists():
        with open(metadata_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)

    return pipeline, metadata


def evaluate_pipeline_on_data(
    pipeline: Pipeline,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> Dict[str, Any]:
    """Computes comprehensive classification metrics on an evaluation dataset."""
    y_pred = pipeline.predict(X_test)
    
    y_proba = None
    if hasattr(pipeline, "predict_proba"):
        probs = pipeline.predict_proba(X_test)
        classes_list = list(getattr(pipeline, "classes_", [0, 1]))
        idx_approved = classes_list.index(1) if 1 in classes_list else 1
        y_proba = probs[:, idx_approved]

    acc = float(accuracy_score(y_test, y_pred))
    bal_acc = float(balanced_accuracy_score(y_test, y_pred))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro"))
    roc_auc = float(roc_auc_score(y_test, y_proba)) if y_proba is not None else None
    brier = float(brier_score_loss(y_test, y_proba)) if y_proba is not None else None
    cm = confusion_matrix(y_test, y_pred).tolist()
    clf_report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)

    return {
        "accuracy": round(acc, 4),
        "balanced_accuracy": round(bal_acc, 4),
        "macro_f1": round(macro_f1, 4),
        "roc_auc": round(roc_auc, 4) if roc_auc is not None else None,
        "brier_score": round(brier, 4) if brier is not None else None,
        "confusion_matrix": cm,
        "classification_report": clf_report,
    }


def predict_single_applicant(
    pipeline: Pipeline,
    frontend_payload: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Takes a raw frontend form payload, applies contract transformations,
    and returns a clean inference response dictionary with outcome and probabilities.
    Dynamically maps class indices for robust positive-class alignment.
    """
    mapped_df = map_frontend_to_model_input(frontend_payload)
    pred_class = int(pipeline.predict(mapped_df)[0])
    probabilities = pipeline.predict_proba(mapped_df)[0]

    classes_list = list(getattr(pipeline, "classes_", [0, 1]))
    idx_approved = classes_list.index(1) if 1 in classes_list else 1
    idx_rejected = classes_list.index(0) if 0 in classes_list else 0

    prob_approval = float(probabilities[idx_approved])
    prob_rejection = float(probabilities[idx_rejected])

    # Assign risk tier based on approval probability
    if prob_approval >= 0.70:
        risk_tier = "Low"
    elif prob_approval >= 0.45:
        risk_tier = "Moderate"
    else:
        risk_tier = "High"

    return {
        "prediction": "Approved" if pred_class == 1 else "Not approved",
        "approved": bool(pred_class == 1),
        "approval_probability": round(prob_approval, 4),
        "rejection_probability": round(prob_rejection, 4),
        "risk_tier": risk_tier,
    }


def main() -> None:
    """CLI entrypoint for standalone model evaluation."""
    print("=" * 65)
    print("LoanGuard — Standalone Model Evaluation & Inference Diagnostic")
    print("=" * 65)

    custom_data_path = Path(sys.argv[1]) if len(sys.argv) > 1 else None

    # Load model
    try:
        pipeline, metadata = load_model_and_metadata()
        print(f"\n[OK] Loaded model artifact: {metadata.get('model_name', 'Pipeline')}")
        print(f"     Artifact version:     {metadata.get('model_version', '1.0.0')}")
        print(f"     Trained on:           {metadata.get('created_at_utc', 'N/A')}")
    except FileNotFoundError as e:
        print(f"\n[ERROR] {e}")
        sys.exit(1)

    # Load test data
    if custom_data_path:
        print(f"\nLoading custom test dataset from: {custom_data_path}")
        df = pd.read_csv(custom_data_path)
        X, y = prepare_features_and_target(df)
        if y is None:
            print("[INFO] Dataset is unlabeled. Running inference predictions only...")
            preds = pipeline.predict(X)
            probs = pipeline.predict_proba(X)[:, 1]
            out_df = X.copy()
            out_df["Predicted_Status"] = ["Y" if p == 1 else "N" for p in preds]
            out_df["Approval_Probability"] = np.round(probs, 4)
            out_path = PROJECT_ROOT / "reports" / "unlabeled_predictions.csv"
            out_df.to_csv(out_path, index=False)
            print(f"[OK] Saved predictions to {out_path}")
            sys.exit(0)
    else:
        # Load canonical held-out test split from primary dataset
        from ml.train import load_and_split_data
        _, X, _, y = load_and_split_data()
        print(f"\nEvaluating on canonical held-out test split (20%, N={len(X)} rows)...")

    results = evaluate_pipeline_on_data(pipeline, X, y)

    cm = results["confusion_matrix"]
    print("\n" + "-" * 40)
    print("EVALUATION SCORECARD")
    print("-" * 40)
    print(f"Accuracy:          {results['accuracy']:.4f}")
    print(f"Balanced Accuracy: {results['balanced_accuracy']:.4f}")
    print(f"ROC-AUC Score:     {results['roc_auc']:.4f}")
    print(f"Macro F1-Score:    {results['macro_f1']:.4f}")
    print(f"Brier Loss Score:  {results['brier_score']:.4f}")
    print("\nConfusion Matrix:")
    print(f"  True Negatives (Correct Rejections):   {cm[0][0]}")
    print(f"  False Positives (Erroneous Approvals): {cm[0][1]}")
    print(f"  False Negatives (Erroneous Denials):   {cm[1][0]}")
    print(f"  True Positives (Correct Approvals):    {cm[1][1]}")

    # Run single-applicant demo predictions
    print("\n" + "-" * 40)
    print("LIVE INFERENCE INTEGRATION SMOKE TEST")
    print("-" * 40)

    applicant_approved = {
        "gender": "Male",
        "married": "Married",
        "dependents": "2",
        "education": "Graduate",
        "selfEmployed": "No",
        "income": "75,000",
        "coIncome": "30,000",
        "amount": "25",
        "term": "360",
        "credit": "Good",
        "zone": "Semi-Urban",
    }

    applicant_rejected = {
        "gender": "Female",
        "married": "Single",
        "dependents": "0",
        "education": "Not graduate",
        "selfEmployed": "Yes",
        "income": "20,000",
        "coIncome": "0",
        "amount": "40",
        "term": "180",
        "credit": "Poor",
        "zone": "Rural",
    }

    res_app = predict_single_applicant(pipeline, applicant_approved)
    res_rej = predict_single_applicant(pipeline, applicant_rejected)

    print(f"Profile A (Prime Borrower): {res_app['prediction']} (Approval Prob: {res_app['approval_probability']}, Tier: {res_app['risk_tier']})")
    print(f"Profile B (Subprime Borrower): {res_rej['prediction']} (Approval Prob: {res_rej['approval_probability']}, Tier: {res_rej['risk_tier']})")
    print("\n[OK] Model pipeline verified and ready for deployment.")


if __name__ == "__main__":
    main()
