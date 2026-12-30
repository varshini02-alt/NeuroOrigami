"""
Extract frames from a recorded video into a target folder, for building the fold-step
dataset. This is a real, runnable script -- point it at your own recorded video files.

Usage:
    python extract_frames.py --video path/to/video.mp4 \
        --output ../dataset/dataset_raw/tulip/step_3/correct \
        --every_n_frames 5
"""
import argparse
import os
import cv2


def extract_frames(video_path: str, output_dir: str, every_n_frames: int = 5, max_frames: int | None = None):
    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video not found: {video_path}")

    os.makedirs(output_dir, exist_ok=True)
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f"Could not open video: {video_path}")

    frame_idx = 0
    saved_count = 0
    video_name = os.path.splitext(os.path.basename(video_path))[0]

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % every_n_frames == 0:
            filename = f"{video_name}_frame{frame_idx:05d}.jpg"
            cv2.imwrite(os.path.join(output_dir, filename), frame)
            saved_count += 1
            if max_frames and saved_count >= max_frames:
                break

        frame_idx += 1

    cap.release()
    print(f"Extracted {saved_count} frames from {video_path} -> {output_dir}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract frames from a video for dataset building.")
    parser.add_argument("--video", required=True, help="Path to the source video file.")
    parser.add_argument("--output", required=True, help="Directory to save extracted frames.")
    parser.add_argument("--every_n_frames", type=int, default=5, help="Save every Nth frame.")
    parser.add_argument("--max_frames", type=int, default=None, help="Optional cap on frames saved.")
    args = parser.parse_args()

    extract_frames(args.video, args.output, args.every_n_frames, args.max_frames)
