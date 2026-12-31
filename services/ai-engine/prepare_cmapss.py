import pandas as pd
from pathlib import Path

DATA_DIR = Path("E:/industrial-sentinel/services/ai-engine/data/cmapss")
OUT = Path("E:/industrial-sentinel/services/ai-engine/data/cmapss_rul.csv")

cols = ['engine_id','cycle','op1','op2','op3'] + [f's{i}' for i in range(1,22)]
df = pd.read_csv(DATA_DIR / 'train_FD001.txt', sep=r'\s+', header=None, names=cols)

# RUL = max cycle per engine - current cycle
max_cycle = df.groupby('engine_id')['cycle'].transform('max')
df['RUL'] = max_cycle - df['cycle']

# Representative sensor mapping
df['temperature'] = df['s2']   # LPC outlet temp
df['pressure'] = df['s7']       # HPC outlet pressure
df['vibration'] = df['s4']      # LPT outlet temp (proxy)

out = df[['engine_id','temperature','vibration','pressure','RUL']]
out.to_csv(OUT, index=False)
print(f"Processed C-MAPSS -> {OUT} ({len(out)} rows)")
