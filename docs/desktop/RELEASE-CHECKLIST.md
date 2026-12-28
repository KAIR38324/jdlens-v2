# Windows 预览首发检查清单

适用 `2.0.0-alpha.0` / Windows 11 x64 / 未签名。有限预览已于2026-10-21发布，实际接受见[交付记录](RELEASE-CANDIDATE.md)；本清单保留其他环境门槛，不表示全R01–R14均PASS。R01–R14 的权威要求见 [首发准备](../prd-v2/WINDOWS-FIRST-RELEASE-READINESS.md)，最终精确 SHA、制品与结论由集成负责人记录；未运行一律 NOT RUN。

## 本地可复现命令

在完整集成后的仓库根，推荐 Node `24.22.0` LTS、固定 pnpm `10.5.2`。命令失败即停止，保留原生退出码；契约生成/检查与消费者构建串行。

```powershell
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm --filter @jdlens/contracts run check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm --filter @jdlens/domain run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Get-ChildItem Env: | Where-Object { $_.Name -match 'E2E|MOCK|^NEXT_PUBLIC_JDLENS_API_BASE$' } | ForEach-Object { Remove-Item -LiteralPath ('Env:' + $_.Name) }
$env:TURBO_FORCE = 'true'
pnpm run check
$taskCode = $LASTEXITCODE
Remove-Item Env:TURBO_FORCE
if ($taskCode -ne 0) { exit $taskCode }
pnpm --filter @jdlens/web run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm run desktop:package
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm run desktop:smoke -- --verify-only
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

普通 `check` 包括 lint/typecheck/test/test:contract/build。单独的 normal Web build 和桌面 staging 均应移除 E2E/mock/API 覆盖变量；使用 PowerShell `Remove-Item Env:...` 真正移除。`desktop:package` 重建生产资源，禁止 publish；不使用作者局部复用资源的 `--staged` 来证明最终集成包。

上述代码块在任一步失败后停止；保留日志中的原生退出码。仓库 CI 同样以每个 step 的原生结果停止；各 workspace 无 `test:contract` 脚本时明确记 N/A，不能据此跳过根契约门禁。

`.github/workflows/windows-desktop.yml` 仅手动触发，最小 `contents: read`、官方 Actions 固定 commit，不发布、上传制品或接触真实资料/Key。工作流尚未运行，不能把本地构建记作 CI 成功。Actions/Node 下载需要网络；测试使用合成资料，不调用付费 Provider。

固定来源在 2026-10-16 通过官方 GitHub release/tag API 核对；pnpm 的 annotated tag 已再解析为 commit：

| Action | 标签与固定 commit |
| --- | --- |
| [actions/checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| [actions/setup-node v7.1.0](https://github.com/actions/setup-node/releases/tag/v7.1.0) | `949feb2413d6458794dcd2491c4babbbce0c15c1` |
| [pnpm/action-setup v6.1.0](https://github.com/pnpm/action-setup/releases/tag/v6.1.0) | `ea17c68df8912ef543352723c149a84f56e3d413` |

Node `24.22.0` 来自 [Node 官方分发索引](https://nodejs.org/dist/index.json) 的 24 LTS Windows x64 条目。工具链升级需重新核来源/兼容性并独立验证，不能只移动标签而声称锁定版本不变。

## 必须留下的证据

| 范围 | 记录 |
| --- | --- |
| 源与门禁 | 精确 main/candidate SHA、clean 状态、冻结 contracts tree、锁文件、命令/原生码/缓存统计；独立复审结论 |
| 最终制品 | `apps/desktop/release/JDLens-2.0.0-alpha.0-x64-Setup.exe`、`win-unpacked/JDLens.exe`、`SHA256SUMS`、`fuses.json`；版本、大小、SHA256、未签名状态 |
| 资源与许可 | 实际 `components.json`、`resources-manifest.json`、聚合 notices、Electron/Chromium许可；源码外安装路径/零开发链接；缺字体/Prompt/Schema/worker负例 |
| 更新实现与分发 | 当前固定香港源/alpha/长期公钥已启用，旧disabled/0网络仅作既有反控；真实SDK HTTPS下载与冷进程0网络恢复、签名/重放/路径/header/取消反例；主bundle metafile无第三方裸import、原ASAR闭集、updater组件/许可及lazy-val补充来源例外；真实smoke后package.mjs生成的固定schema provenance（非密码学attestation） |
| 数据与核心链 | 安装→母版→无 Key 原文自定义→自动保存/独立编辑→重启→中英多页 A4/Letter PDF→ZIP→投递历史/面试；实际 native IDB |
| 可靠性 | 同轮旧/新真实构建覆盖安装与完整关系比较；卸载重装保留；中文/空格/只读程序路径；第二实例、端口冲突、服务失败/退出清理 |
| 安全与 AI | 非授权 Host/Origin/session/IPC/外链、Key 磁盘/日志/URL/备份负例；合成 Provider 成功/错误/断线/取消迟到/越界事实；SSE哨兵直接回归 |
| 首屏与可访问性 | 空 profile 可见开始/简历库/新建自定义入口；键盘/焦点、100%/125%/150%缩放、reduced-motion；冷启动/性能不降预算 |
| 未验证环境 | 干净用户/VM、真实 Provider/人工资料、读屏/打印/ATS、原 Web全平台/Docker及分发下载链路逐项 NOT RUN 或给原件 |

`--verify-only` 只验证原样 packaged payload 的 ASAR allowlist、资源清单哈希、许可和 fuses，**不启动实际安装 UI，也不证明覆盖升级**。原完整浏览器回归、原生桌面安装/升级和独立接受必须单独运行。历史 244＋1 预期失败不能改记成 245 普通通过；本轮相应修复需真实转绿，不能删旧断言/延长超时/降低预算。

## 外部动作前的维护者决定

- [x] 本轮按既定2.0.0-alpha.0 / Windows 11 x64有限预览发布；自动门禁、真实安装/Key冒烟及公开下载/频道接受已记录，完整人工矩阵等NOT RUN保留，不称稳定2.0。
- [x] 分发渠道采用已建香港OSS固定HTTPS源，源仓保持PRIVATE；私有GitHub Release不冒充公众下载。具体新包上传和频道切换仍按验收顺序执行。
- [x] 本轮既定未签名预览范围已明确，Setup/EXE真实NotSigned；不承诺SmartScreen信誉，不关闭系统防护、不购买证书。
- [x] 普通反馈和安全漏洞分流至 GitHub Issues 与私密漏洞报告。发版前核对[安全政策](../../SECURITY.md)中的入口与仓库设置。
- [x] 用户最新goal明确要求持续收尾到直接发布，覆盖当前既定Windows预览/香港OSS范围必要Git同步及发布；不把工作流或本地打包当作外部结果，精确新包仍须通过验收。

只有本地试用接受、候选证据齐全及外部动作成功核验相应满足后，才分别使用 LOCAL TRIAL READY、RELEASE CANDIDATE READY、RELEASED。没有环境的门槛不能为结束任务而标 PASS。
