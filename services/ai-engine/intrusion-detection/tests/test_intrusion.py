"""SRS Section 8 / 15 - Intrusion Detection tests."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import intrusion  # noqa: E402


def _sample_features():
    return {
        "src_port": 4444, "dst_port": 49178, "proto": "tcp", "service": "-",
        "duration": 290.37, "src_bytes": 101568, "dst_bytes": 2592,
        "conn_state": "OTH", "missed_bytes": 0, "src_pkts": 108,
        "src_ip_bytes": 108064, "dst_pkts": 31, "dst_ip_bytes": 3832,
    }


def test_model_loads():
    if intrusion.load_model() is None:
        pytest.skip("Model not trained yet.")
    assert intrusion.is_loaded()


def test_predict_returns_threat_class_and_probability():
    if intrusion.load_model() is None:
        pytest.skip("Model not trained yet.")
    r = intrusion.predict(_sample_features())
    assert "threat_class" in r and "probability" in r
    assert 0.0 <= r["probability"] <= 1.0


def test_inference_latency_logged():
    if intrusion.load_model() is None:
        pytest.skip("Model not trained yet.")
    r = intrusion.predict(_sample_features())
    assert "inference_latency_ms" in r and r["inference_latency_ms"] >= 0.0


def test_inference_consistency():
    if intrusion.load_model() is None:
        pytest.skip("Model not trained yet.")
    r1 = intrusion.predict(_sample_features())
    r2 = intrusion.predict(_sample_features())
    assert r1["threat_class"] == r2["threat_class"]
    assert r1["probability"] == r2["probability"]
