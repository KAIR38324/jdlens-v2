"""Full original JDLens film, continuing the user-approved motion anchor."""
from __future__ import annotations

import argparse
from functools import lru_cache
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import subprocess
import wave

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ADVANCED_PATH = Path(__file__).with_name('motion-advanced.py')
spec = importlib.util.spec_from_file_location('advanced_motion', ADVANCED_PATH)
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)
B = A.B
W, H = B.W, B.H
DURATION = 70
FPS = 60
ANCHOR_SHA = '1e54c80c8e6fea78cc01d38669255b90edab9aa3a685106dddc0f1e6c37856a6'
ADVANCED_SHA = '67324e50d2bfe298e4ce067f86111d12cb1a0fa7faf749cae61f9958a5c8c3db'
BASE_SHA = '04ea62554f4ec66e11a2e53009e397dab46ac31c58701725d6622823cf5ff901'
CHAPTERS = [
    (0, 18, '机会、母版、自由组合、原文自动保存'),
    (18, 22, '无需 JD，可以跳过方向和 AI'),
    (22, 34, '同一事实的可选表达重点'),
    (34, 45, 'JD、原文证据、核对和采纳'),
    (45, 54, '命名、独立保存、多版本'),
    (54, 63, 'PDF、投递跟进、面试准备'),
    (63, 70, '品牌收束'),
]
def S(value):
    return max(0., min(1., A.ease(value)))


def kinetic(canvas, lines, t, start, end, x=150, y=302, size=96):
    """Keep blank advances without asking FreeType for a zero-height mask."""
    leaving = S((t-end)/.7)
    glyph_font = B.font('serif_cn', size)
    baseline = glyph_font.getmetrics()[0]+8
    for row, value in enumerate(lines):
        layer = Image.new('RGBA', (1350, 142), (0, 0, 0, 0))
        cursor = 0.
        for i, char in enumerate(value):
            progress = S((t-start-row*.11-i*.018)/.65)
            if progress > 0 and not char.isspace():
                ImageDraw.Draw(layer).text(
                    (round(cursor), round(baseline+98*(1-progress)-128*leaving)),
                    char, font=glyph_font, fill=B.rgba('ink'), anchor='ls')
            cursor += glyph_font.getlength(char)
        canvas.alpha_composite(layer, (round(x-55*leaving), round(y+row*126)))


def fade(t, start, end, enter=.7, exit=.65):
    return S((t-start)/enter) * (1-S((t-end)/exit))


def surface(width, height):
    canvas = Image.new('RGBA', (width, height), B.rgba('sheet'))
    ImageDraw.Draw(canvas).rounded_rectangle(
        (1, 1, width-2, height-2), radius=5,
        outline=B.rgba('rule'), width=2)
    return canvas


def copy_text(canvas, rows, x, y, size=32, gap=54, color='ink'):
    for i, row in enumerate(rows):
        B.text(canvas, row, x, y+i*gap, size, color=color)


def rule(canvas, y, width, x=40):
    B.line(canvas, [(x, y), (width-x, y)], width=1)


@lru_cache(maxsize=8)
def fact_card():
    canvas = surface(690, 260)
    B.text(canvas, '同一份真实经历', 42, 31, 26, color='accent')
    B.text(canvas, B.ROWS[0][0], 42, 78, 34, 'body_bold')
    copy_text(canvas, B.ROWS[0][1:], 42, 142, 34, 52)
    return canvas


@lru_cache(maxsize=8)
def expression(kind):
    canvas = surface(664, 228)
    if kind == 'tech':
        heading = '技术研发'
        rows = ['维护 TypeScript 批处理，', '对接企业客户需求。']
        caption = '突出技术实践'
    else:
        heading = '销售商务'
        rows = ['对接企业客户需求，', '参与 TypeScript 批处理维护。']
        caption = '突出客户需求'
    B.text(canvas, heading, 38, 27, 32, 'body_bold')
    B.text(canvas, caption, 384, 32, 24, color='accent')
    copy_text(canvas, rows, 38, 96, 31, 49)
    return canvas


def curve(canvas, start, end, progress, opacity=1, width=2):
    if progress <= 0 or opacity <= 0:
        return
    points = [A.path((*start, 0), (*end, 0), u, 0)[:2]
              for u in np.linspace(0, progress, 55)]
    # Alpha is composited, never written into the opaque background.
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    B.line(layer, points, 'accent', width, opacity)
    canvas.alpha_composite(layer)


