# 中文产品演示成片

2026-10-13，主持人 `/root`。**实际 MP4 已制作并完成技术核验**，原准备样片不作为本次交付。

桌面文件：`C:/Users/KAIR/Desktop/JDLens-V2-中文功能演示.mp4`。时长 **230.1 秒（3 分 50 秒）**，8,168,825 bytes，1920×1080、30fps、6,903 帧、H.264＋AAC；27 段简体中文字幕和离线普通话配音，声音未加速、未截断。SHA256：`d0db3adc8d4e4457b8249bfe02e16ecdb097a7eec23d5e5af366b15dbcc150a3`。桌面副本与核验原片哈希相同。

十段实际产品录屏：首页进入工作台、全面事实母版、按 JD 定制、自由选卡、原文生成/自动保存/单独编辑、可选方向建议和整份表达、模板/Letter/实际 PDF 下载、关联自定义简历与投递视图、题库/自我介绍/文字模拟面试、ZIP 备份/掩码配置/隐私。全部来自接受后的正式 main `ef2ee9823d5f0d1ff1d463b561feabc36ee39873`；生产源与最终受测 `85d7e2a143d73ff5a3496448f1fc07cc1c3dabd8` 相同，组合源 `d41fe371066a25528020d72da3cf82fa11e56f83`。录制期间 HEAD 固定且干净。

专用私有浏览器 `jdlens-demo-zh`，人物/机构/学校/内容全部合成，未读取用户浏览器业务库或真实 Key。持续显示“合成演示数据”，AI 段另显示“测试模型”。新 API-13 使用正式 Fastify＋本地合成 Provider；旧 AI 路径使用正式 fixture 测试模型，不冒称真实付费厂商连通。模拟面试 fixture 的模型标识与当前测试配置不一致时，产品自己的模型变更提示仍保留。

## 实际核验

- 所有十段录屏有真实 UI 操作完成日志、原生 0 和逐片 SHA 收据；保留全部真实操作，画面加速不超过 1.4 倍。未以文字卡片、静态截图或伪造 UI 代替产品录屏。按逐段 WAV 边界烧录字幕；不声称每个动作都与口播逐字对齐。
- FFmpeg 分别对完整最终视频、完整最终 AAC 音轨解码，均原生 0、错误日志空。OpenCV 独立验证尺寸/帧率/帧数；实际音轨 230.101333 秒，与视频差 0.001333 秒，RMS 1433.293、peak 31176，非静音。
- 实际最终文件抽出全部十场景、首中尾及面试结束帧，root 已目视检查总览和代表全尺寸画面：产品内容真实、中文完整、字幕安全区与合成/测试标识清楚。离线 zh-CN 自由听写识别实际解码音轨，31 段/450 个汉字；未提供预期稿或联网。此为音轨技术证据，不冒称真人全片试听；人工听感与播放器实际播放验收未另作结论。Codex 文件预览请求返回 queued，不能记为已播放。
- 录制期间实际下载的 PDF 独立 pypdf 解析：Letter 612×792、一页非空可提取中文文字、零图片页。实际 ZIP 导出含两份独立 CustomResume；原母版完整 JSON 与录制前相同，模拟面试第一轮回答与反馈确实保存，未停留于点击动作。
- 首私有浏览器恢复、设置控件定位、备份文件名辅助脚本的错误原件保持，只修录制装置，不改生产/业务断言。最后私有浏览器 console error 实测 0。

原件都在主仓 ignored `temp/release-demo-zh/`：`captures/*-receipt.json`、`real-capture-plan-proof.json`、`edited/editing-receipt.json`、`final-voice/tts.json`、`final-video/{render-receipt.json,subtitles.zh-CN.srt}`、`final-check/{verify-receipt.json,chinese-audio-independent.json}`、`scene-review/`、`actual-demo-pdf-independent.json`、`actual-backup-independent-v2.json`、`final-delivery-receipt.json`。时间轴/TTS SHA：`c4d4bb9f34f7399260b6c4dc540fa3c5ddf71af517c3c02afecf4a5cbf23cdda`。本地制作链源码已在 `scripts/demo-video/`，没有全局安装或项目依赖变更。

本次交付成片位于桌面，不把大型媒体或临时证据加入 Git，不自动上传平台、发布 GitHub Release 或部署。额外后台启动普通 API 的自动审批返回 `blocked by policy`，该辅助启动未执行；已运行的主线 Web 与视频专用服务不受影响，原文组装可直接试用。正式 AI 试用需使用项目现有启动脚本及自己的设置；本次不调用付费模型。
