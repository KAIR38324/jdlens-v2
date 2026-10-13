# 商业宣传片 V2 制作与核验

完整片：70 秒、1920×1080、60fps、H.264/AAC。中文屏幕内容，原创配乐与动作声音，无配音。全部人物、经历、岗位与投递状态为产品能力示意。用户已实际批准 18 秒加强版的动作风格，并授权继续完整片。

## 制作源与边界

- `scripts/demo-video/commercial-film.py`：完整片。首 1080 帧只读解码并复用已批准样片，随后按时间函数绘制完整内容。重新编码有微小压缩损失，不宣称视频字节相同。
- `scripts/demo-video/motion-advanced.py`：冻结的已批准透视/曲面动作；完整片不得为增加后续内容而修改它。
- `scripts/demo-video/motion-anchor.py`：冻结基础字体、颜色、经历原文和几何图形。
- `scripts/demo-video/verify-commercial.py`：完整视频与音轨实际解码、4200 帧规格、实际抽帧、批准首章像素对照与分章音轨非静音核验。

使用现有本地 Python、Pillow、NumPy、OpenCV 与 FFmpeg，不修改项目依赖。不启动产品服务，不操作用户浏览器、业务库、API Key 或付费厂商。

## 当前主机命令

从 `C:/Users/KAIR/Desktop/JDLENS-V2` 用 PowerShell 执行。输出目录必须是尚不存在的 ignored 专用路径，旧视频、编码错误与核验原件保留。

```powershell
& 'C:/Users/KAIR/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -B scripts/demo-video/commercial-film.py --out temp/release-demo-zh/commercial-v2/full-reproduction --ffmpeg C:/Users/KAIR/.codex/worktrees/release-demo-zh/JDLENS-V2/temp/release-demo-zh/runtime/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe --anchor temp/release-demo-zh/commercial-v2/advanced-v2/jdlens-advanced-motion.zh-CN.mp4

& 'C:/Users/KAIR/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -B scripts/demo-video/verify-commercial.py --render-folder temp/release-demo-zh/commercial-v2/full-reproduction --ffmpeg C:/Users/KAIR/.codex/worktrees/release-demo-zh/JDLENS-V2/temp/release-demo-zh/runtime/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe --anchor temp/release-demo-zh/commercial-v2/advanced-v2/jdlens-advanced-motion.zh-CN.mp4
```

需要此前保留的实际批准样片 SHA256 `1e54c80c8e6fea78cc01d38669255b90edab9aa3a685106dddc0f1e6c37856a6`；基础源 `04ea62554f4ec66e11a2e53009e397dab46ac31c58701725d6622823cf5ff901` 和加强源 `67324e50d2bfe298e4ce067f86111d12cb1a0fa7faf749cae61f9958a5c8c3db` 身份必须一致。生成器在启动前与编码完成后检查来源，核验器再与实际文件对账。

## 核验范围

技术核验不替代用户审美和真人试听。完整成片另由独占分支/工作树中的独立评审读取真实 MP4 的代表和相邻帧，检查可读性、透视和翻面、字形/标点、留白、转场与产品语义；作者修复具体阻断后才能记录交付。使用 Python MP4 渲染器，网页演示的 TypeScript/CSS/narrations 门禁不适用，不捏造这些检查。

首 `full-v1` 在 44.8 秒出现 Pillow 空白字形 mask 错误，原生退出 1；该 partial 和失败收据保留，不作为完整候选。修复只在完整片本地文字 helper 保持空白宽度但跳过空白绘制，取整字形基线并约束缓动范围；原失败帧及其附近 60 帧恢复，已批准样片源不变。

生成的视频、WAV、PNG、收据与临时工具均留在 ignored `temp/release-demo-zh/commercial-v2/`。GitHub 同步制作源和媒体文档，桌面交付可播放 MP4；不自动创建 Release、部署或上传视频平台。
