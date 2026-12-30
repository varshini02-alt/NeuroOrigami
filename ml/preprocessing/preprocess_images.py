"""
Converts the origami/step/correct-incorrect folder tree in dataset_raw/ into a flat
per-class folder layout that Keras' ImageDataGenerator expects for training, e.g.:

    dataset_raw/tulip/step_1/correct/*.jpg     -> dataset_flat/tulip_step_1/*.jpg
    dataset_raw/tulip/step_1/incorrect/*.jpg   -> dataset_flat/tulip_step_1_incorrect/*.jpg

Also resizes and re-encodes images to catch corrupt files early, before training starts.

Usage:
    python preprocess_images.py --input ../dataset/dataset_raw --output ../dataset/dataset_flat
"""
import argparse
import os
import shutil
import cv2

TARGET_SIZE = (224, 224)


def process(input_root: str, output_root: str):
    if os.path.exists(output_root):
        shutil.rmtree(output_root)
    os.makedirs(output_root)

    total_images = 0
    skipped = 0

    for origami in sorted(os.listdir(input_root)):
        origami_path = os.path.join(input_root, origami)
        if not os.path.isdir(origami_path):
            continue

        for step_folder in sorted(os.listdir(origami_path)):
            step_path = os.path.join(origami_path, step_folder)
            if not os.path.isdir(step_path):
                continue

            for label in ["correct", "incorrect"]:
                label_path = os.path.join(step_path, label)
                if not os.path.isdir(label_path):
                    continue

                class_name = f"{origami}_{step_folder}" if label == "correct" else f"{origami}_{step_folder}_incorrect"
                class_output_dir = os.path.join(output_root, class_name)
                os.makedirs(class_output_dir, exist_ok=True)

                for filename in os.listdir(label_path):
                    src = os.path.join(label_path, filename)
                    img = cv2.imread(src)
                    if img is None:
                        skipped += 1
                        continue
                    resized = cv2.resize(img, TARGET_SIZE)
                    dst = os.path.join(class_output_dir, filename)
                    cv2.imwrite(dst, resized)
                    total_images += 1

    print(f"Processed {total_images} images into {output_root}")
    if skipped:
        print(f"Skipped {skipped} unreadable/corrupt files.")
    if total_images == 0:
        print("WARNING: no images were found. Populate ml/dataset/dataset_raw/ first (see its README).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="../dataset/dataset_raw")
    parser.add_argument("--output", default="../dataset/dataset_flat")
    args = parser.parse_args()
    process(args.input, args.output)