def raw_continuation(t):
    canvas = B.BG.copy()
    leave = S((t-21.15)/.85)
    move = S((t-18)/1.35)
    cp = (A.lerp((1420, 596, 0), (1360, 588, 65), move),
          B.mix(.88, .91, move), (0, 0, 0))
    mp = (A.lerp((372, 637, -60), (330, 657, -100), move),
          B.mix(.43, .37, move), (0, 0, 0))
    A.plane(canvas, B.document('mother'), *mp[:2], rotation=mp[2], opacity=1-leave)
    A.plane(canvas, A.custom_shell(), *cp[:2], rotation=cp[2], opacity=1-leave)
    for source, slot in [(0, 0), (2, 1), (3, 2)]:
        A.plane(canvas, A.tile(source, 0, 0, 1), A.row_center(cp, slot), cp[1],
                opacity=1-leave)
    kinetic(canvas, ['生成。然后，自动保存。'], t, 12.3, 18.15, y=153, size=83)
    kinetic(canvas, ['原文，就能生成。'], t, 18.85, 21.1, y=153, size=92)
    visible = 1-S((t-18.6)/.6)
    B.text(canvas, '母版保持原样', 254, 868, 25, color='muted', opacity=visible)
    B.text(canvas, '技术研发 · 投递版', 1205, 992, 28, color='accent', opacity=visible)
    B.text(canvas, '已自动保存', 1455, 205, 24, color='accent', opacity=visible)
    if visible > 0:
        check_layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        B.check(check_layer, 1633, 221, 1)
        check_layer.putalpha(check_layer.getchannel('A').point(lambda v:round(v*visible)))
        canvas.alpha_composite(check_layer)
    B.text(canvas, '无需 JD，也可以跳过方向与 AI。', 150, 922, 31,
           color='muted', opacity=fade(t, 19.9, 21.1))
    return canvas


def directions(t):
    canvas = B.BG.copy()
    entry = S((t-22)/1.35)
    leave = 1-S((t-33.15)/.85)
    kinetic(canvas, ['同一段经历，', '突出不同重点。'], t, 22.15, 33.1,
              y=140, size=86)
    origin = (1360, 465, 0)
    target = (525, 655, 0)
    center = A.path(origin, target, entry, 290, -100)
    A.plane(canvas, fact_card(), center, 1,
            rotation=(9*math.sin(math.pi*entry), -29*(1-entry), -3*(1-entry)),
            bend=.65*math.sin(math.pi*entry), opacity=leave)
    for kind, y, start in [('tech', 518, 24.5), ('sales', 800, 28.0)]:
        p = S((t-start)/1.1)
        if p <= 0:
            continue
        curve(canvas, (874, 655), (1107, y), p, leave*.75)
        c = A.path((1125, y+50, -260), (1390, y, 0), p, 220, -35)
        A.plane(canvas, expression(kind), c, B.mix(.88, 1, p),
                rotation=(0, -39*(1-p), 0), opacity=p*leave,
                bend=.75*math.sin(math.pi*p))
    B.text(canvas, '方向与 AI 表达均可跳过。事实保持，表达由你核对。',
           150, 967, 29, color='muted', opacity=fade(t, 30, 33.1))
    return canvas


@lru_cache(maxsize=8)
def job_panel(kind):
    canvas = surface(710, 625)
    if kind == 'jd':
        B.text(canvas, '目标岗位', 45, 44, 27, color='accent')
        B.text(canvas, '产品运营', 45, 107, 53, 'serif_cn')
        rule(canvas, 193, 710, 45)
        B.text(canvas, '岗位关注', 45, 243, 30, 'body_bold')
        B.text(canvas, '需求沟通', 45, 323, 38)
        B.text(canvas, '项目文档协作', 45, 395, 38)
        B.text(canvas, '用岗位要求，寻找原文证据。', 45, 524, 28, color='muted')
    else:
        B.text(canvas, '原文证据', 45, 44, 27, color='accent')
        B.text(canvas, B.ROWS[2][1], 45, 109, 35, 'body_bold')
        B.text(canvas, '记录需求，维护项目文档', 45, 179, 32)
        rule(canvas, 265, 710, 45)
        B.text(canvas, '表达建议', 45, 312, 27, color='accent')
        copy_text(canvas, ['记录项目需求，', '并维护相关文档。'], 45, 382, 36, 60)
        B.text(canvas, '核对原文后，由你决定采用。', 45, 534, 28, color='muted')
    return canvas


