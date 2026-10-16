# Windows 桌面版与首发收尾：新窗口交接

核验日期：2026-10-16（Asia/Shanghai）。这是交接时的固定快照；动态状态只维护在 INTEGRATION-STATE.md，接管时以实时 Git 为准。

## 1. 给用户和接任 AI 的结论

用户已要求“开始制定计划并执行开发”，现在决定在新窗口用更强模型完成桌面版及初版发布前收尾。本窗口已停止桌面作者，移交现有干净分支。不要再次询问是否开始开发。

**桌面版尚未实现。** 当前仅完成需求讨论、初步技术核查及独立工作树创建；apps/desktop、不依赖开发环境的 EXE、安装包、桌面测试均不存在。两份计划文件也尚未创建。不得把已有网页功能、已建分支或这个交接文档说成桌面版完成。

目标：交付可安装、可双击启动、用户不必安装 Node/pnpm/数据库的 Windows 桌面求职工作台，并完成有限、可验证的首发准备。用户计划在本版本完成后进行初版发布；**这不等于现在授权推送、创建 GitHub Release、公开仓库或部署**。

首发缺口、优先级和发布门槛见 [WINDOWS-FIRST-RELEASE-READINESS.md](WINDOWS-FIRST-RELEASE-READINESS.md)。功能实现完成、可本地试用、可以对外发布是三个分别验收的状态。

## 2. 已确认的产品决策：不能重开或改掉

- 唯一事实来源是用户的简历母版；不预先维护“事实层＋方向表达层”两套母版。
- 两条操作路径并存：
  1. 母版＋JD → AI 匹配/改写 → 用户逐条审阅采纳 → 独立定向版本。
  2. 新建并命名 → 勾选完整经历卡片、项目、技能等 → 可选方向 → 可选建议/整份 AI 表达 → 可选预览调整 → 自动保存独立自定义版本。
- 无 JD、方向、Key、AI 或外网时，可以直接按原文生成事实简历。只填写方向不能触发网络、自动改写或自动改变勾选；建议需主动采用。
- 用户喜欢完整经历卡片，也喜欢一次生成整份草稿；经历本身适用方向与经历的方向化表达是两条维度，后者在组装时按需生成。
- 自动保存；稳定资产 ID；独立版本编辑不回写母版。保留取消/迟到隔离、事务、CAS、历史快照、旧备份兼容等已验收行为。
- 首页/工作台入口要明显；桌面首次启动应有明确的“开始使用/简历库/新建自定义简历”路径。
- 用户是非科班产品经理，解释“现在能做什么、还差什么”；不要反复只说在继续、给无依据百分比或虚构交付时间。

这批 CCR-13 网页功能已经完成且通过主线本地试用门槛，不是要从头重新开发自定义简历。

## 3. 数据库和后端：已向用户解释的方向

现有本地数据库是 **IndexedDB，通过 Dexie 管理**，不是 SQLite。业务库和 Provider/Key 秘密库分离。相关实现在 packages/local-data；组件通过 gateway 访问，不能另造第二套业务真值。

建议首版继续复用 IndexedDB，将其保存在 Electron 的稳定、持久用户配置目录中。不因为“做成 EXE”而整体迁移 SQLite，也不要求用户安装任何数据库。若后续有确凿理由要更换持久层，先提交迁移设计、兼容性和恢复证明，不能边开发边悄悄替换。

仍需要现有 API 的解析、抓取与 AI 调用能力；建议随应用内置一个**本机无状态服务进程**，由应用自动启动和退出。它不是云服务器或业务数据库，不持久化用户业务数据/Key。

“资料保存在本机”不代表 AI 从不外发：用户主动调用在线 AI 时，请求所需内容与 BYO Key 仍发送到用户配置的 Provider。文本/文件解析与外网 AI 应分别说明、分别验证。网页资料不会自动出现在 Electron 中，使用现有备份导出/导入迁移；不读取用户浏览器私有 profile。

**实际安全差距：** packages/local-data/src/db/secrets.ts 明确说明当前秘密库是明文 IndexedDB、不是加密。首发需完成桌面 Key 保护设计或明确限制持久化方式，详见首发清单；不能宣传已经使用系统凭据库。

