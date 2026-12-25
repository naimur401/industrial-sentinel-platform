"""
SRS Section 8 - Intrusion Detection dataset handling.
- Dataset: TON_IoT (train_test_network.csv)
- Train/validation/test split (stratified 70/15/15)
- Data leakage prevention (IP addresses dropped)
- Class imbalance handling (inverse-frequency sample_weight)
"""
from pathlib import Path
from typing import Tuple

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder

DATASET_PATH = Path(__file__).resolve().parent / "train_test_network.csv"
LEAKAGE_COLUMNS = ["src_ip", "dst_ip"]
TARGET_COLUMN = "type"
DROP_COLUMNS = ["label"]

# XGBoost rejects feature names containing [, ], <
_INVALID_CHARS = str.maketrans({"[": "_", "]": "_", "<": "_", ">": "_", ",": "_"})


def _sanitize_columns(columns):
    """Make feature names XGBoost-safe."""
    return [str(c).translate(_INVALID_CHARS) for c in columns]


def load_toniot(csv_path: Path = DATASET_PATH) -> pd.DataFrame:
    if not csv_path.exists():
        raise FileNotFoundError(f"TON_IoT dataset not found at {csv_path}")
    return pd.read_csv(csv_path)


def preprocess(df: pd.DataFrame) -> Tuple[pd.DataFrame, np.ndarray, LabelEncoder]:
    df = df.copy()
    df = df.drop(columns=[c for c in LEAKAGE_COLUMNS if c in df.columns])
    y_raw = df[TARGET_COLUMN].astype(str)
    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(y_raw)
    df = df.drop(columns=[TARGET_COLUMN] + [c for c in DROP_COLUMNS if c in df.columns])
    df = df.replace("-", np.nan)
    categorical_cols = df.select_dtypes(include=["object"]).columns.tolist()
    df = pd.get_dummies(df, columns=categorical_cols, dummy_na=False)
    df = df.apply(pd.to_numeric, errors="coerce").fillna(0.0)
    df = df.replace([np.inf, -np.inf], 0.0)

    # SRS Section 8: XGBoost-safe feature names
    df.columns = _sanitize_columns(df.columns)
    return df, y, label_encoder


def split_data(X, y, random_state=42):
    X_train, X_temp, y_train, y_temp = train_test_split(
        X, y, test_size=0.30, stratify=y, random_state=random_state
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, stratify=y_temp, random_state=random_state
    )
    return X_train, X_val, X_test, y_train, y_val, y_test


def compute_sample_weight(y_train: np.ndarray) -> np.ndarray:
    classes, counts = np.unique(y_train, return_counts=True)
    weight_per_class = {c: len(y_train) / (len(classes) * cnt) for c, cnt in zip(classes, counts)}
    return np.array([weight_per_class[c] for c in y_train], dtype=float)
