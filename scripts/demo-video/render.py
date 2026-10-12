"""Render a labelled chain sample or accepted real recordings to a local MP4.

No browser, network, TTS service or production workspace is touched. Artifacts
are confined to this worktree's ignored temp/release-demo-zh directory.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import wave

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = ROOT / "temp" / "release-demo-zh"


def artifact_path(value: str) -> Path:
    path = Path(value)
    path = (path if path.is_absolute() else ROOT / path).resolve()
    if not path.is_relative_to(ARTIFACTS.resolve()):
        raise ValueError("Artifact paths must be inside temp/release-demo-zh")
    return path


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ffmpeg_path(explicit: str | None) -> str:
    if explicit:
        return str(Path(explicit).resolve(strict=True))
    sys.path.insert(0, str(ARTIFACTS / "runtime"))
    import imageio_ffmpeg  # isolated local runtime; no automatic download
    return imageio_ffmpeg.get_ffmpeg_exe()


def validate_plan(plan: dict, narration_only: bool = False) -> None:
    if (plan["width"], plan["height"], plan["fps"]) != (1920, 1080, 30):
        raise ValueError("This production chain expects 1920x1080 at 30 fps")
    if narration_only:
        return
    if plan["purpose"] == "sample":
        if any(s["kind"] != "title" for s in plan["scenes"]):
            raise ValueError("The chain sample must contain title cards only")
        return
    acceptance = plan.get("finalAcceptance", {})
    if plan.get("status") != "RECORDED" or acceptance.get("owner") != "root" or acceptance.get("tasks7to9Accepted") is not True:
        raise ValueError("Final NOT RECORDED: root's accepted main recordings are required")
    for scene in plan["scenes"]:
        if scene["kind"] != "recording" or scene.get("status") != "RECORDED" or scene.get("sourceKind") != "real-product-recording":
            raise ValueError(f"{scene['id']}: real accepted recording required")
        if not re.fullmatch(r"[a-f0-9]{40}", scene.get("acceptedHead") or ""):
            raise ValueError(f"{scene['id']}: exact accepted HEAD required")
        artifact_path(scene.get("capture") or "").resolve(strict=True)
        if scene.get("ai") and not scene.get("modelDisclosure"):
            raise ValueError(f"{scene['id']}: model disclosure required")


def read_wave(path: Path) -> bytes:
    with wave.open(str(path), "rb") as source:
        if (source.getnchannels(), source.getsampwidth(), source.getframerate()) != (1, 2, 48000):
            raise ValueError(f"Unsupported WAV format: {path.name}")
        return source.readframes(source.getnframes())


def timestamp(seconds: float) -> str:
    ms = round(seconds * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def wrap(text: str, font: ImageFont.FreeTypeFont, width: int) -> list[str]:
    lines, current = [], ""
    for char in text:
        if current and font.getlength(current + char) > width:
            lines.append(current)
            current = char
        else:
            current += char
    return lines + ([current] if current else [])


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--timeline", required=True)
    parser.add_argument("--audio-dir", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--ffmpeg")
    parser.add_argument("--narration-only", action="store_true", help="Prepare WAV/SRT only; never creates a final video")
    parser.add_argument("--font", default="C:/Windows/Fonts/msyh.ttc")
    args = parser.parse_args()
    timeline = (ROOT / args.timeline).resolve()
    if not timeline.is_relative_to(ROOT):
        raise ValueError("Timeline must be inside the worktree")
    plan = json.loads(timeline.read_text(encoding="utf-8-sig"))
    validate_plan(plan, args.narration_only)  # final video placeholders are rejected before output writes
    audio_dir, out = artifact_path(args.audio_dir), artifact_path(args.out)
    tts = json.loads((audio_dir / "tts.json").read_text(encoding="utf-8-sig"))
    if tts["timelineSha256"] != sha(timeline):
        raise ValueError("Narration and timeline hashes differ")
    if out.exists():
        raise ValueError("Output already exists; choose a new evidence directory")
    ffmpeg = None if args.narration_only else ffmpeg_path(args.ffmpeg)
    fonts = {size: ImageFont.truetype(args.font, size) for size in (28, 38, 48, 72)}
    subtitles, timings, chunks, cursor = [], [], [], 0.0
    for scene in plan["scenes"]:
        start, cue_timings, pcm = cursor, [], b""
        for index, text in enumerate(scene["narration"]):
            data = read_wave(audio_dir / f"{scene['id']}-{index:02}.wav")
            duration = len(data) / 96000
            if len(wrap(text, fonts[48], 1680)) > 2:
                raise ValueError(f"{scene['id']}: subtitle exceeds two lines")
            cue_timings.append({"start": cursor, "end": cursor + duration, "text": text})
            subtitles.append(cue_timings[-1])
            pcm += data + b"\0" * 11520  # 120 ms pause per cue
            cursor += duration + 0.12
        duration = math.ceil(max(float(scene["duration"]), cursor - start + 0.35) * 30) / 30
        pcm += b"\0" * (round((start + duration - cursor) * 48000) * 2)
        timings.append({"scene": scene, "start": start, "end": start + duration, "cues": cue_timings})
        chunks.append(pcm)
        cursor = start + duration
    out.mkdir(parents=True)
    wav = out / "narration.wav"
    with wave.open(str(wav), "wb") as target:
        target.setparams((1, 2, 48000, 0, "NONE", "not compressed"))
        target.writeframes(b"".join(chunks))
    srt = "\n\n".join(f"{i + 1}\n{timestamp(c['start'])} --> {timestamp(c['end'])}\n{c['text']}" for i, c in enumerate(subtitles)) + "\n"
    (out / "subtitles.zh-CN.srt").write_text(srt, encoding="utf-8")
    if args.narration_only:
        receipt = {"status": "NARRATION PREPARED / FINAL NOT RECORDED", "timelineSha256": sha(timeline), "durationSec": cursor, "tts": tts, "sceneTimes": [{"id": e["scene"]["id"], "start": e["start"], "end": e["end"]} for e in timings], "subtitleTiming": "offline per-cue WAV boundaries; human final sync review required"}
        (out / "narration-receipt.json").write_text(json.dumps(receipt, ensure_ascii=False, indent=2), encoding="utf-8")
        print(json.dumps({"status": receipt["status"], "durationSec": cursor}, ensure_ascii=False))
        return
    video = out / ("chain-sample.zh-CN.mp4" if plan["purpose"] == "sample" else "jdlens-introduction.zh-CN.mp4")
    command = [ffmpeg, "-hide_banner", "-loglevel", "warning", "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", "1920x1080", "-framerate", "30", "-i", "pipe:0", "-i", str(wav), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-t", str(cursor), str(video)]
    captures = []
    log_path = out / "encode.log"
    with log_path.open("wb") as log:
        encoder = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=log)
        try:
            for entry in timings:
                scene, cap, frame, frame_index = entry["scene"], None, None, -1
                if scene["kind"] == "recording":
                    import cv2
                    capture = artifact_path(scene["capture"])
                    cap = cv2.VideoCapture(str(capture))
                    source_fps = cap.get(cv2.CAP_PROP_FPS)
                    available = cap.get(cv2.CAP_PROP_FRAME_COUNT) / source_fps if source_fps else 0
                    trim_start = float(scene.get("trimStartSec", 0))
                    if available < trim_start + entry["end"] - entry["start"]:
                        raise ValueError(f"{scene['id']}: recording is shorter than narration; provide a real longer clip")
                    cap.set(cv2.CAP_PROP_POS_MSEC, trim_start * 1000)
                    captures.append({"scene": scene["id"], "path": str(capture), "sha256": sha(capture), "acceptedHead": scene["acceptedHead"]})
                try:
                    cached, previous_cue = None, None
                    for local_frame in range(round((entry["end"] - entry["start"]) * 30)):
                        t = entry["start"] + local_frame / 30
                        cue = next((c["text"] for c in entry["cues"] if c["start"] <= t < c["end"]), "")
                        if cap is not None:
                            target_frame = math.floor(local_frame * source_fps / 30)
                            while frame_index < target_frame:
                                ok, frame = cap.read()
                                if not ok:
                                    raise ValueError(f"{scene['id']}: source decoder ended early")
                                frame_index += 1
                            canvas = Image.new("RGB", (1920, 1080), "#101A2B")
                            recording = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                            recording.thumbnail((1920, 836), Image.Resampling.LANCZOS)
                            canvas.paste(recording, ((1920 - recording.width) // 2, 64 + (836 - recording.height) // 2))
                        elif cached is not None and previous_cue == cue:
                            encoder.stdin.write(cached)
                            continue
                        else:
                            canvas = Image.new("RGB", (1920, 1080), "#101A2B")
                            draw = ImageDraw.Draw(canvas)
                            draw.rounded_rectangle((100, 330, 112, 625), radius=6, fill="#6EE7C7")
                            draw.text((150, 330), "JDLENS / V2", font=fonts[38], fill="#6EE7C7")
                            draw.text((150, 415), scene["title"], font=fonts[72], fill="#F5F8FF")
                            draw.text((150, 540), scene.get("body", ""), font=fonts[38], fill="#BFCADE")
                        draw = ImageDraw.Draw(canvas)
                        disclosure = plan["watermark"] + (f" · {scene['modelDisclosure']}" if scene.get("modelDisclosure") else "")
                        draw.rectangle((0, 0, 1920, 64), fill="#101A2B")
                        draw.text((48, 16), disclosure, font=fonts[28], fill="#D8E2F2")
                        draw.rectangle((0, 900, 1920, 1080), fill="#08101E")
                        for line_index, line in enumerate(wrap(cue, fonts[48], 1680)):
                            draw.text(((1920 - fonts[48].getlength(line)) / 2, 927 + line_index * 64), line, font=fonts[48], fill="#FFFFFF")
                        cached, previous_cue = canvas.tobytes(), cue
                        encoder.stdin.write(cached)
                finally:
                    if cap is not None:
                        cap.release()
            encoder.stdin.close()
            code = encoder.wait(timeout=60)
            if code:
                raise RuntimeError(f"FFmpeg failed ({code}); see {log_path}")
        except BaseException:
            encoder.kill()
            encoder.wait()
            raise
    receipt = {"purpose": plan["purpose"], "timelineSha256": sha(timeline), "video": str(video), "videoSha256": sha(video), "durationSec": cursor, "width": 1920, "height": 1080, "fps": 30, "tts": tts, "font": args.font, "fontSha256": sha(Path(args.font)), "ffmpeg": ffmpeg, "ffmpegSha256": sha(Path(ffmpeg)), "capturedSources": captures, "sceneTimes": [{"id": e["scene"]["id"], "start": e["start"], "end": e["end"]} for e in timings], "subtitleTiming": "offline per-cue WAV boundaries; human final sync review required"}
    (out / "render-receipt.json").write_text(json.dumps(receipt, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"video": str(video), "durationSec": cursor, "sha256": sha(video)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
