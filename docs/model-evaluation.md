# AI Model Evaluation Report

## 1. Predictive Maintenance (RUL)
- **Algorithm:** XGBoost Regressor
- **Dataset:** NASA C-MAPSS FD001 (real dataset, 20,631 rows, 100 engines)
- **Features:** temperature, vibration, pressure (3 sensors)
- **Split:** GroupShuffleSplit by engine_id (80/20) — 80 train engines, 20 test engines
- **Metrics (test set):**
  - MAE: 32.06 cycles
  - RMSE: 42.25 cycles
  - R²: 0.5858
- **Model file:** `services/ai-engine/models/rul_model.joblib`
- **Evaluation:** `services/ai-engine/models/rul_model_evaluation.txt`
- **Limitation:** Only 3 sensors used (API constraint). Full 21-sensor C-MAPSS can improve R².

## 2. Anomaly Detection
- **Algorithm:** Isolation Forest (scikit-learn)
- **Dataset:** Synthetic sensor streams
- **Model file:** `services/ai-engine/models/anomaly_iforest.joblib`
- **Evaluation:** `services/ai-engine/models/anomaly_evaluation.json`

## 3. Intrusion Detection
- **Algorithm:** XGBoost (multi-class, 10 classes)
- **Dataset:** TON_IoT Network (211,043 rows)
- **Split:** 70/15/15 (stratified)
- **Data leakage prevention:** src_ip, dst_ip dropped
- **Class imbalance handling:** inverse-frequency sample_weight
- **Metrics (test set):**
  - Precision (macro): 0.9526
  - Recall (macro): 0.9854
  - F1 (macro): 0.9649
  - F1 (weighted): 0.9897
  - ROC-AUC (macro, OvR): 0.9998
  - PR-AUC (macro): 0.9833
- **Model file:** `services/ai-engine/intrusion-detection/models/intrusion_model.joblib`
- **Evaluation:** `services/ai-engine/intrusion-detection/models/intrusion_evaluation.json`

## Dataset Limitations
- TON_IoT is a simulated network dataset. High metrics demonstrate methodology, not real refinery-specific accuracy.
- NASA C-MAPSS is aircraft engine degradation data, not oil-and-gas pump failure data.

## Conclusion
All 3 models trained, evaluated, and integrated. End-to-end intrusion detection verified.