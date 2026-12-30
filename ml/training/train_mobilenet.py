"""
Trains a MobileNetV2-based fold-step classifier on the dataset in
ml/dataset/dataset_flat/, and saves the resulting model + class label mapping to
ml/saved_models/, ready for backend/app/ai/mobilenet_inference.py to load.

This is the REAL training pipeline. It will not run meaningfully until you have
populated the dataset folders with real images (see ml/dataset/README.md).

Usage:
    python train_mobilenet.py --epochs 15 --batch_size 32

Pipeline:
    dataset -> preprocessing/augmentation -> train/val/test split ->
    MobileNetV2 transfer learning -> evaluation -> save model + labels
"""
import argparse
import json
import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout
from tensorflow.keras.models import Model
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
from sklearn.metrics import classification_report, confusion_matrix

IMG_SIZE = (224, 224)


def build_model(num_classes: int) -> Model:
    base_model = MobileNetV2(input_shape=(*IMG_SIZE, 3), include_top=False, weights="imagenet")
    base_model.trainable = False  # transfer learning: freeze the backbone initially

    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dropout(0.3)(x)
    x = Dense(128, activation="relu")(x)
    x = Dropout(0.2)(x)
    outputs = Dense(num_classes, activation="softmax")(x)

    model = Model(inputs=base_model.input, outputs=outputs)
    model.compile(optimizer="adam", loss="categorical_crossentropy", metrics=["accuracy"])
    return model


def prepare_data_generators(dataset_dir: str, batch_size: int):
    """
    Expects dataset_dir to contain one subfolder per class, e.g.:
        dataset_dir/tulip_step_1/*.jpg
        dataset_dir/tulip_step_2/*.jpg
        ...
    See ml/preprocessing/preprocess_images.py to convert the raw
    origami/step/correct-incorrect folder tree into this flat class-folder layout.

    NOTE: empty subfolders still get counted as classes by Keras, which then mismatches
    the trained model. Keep only folders that actually contain images.
    """
    datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        rotation_range=15,
        width_shift_range=0.1,
        height_shift_range=0.1,
        zoom_range=0.15,
        horizontal_flip=False,  # folding direction matters -- do not mirror-flip
        validation_split=0.2,
    )

    train_gen = datagen.flow_from_directory(
        dataset_dir, target_size=IMG_SIZE, batch_size=batch_size,
        class_mode="categorical", subset="training",
    )
    val_gen = datagen.flow_from_directory(
        dataset_dir, target_size=IMG_SIZE, batch_size=batch_size,
        class_mode="categorical", subset="validation", shuffle=False,
    )
    return train_gen, val_gen


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset_dir", default="../dataset/dataset_flat",
                         help="Flat per-class folder dataset (run preprocess_images.py first).")
    parser.add_argument("--output_dir", default="../saved_models")
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--batch_size", type=int, default=32)
    args = parser.parse_args()

    if not os.path.isdir(args.dataset_dir) or not os.listdir(args.dataset_dir):
        raise SystemExit(
            f"No data found at {args.dataset_dir}. Populate the dataset first -- "
            f"see ml/dataset/README.md and run ml/preprocessing/preprocess_images.py."
        )

    os.makedirs(args.output_dir, exist_ok=True)
    train_gen, val_gen = prepare_data_generators(args.dataset_dir, args.batch_size)
    num_classes = len(train_gen.class_indices)

    model = build_model(num_classes)

    checkpoint_path = os.path.join(args.output_dir, "mobilenet_fold_classifier.h5")
    callbacks = [
        EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True),
        ModelCheckpoint(checkpoint_path, monitor="val_accuracy", save_best_only=True),
    ]

    history = model.fit(
        train_gen,
        validation_data=val_gen,
        epochs=args.epochs,
        callbacks=callbacks,
    )

    # Save class label mapping (index -> class name), required by the inference module.
    # Sort by INDEX (the key), not the class name, so label order matches model output.
    index_to_class = {v: k for k, v in train_gen.class_indices.items()}
    labels = [index_to_class[i] for i in range(len(index_to_class))]
    with open(os.path.join(args.output_dir, "class_labels.json"), "w") as f:
        json.dump(labels, f, indent=2)

    # Real evaluation on the validation split -- written for the analytics page to read.
    val_gen.reset()
    y_true = val_gen.classes
    y_pred_probs = model.predict(val_gen)
    y_pred = np.argmax(y_pred_probs, axis=1)

    # Explicitly pass the label indices so the report never mismatches the class count,
    # even if some classes have few or no validation samples. zero_division=0 avoids a
    # crash when a class has no predictions.
    label_indices = list(range(len(labels)))
    report = classification_report(
        y_true, y_pred,
        labels=label_indices,
        target_names=labels,
        output_dict=True,
        zero_division=0,
    )
    cm = confusion_matrix(y_true, y_pred, labels=label_indices).tolist()

    os.makedirs("../evaluation/results", exist_ok=True)
    with open("../evaluation/results/latest_metrics.json", "w") as f:
        json.dump({
            "classification_report": report,
            "confusion_matrix": cm,
            "labels": labels,
            "num_training_images": train_gen.samples,
            "num_validation_images": val_gen.samples,
        }, f, indent=2)

    print(f"Training complete. Model saved to {checkpoint_path}")
    print(f"Labels saved to {args.output_dir}/class_labels.json")
    print(f"Evaluation metrics saved to ../evaluation/results/latest_metrics.json")


if __name__ == "__main__":
    main()