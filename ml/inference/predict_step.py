"""
Small CLI utility to sanity-check the trained model against a single image, without
needing to run the full backend. Useful during development.

Usage:
    python predict_step.py --image path/to/test.jpg \
        --model ../saved_models/mobilenet_fold_classifier.h5 \
        --labels ../saved_models/class_labels.json
"""
import argparse
import json
import cv2
import numpy as np
from tensorflow.keras.models import load_model

IMG_SIZE = (224, 224)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--labels", required=True)
    args = parser.parse_args()

    model = load_model(args.model)
    with open(args.labels) as f:
        labels = json.load(f)

    img = cv2.imread(args.image)
    if img is None:
        raise SystemExit(f"Could not read image: {args.image}")

    img = cv2.resize(img, IMG_SIZE)
    img = img[:, :, ::-1].astype("float32") / 255.0
    img = np.expand_dims(img, axis=0)

    preds = model.predict(img)[0]
    top_idx = int(np.argmax(preds))

    print(f"Predicted class: {labels[top_idx]}")
    print(f"Confidence: {preds[top_idx]:.4f}")
    print("\nTop 3:")
    top3 = np.argsort(preds)[::-1][:3]
    for idx in top3:
        print(f"  {labels[idx]}: {preds[idx]:.4f}")


if __name__ == "__main__":
    main()
