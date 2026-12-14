"""Isolation Forest anomaly detection for single-sensor readings.

All training and evaluation data is SYNTHETIC. The reported metrics describe
behaviour on simulated data, not on real industrial equipment.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Sequence

import joblib
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)

MODELS_DIR = Path(__file__).resolve().parent / 'models'
MODEL_PATH = MODELS_DIR / 'anomaly_iforest.joblib'
EVAL_PATH = MODELS_DIR / 'anomaly_evaluation.json'
MODEL_VERSION = '1.0.0'

MIN_HISTORY = 5      # below this, z-score and delta fall back to 0
HISTORY_LEN = 12     # window length used when simulating training data
FEATURE_NAMES = ['value_to_threshold', 'zscore_vs_history', 'delta_from_last']


def build_features(value: float, threshold: float, history: Sequence[float]) -> np.ndarray:
    """Scale-free features, so one model works for any sensor type or unit."""
    ratio = value / threshold
    if len(history) >= MIN_HISTORY:
        h = np.asarray(history, dtype=float)
        std = max(float(h.std()), 0.02 * threshold)  # floor avoids huge z on flat signals
        z = float(np.clip((value - float(h.mean())) / std, -10.0, 10.0))
        delta = float(np.clip((value - float(h[-1])) / threshold, -3.0, 3.0))
    else:
        z, delta = 0.0, 0.0
    return np.array([ratio, z, delta], dtype=float)


def _simulate(rng: np.random.Generator, n: int, anomaly_fraction: float):
    """Synthetic readings as a fraction of the sensor threshold.

    Normal: slow baseline in 45-85% of threshold with small noise.
    Anomalies: spikes, drops/stalls and subtle level shifts.
    """
    n_anom = int(round(n * anomaly_fraction))
    labels = np.zeros(n, dtype=int)
    labels[:n_anom] = 1
    rng.shuffle(labels)

    X = np.empty((n, len(FEATURE_NAMES)))
    for i in range(n):
        base = rng.uniform(0.45, 0.85)
        history = base + rng.normal(0.0, 0.04, HISTORY_LEN)
        value = base + rng.normal(0.0, 0.04)
        if labels[i]:
            kind = int(rng.integers(0, 3))
            if kind == 0:      # spike
                value = base + rng.uniform(0.40, 0.90)
            elif kind == 1:    # drop / stall
                value = max(base - rng.uniform(0.30, 0.45), 0.0)
            else:              # subtle level shift
                value = base + rng.uniform(0.15, 0.30)
        X[i] = build_features(float(value), 1.0, history)
    return X, labels


def _best_cutoff(raw: np.ndarray, y: np.ndarray) -> float:
    candidates = np.unique(np.quantile(raw, np.linspace(0.5, 0.999, 300)))
    best, best_f1 = float(candidates[0]), -1.0
    for c in candidates:
        f1 = f1_score(y, (raw >= c).astype(int), zero_division=0)
        if f1 > best_f1:
            best, best_f1 = float(c), float(f1)
    return best


def _metrics(y_true, y_pred) -> dict:
    return {
        'precision': round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        'recall': round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        'f1': round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
    }


def train(n_train: int = 20000, n_eval: int = 5000, anomaly_fraction: float = 0.1, seed: int = 42):
    """Train on normal data only. Cutoff is tuned on validation; test is used once."""
    X_train, _ = _simulate(np.random.default_rng(seed), n_train, 0.0)
    model = IsolationForest(n_estimators=200, contamination='auto', random_state=seed).fit(X_train)

    X_val, y_val = _simulate(np.random.default_rng(seed + 1), n_eval, anomaly_fraction)
    raw_val = -model.score_samples(X_val)
    cutoff = _best_cutoff(raw_val, y_val)
    base = float(np.median(raw_val[y_val == 0]))
    top = max(float(np.percentile(raw_val[y_val == 1], 90)), base + 1e-6)

    X_test, y_test = _simulate(np.random.default_rng(seed + 2), n_eval, anomaly_fraction)
    raw_test = -model.score_samples(X_test)
    pred = (raw_test >= cutoff).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_test, pred, labels=[0, 1]).ravel()

    baseline_pred = (X_test[:, 0] > 1.0).astype(int)  # classic static alarm: value above threshold

    report = {
        'model': 'IsolationForest',
        'version': MODEL_VERSION,
        'trained_at': datetime.now(timezone.utc).isoformat(),
        'data': 'synthetic (simulated sensor readings, not real equipment data)',
        'features': FEATURE_NAMES,
        'sizes': {'train_normal_only': n_train, 'validation': n_eval, 'test': n_eval},
        'anomaly_fraction_in_eval_sets': anomaly_fraction,
        'cutoff': round(cutoff, 6),
        'test': {
            **_metrics(y_test, pred),
            'roc_auc': round(float(roc_auc_score(y_test, raw_test)), 4),
            'pr_auc': round(float(average_precision_score(y_test, raw_test)), 4),
            'false_positive_rate': round(float(fp / max(fp + tn, 1)), 4),
            'confusion_matrix': {'tn': int(tn), 'fp': int(fp), 'fn': int(fn), 'tp': int(tp)},
        },
        'baseline_static_threshold_alarm': _metrics(y_test, baseline_pred),
        'limitations': [
            'Trained and evaluated on simulated data generated by this repo.',
            'Real sensor behaviour (seasonality, multi-sensor coupling) is not modelled.',
            'Anomaly types in the test set are the same families used to tune the cutoff.',
            'Metrics must not be read as accuracy on real industrial equipment.',
        ],
    }
    bundle = {
        'model': model,
        'cutoff': cutoff,
        'base': base,
        'top': top,
        'version': MODEL_VERSION,
        'features': FEATURE_NAMES,
    }
    return bundle, report


def save(bundle: dict, report: dict) -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, MODEL_PATH)
    EVAL_PATH.write_text(json.dumps(report, indent=2), encoding='utf-8')


def load_detector():
    return joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None


def severity_for(norm_score: float) -> str:
    if norm_score > 0.85:
        return 'CRITICAL'
    if norm_score > 0.65:
        return 'HIGH'
    if norm_score > 0.40:
        return 'MEDIUM'
    return 'LOW'


def score(bundle: dict, value: float, threshold: float, history: Sequence[float]) -> dict:
    feats = build_features(value, threshold, history)
    raw = float(-bundle['model'].score_samples(feats.reshape(1, -1))[0])
    span = max(bundle['top'] - bundle['base'], 1e-6)
    norm = float(np.clip((raw - bundle['base']) / span, 0.0, 1.0))
    return {
        'raw_score': raw,
        'score': norm,
        'is_anomaly': raw >= bundle['cutoff'],
        'ratio': float(feats[0]),
        'zscore': float(feats[1]),
        'used_history': len(history) >= MIN_HISTORY,
    }