## 4. 接管时的 Git 和责任边界

| 项目 | 交接核验值 |
| --- | --- |
| 权威主仓 | C:/Users/KAIR/Desktop/JDLENS-V2 |
| 主分支 | main |
| 写本交接前的 main | 46d1046e69c5755b7aef1439dc8aa7f9a68d07bc，clean；只比远端多一份桌面启动记录 |
| 现有桌面树 | C:/Users/KAIR/.codex/worktrees/windows-desktop/JDLENS-V2 |
| 桌面分支 | codex/windows-desktop |
| 桌面 HEAD | b415a1dc8966cd9d3855f76db461769c6fcb2ae8，clean；无新文件/新依赖/提交 |
| 创建操作 | 546abdc1-c92f-4935-9f44-2d67c1037290，completed/attached |
| 旧桌面作者 | /root/desktop_windows_author，已明确 STOP；无运行中的安装/测试命令，不再写文件 |
| 远端 | https://github.com/KAIR38324/jdlens-v2 ，PRIVATE |
| 现场远端 main | git ls-remote 核 b415a1dc8966cd9d3855f76db461769c6fcb2ae8 |
| GitHub Release | gh release list 原生退出 0，返回 []，无 Release/草稿 |
| 冻结 contracts tree | a289d77a3dae28e11ba0c3f4c4360fe66dbdf728 |
| 注册树 | 60 棵，全部逐 HEAD/branch/status 实核 |
| 本地收据 | temp/windows-desktop-handoff-recovery-2026-10-16.json |

本交接提交后 main 会产生新的纯文档 HEAD；这不是生产源变化。接任者先完整核 Git，再认领已有桌面树；不重复创建同名分支/工作树，不 reset/rebase 来“追齐”两份主持记录。需要基线文档时只读主仓或按职责合入纯文档提交。

仅三棵历史脏树，已确认原样保留，**不要清理**：

- pre-uat-qa：e6020c954af4df500448e18844ba67592f888c86；修改 apps/web/e2e/pre-uat-local-privacy.spec.ts 与 docs/prd-v2/PRE-UAT-QA-1-Delivery-Report.md。
- rs3-review：detached 341dac080d2168ba86b542904827719c5a9ae87c；未跟踪 apps/web/app/__tests__/rs3-review-pdf-parity.test.ts。
- uat-a01-review：detached 56da57fab2a618825e009f084a2af614d44368c2；两个未跟踪 apps/web/scripts/uat-a01-*.mts probe。

其他旧树是历史交付/评审树，不作本阶段开发树。不得归档/删除未授权的历史证据。

2026-10-16 14:48 的定向端口检查：3100、3103、4010、4012、31873 无监听；仅是当时快照，不代表永久端口授权。启动前复核，不能终止未知进程。主机为 Windows 11 家庭版 64 位（10.0.26200）。

## 5. 必读资料和恢复顺序

先在主仓完整读取：

1. AGENTS.md。
2. docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md。
3. docs/prd-v2/INTEGRATION-STATE.md。
4. 本交接和 WINDOWS-FIRST-RELEASE-READINESS.md。

随后执行 main HEAD/status、git worktree list --porcelain、git branch -vv、remote 实核，并逐树核 HEAD/branch/status。实时 Git 高于历史快照，未提交内容是进行中，作者自报是候选。

实施前完整读取：

- docs/prd-v2/PRD-V2.0-P00.md（含批准的 CCR-13）。
- docs/prd-v2/TRD-Frontend-V2.0.md、TRD-Backend-V2.0.md。
- docs/prd-v2/M0-Contract-Freeze-Report.md、M0-Contract-Decision-Log.md。
- docs/prd-v2/RESUME-ASSEMBLY-PRD.md、RESUME-ASSEMBLY-CCR13.md。
- docs/prd-v2/RESUME-ASSEMBLY-TRIAL-ACCEPTANCE.md。
- docs/VERSIONING.md、README.md、SECURITY.md、CHANGELOG.md，结合首发审计识别其中陈旧陈述。
- 修改 Next 路由/配置/handler/build 前，先读该树安装版本的 node_modules/next/dist/docs 对应指南，尤其 output standalone。

