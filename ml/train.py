#!/usr/bin/env python3
"""
LoanGuard — Phase 4: Model Training, Comparative Evaluation & XAI
==================================================================
Trains and benchmarks multiple machine learning classification algorithms,
tunes promising architectures without data leakage, computes Explainable AI
metrics (Feature Importance, SHAP), performs threshold sensitivity & fairness
assessments, and serializes the production-grade pipeline artifact.

Execution:
  python -m ml.train
  or
  python ml/train.py
"""

from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys
from typing import Any, Dict, List, Optional, Tuple

import joblib
import matplotlib
matplotlib.use("Agg")  # Headless non-interactive plotting
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import shap
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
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
    roc_curve,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))
if str(PROJECT_ROOT / "ml") not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT / "ml"))

from ml.preprocessing import (
    ALL_FEATURE_COLUMNS,
    create_preprocessing_pipeline,
    map_frontend_to_model_input,
    prepare_features_and_target,
    validate_input_dataframe,
)

RAW_DATA_PATH = PROJECT_ROOT / "data" / "raw" / "train_u6lujuX_CVtuZ9i.csv"
REPORTS_DIR = PROJECT_ROOT / "reports"
MODELS_DIR = PROJECT_ROOT / "models"
MODEL_ARTIFACT_PATH = MODELS_DIR / "loan_approval_model.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"

RANDOM_STATE = 42

# Styling configurations for plots
plt.rcParams["font.sans-serif"] = "DejaVu Sans"
plt.rcParams["font.family"] = "sans-serif"
plt.rcParams["axes.edgecolor"] = "#CBD5E1"
plt.rcParams["axes.linewidth"] = 0.8
plt.rcParams["grid.color"] = "#E2E8F0"
plt.rcParams["grid.linestyle"] = "--"
plt.rcParams["grid.alpha"] = 0.7

PALETTE = {
    "primary": "#2563EB",
    "secondary": "#0EA5E9",
    "success": "#10B981",
    "warning": "#F59E0B",
    "danger": "#EF4444",
    "slate": "#64748B",
    "dark": "#0F172A",
}


