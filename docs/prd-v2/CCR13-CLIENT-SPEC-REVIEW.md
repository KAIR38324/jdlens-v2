# CCR-13 Task2 独立规格审查

日期：2026-10-10。审查者：`/root/ccr13_client_spec_review`，未参与生产实现。结论：**当前 Task2 规格符合，未发现可复现的 A / B 登记项；建议进入 fresh 独立质量审查。** 本报告仅给出规格审查意见，接受、集成 PASS 与 main 合并仍由 root 裁决。

## 精确候选与依据

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-client-spec/JDLENS-V2`；分支：`codex/review-ccr13-client-spec`；实际受测 clean HEAD：`123125d6c69d340acf1f03401df8f4c77704ebec`。
- 作者最终候选：`7805f6b1767032cb534f993a4fd94fe76eb0ab2f`；实现：`e84bd82ac5120f7f757d9e199ded8f652e8839ed`；作者起点：`bf5d36ad7b15b03208f47ea858cd0d411692b2b2`。本树 apps / packages / 锁与作者最终候选零 diff。
- 已读本树 AGENTS、主持手册 / INTEGRATION-STATE、原 PRD 治理与责任边界 / §22、对应 TRD 契约与 CCR-13 章节、M0 冻结报告、批准 RESUME-ASSEMBLY-PRD / CCR13、Task1 最终 CCR13-CONTRACT-INTEGRATION-REVIEW、完整 Task2 实施文本 / 交付 / 规格复核文本。以冻结 manifest / Schema 为实际消费依据。
- Task1 已正式冻结并合 main，未重新审其冻结机制或运行冻结 CLI。Task3–9 未实施；动态事实、事务、UI 与真实 API13 交付均不作为本次 Task2 缺陷。

## 一次有限源审结果

| Task2 要求 | 实际源码与结论 |
| --- | --- |
| manifest 定位双冻结源、生成业务 DTO | `generation-sources.mjs:16` 核定两个明确版本、批准 registry / formal baseline 和逐版 source 闭集；`generate.mjs:14` 从 Schema / OpenAPI 生成。`package.json:9` 原 `./generated` 保留，`:10` 新 `./generated/current` 明确。旧 111 件与新 current 131 件分别含类型 / barrel / runtime bundle / META，另有根 registry / generation META，共 244 件。新业务类型均来自生成产物，没有手写 CustomResume / 任务 / 请求结果 / Application / Backup DTO。 |
| 原 public 107 / 默认 2.0 与严格 current 127 | `validator.ts:43` 保留旧公开 registry；`:103–140` 使用独立 current Ajv、深拷贝 accessor、精确两版 dispatch，未知标题 / 版本失败。strict / allErrors 不启用 removeAdditional。`client.ts:55` 的 CONTRACT_VERSION 仍为 2.0.0。旧 SSE / errors 源码与起点零 diff。 |
| API13 JSON、mode / requestId / 取消 / Key | `client.ts:400–440` 在 auth await 前复制并验证请求、固定 UUID v4；大小写不敏感 Headers 固定身份 / JSON / 本次 key。仅 POST `/api/v2/ai/resumes:compose`；严格 2.1 请求 / 结果、精确 operation header、mode 和成功信封 requestId 绑定；多个取消检查阻止取消后成功。错误沿既有 ErrorEnvelope / ContractError；没有 API08、fake JD、私有 API02 或 SSE 降级。旧方法继续要求 2.0。 |
| Mock 正式两 mode / fixtures / 版本 | `contracts.ts:129–200` 根据正式 manifest 加载独立 current Ajv 与同一 fixture manifest；`server.ts:65` 暴露实际 13 路由，`:292–320` 回放正式两 mode / 错误 fixture，API13 成功和错误使用 2.1；最后异常日志 `:94` 只固定文本。原 API_ROUTES 12 项、旧 manifest / health / SSE / fault 原断言保留。 |
| 双版 drift / determinism 闭集与提交身份 | `check-drift.mjs:7–20` 验证 source / producer / output 集合与内容及各版 META；`verify-determinism.mjs:50–60,98` 在生成前先 drift、每次生成前后检查已提交产物，再做两次 Buffer.equals 与 HEAD diff。实际删新版产物 / 改新版源的拒绝见下节。 |

以上定位均相对于 `packages/contract-client/` 或 `packages/mock-server/` 的对应文件。当前 19 个新 fixture 的 hash / Schema 检查包含在 mock 的实际 test；fixture 成功只证明 Mock 接线，不证明后端事实规则已实现。

## 本树实际串行门禁

由自有 `temp/ccr13-client-spec/gates.mjs` 逐条调用；生成与消费者没有并行。下表全部为本审查树实跑，不移用作者或 root 的通过结果。Node v25.6.1、pnpm 10.5.2；安装沿用 root 建树阶段的 offline frozen install，本审查未改锁或依赖。

| 实际命令 | 本树结果 |
| --- | --- |
| `pnpm.cmd --filter @jdlens/contract-client run lint` | exit 0 |
| `pnpm.cmd --filter @jdlens/contract-client run typecheck` | exit 0 |
| `pnpm.cmd --filter @jdlens/contract-client run test` | exit 0；3 文件 / 49 tests（旧 28 + 新 21），无失败 |
| `pnpm.cmd --filter @jdlens/contract-client run build` | exit 0；实际双版 generate + tsc |
| `pnpm.cmd --filter @jdlens/contract-client run check:drift` | exit 0；242 sources / 244 outputs |
| `pnpm.cmd --filter @jdlens/contract-client run check:determinism` | exit 0；正式脚本实际两次双版生成，244 文件逐 Buffer 字节相等，前置 / 每次生成后 clean，生成 diff HEAD 为空 |
| `pnpm.cmd --filter @jdlens/mock-server run lint` | exit 0 |
| `pnpm.cmd --filter @jdlens/mock-server run typecheck` | exit 0 |
| `pnpm.cmd --filter @jdlens/mock-server run test` | exit 0；2 文件 / 71 tests（旧 58 + 新 13），含 19 正式 fixture hash / Schema 检查 |
| `pnpm.cmd --filter @jdlens/mock-server run build` | exit 0 |

每项脚本结束后本树 `git status --short` 均为空，未出现需要保全的生成 dirty。Mock 没有独立 `test:contract` script，不虚报此命令。完整原始日志及 exit / elapsed / status 位于 `gate-results.json`、`client-*.log`、`mock-*.log`。

## 15 个独立有限行为例

实际命令 `node temp/ccr13-client-spec/probes.mjs`，exit 0；使用本树刚由正式 build 生成的 dist，未改生产或原 tests。只消费正式 synthetic fixtures；独立预固定 UUID 为 `43000000-0000-4000-8000-000000000013`。

| 实际输入 / 控制 | 实际结果 |
| --- | --- |
| 旧 `v2/common/zh-tech-resume.json`；新 `application-custom` / `custom-facts` | 旧 Resume default / current 都合法；新增引用 Application current 合法、default 在 current 编译前后都拒绝；新 CustomResume current 合法、default unknown。深层修改 accessor 返回的 properties 不污染下一 accessor / validator；2.1.1 与未知标题拒绝。 |
| 正式 rewrite / selection-suggestions 请求；混合大小写 extraHeaders 的 requestId / Accept / Authorization；token await 时修改调用者 input | 两 mode 各仅 POST 正式 API13 JSON；发送的是调用前原文快照；固定 requestId 未被覆盖，Accept / Content-Type 为 application/json。本次 synthetic key 只在 Authorization，正文无 key；捕获 console log / warn / error 调用数 0。 |
| rewrite 请求 + 结构合法 suggestions 响应 | ContractValidationError，`/mode result mode differs from request mode`。 |
| 合法 rewrite 响应 header 改 2.0.0 / 2.9.0（两例） | 都 CONTRACT_VERSION_MISMATCH，并明确 `upgrade the server`；未知 2.x 不接受。 |
| 请求 `input.reviewUnknown=true` | 请求校验拒绝，token / fetch 调用都是 0，调用者字段未被删除。 |
| 成功信封 requestId 改为另一个合法 UUID；proposal.evidenceLevel 改 E4（两例） | 分别因身份绑定 / API13SuccessResponse Schema 拒绝，没有成功返回。 |
| auth token await 时 abort；完整 JSON body 读取时 abort（两例） | 两例均 AbortError；fetch 分别 0 / 1 次，忽略 signal 的 body 仍不能返回伪成功。 |
| 正式 `compose-provider-error`，HTTP 502 / header 2.1 | 既有 ContractError：PROVIDER_RESPONSE_INVALID、retryable=true、HTTP 502，保留正式错误信封 requestId。 |
| 真实 port 0 Mock HTTP rewrite / suggestions（两例） | 最终重放绑定端口 50000，均 200 / application/json / header 2.1.0；header 和信封为预固定 UUID，结果除由 route 分配的 requestId 外与各正式 fixture 完全相等。 |
| 同一真实 Mock HTTP body=`{invalid` | 400 / header 2.1.0 / VALIDATION_SCHEMA，ErrorEnvelope current 校验通过且身份一致。 |

15 例失败数 0，finally 已 close，`mock.server.listening=false`。真实 HTTP 前清 loopback proxy，未占 3100 / 4010、未启动长期服务。原件为 `probes.mjs` / `probes.log` / `probe-results.json`。首轮 15 例也全部通过，但 harness 的错误对象 name 覆盖了用例标签；已保留 first 日志 / JSON，仅改自有标签字段后重放同 15 例，不当生产失败或额外测试数量。

## 独立漂移阴性

实际命令 `node temp/ccr13-client-spec/drift-probes.mjs`，exit 0 汇总。自有完整副本含两个包的 761 个 tracked 文件，位于 ignored `temp/ccr13-client-spec/drift-copy`；不修改正式冻结源、不执行实际 Task1 freeze。

| 副本控制 / 真实 CLI | 实际结果 |
| --- | --- |
| 初始 `node .../check-drift.mjs` | exit 0，242 / 244 |
| `schemas/v2.1/CustomResume.schema.json` 追加一空格后实际 drift | exit 1，`frozen source changed: schemas/v2.1/CustomResume.schema.json` |
| 恢复副本源后，删除 `src/generated/current/schemas/CustomResume.ts`，实际 drift | exit 1，`generated output file set differs` |
| 同一缺产物副本实际 `verify-determinism.mjs` | exit 1，在前置 drift 拒绝，未先生成修复缺失产物 |
| 仅恢复自有副本原件后实际 drift | exit 0，242 / 244；761 文件逐 Buffer 与真实树相等 |

三个独立预期失败与两个正控均符合；完整原始失败日志、stdout / stderr 与精确 exit 保存在 `drift-probe-results.json` / `*-negative.log`。未重复作者 20 阴性或 Task1 CLI fuzz。

## 字节身份、登记与停止

本树实际 `node temp/ccr13-client-spec/final-identity.mjs` 用 Git cat-file 批量取作者起点 blob，并以 Buffer.equals 比较工作文件：**旧 generated 111 件 + contracts 503 件，gitBlobDifferent=0；独立本树检查前后 SHA256 different=0**。冻结 contracts tree 始终 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。旧 generated 原路径、原 client / mock tests、SSE / errors 原件对起点 Git diff 均零；作者实现改动限两个授权包，其他 apps / 生产包 / 根配置 / 锁均零 diff。

没有可登记的 A / B 缺陷；不要求生产返修。只新增本报告并本地 Conventional report commit，ignored evidence 不提交。未修改生产、冻结契约、原断言、锁、main / 运营状态，也未操作其他作者树、merge / push / Release / 部署。报告提交 HEAD 由完成消息给出，避免自引用尚未产生的提交。

**NOT RUN：** 本审查未跑 root 全仓、Task1 冻结检查 / CLI、AS-01–20、真实 API13 / 付费 Provider / 真实 Key 或业务数据、浏览器 / E2E。成功 data 的 assemblyTaskId / resultId / inputRevision / snapshotId、动态目标 / 原文 / 证据 / 事实绑定与本地提交仍由后续领域 / API / 数据任务验证；本次 JSON Schema / requestId / Mock 结果不代替这些规则。质量审查与最终 root 接受 / 主线回归尚由 root 安排。当前有限审查结束，停写；后续仅处理已登记项与直接回归，不扩展新词表或无限深审。