权威 PRD > 获批决策 > 冻结共享契约 > TRD > 实现。2.0 冻结与批准并行的 2.1 均不可私改；不要手写 DTO 语义副本。**禁止读取 C:/Users/KAIR/Desktop/JDLENS 旧仓库作参考。**

旧 STATE 已全文归档至 INTEGRATION-STATE-ARCHIVE-2026-10-16-PRE-DESKTOP.md，仅按仓库规则统一 LF 换行，SHA256 3a9cb78efacfa95207d232ee4a380437e4a3987d2744244509d97ccac6f641c9。原物理字节另保存在本地 temp/windows-desktop-handoff/integration-state-pre-desktop.original.md（SHA256 9d8fd04dae7f466e76af49dc6162ebb89292ac84722fc0aa3e13f4c86037f295）。只在定位旧证据时按需阅读，不按旧 OPEN 记录重启已经关闭的任务。

## 6. 技术核查结果：事实与待验证建议分开

已只读核实：

- apps/web 是 Next.js 16，next.config.ts 已 output standalone，tracing root 指仓库根；已有生产构建不等于可移植桌面包。
- standalone 默认不自动带 public 和 .next/static，打包需要显式携带。本机主仓已有安装版 Next 文档可读。
- packages/contract-client 的 exports 指向 TS 源；API 当前 node dist/server.js 不能据此认定脱离 monorepo 就能运行。
- API Prompt 使用 import.meta.dirname 相对资源；API-13 读取 packages/contracts/schemas/v2.1。完整 Prompt/Schema、PDF.js worker/标准字体与动态 import 的资源闭集尚未验证。
- API 无状态，前端 API base 默认同源；运行时覆盖配置优先级更高，需避免把桌面请求误送旧 Web/mock API。
- 根 pnpm 10.5.2，onlyBuiltDependencies 当前仅 esbuild；现有 overrides 不得因桌面打包顺手删改。

建议方案，尚未实现/验证，不是冻结技术契约：

- Electron＋Windows x64 per-user NSIS 安装包；新增 apps/desktop，复用现有 Web/API/domain/local-data。
- 内置 Node runtime，例如经验证的 Electron utilityProcess 运行服务；不依赖目标机器 Node/pnpm/开发脚本，不打开终端。
- 稳定同源本机 gateway（候选端口 31873）转发 /api、/health 至 Fastify，其余至 Next；内部端口与公开数据 origin 解耦。也可在设计中论证其他同等稳定、安全方案，不强制这个端口。
- 固定 appId/userData/持久 partition 和存储 origin。端口冲突需清楚报错；不能悄悄换源造成“资料丢失”、连接未知服务或杀未知监听。
- 单实例、启动就绪检查与有限超时、清楚失败恢复、所有自有子进程退出回收；防孤儿服务和无界重启。
- loopback-only、Host/Origin 精确验证，以及每次启动的应用会话凭据；凭据仅用于本机入口，不进 Provider、日志/URL/备份。内部 API 不能绕过入口保护暴露无认证访问。
- renderer sandbox/contextIsolation 开、nodeIntegration 关；尽量无 preload bridge。必要 bridge 狭窄且验证 sender，不暴露任意文件/命令/任意 URL 打开能力。
- 对新进程继承环境使用最小白名单，不把开发机代理、mock 开关、Provider Key 或调试开关带进发布包；网络代理的用户需求单独按实际配置验证。

调研过 Electron 44.8.0 / electron-builder 26.15.3 / esbuild 0.28.2 的 registry 元数据，但没有安装或锁定这些新依赖。新窗口应核兼容性、官方支持范围与漏洞状态后锁定准确版本，不顺手升级全仓。

## 7. 下一动作和有限执行顺序

**唯一即时动作：** 在已有桌面树进行短程资源/启动可行性验证，随后写并提交下面两份计划，再实施。两文件目前不存在，不能当成既有批准计划：

- docs/plans/2026-10-16-windows-desktop-design.md
- docs/plans/2026-10-16-windows-desktop-implementation.md

计划应写明准确改动文件、资源布局、生命周期、数据/Key 边界、验证命令、安装包产物和每个完成门槛。用户已批准继续开发，本阶段内部技术复核由接任主持人完成，不重复等待“是否开工”。