def jd_scene(t):
    canvas = B.BG.copy()
    arrive = S((t-34)/.95)
    leave = 1-S((t-44.1)/.9)
    kinetic(canvas, ['岗位明确？', '从 JD 开始。'], t, 34.1, 44.1,
              y=147, size=90)
    mother = (390, 727, -90)
    A.plane(canvas, B.document('mother'), mother, .50, rotation=(0, 3, 0),
            opacity=arrive*leave)
    B.text(canvas, '事实母版', 304, 952, 27, color='muted', opacity=arrive*leave)
    center = A.lerp((1450, 643, -250), (1380, 608, 0), arrive)
    turn = S((t-37.6)/1.65)
    # An off-center plane is edge-on to the camera before 90 degrees. Align
    # the two texture faces to the same view ray, leaving a tiny finite width
    # so the homography never becomes singular at the swap.
    edge = math.degrees(math.atan2(A.F-center[2], center[0]-W/2))
    if turn < .5:
        kind = 'jd'; yaw = (edge-1.5)*turn*2
    else:
        kind = 'proposal'; yaw = (edge-180+1.5)*(1-turn)*2
    A.plane(canvas, job_panel(kind), center, .98,
            rotation=(0, yaw, 0), opacity=arrive*leave)
    if t > 38.7:
        proof = S((t-38.7)/1.6)
        curve(canvas, (567, 755), (1047, 661), proof, leave)
        B.lens(canvas, B.mix(571, 941, proof), B.mix(753, 652, proof), .9, leave)
    B.text(canvas, '看证据。核对。再采纳。', 750, 959, 35,
           color='accent', opacity=fade(t, 40.1, 44.1))
    approved = S((t-42)/.6)*leave
    if approved > 0:
        layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
        B.check(layer, 1665, 265, S((t-42)/.6))
        B.text(layer, '已采纳', 1514, 250, 28, color='accent')
        layer.putalpha(layer.getchannel('A').point(lambda v:round(v*approved)))
        canvas.alpha_composite(layer)
    return canvas


@lru_cache(maxsize=128)
def named_document(kind, name):
    canvas = B.document('custom').copy()
    d = ImageDraw.Draw(canvas)
    d.rectangle((112, 170, 565, 211), fill=B.rgba('sheet'))
    B.text(canvas, name, 116, 177, 22, color='accent')
    if kind == 'sales':
        d.rectangle((114, 291, 602, 370), fill=B.rgba('sheet'))
        B.text(canvas, B.ROWS[0][2], 116, 304, 20)
        B.text(canvas, B.ROWS[0][1], 116, 339, 18, color='muted')
    return canvas


def versions_scene(t):
    canvas = B.BG.copy()
    leave = 1-S((t-53.2)/.8)
    kinetic(canvas, ['每一份版本，', '都有自己的名字。'], t, 45.1, 53.1,
              y=131, size=88)
    A.plane(canvas, B.document('mother'), (279, 684, -80), .40,
            opacity=S((t-45)/.75)*leave)
    B.text(canvas, '事实母版', 215, 918, 27, color='muted',
           opacity=S((t-45)/.75)*leave)
    for kind, name, x, start in [
            ('tech', '研发岗位', 795, 45.85),
            ('sales', '销售商务', 1198, 47.65),
            ('product', '产品运营', 1601, 49.45)]:
        p = S((t-start)/1.45)
        if p <= 0:
            continue
        center = A.path((420, 665, -170), (x, 675, 0), p, 350,
                        -120 if kind == 'tech' else 140)
        chars = min(len(name), max(0, math.floor((t-start-.85)*4.7)))
        texture = named_document(kind, name[:chars])
        A.plane(canvas, texture, center, B.mix(.35, .52, p),
                rotation=(12*(1-p), -35*(1-p), -6*(1-p)),
                opacity=p*leave, bend=.95*math.sin(math.pi*p))
        if p >= .999:
            B.text(canvas, name, x-65, 948, 30, color='accent', opacity=leave)
    B.text(canvas, '各自编辑与保存，母版保持原样。', 895, 415, 31,
           color='muted', opacity=fade(t, 51, 53.2))
    return canvas


@lru_cache(maxsize=8)
def next_surface(kind):
    canvas = surface(355, 397)
    if kind == 'pdf':
        B.text(canvas, 'PDF', 38, 47, 62, 'brand', color='accent')
        B.text(canvas, '简历导出', 38, 132, 32, 'body_bold')
        for i, width in enumerate([261, 222, 253, 191]):
            B.line(canvas, [(40, 217+i*30), (width, 217+i*30)], width=2)
        B.text(canvas, '准备你的投递文件', 38, 341, 24, color='muted')
    elif kind == 'application':
        B.text(canvas, '投递跟进', 38, 51, 37, 'serif_cn')
        for i, label in enumerate(['待投递', '已投递', '面试']):
            B.text(canvas, label, 66, 151+i*59, 29,
                   color='accent' if i == 1 else 'muted')
            ImageDraw.Draw(canvas).ellipse((38, 162+i*59, 46, 170+i*59),
                                           fill=B.rgba('accent' if i == 1 else 'rule'))
        B.text(canvas, '记录每一步进展', 38, 341, 24, color='muted')
    else:
        B.text(canvas, '面试准备', 38, 51, 37, 'serif_cn')
        copy_text(canvas, ['如何介绍', '你的项目？'], 38, 145, 34, 54)
        B.text(canvas, '练习回答 · 查看反馈', 38, 286, 25, color='accent')
        B.text(canvas, '围绕岗位与简历准备', 38, 341, 24, color='muted')
    return canvas