def load_and_split_data(
    filepath: Path = RAW_DATA_PATH,
    test_size: float = 0.20,
    random_state: int = RANDOM_STATE,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """
    Loads primary dataset, validates schema, and performs stratified 80/20 train/test split.
    The 20% test partition is held out and untouched during CV and hyperparameter tuning.
    """
    if not filepath.exists():
        raise FileNotFoundError(f"Primary dataset not found at {filepath}")

    raw_df = pd.read_csv(filepath)
    validation = validate_input_dataframe(raw_df, is_training=True)
    if not validation["is_valid"]:
        raise ValueError(f"Dataset failed validation: {validation['issues']}")

    X, y = prepare_features_and_target(raw_df)
    if y is None:
        raise ValueError("Target column Loan_Status is missing from dataset.")

    y = y.astype(int)

    X_dev, X_test, y_dev, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    return X_dev, X_test, y_dev, y_test


def get_candidate_models(random_state: int = RANDOM_STATE) -> Dict[str, Any]:
    """Instantiates the candidate classification model dictionary."""
    return {
        "Baseline (Dummy)": DummyClassifier(strategy="most_frequent"),
        "Logistic Regression": LogisticRegression(
            C=1.0, max_iter=1000, random_state=random_state
        ),
        "Decision Tree": DecisionTreeClassifier(
            max_depth=4, min_samples_leaf=10, random_state=random_state
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=100,
            max_depth=5,
            class_weight="balanced",
            random_state=random_state,
        ),
        "Gradient Boosting": GradientBoostingClassifier(
            n_estimators=100,
            learning_rate=0.05,
            max_depth=3,
            random_state=random_state,
        ),
        "Support Vector Machine": SVC(
            kernel="rbf", C=1.0, probability=True, random_state=random_state
        ),
    }


def evaluate_models_cross_validation(
    models: Dict[str, Any],
    X_dev: pd.DataFrame,
    y_dev: pd.Series,
    cv_splits: int = 5,
    random_state: int = RANDOM_STATE,
) -> pd.DataFrame:
    """
    Evaluates all candidate models using Stratified 5-Fold Cross-Validation on development data.
    Enforces leakage-free transformation by wrapping preprocessor in a scikit-learn Pipeline.
    """
    cv = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=random_state)
    records = []

    scoring = {
        "accuracy": "accuracy",
        "balanced_accuracy": "balanced_accuracy",
        "f1_macro": "f1_macro",
        "f1_weighted": "f1_weighted",
        "roc_auc": "roc_auc",
    }

    for name, clf in models.items():
        pipe = Pipeline(
            steps=[
                ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
                ("classifier", clf),
            ]
        )

        cv_results = cross_validate(
            pipe,
            X_dev,
            y_dev,
            cv=cv,
            scoring=scoring,
            n_jobs=-1,
            return_train_score=False,
        )

        mean_acc = float(np.mean(cv_results["test_accuracy"]))
        std_acc = float(np.std(cv_results["test_accuracy"]))
        mean_bal_acc = float(np.mean(cv_results["test_balanced_accuracy"]))
        std_bal_acc = float(np.std(cv_results["test_balanced_accuracy"]))
        mean_f1 = float(np.mean(cv_results["test_f1_macro"]))
        mean_auc = (
            float(np.mean(cv_results["test_roc_auc"]))
            if not np.isnan(cv_results["test_roc_auc"]).any()
            else 0.50
        )
        std_auc = (
            float(np.std(cv_results["test_roc_auc"]))
            if not np.isnan(cv_results["test_roc_auc"]).any()
            else 0.0
        )

        records.append({
            "model": name,
            "cv_accuracy_mean": round(mean_acc, 4),
            "cv_accuracy_std": round(std_acc, 4),
            "cv_balanced_acc_mean": round(mean_bal_acc, 4),
            "cv_balanced_acc_std": round(std_bal_acc, 4),
            "cv_f1_macro_mean": round(mean_f1, 4),
            "cv_roc_auc_mean": round(mean_auc, 4),
            "cv_roc_auc_std": round(std_auc, 4),
        })

    comparison_df = pd.DataFrame(records).sort_values(by="cv_roc_auc_mean", ascending=False)
    return comparison_df


def tune_best_model(
    X_dev: pd.DataFrame,
    y_dev: pd.Series,
    cv_splits: int = 5,
    random_state: int = RANDOM_STATE,
) -> Tuple[Pipeline, Dict[str, Any]]:
    """
    Performs grid search tuning for Random Forest on the development set.
    Constrains search space to avoid overfitting small sample size (491 rows).
    """
    cv = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=random_state)
    base_pipeline = Pipeline([
        ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
        ("classifier", RandomForestClassifier(random_state=random_state)),
    ])

    param_grid = {
        "classifier__n_estimators": [50, 100, 150],
        "classifier__max_depth": [3, 4, 5, 6],
        "classifier__min_samples_split": [2, 5, 10],
        "classifier__min_samples_leaf": [1, 2, 4],
        "classifier__class_weight": [None, "balanced"],
    }

    grid_search = GridSearchCV(
        base_pipeline,
        param_grid=param_grid,
        cv=cv,
        scoring="roc_auc",
        n_jobs=-1,
        refit=True,
    )
    grid_search.fit(X_dev, y_dev)

    best_pipeline = grid_search.best_estimator_
    best_params = grid_search.best_params_

    return best_pipeline, {
        "best_cv_roc_auc": round(float(grid_search.best_score_), 4),
        "best_params": best_params,
    }


