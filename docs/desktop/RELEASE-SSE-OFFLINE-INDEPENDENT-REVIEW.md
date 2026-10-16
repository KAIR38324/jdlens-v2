# 首发 SSE 与桌面离线导入独立复审

日期：2026-10-16。复审者：独立 QA；集成裁决由主持负责。

## 身份与范围

- 工作树：`C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2`；分支 `codex/windows-desktop-review`。
- 最终定向复验和全部有限包门禁的稳定受测 HEAD：`77582e24407cb2650d748d42935c989fbcbe85e5`。
- SSE 交付：`a12f888db30dad95c759e4e99c642d1539c6b95c`，代码候选 `f432b068ed8c280471b2603189b126a6b2fa6c31`；全文审查 `6fe4000f1397c4db3fd99fd2d4bf1f9299f8228a..a12f888` 的 25 文件 diff，先核规格和责任边界，再核实现及测试质量。
- R10 首修：`1b9dcbdb369719c16dd16bc8015e98df0ae41f7c`，全文审查 63 行组件 diff 和最初 8 项测试；时序续修：`6392e3ffbaacdeb6d2deec1b053f76d48c5719aa`，全文审查局部 epoch／请求前复核 diff 和追加 4 项测试。
- 冻结契约树保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。本轮没有修改生产、作者测试、旧断言、预算、重试次数、契约或根锁；新增内容仅为独立测具与本报告。

复审沿用已完整读取的 AGENTS、桌面交接及必读文档、主持手册、STATE、首发清单、PRD／批准决策／CCR-13、冻结契约和前后端 TRD。没有接触旧 JDLENS。

规格核对覆盖：SSE 请求／响应／帧身份、首 started、递增序列及单 terminal、取消与 reader 清理；API-12 除 schema 外的证据／引用／事实／招聘保证约束；合法完整及部分报告；API13 全局可达状态与原 captured-Key 请求边界；有效桌面 bridge 下本机解析独立于外网，恢复后 AI 仍需显式操作。

质量核对确认：API 的报告规则提取到 domain 编译子入口后，原事实词表保留，API 不引入业务持久化；Web 在最终报告落为 reviewable／committed 前执行相同规则。合法报告测试只把引用身份绑定到实际请求输入，没有改低事实或分数断言。API13 沿用原请求时 Key 捕获链路；离线修复局限于导入组件，未修改 global network、runtime 或 Key 通道。

## SSE：真实浏览器与独立语义变异

真实候选先构建 E2E bundle，再运行原 9 个 Chromium 用例。受测 HEAD 为 `9441ed20f305584a40b4e37170bbce05c90bd855`，结果 native 0：9 passed，0 skipped，0 unexpected，0 flaky，57.29 秒；workers 1、retries 0、原 60 秒用例预算保持。

9 项包含 T21a、T21b、T20，合法六维完整报告、提前结束的部分报告，m1 9a／9d，以及两个真实本地 Fastify／合成 Provider 工作流。T21a 是普通通过：注入的 schema 合法流先实际通过 HTTP 200、contract version、started→progress→partial→completed、序列 `[0,1,2,3]` 和请求 ID 一致检查；随后 Web 显示 `PARSE_AI_OUTPUT_INVALID`，session 保持 active、report 为 null、task failed 且 lastSequence 3，报告区及三类违规 DOM 为零。这验证的是 completed 之后的语义拒绝。

独立变异只在 ignored 临时副本中删除 Web 的 `interviewReportSupported(finalReport, reportInput)` 单个守卫，真实生产和作者测试文件从未改写。复制 189 个 tracked Web 文件，单独构建成功；保留 T21a 的全部原断言，仅在临时测试副本把旧违规 DOM 负断言移到新错误／存储诊断断言之前，并恢复原基线报告可见前置，避免先被诊断断言截断。schema／协议／身份前置检查通过、报告确实可见后，原“合成虚构陈述次数应为 0”断言实收 2，默认 expect 5000ms，native 1。这证明负断言能够检出失去 Web 语义守卫的实际回归。

