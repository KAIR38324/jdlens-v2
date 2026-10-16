# Windows 安装验收记录

状态：桌面作者 D4 候选收据，等待主持独立复审与最终组合安装验收。这里的原生退出码是已执行命令结果，不是作者对全项目作出的 PASS / REVIEWED 裁决。

## 版本、环境与证据范围

- 产品 `2.0.0-alpha.0`，Windows x64，Electron `44.8.0`、electron-builder `26.15.3`。作者环境为 Windows 11、Node `25.6.1`、pnpm `10.5.2`；不能据此声称干净用户或无开发环境机器已验证。
- 资源/补丁候选依次为 `710d142`（本地 PDF 资源）、`4e87494`（普通目录物化）、`231bec5`（部署根与 VCS 裁剪）、`8b5efe6`（精确 PDF.js utility 判定补丁）。本文件对应其后的 D4 打包和作者验收脚本；最终主线组合 SHA 与正式试用制品由主持另行记录。
- 实际 Electron 作者脚本使用 `dist/bootstrap.cjs`、生产 `runDesktop` 与真实 staged API/Next；`appData` 显式指向唯一系统临时目录，使用合成资料。它们运行开发 Electron，不能替代正式 fuses 开启 EXE 的界面验收。
- 生产入口固定 `%APPDATA%/JDLens`、`persist:jdlens-workbench-v2` 与 `http://127.0.0.1:31873`，不读取测试 profile 的环境或 CLI 开关。Windows Electron 实测忽略 `APPDATA` 环境覆盖，因此不能据此声称 profile 已隔离。作者没有创建默认 profile 或启动正式 EXE。
- 主持拥有正式 EXE 的安装与原生 UI 操作。只有启动前确认默认目录不存在，才可使用本轮自建 junction 指向唯一 Temp 合成 profile；已有目录不得读取、替换或移动。结束须复核 link 目标，只移除自建 link，保留 Temp 收据。

## 本轮探索制品

以下是本地探索制品，尚未纳入最终 Key/SSE/Web 组合，不能交给真实资料使用或冒称最终发布候选。

| 项目 | 实际值 |
|---|---|
| Setup | `apps/desktop/release/JDLens-2.0.0-alpha.0-x64-Setup.exe` |
| Setup 大小 | 128,305,769 bytes |
| Setup SHA256 | `22dc569f7e6a8af3260d5284bd801f371674bede77e2bd9e5a000eef9f6d1f5a` |
| 程序 | `apps/desktop/release/win-unpacked/JDLens.exe` |
| 签名 | `Get-AuthenticodeSignature` 为 `NotSigned`；builder 日志的 signtool 阶段不构成签名成功证据 |
| 附件 | `release/SHA256SUMS`、`release/fuses.json` |
| NSIS | assisted、默认当前用户、允许选择目录、禁止提权、无 elevate helper、卸载保留 appData、完成后不自动运行 |

`package.mjs` 始终向 builder 传递 `--publish never`。最终组合必须重新正常构建、打包、计算 hash 并由主持核对；不能沿用本表的探索 hash。

## 已执行的作者门禁

| 检查 | 原生码与实际观察 |
|---|---|
| `pnpm install --frozen-lockfile` | 0，PDF.js 补丁已固定，锁未升级无关版本 |
| API 的 lint / typecheck / test / test:contract / build | 各 0；167 tests、98 contract tests |
| desktop 的 lint / typecheck / test / test:contract / build | 各 0；11 tests、2 contract tests |
| `node scripts/stage-runtime.mjs --built` | 0；生产入口闭集，无运行期 symlink/junction；API 不带 tests/fixtures/evals，依赖包不带 benchmark 与 VCS 占位符 |
| `node scripts/verify-resources.mjs` | 0，所有清单项 bytes/SHA256 匹配 |
| `pnpm --filter @jdlens/desktop run package -- --staged` | 0，实际 NSIS 与 unpacked 程序存在；这是复用已验证构建的作者命令，最终/CI 使用默认正常重建 |
| `pnpm run desktop:smoke -- --verify-only` | 0，ASAR 生产入口 allowlist、完整资源 hash、许可与 modified PDF.js 归因、Electron/Chromium 许可、实际二进制 fuses |
| `smoke-readonly.ps1 <独立Temp资源副本>` | 0，实际拒写 ACL 生效；开发 Electron 三页路由、三份字体与真实 API PDF 200，finally 恢复原 ACL |

静态 smoke 不启动应用，不证明安装、UI、升级或外部 Provider 成功。真正生成最终资源的入口为 `pnpm run desktop:package`；默认先构建 domain/API/正常 production Web，清除 E2E/mock/API override，然后重新 stage。

实际读取的 fuses：`RunAsNode`、`EnableNodeOptionsEnvironmentVariable`、`EnableNodeCliInspectArguments`、`GrantFileProtocolExtraPrivileges` 关闭；`EnableEmbeddedAsarIntegrityValidation`、`OnlyLoadAppFromAsar` 开启。正式 main 同时移除 Chromium remote debugging port/pipe 开关。作者没有降低正式安全设置来适配自动化。

