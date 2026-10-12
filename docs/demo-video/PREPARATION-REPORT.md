# 中文视频准备交付记录

2026-10-12，作者 `/root/release_demo_zh_author`。状态：**PREPARATION CANDIDATE / FINAL NOT RECORDED / STOP**。root 独立内容与样片复核尚待执行；本记录不是产品 PASS、最终视频完成或公开发布结论。

## 身份与边界

- 唯一树：`C:/Users/KAIR/.codex/worktrees/release-demo-zh/JDLENS-V2`；分支 `codex/release-demo-zh`；起点 `9c89dc54fc1f556fd216fd0d6c0e34d90d3f7298`。
- 文案提交：`a1db6decc778b67b00e718415a75aab649f22601`，`docs(demo-video): prepare Chinese narration and factual shots`。
- 脚本提交及实际受测 HEAD：`af2f0a2fc1e2af937d4878ff67d4f48d09debc06`，`feat(demo-video): add offline MP4 production chain`；v3 渲染/验证前后 HEAD 相同。其后本报告是仅文档追加；最终候选精确 HEAD、clean 和路径清单由现场 Git 与 `temp/release-demo-zh/delivery-receipt.json` 记录。
- 只写 `docs/demo-video/`、`scripts/demo-video/`；大型工件和第三方运行时仅本树 ignored temp。没有 apps/packages/契约/root 配置/lock/主持记录变化，不写其他树，不合并、推送、Release、部署或上传。
- 已读本树 AGENTS、main 最新主持状态/正式派工、批准 V2 PRD 与自由组装增补、相关前后端 TRD/M0、主持手册以及已接受 QA、Tasks5–6 报告必要范围。没有访问旧 JDLENS、用户浏览器业务库/Key/订阅/私人文件；没有启动应用服务或浏览器。

## 当前具体交付

约两分钟中文口播、26 段中文字幕、十个镜头的事实出处和实际录屏要求、独立版本/两种入口/可选 AI/投递与面试/本地数据与 BYO Key 的清楚边界。计划预算 120 秒；Huihui Desktop 离线 rate=1 实际口播与间隔 **127.267 秒**，不是已录制成片时长。SRT 由实际逐段 WAV 边界生成。首 rate=0 138.367 秒预演仍保留，无声音变速或截断。

脚本生成真实 MP4，并明确区分 `--narration-only` 的 WAV/SRT 准备。最终分支必须有 root 已接受 main 的真实录屏及精确 HEAD；当前 placeholder 不能生成最终视频。合成/测试模型标识与字幕使用产品区域之外的专门安全区，不制造假产品 UI。

## 实际短样片与可复核原件

最终受测样片：`temp/release-demo-zh/sample-v3/chain-sample.zh-CN.mp4`，**16.700 秒 / 1920×1080 / 30fps / 501 帧 / H.264 High yuv420p / AAC LC 48kHz mono**。持续显示“制作链验证样片 · 非最终发布视频”，三张文字卡片没有产品 UI。

MP4 SHA-256：`769109e0b2c7f91ece3b277022e457b0a3db1177d9a9f4a57dbf4d90394a0338`。

- `sample-v3-render.log/.exit` 与 `sample-v3-verify.log/.exit` 原生均 **0**。FFmpeg 对视频和音轨分别全量解码 exit0，两个 decode 日志空；不是只检文件扩展名。
- 独立 OpenCV 读尺寸/帧率/帧数，提取 1.0 / 8.35 / 15.7 秒 PNG。实际 AAC 解码为 PCM，音轨 **16.704 秒**，与视频差 **0.004 秒**；RMS **1808.338**、peak **26882**，不是静音。
- 作者视觉读 v1 三个抽帧：中文完整、底部字幕清楚，无裁切/重叠，样片标签持续可见。v2/v3 同一有限样片重新渲染，不累加案例；MP4 和三张 PNG SHA 均与已读 v1 完全相同，视觉读证按字节身份保留，不虚称另读九张。
- `sample-v3/render-receipt.json` 保存实际字体/FFmpeg/视频 SHA、语音 voice/culture/rate、scene/cue 时码；`sample-check-v3/verify-receipt.json`、`container-info.log`、两轨解码日志、三个 PNG 与 `decoded-audio.wav` 可供 root 独立审查。
- 完整口播 WAV/SRT/receipt：`release-narration-v2/`；语音分段与 TTS 身份：`release-voice-v2/`。26 段 SRT 的文字与 `release.zh-CN.json` 一致。

本机离线中文语音可用，缺口已经解决。原 Playwright FFmpeg 只有 VP8/PNG/WebM；root 明确授权后采用 PyPI 固定 0.6.0 Windows wheel，仅隔离至本树 temp。`runtime-source.json` 保存官方元数据 URL、实际 wheel URL/大小/hash；wheel SHA `02fa47c83703c37df6bfe4896aab339013f62bf02c5ebf2dce6da56af04ffc0a` 与 PyPI 一致，FFmpeg exe SHA `2ce797a0f88d7f067180338fb227f7b1928ea727bd9a4d7a1d022f7c52af71a3`，实际 encoder/muxer 确认 libx264/AAC/MP4。无全局安装或项目依赖变化。

## 有限检查与明确未完成项

- Python 两脚本 AST、PowerShell 脚本解析、两个 JSON 解析、26 个 SRT cue 和 Git whitespace 检查实际成功。没有新增生产测试或修改旧断言。
- `final-not-recorded-v2.log/.exit`：当前最终 JSON 明确 **native1**，`Final NOT RECORDED`，输出目录不存在。该阴性验证禁止假占位成片，不能计产品功能测试。
- 首复合 PowerShell 命令只执行了成功 TTS：误用 `$LASTEXITCODE` 判断 `.ps1`，提前结束，不能作 MP4 渲染证据。随后明确独立渲染与验证完成；所有 v1/v2/v3 原件保留。
- `pnpm run check` 与 workspace gate **NOT RUN**：本候选没有 workspace 代码或依赖变化；视频准备不执行会写契约生成目录的生产全仓链，不把旧门禁当本候选已跑。root 仍负责产品最终门槛。
- **FINAL NOT RECORDED**：S01–S10 全部真实产品录屏尚未提供；Tasks7–9 接受后的真实方向 API/可选 AI UI/完整新 QA 尚待 root；实际录屏输入分支、最终 MP4、最终全片同步/听感/播放器打开检查均 **NOT RUN**。
- 样片已经实际编码且双轨可完整解码；作者未用播放器试听，不声明实际听感通过。root 应独立打开样片并审查声音、内容和字幕。短样片、口播 WAV 或脚本均不替代最终中文介绍 MP4。

完成当前准备后停写，等待 root 的独立复核与后续真实录屏交接，不启动下一阶段、不自行提升状态。
