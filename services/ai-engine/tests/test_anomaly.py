import numpy as np
import pytest

from anomaly import build_features, score, severity_for, train


@pytest.fixture(scope='module')
def trained():
    return train(n_train=4000, n_eval=1500, seed=7)


def normal_history(thr=100.0, base=0.65):
    noise = (0.01, -0.02, 0.0, 0.015, -0.01, 0.02, -0.015, 0.005, 0.0, -0.005, 0.01, -0.01)
    return [thr * (base + d) for d in noise]


def test_features_do_not_depend_on_units():
    a = build_features(70.0, 100.0, normal_history(100.0))
    b = build_features(0.7, 1.0, normal_history(1.0))
    assert np.allclose(a, b)


def test_normal_reading_is_not_flagged(trained):
    bundle, _ = trained
    assert score(bundle, 65.0, 100.0, normal_history())['is_anomaly'] is False


def test_spike_is_flagged(trained):
    bundle, _ = trained
    assert score(bundle, 130.0, 100.0, normal_history())['is_anomaly'] is True


def test_sudden_drop_is_flagged(trained):
    bundle, _ = trained
    assert score(bundle, 10.0, 100.0, normal_history())['is_anomaly'] is True


def test_score_is_between_zero_and_one(trained):
    bundle, _ = trained
    for v in (5.0, 65.0, 130.0, 400.0):
        assert 0.0 <= score(bundle, v, 100.0, normal_history())['score'] <= 1.0


def test_evaluation_beats_static_threshold_alarm(trained):
    _, report = trained
    test = report['test']
    baseline = report['baseline_static_threshold_alarm']
    assert test['roc_auc'] > 0.9
    assert test['recall'] > baseline['recall']
    assert test['precision'] > 0.5


def test_severity_bands():
    assert severity_for(0.9) == 'CRITICAL'
    assert severity_for(0.7) == 'HIGH'
    assert severity_for(0.5) == 'MEDIUM'
    assert severity_for(0.1) == 'LOW'