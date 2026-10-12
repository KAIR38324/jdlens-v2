"""Decode both actual MP4 tracks and save frames/receipts for visual review."""
import argparse
import array
import json
import math
import subprocess
import wave

import cv2

from render import artifact_path, ffmpeg_path, sha


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--ffmpeg")
    args = parser.parse_args()
    video, out = artifact_path(args.video), artifact_path(args.out)
    if out.exists():
        raise ValueError("Verification output exists; preserve prior evidence and use a new directory")
    out.mkdir(parents=True)
    ffmpeg = ffmpeg_path(args.ffmpeg)
    info = subprocess.run([ffmpeg, "-hide_banner", "-i", str(video)], capture_output=True, text=True)
    (out / "container-info.log").write_text(info.stderr, encoding="utf-8")
    if "Video: h264" not in info.stderr or "Audio: aac" not in info.stderr:
        raise ValueError("Expected H.264 video and AAC audio were not found")
    # Explicit maps avoid a video-only success hiding missing/corrupt audio.
    for track in ("v:0", "a:0"):
        decoded = subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-i", str(video), "-map", f"0:{track}", "-f", "null", "-"], capture_output=True)
        (out / f"decode-{track[0]}.log").write_bytes(decoded.stderr)
        if decoded.returncode or decoded.stderr:
            raise ValueError(f"Track {track} failed full decoding")
    cap = cv2.VideoCapture(str(video))
    try:
        width, height = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps, count = cap.get(cv2.CAP_PROP_FPS), int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if (width, height) != (1920, 1080) or abs(fps - 30) > 0.01 or count == 0:
            raise ValueError("Unexpected video geometry/fps/frame count")
        duration = count / fps
        frames = []
        for index, seconds in enumerate((1.0, duration / 2, duration - 1.0)):
            cap.set(cv2.CAP_PROP_POS_MSEC, seconds * 1000)
            ok, frame = cap.read()
            if not ok:
                raise ValueError("Independent video decoder could not read a review frame")
            path = out / f"frame-{index + 1}.png"
            if not cv2.imwrite(str(path), frame):
                raise ValueError("Could not save review frame")
            frames.append({"seconds": seconds, "path": str(path), "sha256": sha(path)})
    finally:
        cap.release()
    audio = out / "decoded-audio.wav"
    subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-i", str(video), "-map", "0:a:0", "-ac", "1", "-ar", "48000", str(audio)], check=True)
    with wave.open(str(audio), "rb") as wav:
        samples = array.array("h", wav.readframes(wav.getnframes()))
        audio_duration = wav.getnframes() / wav.getframerate()
    rms = math.sqrt(sum(s * s for s in samples) / len(samples))
    if rms < 100 or abs(audio_duration - duration) > 0.1:
        raise ValueError("Audio is silent or audio/video durations differ")
    receipt = {"status": "DECODED / VISUAL AND LISTENING REVIEW REQUIRED", "video": str(video), "videoSha256": sha(video), "width": width, "height": height, "fps": fps, "frames": count, "videoDurationSec": duration, "audioDurationSec": audio_duration, "audioRmsPcm16": rms, "audioPeakPcm16": max(abs(s) for s in samples), "fullVideoDecodeExit": 0, "fullAudioDecodeExit": 0, "reviewFrames": frames}
    (out / "verify-receipt.json").write_text(json.dumps(receipt, indent=2), encoding="utf-8")
    print(json.dumps(receipt))


if __name__ == "__main__":
    main()