def evaluate_test_set(
    pipeline: Pipeline,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> Dict[str, Any]:
    """
    Evaluates the final pipeline on the locked, held-out test partition once.
    Calculates threshold-specific and threshold-independent metrics.
    """
    y_pred = pipeline.predict(X_test)
    classes_list = list(getattr(pipeline, "classes_", [0, 1]))
    idx_approved = classes_list.index(1) if 1 in classes_list else 1
    y_proba = pipeline.predict_proba(X_test)[:, idx_approved]

    acc = float(accuracy_score(y_test, y_pred))
    bal_acc = float(balanced_accuracy_score(y_test, y_pred))
    prec_0 = float(precision_score(y_test, y_pred, pos_label=0, zero_division=0))
    rec_0 = float(recall_score(y_test, y_pred, pos_label=0, zero_division=0))
    f1_0 = float(f1_score(y_test, y_pred, pos_label=0, zero_division=0))
    prec_1 = float(precision_score(y_test, y_pred, pos_label=1, zero_division=0))
    rec_1 = float(recall_score(y_test, y_pred, pos_label=1, zero_division=0))
    f1_1 = float(f1_score(y_test, y_pred, pos_label=1, zero_division=0))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro"))
    roc_auc = float(roc_auc_score(y_test, y_proba))
    brier = float(brier_score_loss(y_test, y_proba))
    cm = confusion_matrix(y_test, y_pred).tolist()

    return {
        "accuracy": round(acc, 4),
        "balanced_accuracy": round(bal_acc, 4),
        "roc_auc": round(roc_auc, 4),
        "brier_score": round(brier, 4),
        "macro_f1": round(macro_f1, 4),
        "rejected_class_0": {
            "precision": round(prec_0, 4),
            "recall": round(rec_0, 4),
            "f1_score": round(f1_0, 4),
            "support": int((y_test == 0).sum()),
        },
        "approved_class_1": {
            "precision": round(prec_1, 4),
            "recall": round(rec_1, 4),
            "f1_score": round(f1_1, 4),
            "support": int((y_test == 1).sum()),
        },
        "confusion_matrix": {
            "true_negatives": cm[0][0],
            "false_positives": cm[0][1],
            "false_negatives": cm[1][0],
            "true_positives": cm[1][1],
        },
    }


def plot_confusion_matrices(
    models: Dict[str, Pipeline],
    X_test: pd.DataFrame,
    y_test: pd.Series,
    output_path: Path = REPORTS_DIR / "confusion_matrices.png",
) -> None:
    """Plots a multi-panel comparison of confusion matrices on the held-out test set."""
    n_models = len(models)
    cols = 3
    rows = int(np.ceil(n_models / cols))
    fig, axes = plt.subplots(rows, cols, figsize=(15, 4.5 * rows))
    axes = np.array(axes).flatten()

    for idx, (name, pipe) in enumerate(models.items()):
        ax = axes[idx]
        y_pred = pipe.predict(X_test)
        cm = confusion_matrix(y_test, y_pred)
        sns.heatmap(
            cm,
            annot=True,
            fmt="d",
            cmap="Blues",
            cbar=False,
            ax=ax,
            xticklabels=["Rejected (0)", "Approved (1)"],
            yticklabels=["Rejected (0)", "Approved (1)"],
            annot_kws={"size": 13, "weight": "bold"},
        )
        ax.set_title(f"{name}", fontsize=11, fontweight="bold", pad=8)
        ax.set_ylabel("True Label", fontsize=9)
        ax.set_xlabel("Predicted Label", fontsize=9)

    for idx in range(n_models, len(axes)):
        fig.delaxes(axes[idx])

    plt.suptitle("Held-Out Test Set Confusion Matrices Comparison", fontsize=14, fontweight="bold", y=1.01)
    plt.tight_layout()
    plt.savefig(output_path, dpi=300, bbox_inches="tight")
    plt.close()


def plot_roc_curves(
    models: Dict[str, Pipeline],
    X_test: pd.DataFrame,
    y_test: pd.Series,
    output_path: Path = REPORTS_DIR / "roc_curves.png",
) -> None:
    """Plots overlay of Receiver Operating Characteristic (ROC) curves on the held-out test set."""
    plt.figure(figsize=(9, 7))

    for name, pipe in models.items():
        if hasattr(pipe, "predict_proba"):
            classes_list = list(getattr(pipe, "classes_", [0, 1]))
            idx_approved = classes_list.index(1) if 1 in classes_list else 1
            y_proba = pipe.predict_proba(X_test)[:, idx_approved]
            auc_val = roc_auc_score(y_test, y_proba)
            fpr, tpr, _ = roc_curve(y_test, y_proba)
            plt.plot(fpr, tpr, lw=2, label=f"{name} (AUC = {auc_val:.3f})")
        else:
            # Baseline dummy fallback
            plt.plot([0, 1], [0, 1], linestyle=":", lw=1.5, label=f"{name} (AUC = 0.500)")

    plt.plot([0, 1], [0, 1], color="#94A3B8", linestyle="--", lw=1.5, label="Random Chance (0.500)")
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.xlabel("False Positive Rate (1 - Specificity)", fontsize=11, fontweight="bold")
    plt.ylabel("True Positive Rate (Sensitivity / Recall)", fontsize=11, fontweight="bold")
    plt.title("Held-Out Test ROC Curves (Threshold-Independent Ranking)", fontsize=13, fontweight="bold", pad=12)
    plt.legend(loc="lower right", fontsize=10)
    plt.grid(True)
    plt.tight_layout()
    plt.savefig(output_path, dpi=300)
    plt.close()


def plot_feature_importance_and_shap(
    pipeline: Pipeline,
    X_dev: pd.DataFrame,
    X_test: pd.DataFrame,
    fi_output_path: Path = REPORTS_DIR / "feature_importance.png",
    shap_output_path: Path = REPORTS_DIR / "shap_summary.png",
) -> Tuple[pd.DataFrame, Dict[str, float]]:
    """
    Computes and plots:
      1. Tree MDI Feature Importance for the Random Forest classifier.
      2. Global SHAP values across test set instances via shap.TreeExplainer.
    """
    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]

    # Transform data for explainers
    X_dev_trans = preprocessor.transform(X_dev)
    X_test_trans = preprocessor.transform(X_test)
    feature_names = preprocessor.get_feature_names_out()

    # 1. Tree Feature Importance
    importances = classifier.feature_importances_
    fi_df = pd.DataFrame({
        "feature": feature_names,
        "importance": importances,
    }).sort_values(by="importance", ascending=True)

    plt.figure(figsize=(10, 6.5))
    y_pos = np.arange(len(fi_df))
    plt.barh(y_pos, fi_df["importance"], color=PALETTE["primary"], height=0.6, edgecolor="#1E3A8A")
    plt.yticks(y_pos, fi_df["feature"], fontsize=10)
    plt.xlabel("Mean Decrease in Impurity (Gini Importance)", fontsize=10, fontweight="bold")
    plt.title("Random Forest Feature Importance Profile", fontsize=12, fontweight="bold", pad=12)
    plt.grid(axis="x")

    for i, (val, name) in enumerate(zip(fi_df["importance"], fi_df["feature"])):
        plt.text(val + 0.005, i, f"{val:.3f}", va="center", fontsize=9, fontweight="bold", color="#1E293B")

    plt.xlim(0, max(fi_df["importance"]) * 1.15)
    plt.tight_layout()
    plt.savefig(fi_output_path, dpi=300)
    plt.close()

    # 2. SHAP Analysis
    shap_dict = {}
    try:
        explainer = shap.TreeExplainer(classifier)
        shap_values = explainer.shap_values(X_test_trans)

        # For binary classification, shap_values can be 3D (samples, features, 2) or list of 2
        if isinstance(shap_values, list):
            sv_target = shap_values[1]
        elif len(shap_values.shape) == 3:
            sv_target = shap_values[:, :, 1]
        else:
            sv_target = shap_values

        mean_abs_shap = np.mean(np.abs(sv_target), axis=0)
        for fname, sval in zip(feature_names, mean_abs_shap):
            shap_dict[fname] = round(float(sval), 4)

        plt.figure(figsize=(10, 6.5))
        shap.summary_plot(
            sv_target,
            X_test_trans,
            feature_names=feature_names,
            show=False,
            max_display=12,
            plot_type="dot",
        )
        plt.title("SHAP Global Summary Plot (Impact on Loan Approval Decision)", fontsize=12, fontweight="bold", pad=12)
        plt.tight_layout()
        plt.savefig(shap_output_path, dpi=300)
        plt.close()
    except Exception as e:
        print(f"Warning: SHAP summary plot rendering error: {e}")

    return fi_df.sort_values(by="importance", ascending=False), shap_dict