| 阶段 | 交付结果 | 必需证据 |
| --- | --- | --- |
| D0 方案与资源核查 | 确定运行时/打包闭集、存储与安全边界、有限任务计划 | 安装版文档、最小可移植资源验证、设计/实施计划提交 |
| D1 桌面启动闭环 | 独立窗口、就绪后进入工作台、单实例、可见启动错误、退出清理 | 实际 Electron 启动/重启/冲突/子进程失败/退出测试 |
| D2 生产资源打包 | 正式 Next 与真实 Fastify 离开源仓也能工作 | 字体/模板/Prompt/Schema/PDF.js/静态资源缺失负例与完整包实际调用 |
| D3 本地资料与 Key | 稳定 profile、备份迁移、版本保留、首发 Key 方案 | 重启/升级原数据一致，秘密不进备份/日志，独立负例 |
| D4 安装包与全链路 | 真正 Setup.exe、真实产品流程，独立复审及主线回归 | 全仓无缓存门禁、实际 packaged Electron/安装版、合成 AI 正反例 |
| D5 首发准备 | 版本/文档/许可/CI/已知限制/升级恢复/发布候选 | 首发清单逐条状态、SHA256、发布候选说明、待用户批准的最终外部动作 |

允许本地 Conventional 提交，经独立复审后由主持人本地合并。默认新增 apps/desktop、docs/desktop、上述计划，以及最小根 manifest/锁/忽略项/CI；Web/API 若确有桌面适配缺口，先在计划列精确文件和理由，再单独实现/审查，不能顺便重写业务。

一名 agent 一树一分支，不共写；采用子 agent 时明确 owner、写域和 STOP 点。正式 QA 测试作者不得自行修复或裁决其发现的生产缺陷。作者自测/TDD不是独立接受；主线只由主持人记录 PASS/REVIEWED/merge/状态。不做无限 fuzz 或重新审阅已关闭里程碑。

## 8. 旧验收基线与本次必须新做的检查

原生产组合 d41fe371066a25528020d72da3cf82fa11e56f83；精确受测 main 85d7e2a143d73ff5a3496448f1fc07cc1c3dabd8：

- contracts、全仓 check、build:e2e、完整 browser、清 E2E 标志后的 normal build 全部原生退出 0。
- 五阶段均 0 cache；Web 641 / domain 295 / local-data 209；normal 20 路由。
- 原完整 Chromium 245＝244 普通通过＋T21a 预期失败 1；0 unexpected/skipped/flaky。不能写成 245 项普通通过。
- T19 历史快照、T28 清空词、CCR-13 Tasks1–9、PDF 预览一致性/性能/装饰缺陷均关闭，不重启。
- T21a、ARCH-SSE-01 与 Task8 B01 仍有明确历史边界，首发如何收口见发布清单。
- 真实付费厂商、全新干净 Windows/实际桌面安装包、部分跨浏览器/读屏/打印等不在这些已通过证据里。

本窗口只做交接文档和只读状态/源码核对，**未运行桌面 baseline、安装依赖、全仓门禁或桌面 E2E**；不得将原网页证据移作桌面 PASS。

新实现需按影响运行包级五门禁，并在候选/真正 main 上运行有限必要的无缓存全仓检查、关键行为与原完整浏览器回归。正式构建必须真正移除 E2E/mock 环境变量；PowerShell 用 Remove-Item Env:变量名，不用 .NET SetEnvironmentVariable(name,$null) 假定变量不存在，之前此处踩过坑。

Electron 实际回归用独立 profile/合成资料和本地合成 Provider；不动用户 Chrome/IAB 库、真实 Key 或个人简历。目标 EXE 从离开源码目录的安装路径运行；覆盖资料→新建自定义原文/可选 AI/JD 逐提案→编辑自动保存→重启→真实 A4/Letter 多页中英 PDF→备份导入导出→投递历史/面试关键链。AI 取消、网络错误、Key 隔离和 SSE 迟到有独立负例。

真实干净机器/VM、真实厂商或人工 UAT 无环境时标 NOT RUN，留下具体待验收项，不能用开发机或 mock 冒称。真实付费调用、用户秘密和公开发布需要对应授权；先完成其余可自动执行工作。

