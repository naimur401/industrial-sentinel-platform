from pathlib import Path

import numpy as np
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent / 'data'
DATA_DIR.mkdir(parents=True, exist_ok=True)

n_engines = 20
max_cycles = 200
rng = np.random.default_rng(42)

rows = []
for engine_id in range(1, n_engines + 1):
    base_temp = rng.uniform(62, 72)
    base_vibration = rng.uniform(1.5, 3.5)
    base_pressure = rng.uniform(145, 165)

    for cycle in range(1, max_cycles + 1):
        rul = max_cycles - cycle
        degradation = (cycle / max_cycles) ** 2

        temperature = base_temp + degradation * 25 + rng.normal(0, 3)
        vibration = max(base_vibration + degradation * 9 + rng.normal(0, 0.8), 0)
        pressure = base_pressure - degradation * 35 + rng.normal(0, 4)

        rows.append(
            {
                'engine_id': engine_id,
                'cycle': cycle,
                'temperature': round(temperature, 2),
                'vibration': round(vibration, 3),
                'pressure': round(pressure, 2),
                'RUL': rul,
            }
        )

df = pd.DataFrame(rows)
df.to_csv(DATA_DIR / 'simulated_sensor_data.csv', index=False)
print(f'Generated {len(df)} rows of synthetic sensor data in Celsius, mm/s, and PSI.')
