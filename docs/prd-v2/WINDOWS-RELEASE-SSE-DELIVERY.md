# Windows 首发有限 SSE 修复作者交付

日期：2026-10-16。状态：**AUTHOR CANDIDATE，等待主持与独立复审**。本文记录 Task 6 及主持授权的 Task 8 B01 运输状态接入；不代表桌面验收、PASS / REVIEWED、合入或发布结论。

## 身份与边界

- 分支：`codex/windows-release-sse`。
- 独占工作树：`C:/Users/KAIR/.codex/worktrees/windows-release-sse/JDLENS-V2`。
- 基线：`6fe4000f1397c4db3fd99fd2d4bf1f9299f8228a`。
- 已受测完整源码候选：`f432b068ed8c280471b2603189b126a6b2fa6c31`；本文随后作为仅文档提交交付，源码不再改动。
- 授权计划：主仓 `docs/plans/2026-10-16-windows-desktop-{design,implementation}.md`，D0 `381ef1d`；主持另行批准下述旧测试身份前置调整。
- 冻结契约 tree：`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，与基线一致。`packages/contracts`、根锁、`runtime.ts`、`packages/local-data` 零 diff。
- 本树仅做本地 Conventional 提交。未合入、推送、创建 Release 或发布；保留树供独立复审。

已完整读取交接必读资料、相关 PRD/TRD、冻结报告和主持操作资料；未读取旧仓。构建前阅读本树安装的 Next.js 16 构建与 standalone 文档。

## 实现与提交

| 提交 | 有限变化 |
| --- | --- |
| `a9b30d6` | 提取 API-12 已有纯报告事实规则至 domain，提供精确 compiled subpath，增加合法控制和五个独立输入变异。 |
| `08dbe47` | SSE 首帧 started、递增序列、eventId、请求/响应/帧身份与能力验证；批内终态验证、取消与 reader 释放；恢复原 ARCH 哨兵并补十二项有限用例。 |
| `508b78a` | Mock 仅在内存将回放帧及响应头绑定实际 requestId，冻结 fixture 不改。 |
| `13ec00e` | API-13 捕获配置的专用 client 注入既有 `reportingFetch`；四项运输状态用例，保留原 Key 捕获路径。 |
| `856d119` | Web API-12 最终提交前调用共享规则，失败闭合；T21a 转普通断言通过；经批准修复旧测试身份前置。 |
| `f432b06` | API 声明 domain 运行依赖，仅从 compiled subpath 引入规则；保持原结构化错误；新增无 TS loader 的生产 Node 解析测试。 |

SSE client 在请求头确定后保留自己生成的 requestId，删除 extraHeaders 中不同大小写的同名覆盖项。所有流必须绑定该 ID、响应头和能力，started 必须为唯一首帧；序列允许间隙但必须严格递增。终态在已收到的同批内容验证后才交给完成回调；合法终态即结束读取，不等待服务端永久持有的连接。协议失败、完成和取消均取消 reader 并解锁；不等待可能永不兑现的底层 cancel Promise。取消发生在 partial 回调时不再派发同批迟到 completed。

报告规则只提取原 API-12 语义，未增加业务规则。原 `interview-report-facts.ts` 与 domain 提取文件逐字节相同：6584 bytes，SHA256 `249543fdcb0706d2e16ec62af71da6179de8496dbedd6527407b25f5443054d9`。API 薄适配仍抛原 `PARSE_AI_OUTPUT_INVALID`。Web 在已有 partial 持久化链完成后、进入最终 reviewable/committed 之前验证报告；不支持的报告保持会话未完成、无最终报告、任务 failed。

domain 主入口继续供 Web 使用，API 仅用 `@jdlens/domain/interview-report`。实际 tsc 路径保持如下，无 rootDir / build / 主入口运行语义变更：

```json
"./interview-report": {
  "types": "./dist/packages/domain/src/interview-report.d.ts",
  "import": "./dist/packages/domain/src/interview-report.js"
}
```

API 新测试使用 `node --no-experimental-strip-types`，验证解析到上述 `.js`，合法 fixture 通过而虚构 strength 被拒绝；这是纯规则运行依赖验证，不能替代桌面独立资源与安装验收。

## 原哨兵与事实负例

### ARCH-SSE-01

从 `a96e756` 恢复原 `full-qa-architecture-sse.test.ts`；原断言未改。基线执行时仅因临时路径调整 imports / fixture 相对路径：一个冻结控制通过，两个反例真实失败（缺 started、外来 requestId 均被旧实现接受），Vitest 与进程 exit 1。修复后原三项随 client 全套普通通过，无 skip 或 expected-failure。

新增十二项覆盖响应头缺失/外来 ID，首帧、partial、completed 的外来身份，重复 started，能力错误，同批重复终态，畸形流取消永不兑现，partial 中取消，同源伪造完整流与伪造响应头，以及递增但不连续序列的合法控制。新增输入变异并非替代原哨兵。

### T21a

基线真实浏览器运行于 `6fe4000`。原测试虽由 `test.fail` 使进程 exit 0，实际断言为 **failed**：虚构陈述期望 0，页面实际出现 2。原 Schema、实际请求 ID、序列、任务 committed 与会话 completed 的前置断言均已执行成功。保存原 JSON 和页面上下文；原 expected-failure 未留下 trace ZIP，不能宣称存在该 trace。

修复后移除 `test.fail`，保留原恶意文案、分数、输入变异和三项 DOM 否定断言。恶意 SSE 仍通过 Schema，响应头与所有帧绑定真实发出 ID，started / capability / sequence 正确。最终持久化任务 `lastSequence: 3` 且错误 `PARSE_AI_OUTPUT_INVALID`，证明已接收合法 completed 后在语义边界拒绝；任务 failed、会话仍 active、report null、最终报告区域不存在。该项及 T21b 均为普通 passed。

领域测试另外逐项变异：缺评分证据、外来 turnId、非该回答的 quote、招聘保证、已有合法评分证据但 strength 虚构。Web runner 另有四项直接变异：评分证据、回答 quote、招聘结果、虚构叙述，均断言 failed、无 committed、无最终 report。独立 QA 仍应按计划做自己的负例和防线绕过变异，作者不据此自授验收结论。

### 经主持批准的旧测试前置调整

- `m1-flow.spec.ts` 9a / 9d：仅把注入帧与响应头绑定实际请求 ID。
- `m4-interview.spec.ts` 原报告成功控制：真实请求使用随机 turnId / partial，而固定 fixture 对应不同 ID。仅在该 E2E route helper 中以原 `quotedAnswerExcerpt` **逐字相等且唯一匹配**实际回答，绑定 turnId / evidence 与 input.partial；匹配失败即失败，不伪造合法输入。报告文案、分数、事实与原业务断言不变。生产 Mock 仍只重绑 requestId。
- `qa1-a09-rewrite-completion.test.ts`：原五项中四项因固定帧 ID / 缺响应头变红，一项原已绿。主持批准只从当次 `init.headers` 绑定内存帧及响应头；相同五项全部通过。原四项 CAS / 失败 / 取消断言不变，match 生产代码零改。
- client 旧 fetch stubs 同样绑定实际请求 ID；interview runner 的旧成功控制改为六个真实维度及实际回答证据。未降低原业务断言、timeout、性能预算，未重开关闭的历史 QA 项。

## 门禁和有限浏览器结果

下列最终命令原生退出码均为 0，受测生产源码为 `f432b068ed8c280471b2603189b126a6b2fa6c31`。先前测试也在相同内容上执行；只剩本文文档提交。所有生成与依赖其生成产物的消费者最终严格串行。

| 工作区 / 检查 | lint | typecheck | test | build / 其他 |
| --- | --- | --- | --- | --- |
| contract-client | 0 | 0 | 64 / 64，5 files | build 0（含 generate），生成结果零 Git diff |
| mock-server | 0 | 0 | 72 / 72，2 files | build 0 |
| domain | 0 | 0 | 301 / 301，17 files | build 0 |
| Web | 0 | 0 | 649 / 649，64 files | E2E build 0；最终 normal build 0 |
| API | 0 | 0 | 167 / 167 | build 0；test:contract 98 / 98 |
| 冻结契约 | check 0 | — | 27 / 27 | 原 107 schemas / 118 fixtures、当前 127 schemas / 19 fixtures；breaking-check 0 |

命令从仓库根执行：

```powershell
# 每个受影响包依次执行；无 test:contract 脚本的包共用下方冻结契约检查。
pnpm --filter <@jdlens/contract-client|mock-server|domain|web|api> run lint
pnpm --filter <workspace> run typecheck
pnpm --filter <workspace> run test
pnpm --filter <workspace> run build
pnpm --filter @jdlens/api run test:contract
pnpm --filter @jdlens/contracts run check
```

注意上方包名列表是命令模板，并非可以直接执行的 PowerShell 管道。API 直接 tsc / 原生 Node 门禁之前必须先执行 `pnpm --filter @jdlens/domain run build`；API fulltest 的 eval 还要求本树 API dist 已构建。

有限 Chromium 最终结果：9 expected / 0 unexpected / 0 skipped / 0 flaky；每一项 `expectedStatus=passed`、实际 `passed`，并保留各自 trace ZIP。包括真实 Fastify matching 与 interview 正例、m1 9a / 9d、m4 完整与部分报告、T20、T21a、T21b。执行前检查 3100 / 4010 无监听，只让 Playwright 管理自己的服务；`CI=1` 禁止复用未知服务，结束后这两个端口无监听。只清除本进程代理环境，保留本机绕过，不杀未知进程。

```powershell
pnpm --filter @jdlens/web run build:e2e
pnpm --filter @jdlens/web exec playwright test `
  e2e/pre-uat-workflow-interview.spec.ts `
  e2e/pre-uat-workflow-interview-recovery.spec.ts `
  e2e/m4-interview.spec.ts e2e/m1-flow.spec.ts `
  e2e/full-qa-real-api-positive.spec.ts `
  --grep 'T21a:|T21b:|T20:|9a[.]|9d[.]|5[.] API-12|6[.] 部分报告|real API' `
  --trace=on --output '<evidence>/browser-results' --reporter=json
