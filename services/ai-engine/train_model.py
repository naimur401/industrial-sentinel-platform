from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GroupShuffleSplit

FEATURE_UNITS = {
    'temperature': '°C',
    'vibration': 'mm/s',
    'pressure': 'PSI',
}
FEATURES = list(FEATURE_UNITS)
AI_ENGINE_DIR = Path(__file__).resolve().parent
DATA_PATH = AI_ENGINE_DIR / 'data' / 'simulated_sensor_data.csv'
MODEL_DIR = AI_ENGINE_DIR / 'models'

print('Loading dataset...')
df = pd.read_csv(DATA_PATH)
missing_columns = set(FEATURES + ['RUL', 'engine_id']) - set(df.columns)
if missing_columns:
    raise ValueError(f'Dataset is missing required columns: {sorted(missing_columns)}')

X = df[FEATURES]
y = df['RUL']
splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
train_indices, test_indices = next(splitter.split(X, y, groups=df['engine_id']))
X_train, X_test = X.iloc[train_indices], X.iloc[test_indices]
y_train, y_test = y.iloc[train_indices], y.iloc[test_indices]

train_engines = set(df.iloc[train_indices]['engine_id'])
test_engines = set(df.iloc[test_indices]['engine_id'])
if train_engines & test_engines:
    raise RuntimeError('Engine leakage detected between training and test sets')

print(f'Training samples: {len(X_train)} across {len(train_engines)} engines')
print(f'Testing samples: {len(X_test)} across {len(test_engines)} engines')

model = xgb.XGBRegressor(
    n_estimators=100,
    learning_rate=0.1,
    max_depth=5,
    random_state=42,
)
model.fit(X_train, y_train)

y_pred = model.predict(X_test)
mae = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
r2 = r2_score(y_test, y_pred)

MODEL_DIR.mkdir(parents=True, exist_ok=True)
joblib.dump(model, MODEL_DIR / 'rul_model.joblib')

with (MODEL_DIR / 'rul_model_evaluation.txt').open('w', encoding='utf-8') as report:
    report.write('RUL Prediction Model Evaluation\n')
    report.write('================================\n')
    report.write('Algorithm: XGBoost\n')
    report.write('Split: GroupShuffleSplit by engine_id (80/20)\n')
    report.write(f'Training engines: {len(train_engines)}\n')
    report.write(f'Testing engines: {len(test_engines)}\n')
    report.write(f'Training samples: {len(X_train)}\n')
    report.write(f'Testing samples: {len(X_test)}\n')
    report.write('Features and units:\n')
    for feature, unit in FEATURE_UNITS.items():
        report.write(f'  {feature}: {unit}\n')
    report.write(f'\nMAE:  {mae:.2f}\n')
    report.write(f'RMSE: {rmse:.2f}\n')
    report.write(f'R2:   {r2:.4f}\n')

print(f'Model saved to models/rul_model.joblib')
print(f'MAE: {mae:.2f}; RMSE: {rmse:.2f}; R2: {r2:.4f}')
