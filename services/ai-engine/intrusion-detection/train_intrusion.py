"""
SRS Section 8 - Intrusion Detection model training and evaluation.
- Algorithm: XGBoost
- Metrics: Precision, Recall, F1, ROC-AUC, PR-AUC
- Confusion matrix + evaluation report + model versioning
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics import (
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from xgboost import XGBClassifier

import dataset as ds

MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODEL_DIR / "intrusion_model.joblib"
ENCODER_PATH = MODEL_DIR / "intrusion_label_encoder.joblib"
EVAL_PATH = MODEL_DIR / "intrusion_evaluation.json"


def main():
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    print("Loading TON_IoT dataset...")
    df = ds.load_toniot()
    print(f"Rows: {len(df)}")

    X, y, label_encoder = ds.preprocess(df)
    print(f"Features: {X.shape[1]}, Classes: {len(label_encoder.classes_)}")

    X_train, X_val, X_test, y_train, y_val, y_test = ds.split_data(X, y)
    print(f"Train: {len(X_train)}, Val: {len(X_val)}, Test: {len(X_test)}")

    sample_weight = ds.compute_sample_weight(y_train)

    model = XGBClassifier(
        objective="multi:softprob",
        num_class=len(label_encoder.classes_),
        n_estimators=200,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method="hist",
        eval_metric="mlogloss",
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train, sample_weight=sample_weight, eval_set=[(X_val, y_val)], verbose=False)

    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)

    precision_macro = precision_score(y_test, y_pred, average="macro", zero_division=0)
    recall_macro = recall_score(y_test, y_pred, average="macro", zero_division=0)
    f1_macro = f1_score(y_test, y_pred, average="macro", zero_division=0)
    f1_weighted = f1_score(y_test, y_pred, average="weighted", zero_division=0)

    try:
        roc_auc_macro = roc_auc_score(y_test, y_proba, multi_class="ovr", average="macro")
    except ValueError:
        roc_auc_macro = float("nan")

    pr_auc_macro = average_precision_score(y_test, y_proba, average="macro")
    cm = confusion_matrix(y_test, y_pred).tolist()
    report = classification_report(
        y_test, y_pred, target_names=label_encoder.classes_.tolist(),
        zero_division=0, output_dict=True,
    )

    evaluation = {
        "model_name": "intrusion-detection",
        "model_type": "xgboost",
        "version": "1.0.0",
        "dataset": "TON_IoT train_test_network.csv",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "n_samples": int(len(df)),
        "n_features": int(X.shape[1]),
        "classes": label_encoder.classes_.tolist(),
        "split": {"train": 0.70, "validation": 0.15, "test": 0.15},
        "imbalance_handling": "inverse-frequency sample_weight",
        "data_leakage_prevention": "src_ip and dst_ip dropped",
        "metrics": {
            "precision_macro": round(float(precision_macro), 4),
            "recall_macro": round(float(recall_macro), 4),
            "f1_macro": round(float(f1_macro), 4),
            "f1_weighted": round(float(f1_weighted), 4),
            "roc_auc_macro_ovr": round(float(roc_auc_macro), 4) if roc_auc_macro == roc_auc_macro else None,
            "pr_auc_macro": round(float(pr_auc_macro), 4),
        },
        "confusion_matrix": cm,
        "classification_report": report,
    }

    joblib.dump(model, MODEL_PATH)
    joblib.dump(label_encoder, ENCODER_PATH)
    with open(EVAL_PATH, "w", encoding="utf-8") as f:
        json.dump(evaluation, f, indent=2)

    print("\n=== Evaluation (test set) ===")
    print(json.dumps(evaluation["metrics"], indent=2))
    print(f"\nSaved model -> {MODEL_PATH}")
    print(f"Saved evaluation -> {EVAL_PATH}")


if __name__ == "__main__":
    main()
