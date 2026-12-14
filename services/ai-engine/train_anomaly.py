"""Train the Isolation Forest and write the model and evaluation report to models/."""
import json

from anomaly import EVAL_PATH, MODEL_PATH, save, train

if __name__ == '__main__':
    bundle, report = train()
    save(bundle, report)
    print('Saved', MODEL_PATH.name, 'and', EVAL_PATH.name)
    print(json.dumps({'test': report['test'], 'baseline_static_threshold_alarm': report['baseline_static_threshold_alarm']}, indent=2))