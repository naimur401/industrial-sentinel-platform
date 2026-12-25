"""
SRS Section 8 - Intrusion Detection inference.
- Inference API, latency logging, threat class/probability
- Threat severity classification (SRS Section 5.5 / 9)
"""
import time
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import numpy as np
import pandas as pd

MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODEL_DIR / "intrusion_model.joblib"
ENCODER_PATH = MODEL_DIR / "intrusion_label_encoder.joblib"

HIGH_SEVERITY_CLASSES = {"backdoor", "ransomware", "mitm", "injection", "password"}
MEDIUM_SEVERITY_CLASSES = {"ddos", "dos", "xss"}
LOW_SEVERITY_CLASSES = {"scanning"}

_model = None
_encoder = None


def load_model() -> Optional[Dict]:
    global _model, _encoder
    if not MODEL_PATH.exists() or not ENCODER_PATH.exists():
        return None
    _model = joblib.load(MODEL_PATH)
    _encoder = joblib.load(ENCODER_PATH)
    return {"model": _model, "encoder": _encoder}


def is_loaded() -> bool:
    return _model is not None and _encoder is not None


def _severity_for(class_name: str, probability: float) -> str:
    if class_name == "normal":
        return "none"
    if class_name in HIGH_SEVERITY_CLASSES:
        return "high" if probability >= 0.5 else "medium"
    if class_name in MEDIUM_SEVERITY_CLASSES:
        return "medium" if probability >= 0.5 else "low"
    if class_name in LOW_SEVERITY_CLASSES:
        return "low"
    return "low"


def predict(features: Dict[str, float]) -> Dict:
    if not is_loaded():
        raise RuntimeError("Intrusion model is not loaded")
    start = time.perf_counter()

    row = pd.DataFrame([features])
    row = row.replace("-", np.nan)
    categorical_cols = row.select_dtypes(include=["object"]).columns.tolist()
    row = pd.get_dummies(row, columns=categorical_cols, dummy_na=False)
    row = row.apply(pd.to_numeric, errors="coerce").fillna(0.0)
    row = row.replace([np.inf, -np.inf], 0.0)

    expected = getattr(_model, "feature_names_in_", None)
    if expected is not None:
        row = row.reindex(columns=list(expected), fill_value=0.0)

    proba = _model.predict_proba(row)[0]
    idx = int(np.argmax(proba))
    class_name = str(_encoder.inverse_transform([idx])[0])
    confidence = float(proba[idx])
    latency_ms = (time.perf_counter() - start) * 1000.0

    return {
        "threat_class": class_name,
        "probability": round(confidence, 4),
        "severity": _severity_for(class_name, confidence),
        "is_threat": class_name != "normal",
        "inference_latency_ms": round(latency_ms, 3),
    }
