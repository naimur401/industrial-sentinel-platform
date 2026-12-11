from pathlib import Path

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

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


class SensorRULData(BaseModel):
    temperature: float = Field(description='Temperature in degrees Celsius')
    vibration: float = Field(description='Vibration in millimeters per second')
    pressure: float = Field(description='Pressure in PSI')


@app.get('/')
def read_root():
    return {'status': 'AI Service is running', 'model_loaded': rul_model is not None}


@app.get('/health')
def health_check():
    loaded = rul_model is not None
    return {'status': 'healthy' if loaded else 'degraded', 'models_loaded': int(loaded)}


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


@app.post('/detect/anomaly')
def detect_anomaly(data: SensorData):
    is_anomaly = data.value > data.threshold * 1.2 or data.value < data.threshold * 0.8
    deviation = round(((data.value - data.threshold) / data.threshold) * 100, 2)
    anomaly_score = min(abs(deviation) / 100, 1.0)

    severity = 'LOW'
    if anomaly_score > 0.8:
        severity = 'CRITICAL'
    elif anomaly_score > 0.5:
        severity = 'HIGH'
    elif anomaly_score > 0.2:
        severity = 'MEDIUM'

    return {
        'sensor_id': data.sensor_id,
        'is_anomaly': is_anomaly,
        'anomaly_score': round(anomaly_score, 2),
        'deviation_percentage': deviation,
        'severity': severity,
        'explanation': f'Value deviated by {deviation}% from expected threshold.'
        if is_anomaly
        else 'Normal behavior detected.',
    }