## 9. 首发边界、视频规则和交付

- 当前仓库是私有；无 Release。不擅自改公开、推送、打 tag/Release、部署、配置付费签名或上传制品。
- 用户希望重要批次完成后主动总结并询问是否推送。先完成具体、可审成果再问，不逐提交询问；对同批已授权动作不重复确认。本桌面批次没有推送授权。
- 产品版本与冻结契约版本分离：当前根 2.0.0-alpha.0；遵循 docs/VERSIONING.md，不因“第一版发布”随意改成 1.0 或擅称稳定 2.0。
- 首发优先做稳定 Windows 安装版、数据安全、真实安装/升级验收和清楚文档。云账号/同步、支付、Mac/Linux、便携版、自更新服务均不自动扩进本次。
- 所有视频、制作源码、制作说明继续**仅本地**；docs/demo-video、scripts/demo-video 已被 ignore，28 个原文件仍本地保留。不得重新 git add -f 或包装进桌面安装包。旧 Git 历史无需改写。
- EXE/安装包/缓存与合成测试资料本地 ignored；功能代码、测试与必要产品文档可纳入 Git。安装包作为 Release 资产需未来明确发布授权，不能将大二进制提交 Git。
- 完成后交付本地 Setup.exe、校验和、中文使用/迁移/升级说明、独立复审/主线验收记录和有限已知限制；先让用户能真实安装试用，再提交对外发布审批。

## 10. 可直接复制到新窗口的提示词

先选择 C:/Users/KAIR/Desktop/JDLENS-V2 为项目目录，然后发送：

> 你接任 JDLens V2 桌面版与首次发布收尾的项目主持人和集成负责人，请自主完成计划、开发、独立复审、本地合并、真实安装包与主线回归，并准备首发候选。
>
> 在 C:/Users/KAIR/Desktop/JDLENS-V2 完整读取 AGENTS.md、docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md、docs/prd-v2/INTEGRATION-STATE.md、docs/prd-v2/WINDOWS-DESKTOP-HANDOFF.md 和 docs/prd-v2/WINDOWS-FIRST-RELEASE-READINESS.md；核 main 与全部工作树及远端，再读 PRD、两份 TRD、M0 和已批准 CCR-13。不得读取旧 JDLENS 仓库。
>
> 桌面版尚未实现，两份计划尚未创建。旧作者已 STOP，已有干净树 C:/Users/KAIR/.codex/worktrees/windows-desktop/JDLENS-V2，分支 codex/windows-desktop，起点 b415a1dc8966cd9d3855f76db461769c6fcb2ae8。核验后认领，避免重复建树；main 仅做主持记录和经复审的集成。先做短程资源验证、提交设计与实施计划，然后立即分批开发，不再问我是否开工。
>
> 首版采用已讨论的 Windows/Electron 复用方案；业务继续本机 IndexedDB/Dexie，内置无状态本地 API，不要求用户安装 Node/数据库。保留唯一事实母版、已有 JD 流程与新建自定义简历的原文/可选 AI/自动保存全部行为。处理稳定数据目录和 origin、Key 保护、启动/退出/异常、备份迁移与覆盖升级不丢资料、真实生产资源和 PDF 打包。技术细节以读库和验证后的计划为准，不迁移 SQLite、不重写已验业务。
>
> 以首发清单为有限收尾范围，核对已有文档/许可/版本/CI/安全及已知 SSE 风险，区分本地可试用与正式可发布。使用独立工作树的复审者，不以作者自报代替 PASS；QA 作者不能自行修复或裁决自己发现的生产缺陷。保持冻结契约和旧断言/预算，不以 skip、延长超时或无限扩审拖延交付。全仓无缓存、原浏览器回归和实际 packaged/installed Electron 都要有证据；未执行项如实记录。
>
> 允许本地提交和独立复审后合并。未经我另行明确授权，不 push、打发布 tag、创建/发布 GitHub Release、改仓库公开、部署或使用付费签名/付费 Provider。先做出完整可审的发布候选，再集中向我确认最终外部动作。视频及其源码/说明全部仅保留本地。请用通俗中文持续说明进展，不因为完成一小段就自行结束开发；需要人工验收或发布决策时，先完成所有不依赖该决定的工作。
