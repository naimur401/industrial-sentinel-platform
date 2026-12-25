from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / "intrusion-detection"))
from typing import List, Optional

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import anomaly
import intrusion

app = FastAPI(title='Industrial Sentinel AI Service')

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = Path(__file__).resolve().parent / 'models' / 'rul_model.joblib'
rul_model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None
if rul_model is None:
    print("No trained RUL model found.")

anomaly_bundle = anomaly.load_detector()

intrusion_bundle = intrusion.load_model()
if intrusion_bundle is None:
    print("No trained intrusion model found.")
if anomaly_bundle is None:
    print("No trained anomaly model found, using the threshold-rule fallback.")


class AssetData(BaseModel):
    asset_id: str
    asset_type: str
    criticality: str
    temperature: float = Field(description='Temperature in degrees Celsius')
    vibration: float = Field(description='Vibration in millimeters per second')
    pressure: float = Field(description='Pressure in PSI')


class SensorData(BaseModel):
    sensor_id: str
    value: float
    threshold: float = Field(gt=0)
    history: List[float] = Field(
        default_factory=list,
        max_length=500,
        description='Recent readings, oldest first. Improves detection when 5 or more are given.',
    )


class NetworkEventData(BaseModel):
    src_port: int
    dst_port: int
    proto: str
    service: str = '-'
    duration: float = 0.0
    src_bytes: float = 0.0
    dst_bytes: float = 0.0
    conn_state: str = '-'
    missed_bytes: float = 0.0
    src_pkts: float = 0.0
    src_ip_bytes: float = 0.0
    dst_pkts: float = 0.0
    dst_ip_bytes: float = 0.0


class SensorRULData(BaseModel):
    temperature: float = Field(description='Temperature in degrees Celsius')
    vibration: float = Field(description='Vibration in millimeters per second')
    pressure: float = Field(description='Pressure in PSI')


@app.get('/')
def read_root():
    return {
        'status': 'AI Service is running',
        'model_loaded': rul_model is not None,
        'anomaly_model_loaded': anomaly_bundle is not None,
    }


@app.get('/health')
def health_check():
    loaded = int(rul_model is not None) + int(anomaly_bundle is not None) + int(intrusion.is_loaded())
    return {'status': 'healthy' if loaded == 3 else 'degraded', 'models_loaded': loaded}


def predict_rul(temperature: float, vibration: float, pressure: float) -> int:
    if rul_model is None:
        raise HTTPException(status_code=503, detail='RUL model is not available')

    features = np.array([[temperature, vibration, pressure]])
    return max(int(rul_model.predict(features)[0]), 0)


@app.post('/predict/rul')
def predict_rul_for_asset(data: AssetData):
    rul_days = predict_rul(data.temperature, data.vibration, data.pressure)
    return {
        'asset_id': data.asset_id,
        'remaining_useful_life_days': rul_days,
        'recommendation': 'Schedule maintenance soon' if rul_days < 30 else 'Asset is healthy',
        'model': 'XGBoost',
    }


@app.post('/predict/rul/from-sensors')
def predict_rul_from_sensors(data: SensorRULData):
    return {
        'remaining_useful_life_days': predict_rul(
            data.temperature,
            data.vibration,
            data.pressure,
        ),
        'model': 'XGBoost',
    }


@app.get('/models/anomaly/info')
def anomaly_model_info():
    if anomaly_bundle is None:
        raise HTTPException(status_code=503, detail='Anomaly model is not available')
    return {
        'model': 'IsolationForest',
        'version': anomaly_bundle['version'],
        'features': anomaly_bundle['features'],
        'cutoff': anomaly_bundle['cutoff'],
        'data': 'synthetic',
    }


@app.post('/detect/anomaly')
def detect_anomaly(data: SensorData):
    deviation = round(((data.value - data.threshold) / data.threshold) * 100, 2)

    if anomaly_bundle is None:
        # Fallback: the old fixed-band rule, used only when no trained model is present.
        is_anomaly = data.value > data.threshold * 1.2 or data.value < data.threshold * 0.8
        anomaly_score = min(abs(deviation) / 100, 1.0)
        severity = anomaly.severity_for(anomaly_score)
        explanation = (
            f'Value deviated by {deviation}% from expected threshold.'
            if is_anomaly
            else 'Normal behavior detected.'
        )
        model_name = 'threshold-rule (fallback)'
    else:
        result = anomaly.score(anomaly_bundle, data.value, data.threshold, data.history)
        is_anomaly = bool(result['is_anomaly'])
        anomaly_score = result['score']
        severity = anomaly.severity_for(anomaly_score)
        model_name = 'IsolationForest'
        if is_anomaly:
            context = (
                f", z-score {result['zscore']:.1f} vs recent history"
                if result['used_history']
                else ' (no history supplied)'
            )
            explanation = (
                f"Isolation Forest flagged this reading (score {anomaly_score:.2f}): "
                f"value is {result['ratio'] * 100:.0f}% of threshold{context}."
            )
        else:
            explanation = 'Normal behavior detected.'

    return {
        'sensor_id': data.sensor_id,
        'is_anomaly': is_anomaly,
        'anomaly_score': round(anomaly_score, 2),
        'deviation_percentage': deviation,
        'severity': severity,
        'explanation': explanation,
        'model': model_name,
    }
@app.post('/predict/intrusion')
def predict_intrusion(event: NetworkEventData):
    if not intrusion.is_loaded():
        raise HTTPException(status_code=503, detail='Intrusion model is not available')
    try:
        return intrusion.predict(event.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