Remove-Item Env:NEXT_PUBLIC_JDLENS_API_BASE,Env:NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED -ErrorAction SilentlyContinue
pnpm --filter @jdlens/web run build
```

最终普通 Web build 编译、TypeScript、静态生成 20 / 20 与 trace collection 全部完成；两个 E2E 配置环境均不存在，详见 `normal-build-env.json`。不能把静态生成数当成总路由数。

## 原始证据与已纠正的执行问题

所有原始证据保留在 ignored 本地目录，未提交日志、缓存、build output 或 trace。本文相对证据根是本树 `temp/windows-release-sse/`；准备证据在 `temp/windows-release-sse-baseline/`。

| 证据 | 文件 |
| --- | --- |
| 原 ARCH 真红 | `../windows-release-sse-baseline/arch-original-red.log` |
| 原 T21a 真红及上下文 | `t21a-baseline-browser.log`、`t21a-baseline-summary.json`、`t21a-original/error-context.md` |
| 最终九项浏览器与九个 trace | `browser-green.log`、`browser-green-summary.json`、`browser-results/*/trace.zip` |
| client / mock | `client-unit.log`、`client-gates.log`、`mock-unit.log`、`mock-gates.log` |
| domain / Web 最终稳定门禁 | `domain-gates-stable.log`、`web-gates-stable.log` |
| API / contract | `api-gates.log`（lint / typecheck）、`api-build-prerequisite.log`、`api-tests-built.log`、`contracts-check.log` |
| 构建及环境 | `web-build-e2e.log`、`web-build-normal.log`、`normal-build-env.json` |
| 旧 stub 原红与修复同断言绿 | `web-gates.log`、`qa1-a09-identity-stub.log` |
| 内容与提取身份 | `author-source-manifest.json`（24 文件 size / SHA256）、`fact-extraction.json` |

三次执行前置问题及原日志均保留：

1. 曾错误地并行运行 client generate/build 与 domain 消费测试，导致生成目录暂缺而四个 suite 收集失败；`domain-gates.log` 保留。已停止并行生成，等待生成结束后相同源码完整重跑 301 / 301。此后同树生成与消费者严格串行，未为此改源码或断言。
2. 初次 API fulltest 在本树尚无 API dist 时触发既有 API13 eval 的 ENOENT；`api-gates.log` 保留。先构建 domain 与 API，再原测试完整重跑 167 / 167 和 contract 98 / 98；未改旧 eval。
3. 初次 Web fulltest 为 645 / 649，四项旧 qa1-a09 stub 身份不合法；`web-gates.log` 保留。经主持上述精确授权修复前置后原五项及完整 649 / 649 均成功。

API 仍可见既有 PDF.js standardFontDataUrl、Node localstorage-file 提示，旧 JSDOM 导航测试也有既有 stderr；最终测试无失败，但不声称所有 suite 没有 stderr。PDF 资源打包与 installed 行为由桌面作者独立负责。

## 集成前提与未运行范围

本树准备曾执行 `pnpm install --frozen-lockfile --offline`；追加 API workspace manifest 后仅执行 `pnpm install --offline --lockfile=false` 为本树临时链接，原生 0，根锁始终零 diff。主持指定桌面 owner 统一更新锁；组合后需 frozen install 与最终门禁，不能将本树未更新锁直接称为完整冻结安装候选。

domain dist 被 Git 忽略。桌面 deploy / packlist 必须明确携带 domain package.json 和 `dist/packages/domain/src/interview-report.js`、同目录 `interview-report-facts.js`，并在源码树外用真实 Node / Electron 运行验证。类型声明只供构建；API 运行时不能回落 domain TS 主入口。已向桌面 owner 交接精确路径与这两文件闭包要求。

作者未运行并不代称通过：最终 main 无缓存全仓 check、完整 245 Chromium、桌面打包/安装/升级、干净用户或 VM、真实付费 Provider、发布下载链路。这些由主持与对应 owner 按 Task 7–9 接续。作者交付后停止写源，等待独立 review，保留本地证据及树。