## 外置资源、解析与生命周期

资源复制到源码树之外，再移动到含中文和空格的路径运行。Next 的根配置基于部署后的 `__dirname` 计算；依赖按精确 canonical 上下文物化为普通 npm 目录，冲突版本嵌套、同版本祖先复用；所有 realpath 均在闭集内。

`smoke-lifecycle.mjs <独立资源根>` 实际执行九组，原生码 0：

1. renderer multipart → 真实 Electron gateway utility → API，冻结合成 PDF 200，提取非空文本。
2. 同路径 DOCX 200，合同 blocks 非空。
3. 真正可解析且带 JavaScript OpenAction 的恶意 PDF 返回 `SECURITY_MALICIOUS_DOCUMENT`。
4. 临时移走标准字体后返回 `PARSE_FILE_CORRUPT`，finally 恢复原文件。
5. 二次启动没有第二组 app utility；正常退出后自有服务与监听均退出。
6. 新启动缺 worker 时显示 `DESKTOP_RESOURCES_MISSING`，进入工作台和启动 app utility 均为 0；finally 恢复。
7. 固定端口由本次 fixture 占用时显示 `DESKTOP_PORT_IN_USE`，不终止该 fixture。
8. 终止自有 Web utility 后显示服务错误，回收 sibling 和入口。
9. 从 Electron 自身获取真实 Browser PID 后骤停，两个自有 utility 和入口均退出。

原红保留：Node 解析 200、原 Electron utility 422 `PARSE_FILE_CORRUPT`。上游 PDF.js 将 utility 判为非 Node；精确补丁和修改归因见 `apps/desktop/patches/README.md`。另一次生命周期测具误用 Playwright launcher PID，实际 Browser 仍在，因此没有将该次 timeout 当作生产孤儿；改取真实 Browser PID 后重跑。缺资源的测试只修改作者自有 Temp 副本，不修改交给独立 QA 的不可变资源。

只读资源夹具入口为 `smoke-readonly.ps1 <独立Temp副本>`，仅接受名为 `JDLens-readonly-*` 的普通 Temp 目录，拒绝 reparse point；对本用户施加实际拒写 ACL，验证创建文件失败，finally 恢复原 ACL。本轮实际 `/app/resumes`、`/app/settings`、`/app/interview` 均 200，三份 Noto 资源均 200，真实 utility PDF 解析 200、文本非空，原生码 0。该脚本只验资源目录和开发 Electron；正式安装目录只读与原样 EXE 的结论仍由主持补齐。

## 合成 Provider harness

`smoke-provider-harness.mjs <独立资源根>` 注入既有 `buildApp({provider})` 接口，运行真实 staged API 与真实 gateway HTTP/SSE；Fastify 不另行 listen。它不进入生产 ASAR，不增加发行 env/CLI 开关，不修改默认 SSRF，不连接真实 Provider。

本轮六类原生码 0：success 终态 completed；错误合成 Key 为 `AI_KEY_INVALID`；deadline 为 `TIMEOUT`；合成断线为 `PROVIDER_UNAVAILABLE`；虚构答案事实为 `PARSE_AI_OUTPUT_INVALID`；取消后合成 Provider 故意迟到，客户端仍已中断，后续独立请求正常 completed。每帧校验递增 sequence、当前 requestId、capability 和唯一终态。

这是合成 Provider DI 的服务/传输收据，不是 OpenAI 兼容上游 transport、付费 Provider、正式安装版 AI 业务 UI 或取消迟到的业务库提交验收。已有共享 Web/browser 证据由主持另列，不能换名当安装版证据。

## 仍由最终组合验收补齐

| 项目 | 本文件状态 |
|---|---|
| 原样 fused EXE 的安装、核心 UI、离线本机文件导入、编辑/自动保存、PDF、ZIP、历史、Key 与错误路径 | NOT RUN，由主持 Windows 原生 UI 验收，不依赖 TCP 调试或关闭 fuses |
| 旧候选写合成资料/Key → 新候选覆盖安装 → 重启/卸载重装保留 | NOT RUN |
| 最终程序目录只读运行 | NOT RUN；作者资源目录夹具与正式安装结论分开 |
| 最终 Key/SSE/Web 组合、domain compiled subpath 部署、真正 main 无缓存 check、完整 browser | 由主持组合并记录；不得用本文件旧计数替代 |
| 干净 Windows 用户/VM、实际无 Node/pnpm 环境 | NOT RUN |
| 真实 Provider/真实 Key/付费调用 | NOT RUN，未获授权 |
| 人工打印、读屏、平台矩阵、发布下载链路 | NOT RUN |

作者原始日志与 JSON 在 ignored `temp/desktop-d2` 和 `apps/desktop/.test-profiles`，安装资源与制品也保持 ignored。只把可审源代码和本记录提交到 Git；push、tag、Release、上传、付费仍等待用户确认。