- 真实源码 SHA256：`4a20c9026db35cf8b3e45de69c757bc1bb7e8ec22665bd422e55fe40fd9eeca4`；临时变异副本：`f0b08f3a67fb1d2415fd83a8d53b7202accdd47fc74616286fd76cf31e4a019e`。
- 原 T21a 文件 SHA256：`1510cea72fe34acf3390f1382a952f8f4b07d58df61ae8411b85224ba3e93b4f`；完成变异后真实源码和作者文件哈希仍相同。
- `9441ed2..77582e2` 对原 SSE 25 文件 diff 为空，故遵主持指令不重复这 9 项浏览器及变异；空 diff 及 native 0 原件已留存。
- 主持另已完成 SSE 源码 6 场景 probe 和 2 类 mutation；本轮没有重复，也没有把这些计为本轮自执行证据。

## R10：两次独立真实反例与原样复验

| 阶段 | 精确受测状态 | 独立观察与原生结果 |
| --- | --- | --- |
| 初始按钮反例 | `9441ed20f305584a40b4e37170bbce05c90bd855` | 有效 version 1 protect／unprotect bridge、navigator.onLine=false＋offline、合成 PDF 已 selected；开始解析仍 disabled。旧 A07 10 绿，独立 1 红，native 1；动作 133ms。 |
| 首修复验 | `959443ee118f1e7e1cbf9c357d77e18c58d1e310`，含 `1b9dcbd` | 原按钮反例 1＋作者 8＋旧 A07 10＋API13 旧 captured-Key 4，共 23 绿，native 0；已走完显式 parse 1／structure 0 断言。 |
| 新时序反例 | 同一 `959443ee` | 独立 3 场景：离线开始、本机解析期间离线且保持，共 2 绿；在线开始→parse 挂起→offline→online→放行本机成功，未经再点击 structureResume 调用 1，独立负断言真实变红。3 项动作合计 562ms，native 1。主持认定为阻断后，作者单独修复。 |
| 最终原样复验 | `77582e24407cb2650d748d42935c989fbcbe85e5`，含 `6392e3f` | 独立时序 3＋独立按钮 1＋作者 12＋旧 A07 10＋API13 旧 captured-Key 4＋network 4，共 34 绿／6 文件，native 0，11.91 秒。 |

按钮原反例在首修及续修复验均未改；三时序文件从 `ab8ac0d..77582e2` 零 diff，续修合入时两个独立文件、旧 A07 和 API13 4 项均零 diff。原独立断言保持默认 Vitest 5000ms，没有增加 timeout／retry。最终 3 项明确证明本机成功确实将 shared monitor 改回 online，而 navigator 离线时 AI 按钮仍禁用；断网再恢复的 pending run 不会自动调用 AI，恢复按钮可用但只在再次点击后发送一次 AI。

续修用组件内 offline epoch 记住每次事件，包括 React 同批次 offline／online；单次 desktop run 的自动 AI 许可在结构化阶段保存后、实际请求前再次复核。显式重试不继承失效 epoch；原 Web 行为有独立作者对照项，旧 A07 10 项保持。

独立测具提交：`f971632507adad052bdb9d58392075a88dda7d5d`（初始按钮反例）、`9441ed20f305584a40b4e37170bbce05c90bd855`（仅将 bridge version 前置断言改为同义 toMatchObject 以通过 unknown 类型检查）、`ab8ac0d21284640f6ef4925d0107c52fea4f4d2f`（三项网络时序）。没有修生产。

## 最终有限门禁

`77582e2` 上 25 个顺序步骤全部 native 0，汇总 native 0。最终完整 Web 71 文件／705 测试全绿，54.29 秒。范围内两项 R10 反例均已原样复验不再触发，未发现仍未解决的 SSE／R10 源码问题，建议主持接受本轮有限候选；这不构成桌面组合或正式发布裁决。