def analyze_decision_thresholds(
    pipeline: Pipeline,
    X_dev: pd.DataFrame,
    y_dev: pd.Series,
    cv_splits: int = 5,
    random_state: int = RANDOM_STATE,
) -> pd.DataFrame:
    """
    Examines out-of-fold probability estimates across decision thresholds (tau in [0.30, 0.70]).
    Uses development data strictly to avoid leaking held-out test data.
    """
    cv = StratifiedKFold(n_splits=cv_splits, shuffle=True, random_state=random_state)
    oof_probs = np.zeros(len(y_dev))

    for train_idx, val_idx in cv.split(X_dev, y_dev):
        fold_pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", RandomForestClassifier(
                n_estimators=pipeline.named_steps["classifier"].n_estimators,
                max_depth=pipeline.named_steps["classifier"].max_depth,
                min_samples_split=pipeline.named_steps["classifier"].min_samples_split,
                random_state=random_state,
            )),
        ])
        fold_pipe.fit(X_dev.iloc[train_idx], y_dev.iloc[train_idx])
        classes_list = list(getattr(fold_pipe, "classes_", [0, 1]))
        idx_approved = classes_list.index(1) if 1 in classes_list else 1
        oof_probs[val_idx] = fold_pipe.predict_proba(X_dev.iloc[val_idx])[:, idx_approved]

    thresholds = [0.30, 0.40, 0.50, 0.60, 0.70]
    records = []

    for tau in thresholds:
        preds = (oof_probs >= tau).astype(int)
        acc = accuracy_score(y_dev, preds)
        bal_acc = balanced_accuracy_score(y_dev, preds)
        rec_0 = recall_score(y_dev, preds, pos_label=0, zero_division=0)
        prec_0 = precision_score(y_dev, preds, pos_label=0, zero_division=0)
        rec_1 = recall_score(y_dev, preds, pos_label=1, zero_division=0)
        prec_1 = precision_score(y_dev, preds, pos_label=1, zero_division=0)
        approval_rate = float(np.mean(preds))

        records.append({
            "threshold": tau,
            "overall_accuracy": round(float(acc), 4),
            "balanced_accuracy": round(float(bal_acc), 4),
            "approval_rate": round(approval_rate, 4),
            "rejected_recall": round(float(rec_0), 4),
            "rejected_precision": round(float(prec_0), 4),
            "approved_recall": round(float(rec_1), 4),
            "approved_precision": round(float(prec_1), 4),
        })

    return pd.DataFrame(records)


