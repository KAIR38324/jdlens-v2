# CCR-13 Task2 独立质量审查

日期：2026-10-10。审查者：`/root/ccr13_client_quality_review`，未参与生产实现或规格审查。**有限质量意见：未发现可复现的 A / B 登记项，不要求本轮生产返修。** 本报告不作集成 PASS 或合并裁决；root 保留最终接受、主线门禁和合并权。

## 精确身份与范围

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-client-quality/JDLENS-V2`；分支：`codex/review-ccr13-client-quality`。全部实跑的受测 clean HEAD：`eb44bed71ae6ef5b60ab480f9de5e6c4f1edf6c9`。
- 作者完整候选：`7805f6b1767032cb534f993a4fd94fe76eb0ab2f`；实现：`e84bd82ac5120f7f757d9e199ded8f652e8839ed`；原基线：`bf5d36ad7b15b03208f47ea858cd0d411692b2b2`。本树 apps / packages / 锁 / 根 package.json 对作者完整候选零 diff。
- 已读本树 AGENTS、完整主持手册 / INTEGRATION-STATE、PRD 治理 / HTTP 安全与责任边界 / §22、前端 TRD 契约与 CCR-13 章节、M0 冻结报告、批准的完整 RESUME-ASSEMBLY-PRD / CCR13、Task1 最终集成报告、Task2 完整派工 / 完整作者交付 / 最终独立规格报告 / 质量提示词和 root 当前客户端集成报告。
- 一次有限运行时与生成链源审；写权只有本报告和 ignored `temp/ccr13-client-quality/`。Task1 已冻结并合 main，不重审其冻结 CLI。Tasks3–9 的动态事实、提交事务、业务 UI 与真实 API13 服务未实施，不作为 Task2A。

## 源审结论

| 边界 | 核对位置与质量判断 |
| --- | --- |
| 双版生成出口与旧身份 | `packages/contract-client/package.json:9` 保留旧 `./generated`，`:10` 显式新增 `./generated/current`。DTO、barrel、runtime bundle、逐版 META 来自正式 manifest / Schema / OpenAPI；旧 111 件没有覆盖。`src/index.ts:41` 保留 legacy validator 出口，`:43` 增补 current 出口。 |
| 两版 Ajv 与闭合分派 | `packages/contract-client/src/validator.ts:28` 与 `:107` 分别创建独立 strict/allErrors Ajv，没有 removeAdditional；`:56` / `:108` 用 own-property 检查标题，`:73` / `:121` 深拷贝，`:137` 只分派精确 2.0.0 / 2.1.0。公开旧 registry 仍 107；current 为 127。`packages/mock-server/src/contracts.ts:171` 另建 current Ajv，没有把相同 `$id` 混入 legacy。 |
| API13 请求与成功边界 | `packages/contract-client/src/client.ts:400` 开始的 JSON 专用调用在 await 前 clone / 校验 / 固定 requestId；`:410` 使用大小写不敏感 Headers，再固定 requestId、JSON 和本次 Authorization。`:422` 使用正式 operation 版本，`:436` 严格成功校验，`:438` / `:439` 绑定本次 mode 和发送身份。没有 API08 / fake JD / SSE 降级；旧方法仍走原 2.0 校验。 |
| 错误与取消 | `packages/contract-client/src/client.ts:298` 的错误读取以显式 current 分支验证 ErrorEnvelope；非法信封和截断成功 JSON 不被吞成成功。`:402` / `:418` / `:421` / `:432` / `:435` 检查取消；本次 deferred 实证覆盖 token、fetch 和成功 body 等待。正常正式远端错误继续映射 ContractError，不另加错误身份语义。 |
| Mock 接线 | `packages/mock-server/src/server.ts:65` 实际 13 路由；`:292` 的 API13 仅正式 JSON 两 mode / 正式 fixture，成功与错误使用 operation 2.1；`:294` 固定 route 身份，`:310` / `:320` 用同一值写信封与 header。`:94` 的最终异常日志仅固定文本。当前正式 manifest 19 项、旧 API/health/SSE 2.0 与旧断言保留；Mock 不代替真实 API 事实规则。 |
| 生成检查闭集 | `packages/contract-client/scripts/generation-sources.mjs:16` 核准双冻结版本及批准 registry/baseline；`:36` 比较 Schema 文件全集，`:49` 限定生成脚本闭集。`check-drift.mjs:7` 核源 / producer / output 内容及 META，`:14` 比较 244 件输出全集。`verify-determinism.mjs:51` 先 drift，`:52` / `:55` / `:60` 核提交 HEAD，实际两次生成后逐 Buffer 比较并要求 HEAD diff 为空。 |

表中 `src/` 等缩写均属于该行已列明的 package；不以类型生成成功推定完整动态事实安全。

## 六个独立有限主题

前五个主题由本树 `node temp/ccr13-client-quality/probes.mjs` 实跑，exit 0；直接消费本树正式 build 的 dist 与 synthetic fixtures。Q1–Q4 使用本地 validator / **注入 fetch**，Q5 使用 **实际 Mock HTTP**，没有真实 Provider。

| 主题与真实输入 / 控制 | 实际输出 |
| --- | --- |
| Q1：首先编译 current Application，再编译 legacy；正式 `application-custom`；增加非 null resumeVariantId；深层改 accessor 返回的 customResumeId Schema；标题 `__proto__` / `toString`；版本 `2.1.0 ` / `2.01.0` / `2.1.1` | current true → legacy false → current true；互斥组合拒绝；修改拷贝不改变 registry / validator；两个继承属性标题和三个非精确版本全部显式拒绝。Mock 自己的两版 Application validator 也 true / false。 |
| Q2：正式 rewrite 成功在 `data.proposals[0].evidenceRefs[0]` 增加未知字段；正式 provider-error 在 details[0] 增加未知字段；成功 body 截断 JSON | 分别为 ContractValidationError、`INVALID_ERROR_ENVELOPE / retryable=false`、固定 `response must be complete JSON`。未知字段仍在自有输入，不被删除；错误 message/issues/details 没有返回该合成字段值或截断原文。 |
| Q3：正式 rewrite；预固定 `53000000-0000-4000-8000-000000000013`；两个大小写 requestId、Authorization 与 SSE Accept 试图覆盖；token 等待时修改 caller 的 mode、嵌套 bullet、snapshotPath 和 options.requestId | 只 POST `/api/v2/ai/resumes:compose`，发送 body 逐深比较等于调用前正式 rewrite 原件；发送与成功信封 ID 都为预固定值。JSON headers 固定，所选合成 Key 仅 Authorization，body 无 Key；捕获 log/warn/error 调用 0。 |
| Q4：token / fetch / body 各自用独立 deferred Promise；等待已实际进入后 abort，再让被测 await 返回合法结果；注入 fetch / body 故意忽略 signal | 三阶段均 AbortError，returnedSuccess=false；token fetch=0/body=0，fetch fetch=1/body=0，body fetch=1/body=1。没有把取消的合法结果伪装成功。 |
| Q5：真实 `port:0` Mock，绑定 60359；GET API13，以及正式 rewrite 的 work[0] 增加未知字段；均给非法 incoming ID 和合成 Authorization | 两次均 HTTP400、header 2.1.0、`VALIDATION_SCHEMA`，ErrorEnvelope current 验证通过。每次新 UUID v4 的 header / 信封一致；响应不含合成正文值或 Key。GET reason 为 unsupported-method；POST 为严格 Schema 拒绝。finally close 后 listening=false。 |
| Q6：自有完整 tracked 副本中新增 / 删除 current Schema、新增 current 生成类型，实际运行生产 drift CLI；同一额外产物再运行 determinism CLI | 四个预期阴性均 exit1，详见下节；正控前后 exit0。真实冻结树零修改，没有在正式树恢复文件。 |

合成秘密标记仅用于断言，没有真实 Key / 个人数据。JSON Schema 与 transport 的 mode/requestId 检查不负责 resultId/inputRevision/snapshotId、目标、原文和自然语言事实的动态绑定。

## 本树实际命令与生成阴性

Node v25.6.1、pnpm 10.5.2。沿用 root 已完成的 frozen offline install，没有改依赖或锁。以下全部是本审查树实跑；生成与消费者串行，每次正式 gate 后 git status 都为空。

| 实际命令 | 结果 |
| --- | --- |
| `node temp/ccr13-client-quality/gates.mjs` 内 `pnpm.cmd --filter @jdlens/contract-client run build` | exit0，11.271s；实际双版 generate + tsc，无生成 dirty。 |
| 同 harness 内 `pnpm.cmd --filter @jdlens/mock-server run build` | exit0，2.341s；实际 tsc。 |
| 同 harness 内 `pnpm.cmd --filter @jdlens/contract-client run check:drift` | exit0，1.631s；242 sources / 244 outputs。 |
| 同 harness 内 `pnpm.cmd --filter @jdlens/contract-client run check:determinism` | exit0，12.130s；前置 drift、每次生成前后提交状态核验、两次正式生成 / 244 件逐 Buffer 相同 / HEAD diff 为空。 |
| `node temp/ccr13-client-quality/probes.mjs` | exit0；上表五个运行时主题均符合，临时 HTTP 已关闭。 |
| `node temp/ccr13-client-quality/drift-probes.mjs` | exit0 汇总；复制 761 件 tracked 文件，恢复副本后全部逐 Buffer 等于本树。 |
| `node temp/ccr13-client-quality/final-identity.mjs` | exit0；617 份原 Git blob 全相等，见下节。 |
| `git diff --check` / `git diff --cached --check` | exit0；报告提交前检查。 |

Q6 副本目录限定在 ignored `temp/ccr13-client-quality/drift-copy/`，没有执行 Task1 freeze。真实 CLI 结果：

| 副本 mutation / CLI | 精确结果 |
| --- | --- |
| 初始 `check-drift.mjs` | exit0，242 / 244。 |
| 新增 `schemas/v2.1/QualityExtra.schema.json` 后 drift | exit1，`schema source file set for 2.1.0 differs`。 |
| 删除 `schemas/v2.1/CustomResume.schema.json` 后 drift | exit1，同上。 |
| 新增 `src/generated/current/schemas/QualityExtra.ts` 后 drift | exit1，`generated output file set differs`。 |
| 同一额外产物后 `verify-determinism.mjs` | exit1，前置 drift 拒绝；没有先生成清除额外产物而伪称确定性通过。 |
| 仅还原自有副本后 drift | exit0，242 / 244；761 件副本与真实树逐 Buffer different=0。 |

日志 / exact exit / 输入控制保全于上述 ignored 目录的 `gate-results.json`、分命令 `.log`、`probe-results.json` / `probes.log`、`drift-probe-results.json` / `drift-probes.log`、`mock-closed.json`。一次只读行号定位把 `scripts/*.mjs` 作为 PowerShell 字面参数导致 rg 的 Windows 路径错误，已改目录加 `-g '*.mjs'` 完成定位；不是门禁或产品失败。没有本次失败的产品 probe，也没有需要恢复或返修的正式生成 dirty。

作者的 client49 / mock71 / 20 个副本阴性、规格审查的完整十项 package gate / 15 行为例 / 三阴性、root 的六 transport / contracts27 / 五阶段0cache 是已经读取的**上游证据**，不计本质量审查实跑。为保持有限预算，本次没有重跑这些全矩阵或全仓，只执行上表生成链 gate 与独立主题。

## 字节身份、登记与停止

自有 harness 在检查前后保存身份，并用 Git cat-file 的原始 Buffer 逐项比较基线 blob。最终 **503 contracts + 111 旧 generated + 3 旧 client/mock tests = 617 件，gitBlobDifferent=0**；检查前后 SHA256 workingChanged=0。冻结 contracts tree 始终为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`；本树 apps / packages / 锁 / 根 package.json 对作者完整候选 diff exit0。证据 `before-identity.json`、`after-gates-identity.json`、`final-identity.json`。

**A 登记：0；B 登记：0。** 没有生产修复要求，不杜撰可达外泄或把未实施的后续责任扩成 Task2A。只提交本报告，临时探针 / 复制树 / build / 日志全部 ignored，不进入提交；main / 主持状态 / 契约 / 原断言 / 锁与其他作者树未写入。报告独立 Conventional commit 的 SHA 由完成消息给出，避免文内自引用尚未产生的提交。

**NOT RUN：** 本次未跑 client/mock 完整 lint/typecheck/test 矩阵、完整正式19-fixture回放矩阵、根 `pnpm run check`、Task1 冻结 CLI、AS-01–20 / 浏览器 / E2E、真实 API13 / 厂商 / 付费 Provider、真实用户数据 / Key、业务事务 / 迁移 / 备份 / PDF。无长期服务、未占 3100/4010；没有 merge/push/Release/部署或启动 Task3。Task2 当前质量意见不表示新用户功能已完成或可发布。

本次有限质量审查完成；独立报告提交 clean 后停写。root 决定最终 Task2 接受与主线回归；后续仅处理明确登记项或其直接回归，不扩展无限 Provider/network、词表或新一轮深审。