| 包／门禁 | 实跑结果 |
| --- | --- |
| contracts check | 27／27，原 107 schemas、118 fixtures、327 hashes 及获批 2.1 闭集检查通过 |
| contract-client | lint／typecheck／build／drift／determinism 均 0；64／64 测试 |
| domain | lint／typecheck／build 均 0；301／301 测试 |
| mock-server | lint／typecheck／build 均 0；72／72 测试 |
| API | lint／typecheck／build 均 0；167／167 全测试；98／98 contract 测试 |
| Web | lint／typecheck／正式 build 均 0；71 文件／705 测试；原 captured-Key 4＋network 4 单独门禁也为 8／8 |

全部门禁逐项直接执行 pnpm，未使用 Turbo 缓存。contracts 生成／校验→client 生成和消费者→domain build→API build／tests→Web 严格串行。正式 Web build 前明确移除 `NEXT_PUBLIC_JDLENS_API_BASE` 和 `NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED`；浏览器使用的 E2E build 与正式 build 分开留档。

前置依赖链接按主持授权执行一次 `pnpm install --offline --lockfile=false`，native 0，仅使用离线已有依赖，根锁零 diff；这是临时 workspace 链接，不能表述为 frozen install。API 新 domain 依赖的最终根锁由桌面唯一 owner 在组合阶段统一维护。

## 证据与方法边界

原件根目录：`C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2/temp/windows-desktop-review/sse/`，ignored，不入 Git。最终 `final-review-receipt.json` 索引每个日志／trace 的字节数与 SHA256，并记录受测阶段、稳定 HEAD、契约树、门禁原生退出码和本报告 SHA256。

- 真实浏览器：[candidate-browser.json](C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2/temp/windows-desktop-review/sse/candidate-browser.json)，SHA256 `3a6ceb4e323533acac1304f6ca2ea5488777d43e78e430db0b5dabe0789eb087`；9 份 trace 在同根 `candidate-browser-results`。
- 语义变异：[mutant-browser-3.json](C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2/temp/windows-desktop-review/sse/mutant-browser-3.json)，SHA256 `55106ef06f5a6fb48e59be17cf0ebd54f8e0c4e68b52df07d381289b4bae601e`；trace／DOM 快照在同根 `mutant-browser-results-3`；复现源码、配置和 source receipt 全保留。
- 初始按钮红：[desktop-offline-import-red-2.log](C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2/temp/windows-desktop-review/sse/desktop-offline-import-red-2.log)，SHA256 `14c3aaa856e2829010e555bd159ed06778b4e939b8c0f091176206c573e67b7a`；首修 23 绿为同根 `desktop-offline-import-green.log`。
- 时序红：[desktop-import-network-review.log](C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2/temp/windows-desktop-review/sse/desktop-import-network-review.log)；最终 34 绿为同根 `final-r10-api13-replay.log`，各自 `.exit` 保留。
- 逐项门禁：[affected-gates.json](C:/Users/KAIR/.codex/worktrees/windows-desktop-review/JDLENS-V2/temp/windows-desktop-review/sse/affected-gates.json)，每项具有独立原始日志；执行脚本和汇总退出码保留。

自有测具也有两类先行方法失败，全部保留而未计为产品负例：临时浏览器副本最初两次 ESM／包解析加载失败，补齐临时 ESM package 和本树模块 junction 后才得到真实 DOM 红；初始按钮测具的 unknown bridge 属性访问使第一次 E2E build 类型检查红，仅同义修正前置断言后第二次 E2E build native 0。没有通过调大预算或删旧断言处理这些问题。

本轮没有运行完整根 `pnpm run check`；按主持安排，等待最终桌面修复组合后在组合 review 树及真正 main 分别执行。没有重新验证 Electron R07/R08/R09／safeStorage／IPC，没有运行原样 packaged、installed、干净 VM、真实付费厂商或人工读屏验收。主持告知的 D4 原样安装 `START_FAILED` 双 control 阻断属于另一轮桌面组合，本报告没有把它关闭。上述未执行项不能由本轮源代码门禁或旧报告替代。

独立 QA 未执行 push、merge、tag、Release、正式发布或调用付费外部 Provider；受测树的候选更新由主持操作。最终是否记录 PASS／REVIEWED 及合入 main，由主持依据完整组合验收裁决。