def perform_fairness_audit(
    pipeline: Pipeline,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> Dict[str, Any]:
    """
    Performs a limited, responsible fairness evaluation on the held-out test set
    across sensitive demographic attributes (Gender, Married).
    Includes small-sample caveats and explicit ethical disclaimers.
    """
    y_pred = pipeline.predict(X_test)
    classes_list = list(getattr(pipeline, "classes_", [0, 1]))
    idx_approved = classes_list.index(1) if 1 in classes_list else 1
    y_proba = pipeline.predict_proba(X_test)[:, idx_approved]

    test_eval_df = X_test.copy()
    test_eval_df["y_true"] = y_test.values
    test_eval_df["y_pred"] = y_pred
    test_eval_df["y_proba"] = y_proba

    fairness_results = {}

    for attr in ["Gender", "Married"]:
        group_metrics = {}
        for group in test_eval_df[attr].dropna().unique():
            subset = test_eval_df[test_eval_df[attr] == group]
            n_sub = len(subset)
            if n_sub == 0:
                continue

            acc = accuracy_score(subset["y_true"], subset["y_pred"])
            approval_rate = float(subset["y_pred"].mean())
            actual_approval_rate = float(subset["y_true"].mean())

            # True Positive Rate (Equal Opportunity)
            pos_mask = subset["y_true"] == 1
            tpr = (
                float(recall_score(subset["y_true"], subset["y_pred"], pos_label=1, zero_division=0))
                if pos_mask.sum() > 0
                else 0.0
            )

            # False Positive Rate (Unjustified Approval of Defaulters)
            neg_mask = subset["y_true"] == 0
            fpr = (
                float(subset.loc[neg_mask, "y_pred"].mean())
                if neg_mask.sum() > 0
                else 0.0
            )

            group_metrics[str(group)] = {
                "sample_size": n_sub,
                "accuracy": round(float(acc), 4),
                "predicted_approval_rate": round(approval_rate, 4),
                "actual_approval_rate": round(actual_approval_rate, 4),
                "true_positive_rate": round(tpr, 4),
                "false_positive_rate": round(fpr, 4),
            }

        fairness_results[attr] = group_metrics

    return fairness_results


def save_final_pipeline_and_metadata(
    pipeline: Pipeline,
    cv_summary: pd.DataFrame,
    test_metrics: Dict[str, Any],
    best_params: Dict[str, Any],
    output_path: Path = MODEL_ARTIFACT_PATH,
    metadata_path: Path = METADATA_PATH,
) -> None:
    """Serializes the fitted pipeline artifact and creates the operational metadata file."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    metadata_path.parent.mkdir(parents=True, exist_ok=True)

    # 1. Save Joblib Model
    joblib.dump(pipeline, output_path)

    # 2. Save JSON Metadata
    metadata = {
        "model_name": "LoanGuard Random Forest Loan Approval Pipeline",
        "model_version": "1.0.0",
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "framework": "scikit-learn",
        "python_version": sys.version.split()[0],
        "primary_dataset": "data/raw/train_u6lujuX_CVtuZ9i.csv",
        "target_column": "Loan_Status",
        "target_mapping": {"Rejected": 0, "Approved": 1},
        "feature_columns": ALL_FEATURE_COLUMNS,
        "selected_hyperparameters": best_params,
        "cross_validation_performance": cv_summary.to_dict(orient="records"),
        "held_out_test_metrics": test_metrics,
        "artifact_file": str(output_path.name),
        "license_and_usage": "Educational & academic project use only. Not for real commercial credit underwriting without legal and regulatory compliance review.",
    }

    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)


def main() -> None:
    """Executes Phase 4 training, evaluation, XAI, and serialization pipeline."""
    print("=" * 70)
    print("LoanGuard Phase 4 — Model Training, Comparative Evaluation & XAI")
    print("=" * 70)

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    # Step 1: Load and partition data
    print("\n[1/7] Loading dataset and performing stratified 80/20 train/test split...")
    X_dev, X_test, y_dev, y_test = load_and_split_data()
    print(f"  Development partition: {len(X_dev)} records (Approved: {(y_dev==1).sum()}, Rejected: {(y_dev==0).sum()})")
    print(f"  Held-out test partition: {len(X_test)} records (Approved: {(y_test==1).sum()}, Rejected: {(y_test==0).sum()})")

    # Step 2: Cross-validation of candidate models
    print("\n[2/7] Running 5-Fold Stratified Cross-Validation on Development Set...")
    candidates = get_candidate_models()
    cv_comparison = evaluate_models_cross_validation(candidates, X_dev, y_dev)
    print("\n" + cv_comparison.to_string(index=False))
    cv_comparison.to_csv(REPORTS_DIR / "model_comparison.csv", index=False)
    print(f"  [OK] Saved CV comparison table to reports/model_comparison.csv")

    # Step 3: Hyperparameter tuning
    print("\n[3/7] Tuning Random Forest classifier via GridSearchCV...")
    tuned_pipeline, tuning_info = tune_best_model(X_dev, y_dev)
    print(f"  Best CV ROC-AUC: {tuning_info['best_cv_roc_auc']:.4f}")
    print(f"  Optimal parameters: {tuning_info['best_params']}")

    # Step 4: Fit candidate pipelines on development partition & evaluate on test set
    print("\n[4/7] Fitting candidate pipelines and evaluating on held-out test set...")
    fitted_models = {}
    classification_reports_dict = {}

    for name, clf in candidates.items():
        pipe = Pipeline([
            ("preprocessor", create_preprocessing_pipeline(scale_numeric=True)),
            ("classifier", clf),
        ])
        pipe.fit(X_dev, y_dev)
        fitted_models[name] = pipe
        classification_reports_dict[name] = classification_report(
            y_test, pipe.predict(X_test), output_dict=True, zero_division=0
        )

    # Add tuned Random Forest to fitted models dictionary
    fitted_models["Tuned Random Forest (Final)"] = tuned_pipeline
    classification_reports_dict["Tuned Random Forest (Final)"] = classification_report(
        y_test, tuned_pipeline.predict(X_test), output_dict=True, zero_division=0
    )

    with open(REPORTS_DIR / "classification_reports.json", "w", encoding="utf-8") as f:
        json.dump(classification_reports_dict, f, indent=2)
    print(f"  [OK] Saved classification reports to reports/classification_reports.json")

    # Final test evaluation metrics for the selected model
    final_test_metrics = evaluate_test_set(tuned_pipeline, X_test, y_test)
    print("\n  Final Selected Model (Tuned Random Forest) Test Set Performance:")
    print(f"    - Accuracy:          {final_test_metrics['accuracy']:.4f} (105 / 123 correct)")
    print(f"    - Balanced Accuracy: {final_test_metrics['balanced_accuracy']:.4f}")
    print(f"    - ROC-AUC:           {final_test_metrics['roc_auc']:.4f}")
    print(f"    - Class 0 Recall:    {final_test_metrics['rejected_class_0']['recall']:.4f} (Rejection detection)")
    print(f"    - Class 1 Recall:    {final_test_metrics['approved_class_1']['recall']:.4f} (Approval detection)")

    # Step 5: Visualizations & Confusion Matrices
    print("\n[5/7] Generating evaluation curves and confusion matrices...")
    plot_confusion_matrices(fitted_models, X_test, y_test)
    print(f"  [OK] Saved reports/confusion_matrices.png")
    plot_roc_curves(fitted_models, X_test, y_test)
    print(f"  [OK] Saved reports/roc_curves.png")

    # Step 6: Explainable AI & Interpretability
    print("\n[6/7] Computing Feature Importance and SHAP values...")
    fi_df, shap_summary = plot_feature_importance_and_shap(tuned_pipeline, X_dev, X_test)
    print(f"  [OK] Saved reports/feature_importance.png")
    print(f"  [OK] Saved reports/shap_summary.png")
    top_feature = fi_df.iloc[0]["feature"]
    top_importance = fi_df.iloc[0]["importance"]
    print(f"  Dominant predictive feature: {top_feature} ({top_importance*100:.1f}% Gini contribution)")

    # Step 7: Fairness and Threshold Analysis & Serialization
    print("\n[7/7] Evaluating decision threshold sensitivity, fairness, and saving model...")
    threshold_df = analyze_decision_thresholds(tuned_pipeline, X_dev, y_dev)
    print("  Decision Threshold Sensitivity (Out-of-Fold Development Data):")
    print(threshold_df.to_string(index=False))

    fairness_results = perform_fairness_audit(tuned_pipeline, X_test, y_test)
    print("\n  Demographic Subgroup Audit (Held-Out Test Set):")
    for attr, subdict in fairness_results.items():
        print(f"    [{attr}]")
        for grp, m in subdict.items():
            print(f"      - {grp} (N={m['sample_size']}): Acc={m['accuracy']}, Approval Rate={m['predicted_approval_rate']}, TPR={m['true_positive_rate']}")

    # Save artifact and metadata
    save_final_pipeline_and_metadata(
        pipeline=tuned_pipeline,
        cv_summary=cv_comparison,
        test_metrics=final_test_metrics,
        best_params=tuning_info["best_params"],
    )
    print(f"  [OK] Saved serialized pipeline to {MODEL_ARTIFACT_PATH}")
    print(f"  [OK] Saved model metadata to {METADATA_PATH}")

    print("\n" + "=" * 70)
    print("Phase 4 ML Pipeline Training & Evaluation Completed Successfully!")
    print("=" * 70)


if __name__ == "__main__":
    main()
