"""Read-only technical verification of a finished commercial-film render."""
from __future__ import annotations
import argparse
import array
import hashlib
import json
import math
from pathlib import Path
import subprocess
import wave

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--render-folder', required=True)
    p.add_argument('--ffmpeg', required=True)
    p.add_argument('--anchor', required=True)
    args = p.parse_args()
    folder = (ROOT/args.render_folder).resolve()
    if not folder.is_relative_to((ROOT/'temp/release-demo-zh').resolve()):
        raise ValueError('Owned render evidence only')
    receipt = json.loads((folder/'render-receipt.json').read_text(encoding='utf-8'))
    video = Path(receipt['video']).resolve()
    if video.parent != folder:
        raise ValueError('Receipt refers outside its render folder')
    out = folder.with_name(folder.name+'-check')
    if out.exists():
        raise ValueError('Preserve existing verification evidence')
    sources = {
        'foundationSourceSha256': ROOT/'scripts/demo-video/commercial-film.py',
        'sourceSha256': ROOT/'scripts/demo-video/commercial-cinematic.py',
        'advancedSourceSha256': ROOT/'scripts/demo-video/motion-advanced.py',
        'baseSourceSha256': ROOT/'scripts/demo-video/motion-anchor.py',
    }
    for key, path in sources.items():
        assert sha(path) == receipt[key], f'Source identity changed: {path}'
    assert sha(video) == receipt['videoSha256']
    assert sha(args.anchor) == receipt['approvedAnchorSha256']
    out.mkdir(parents=True)
    probe = subprocess.run([args.ffmpeg, '-hide_banner', '-i', str(video)],
                           capture_output=True, text=True)
    (out/'container-info.log').write_text(probe.stderr, encoding='utf-8')
    assert 'Video: h264' in probe.stderr and 'Audio: aac' in probe.stderr
    for track in ['v:0', 'a:0']:
        r = subprocess.run([args.ffmpeg, '-hide_banner', '-loglevel', 'error',
            '-i', str(video), '-map', '0:'+track, '-f', 'null', '-'], capture_output=True)
        (out/('decode-'+track[0]+'.log')).write_bytes(r.stderr)
        assert r.returncode == 0 and not r.stderr, f'{track} failed full decode'
    cap = cv2.VideoCapture(str(video))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    assert (width, height) == (1920, 1080) and abs(fps-60) < .001 and count == 4200
    times = [2.8,5.9,7.3,10.55,13.4,17.85,17.9833,18,20.9,23.8,24.4833,24.5,26.8,28.8,29.6,30,30.4,32.8,33.9833,34,36.5,38,39.6,40.1,40.5,42.8,44.9833,45,46.8,47.6,49.6,50.7,52.9,53.9833,54,54.3,55.9,56.9833,57,57.2,58.8,60.2,61.3,63.2,63.9833,64,64.4,65.5,66.3,69.9]
    frames = []
    for t in times:
        number = round(t*fps)
        cap.set(cv2.CAP_PROP_POS_FRAMES, number)
        ok, pixels = cap.read()
        assert ok, f'Actual frame missing: {t}'
        dest = out/(str(t)+'.png')
        assert cv2.imwrite(str(dest), pixels)
        frames.append(dict(seconds=t, frame=number, path=str(dest), sha256=sha(dest)))
    for group in range(math.ceil(len(frames)/12)):
        batch = frames[group*12:(group+1)*12]
        sheet = Image.new('RGB', (1440, math.ceil(len(batch)/3)*310), '#F6F4EE')
        draw = ImageDraw.Draw(sheet)
        for i, item in enumerate(batch):
            image = Image.open(item['path']).convert('RGB')
            image.thumbnail((480, 270))
            x, y = (i%3)*480, (i//3)*310
            sheet.paste(image, (x, y+28))
            draw.text((x+10, y+9), str(item['seconds'])+'s', fill='#262724')
        sheet.save(out/f'actual-contact-{group+1}.png')
    # Actual approved pixels are decoded/re-encoded in the prefix. Measure the
    # small codec loss rather than falsely claiming byte-identical videos.
    approved = cv2.VideoCapture(str(args.anchor))
    comparison = []
    for t in [2.8, 5.9, 7.3, 10.55, 13.4, 17.85]:
        n = round(t*60)
        approved.set(cv2.CAP_PROP_POS_FRAMES, n)
        ok, original = approved.read(); assert ok
        cap.set(cv2.CAP_PROP_POS_FRAMES, n)
        ok, rendered = cap.read(); assert ok
        delta = original.astype(np.float32)-rendered.astype(np.float32)
        mae = float(np.mean(abs(delta)))
        mse = float(np.mean(delta*delta))
        psnr = 10*math.log10(255*255/mse) if mse > 0 else 999
        assert mae < 2 and psnr > 38, 'Approved prefix materially changed'
        comparison.append(dict(seconds=t, meanAbsoluteError=mae, psnr=psnr))
    approved.release(); cap.release()
    audio = out/'decoded-score.wav'
    subprocess.run([args.ffmpeg, '-hide_banner', '-loglevel', 'error', '-i', str(video),
                    '-map', '0:a:0', '-ac', '1', '-ar', '48000', str(audio)], check=True)
    with wave.open(str(audio), 'rb') as w:
        duration = w.getnframes()/w.getframerate()
        samples = array.array('h', w.readframes(w.getnframes()))
    rms = math.sqrt(sum(v*v for v in samples)/len(samples))
    peak = max(abs(v) for v in samples)
    assert rms > 100 and peak < 32767 and abs(duration-70) < .1
    sections = []
    for start, end, name in receipt['chapters']:
        portion = samples[round(start*48000):round(end*48000)]
        section_rms = math.sqrt(sum(v*v for v in portion)/len(portion))
        assert section_rms > 100, f'Unexpected silent section: {name}'
        sections.append(dict(start=start, end=end, name=name, rms=section_rms))
    final = dict(status='TECHNICAL CHECK COMPLETE / INDEPENDENT MEDIA REVIEW REQUIRED',
        video=str(video), videoSha256=sha(video), sourceIdentities=receipt,
        size=[width, height], fps=fps, frames=count, seconds=count/fps,
        fullVideoDecodeExit=0, fullAudioDecodeExit=0, audioSeconds=duration,
        audioRms=rms, audioPeak=peak, sections=sections,
        approvedPrefixComparisons=comparison, actualFrames=frames,
        humanFinalFilmReview=False, humanListening=False)
    (out/'verify-receipt.json').write_text(json.dumps(final, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({key: final[key] for key in ['status', 'videoSha256', 'size',
        'fps', 'frames', 'seconds', 'fullVideoDecodeExit', 'fullAudioDecodeExit',
        'audioSeconds', 'audioRms', 'audioPeak', 'approvedPrefixComparisons']}, ensure_ascii=True))


if __name__ == '__main__':
    main()