def flow_scene(t, ending=False):
    canvas = B.BG.copy()
    leave = 1-S((t-63)/1.15) if ending else 1
    kinetic(canvas, ['从简历，', '走到投递与面试。'], t, 54.15, 62.5,
              y=140, size=86)
    for kind, x, start in [('pdf', 717, 54.25),
                            ('application', 1157, 57),
                            ('interview', 1597, 59.75)]:
        p = S((t-start)/1.3)
        if p <= 0:
            continue
        center = A.path((x-130, 770, -300), (x, 693, 0), p, 190)
        scale = B.mix(.72, 1.03, p)
        rot = (12*(1-p), -31*(1-p), -4*(1-p))
        if ending:
            q = S((t-63)/1.25)
            center = A.path(center, (1265, 468, 130), q, 180)
            scale *= 1-.92*q
            rot = (20*q, -55*q, 15*q)
        A.plane(canvas, next_surface(kind), center, scale, rotation=rot,
                opacity=p*leave, bend=.7*math.sin(math.pi*p))
        if kind != 'pdf':
            connect = S((t-start+.15)/.9)
            curve(canvas, (x-260, 690), (x-190, 690), connect, leave)
    B.text(canvas, '简历版本，连接你的求职记录。', 637, 961, 31,
           color='muted', opacity=fade(t, 61, 62.6))
    return canvas


def outro(t):
    canvas = flow_scene(t, ending=True) if t < 64.25 else B.BG.copy()
    brand = S((t-64.1)/.95)
    word = 'JDLens'
    f = B.font('brand', 91)
    left = (W-f.getlength(word))/2
    B.text(canvas, word, left, 300, 91, 'brand', opacity=brand)
    B.lens(canvas, left+f.getlength(word)+78, 351, 1.5, brand)
    # Baseline masks preserve punctuation and keep the centered two-line lockup.
    for i, (value, start) in enumerate([('真实的经历。', 64.9), ('适合你的表达。', 65.4)]):
        x = (W-B.font('serif_cn', 82).getlength(value))/2
        kinetic(canvas, [value], t, start, 80, x=x, y=454+i*120, size=82)
    B.text(canvas, '从你的第一份母版开始。', 767, 824, 32,
           color='accent', opacity=S((t-66.4)/.8))
    return canvas


def frame(t):
    if t < 18:
        return A.motion_frame(t)
    if t < 22:
        canvas = raw_continuation(t)
    elif t < 34:
        canvas = directions(t)
    elif t < 45:
        canvas = jd_scene(t)
    elif t < 54:
        canvas = versions_scene(t)
    elif t < 63:
        canvas = flow_scene(t)
    else:
        canvas = outro(t)
    return canvas.convert('RGB')


