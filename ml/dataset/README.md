# Dataset preparation for fold-step recognition

## Folder structure (already created for you)

```
ml/dataset/dataset_raw/
    tulip/
        step_1/correct/   step_1/incorrect/
        step_2/correct/   step_2/incorrect/
        ...
    boat/
        step_1/correct/ ...
    butterfly/
        step_1/correct/ ...
    frog/
        step_1/correct/ ...
```

This structure is currently empty. **You must add real images before training will
produce a meaningful model.** No synthetic/placeholder images are included here --
per the project's own requirement, we do not fake data.

## Recommended collection method: record video, then extract frames

1. Record a short video (phone or webcam) of someone performing each origami step,
   from roughly the angle/distance your app's webcam will use.
2. Vary: lighting, hand size, paper color, camera distance, and the person folding,
   across multiple recordings, so the model generalizes.
3. Run `ml/preprocessing/extract_frames.py` on each video to auto-populate the
   `correct/` folders with individual frames.
4. For `incorrect/` folders, record deliberately wrong folds for that step (e.g. the
   wrong corner folded, or the previous step's fold left undone) -- these teach the
   model what "not this step" looks like, so it doesn't just default to whatever step
   has the most training images.

## After collecting data

Run:
```
python ml/training/train_mobilenet.py
```
This performs the full preprocessing -> augmentation -> train/val/test split ->
MobileNetV2 transfer learning -> evaluation -> save pipeline. See that file's
docstring for arguments (dataset path, epochs, output path).
