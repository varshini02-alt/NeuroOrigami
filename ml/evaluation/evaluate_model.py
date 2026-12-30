"""
Standalone evaluation of a trained MobileNetV2 fold classifier against a held-out
test set. Produces real accuracy/precision/recall/F1/confusion-matrix numbers and a
saved plot -- never placeholder metrics.

Usage:
    python evaluate_model.py --model ../saved_models/mobilenet_fold_classifier.h5 \
        --labels ../saved_models/class_labels.json \
        --test_dir ../dataset/dataset_flat_test

Note: train_mobilenet.py already writes validation-set metrics automatically after
training. Use this script when you have a SEPARATE held-out test set you want to
evaluate the final model against (recommended for an honest final accuracy figure).
"""
import argparse
import json
import os
import time
import numpy as np
import matplotlib.pyplot as plt
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from sklearn.metrics import classification_report, confusion_matrix, ConfusionMatrixDisplay

IMG_SIZE = (224, 224)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--labels", required=True)
    parser.add_argument("--test_dir", required=True)
    parser.add_argument("--output_dir", default="results")
    args = parser.parse_args()

    if not os.path.exists(args.model):
        raise SystemExit(f"Model file not found: {args.model}. Train a model first.")
    if not os.path.isdir(args.test_dir) or not os.listdir(args.test_dir):
        raise SystemExit(f"Test dataset not found or empty at {args.test_dir}.")

    os.makedirs(args.output_dir, exist_ok=True)

    with open(args.labels) as f:
        labels = json.load(f)

    model = load_model(args.model)

    datagen = ImageDataGenerator(preprocessing_function=preprocess_input)
    test_gen = datagen.flow_from_directory(
        args.test_dir, target_size=IMG_SIZE, batch_size=32,
        class_mode="categorical", shuffle=False,
    )

    start = time.time()
    y_pred_probs = model.predict(test_gen)
    elapsed = time.time() - start
    avg_latency_ms = (elapsed / test_gen.samples) * 1000 if test_gen.samples else None

    y_true = test_gen.classes
    y_pred = np.argmax(y_pred_probs, axis=1)

    report = classification_report(y_true, y_pred, target_names=labels, output_dict=True)
    cm = confusion_matrix(y_true, y_pred)

    fig, ax = plt.subplots(figsize=(max(6, len(labels) * 0.6), max(6, len(labels) * 0.6)))
    ConfusionMatrixDisplay(cm, display_labels=labels).plot(ax=ax, xticks_rotation=90)
    fig.tight_layout()
    fig.savefig(os.path.join(args.output_dir, "confusion_matrix.png"))

    results = {
        "classification_report": report,
        "confusion_matrix": cm.tolist(),
        "labels": labels,
        "num_test_images": test_gen.samples,
        "avg_inference_latency_ms": round(avg_latency_ms, 2) if avg_latency_ms else None,
    }
    with open(os.path.join(args.output_dir, "latest_metrics.json"), "w") as f:
        json.dump(results, f, indent=2)

    print(f"Overall accuracy: {report['accuracy']:.4f}")
    print(f"Avg inference latency: {avg_latency_ms:.2f} ms/image" if avg_latency_ms else "")
    print(f"Full results saved to {args.output_dir}/latest_metrics.json")
    print(f"Confusion matrix plot saved to {args.output_dir}/confusion_matrix.png")


if __name__ == "__main__":
    main()
