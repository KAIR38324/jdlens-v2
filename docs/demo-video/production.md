# 离线 MP4 制作与复核

本链不启动应用服务、不操作浏览器，不读取业务数据库或秘密区。Windows System.Speech 生成中文 WAV；现有 bundled Python 的 Pillow 绘制中文字幕；隔离 FFmpeg 编码 H.264/AAC MP4。最终产品录屏只由 root 串行提供。

## 已确认的本机组件

| 组件 | 实际发现 |
| --- | --- |
| Bundled Python | `C:/Users/KAIR/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe`；已有 Pillow、OpenCV、numpy |
| 系统 Python | Python313，已有 Pillow/OpenCV/imageio；无 imageio-ffmpeg/moviepy/av |
| 中文离线语音 | Microsoft Huihui Desktop（样片实际使用）、Huihui、Kangkang、Yaoyao，均 zh-CN enabled |
| 字体 | `C:/Windows/Fonts/msyh.ttc`，只在本机渲染，不分发字体文件 |
| 原 FFmpeg | PATH 无；Playwright `ffmpeg-1011/ffmpeg-win64.exe` 只有 VP8/PNG/WebM，不能合成 MP4 音轨 |
| 隔离编码器 | PyPI imageio-ffmpeg `0.6.0` Windows wheel 内 FFmpeg `7.1-essentials_build-www.gyan.dev`；实际有 libx264、AAC、MP4 muxer |

未改系统、注册表、全局包、仓库依赖或 lockfile。Wheel 与运行时只保存在 ignored `temp/release-demo-zh/`。root 已明确授权固定版本可信 PyPI wheel 的隔离下载/解包。

官方元数据：[PyPI 0.6.0](https://pypi.org/pypi/imageio-ffmpeg/0.6.0/json)。实际下载 Windows wheel `imageio_ffmpeg-0.6.0-py3-none-win_amd64.whl`，31,246,824 bytes。实际 SHA-256 与官方元数据完全一致：

```text
02fa47c83703c37df6bfe4896aab339013f62bf02c5ebf2dce6da56af04ffc0a
```

隔离 `ffmpeg-win-x86_64-v7.1.exe` SHA-256：

```text
2ce797a0f88d7f067180338fb227f7b1928ea727bd9a4d7a1d022f7c52af71a3
```

## 复现短样片

在本独占 worktree 根执行。输出目录必须是本树 `temp/release-demo-zh/` 的子目录，已存在时脚本拒绝覆盖，改用新证据目录。

```powershell
$demoPython = 'C:/Users/KAIR/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
$ErrorActionPreference = 'Stop'
& ./scripts/demo-video/synthesize.ps1 -Timeline docs/demo-video/sample.zh-CN.json -OutDir temp/release-demo-zh/sample-voice-new
& $demoPython -B scripts/demo-video/render.py --timeline docs/demo-video/sample.zh-CN.json --audio-dir temp/release-demo-zh/sample-voice-new --out temp/release-demo-zh/sample-new
if ($LASTEXITCODE -ne 0) { throw 'MP4 render failed' }
& $demoPython -B scripts/demo-video/verify.py --video temp/release-demo-zh/sample-new/chain-sample.zh-CN.mp4 --out temp/release-demo-zh/sample-check-new
if ($LASTEXITCODE -ne 0) { throw 'MP4 verification failed' }
```

本机已有隔离 runtime。若另一个空 worktree 需要同版本，先下载这一确切 [Windows wheel](https://files.pythonhosted.org/packages/2c/c6/fa760e12a2483469e2bf5058c5faff664acf66cadb4df2ad6205b016a73d/imageio_ffmpeg-0.6.0-py3-none-win_amd64.whl) 至 `temp/release-demo-zh/`，用 `Get-FileHash -Algorithm SHA256` 核上述值。然后仅在这个目标目录解包：

```powershell
& $demoPython -m pip --isolated install --no-index --no-deps --target temp/release-demo-zh/runtime temp/release-demo-zh/imageio_ffmpeg-0.6.0-py3-none-win_amd64.whl
if ($LASTEXITCODE -ne 0) { throw 'Isolated runtime extraction failed' }
```

不自动回退到全局安装或系统修改。找不到中文语音/字体/Pillow/编码器时，报告缺少的具体组件；最终不以无声视频或单独网页代替交付。

## 口播与字幕预演

```powershell
& ./scripts/demo-video/synthesize.ps1 -Timeline docs/demo-video/release.zh-CN.json -OutDir temp/release-demo-zh/release-voice-new
& $demoPython -B scripts/demo-video/render.py --timeline docs/demo-video/release.zh-CN.json --audio-dir temp/release-demo-zh/release-voice-new --out temp/release-demo-zh/release-narration-new --narration-only
if ($LASTEXITCODE -ne 0) { throw 'Narration preparation failed' }
```

这一步只生成 WAV、SRT 和 `NARRATION PREPARED / FINAL NOT RECORDED` 收据，不创建最终视频。当前 Huihui Desktop rate=1 实际预演 **127.267 秒 / 26 个字幕段**；rate=0 首预演 138.367 秒原件仍保留。`subtitles.zh-CN.draft.srt` 是 rate=1 的实际 cue 边界；画面剪辑后的人工同步尚待完成。字幕每次至多两行，48px，置于 1080p 画面底部 180px 安全区。每段结尾有 120ms 间隔；场景时长不足以容纳语音时自动加长，绝不截断口播。

## root 录屏到最终成片

1. root 接受 Tasks7–9 与真正 main 最终验收，准备全新私有合成演示数据。S01–S10 全部录制当前实际产品，AI 相关片段持续标明“合成演示数据 · 测试模型”。不触碰用户当前业务库/Key。不录 DevTools、日志或桌面通知。
2. 每个镜头原文件复制到本树 `temp/release-demo-zh/captures/`，记录 SHA、实际 main HEAD、操作与证据出处。尽量提供 1920×836 产品区域录屏；成片顶部 64px 专放合成/模型标识，底部 180px 专放字幕，不覆盖产品区域。不同尺寸按比例适配，禁止拉伸。建议每段多录 2–3 秒，真实等待可由 root 先按真实切点整理成片段。
3. 将 JSON 副本放 `temp/release-demo-zh/final-plan.json`，填每段 `capture`、40 位 `acceptedHead`、`status=RECORDED`；AI 场景填 `modelDisclosure=测试模型`。顶层设 `status=RECORDED` 与 `finalAcceptance={"owner":"root","tasks7to9Accepted":true}`。该记录由 root 的实际验收支持，脚本字段不替代独立内容裁决。
4. 使用实际计划重新合成 WAV（JSON hash 改变后必须重新生成语音收据），再运行 `render.py`；省略 `--narration-only`。最终分支要求每段真实录屏，不允许 title/fixture 占位。录屏比口播短时明确失败，不能冻结画面伪造操作。
5. `verify.py` 实际全量解码视频/音轨，独立 OpenCV 检查尺寸、帧率、帧数，提取三个 PNG 和 PCM 波形指标。最终另逐镜头视觉审查、真实播放器打开、完整听感与字幕同步审查；确认约两分钟、中文无乱码、界面/字幕无遮盖、模型标签诚实。抽三帧不代替最终全片内容审查。

成片输出是 `jdlens-introduction.zh-CN.mp4`，另有 WAV、SRT、编码日志、render/verify 收据与原片 SHA。以上全在 ignored temp，不进 Git；只提交文本源和脚本。最终制作完成也不自动创建 Release、公开部署或上传视频平台。