def soundtrack(out):
    sr = 48000
    audio = np.zeros(DURATION*sr, dtype=np.float64)
    # Keep the approved sample's original instrumental phrase, then continue it.
    anchor_wav = out.parent/'approved-instrumental.wav'
    A.soundtrack(anchor_wav, 18)
    with wave.open(str(anchor_wav), 'rb') as w:
        values = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2')/32767
    audio[:len(values)] = values

    def note(start, freq, seconds, volume):
        n = min(round(seconds*sr), len(audio)-round(start*sr))
        if n <= 0:
            return
        u = np.arange(n)/sr
        env = (1-np.exp(-u*21))*np.exp(-u*.64)
        tone = np.sin(2*np.pi*freq*u)+.16*np.sin(2*np.pi*freq*2*u)
        audio[round(start*sr):round(start*sr)+n] += volume*env*tone

    chords = [[130.81, 196, 246.94], [110, 164.81, 220],
              [146.83, 196, 246.94], [130.81, 196, 261.63]]
    for i, start in enumerate([18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66]):
        for j, freq in enumerate(chords[i%4]):
            note(start+j*.14, freq, 4.7, .041 if start < 62 else .048)
    for start, freq in [(20, 523.25), (24.5, 659.25), (28, 783.99),
                        (31, 659.25), (36, 523.25), (39.5, 659.25),
                        (42, 987.77), (46.9, 659.25), (48.7, 783.99),
                        (50.5, 987.77), (55.3, 523.25), (58.1, 659.25),
                        (61, 783.99), (64.4, 659.25), (66.4, 1046.5)]:
        note(start, freq, 1.8, .020)
    rng = np.random.default_rng(71)
    for start in [22.1, 24.5, 28, 34, 37.7, 45.8, 47.65, 49.45, 54.25, 57, 59.75, 63.05]:
        n = round(.65*sr)
        noise = np.convolve(rng.normal(0, 1, n), np.ones(41)/41, 'same')
        sound = .027*noise*np.sin(np.linspace(0, np.pi, n))**2
        a = round(start*sr)
        audio[a:a+n] += sound
    audio[-round(sr*1.6):] *= np.linspace(1, 0, round(sr*1.6))
    assert max(abs(audio)) < .9
    with wave.open(str(out), 'wb') as w:
        w.setparams((1, 2, sr, 0, 'NONE', 'not compressed'))
        w.writeframes(np.round(audio*32767).astype('<i2').tobytes())


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', required=True)
    parser.add_argument('--ffmpeg', required=True)
    parser.add_argument('--anchor', required=True)
    args = parser.parse_args()
    out = (ROOT/args.out).resolve()
    if not out.is_relative_to((ROOT/'temp/release-demo-zh').resolve()) or out.exists():
        raise ValueError('Fresh owned output required')
    anchor = Path(args.anchor).resolve()
    if sha(anchor) != ANCHOR_SHA or sha(ADVANCED_PATH) != ADVANCED_SHA or sha(A.BASE_PATH) != BASE_SHA:
        raise ValueError('Approved anchor identities changed')
    source_sha = sha(__file__)
    out.mkdir(parents=True)
    audio = out/'original-full-score.wav'
    soundtrack(audio)
    video = out/'jdlens-commercial.zh-CN.mp4'
    command = [args.ffmpeg, '-hide_banner', '-loglevel', 'warning',
        '-f', 'rawvideo', '-pixel_format', 'rgb24', '-video_size', f'{W}x{H}',
        '-framerate', str(FPS), '-i', 'pipe:0', '-i', str(audio),
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'veryfast',
        '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
        '-movflags', '+faststart', '-t', str(DURATION), str(video)]
    capture = cv2.VideoCapture(str(anchor))
    if (int(capture.get(cv2.CAP_PROP_FRAME_COUNT)) != 1080 or
            abs(capture.get(cv2.CAP_PROP_FPS)-60) > .001):
        raise ValueError('Approved anchor format mismatch')
    with (out/'encode.log').open('wb') as log:
        encoder = subprocess.Popen(command, stdin=subprocess.PIPE,
                                   stdout=subprocess.DEVNULL, stderr=log)
        try:
            for n in range(DURATION*FPS):
                t = n/FPS
                if n < 1080:
                    ok, pixels = capture.read()
                    if not ok:
                        raise RuntimeError('Approved anchor decode ended early')
                    picture = Image.fromarray(cv2.cvtColor(pixels, cv2.COLOR_BGR2RGB))
                else:
                    picture = frame(t)
                encoder.stdin.write(picture.tobytes())
                if n % FPS == 0:
                    print(json.dumps({'renderedSeconds': t, 'of': DURATION}), flush=True)
            encoder.stdin.close()
            code = encoder.wait(timeout=60)
            if code:
                raise RuntimeError('Encoding failed')
        except BaseException:
            encoder.kill(); encoder.wait(); raise
        finally:
            capture.release()
    if sha(__file__) != source_sha:
        raise ValueError('Source changed during encoding')
    receipt = dict(kind='FULL CHINESE COMMERCIAL FILM / SYNTHETIC PRODUCT ILLUSTRATION',
        durationSeconds=DURATION, fps=FPS, frames=DURATION*FPS, size=[W, H],
        video=str(video), videoSha256=sha(video), sourceSha256=source_sha,
        advancedSourceSha256=ADVANCED_SHA, baseSourceSha256=BASE_SHA,
        approvedAnchorSha256=ANCHOR_SHA, approvedAnchorFramesReused=1080,
        firstChapterUserApproval='可以，按这个继续做完整片',
        finalFilmHumanReviewPending=True, originalInstrumental=True,
        narration=False, syntheticContentOnly=True, chapters=CHAPTERS)
    (out/'render-receipt.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(receipt, ensure_ascii=True), flush=True)


if __name__ == '__main__':
    main()
