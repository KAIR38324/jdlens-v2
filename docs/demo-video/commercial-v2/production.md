# 商业宣传片连续动效版：制作与核验

完整片：70 秒、1920×1080、60fps、H.264/AAC。中文屏幕内容，原创配乐与动作声音，无配音。全部人物、经历、岗位与投递状态为产品能力示意。用户已实际批准 18 秒加强版的动作风格，并授权继续完整片。

## 制作源与边界

- `scripts/demo-video/commercial-cinematic.py`：当前连续动效完整片。首 1080 帧只读解码并复用已批准样片，随后按时间函数绘制内容；经历纸带、共享字句换位、证据取景、纵深翻阅、折纸与对话承担内容关系。两处章节连接已加入跨边界的共享位置迁移。
- `scripts/demo-video/commercial-film.py`：保留的旧完整片及当前基础图形/声音工具。旧片后半段的营销表现被用户拒绝，当前源只复用工具，不调用旧章节画面。
- `scripts/demo-video/motion-advanced.py`：冻结的已批准透视/曲面动作；完整片不得为增加后续内容而修改它。
- `scripts/demo-video/motion-anchor.py`：冻结基础字体、颜色、经历原文和几何图形。
- `scripts/demo-video/verify-cinematic.py`：当前完整视频与音轨实际解码、4200 帧规格、50 个实际代表/邻帧、批准首章像素对照与分章音轨非静音核验。旧核验器保持历史原件。

使用现有本地 Python、Pillow、NumPy、OpenCV 与 FFmpeg，不修改项目依赖。不启动产品服务，不操作用户浏览器、业务库、API Key 或付费厂商。

## 当前主机命令

从 `C:/Users/KAIR/Desktop/JDLENS-V2` 用 PowerShell 执行。输出目录必须是尚不存在的 ignored 专用路径，旧视频、编码错误与核验原件保留。

```powershell
& 'C:/Users/KAIR/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -B scripts/demo-video/commercial-cinematic.py --out temp/release-demo-zh/commercial-v2/cinematic-reproduction --ffmpeg C:/Users/KAIR/.codex/worktrees/release-demo-zh/JDLENS-V2/temp/release-demo-zh/runtime/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe --anchor temp/release-demo-zh/commercial-v2/advanced-v2/jdlens-advanced-motion.zh-CN.mp4

& 'C:/Users/KAIR/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -B scripts/demo-video/verify-cinematic.py --render-folder temp/release-demo-zh/commercial-v2/cinematic-reproduction --ffmpeg C:/Users/KAIR/.codex/worktrees/release-demo-zh/JDLENS-V2/temp/release-demo-zh/runtime/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe --anchor temp/release-demo-zh/commercial-v2/advanced-v2/jdlens-advanced-motion.zh-CN.mp4
```

需要此前保留的实际批准样片 SHA256 `1e54c80c8e6fea78cc01d38669255b90edab9aa3a685106dddc0f1e6c37856a6`；基础源 `04ea62554f4ec66e11a2e53009e397dab46ac31c58701725d6622823cf5ff901`、加强源 `67324e50d2bfe298e4ce067f86111d12cb1a0fa7faf749cae61f9958a5c8c3db` 和旧完整片工具源 `3e6ac4a61f7c141d392599935a6a8845bc27efbe50b870138203d5af47b8f224` 身份必须一致。生成器在启动前与编码完成后检查来源，核验器再与实际文件对账。

本机最终 `cinematic-v2` 使用保全的 `cinematic-v1` 成片作为未改章节素材，只重新绘制 23.6–26 和 33.3–35 秒共 246 帧，批准首 1080 帧仍直接读取原样片。一次性工具在 ignored `render-cinematic-bridge.py`，严格锁定新源 a69b8c6c、旧源 0b898c7c、旧片 54ddcea8 与三个冻结工具源；12 个未改场景由旧新源实际绘制后逐像素一致。完整 4200 帧重新编码，方法与工具 SHA 写入实际收据。上方命令可从当前源正常全帧重绘相同动作；压缩输入不同，不能承诺新导出与交付文件字节一致。

## 核验范围

技术核验不替代用户审美和真人试听。完整成片另由独占分支/工作树中的独立评审读取真实 MP4 的代表和相邻帧，检查可读性、透视、字形/标点、留白、转场与产品语义，并按 [重制要求](./CINEMATIC-REVISION.md) 判断动作是否承担内容关系。首次检查登记 A01 两处共享文字硬切；只做一次有限修复及桥窗口入口/出口直接复查。使用 Python MP4 渲染器，网页演示的 TypeScript/CSS/narrations 门禁不适用，不捏造这些检查。

首 `full-v1` 在 44.8 秒出现 Pillow 空白字形 mask 错误，原生退出 1；该 partial 和失败收据保留，不作为完整候选。修复只在完整片本地文字 helper 保持空白宽度但跳过空白绘制，取整字形基线并约束缓动范围；原失败帧及其附近 60 帧恢复，已批准样片源不变。

生成的视频、WAV、PNG、收据与临时工具均留在 ignored `temp/release-demo-zh/commercial-v2/`。GitHub 同步制作源和媒体文档，桌面交付可播放 MP4；不自动创建 Release、部署或上传视频平台。
