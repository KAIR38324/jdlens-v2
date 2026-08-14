---
title: JDLens V2.0 M0 契约 delta 复审报告（CCR-11 批次）
version: 1.0.0
status: final
owner: Kimi K3（前端负责人）
reviewed_contract: 2.0.0-draft.1（contract-candidate，frozen=false，107 Schemas / 118 fixtures）
source_docs:
  - M0-Frontend-Contract-Candidate-Review.md
  - M0-Backend-Contract-Revision-CCR11.md
  - M0-Contract-Decision-Log.md
  - packages/contracts/review/contract-candidate.json
  - packages/contracts/（当前全部机器可读产物）
created: 2026-08-14
language: zh-CN
---

# M0 契约 delta 复审报告（CCR-11a..11h + 两项 integration pre-delta correction）

## 0. 最终结论

**PASS —— 建议集成负责人执行 `freeze:baseline -- --approve`，并在 baseline 冻结后将契约正式冻结为 2.0.0。**

CCR-11a..11h 八项与两项 integration pre-delta correction 全部在真实产物中验证通过，无一停留在交付声明层面。验证方式：亲自逐字段核验全部变更 Schema 与 fixtures；两个独立验证代理完成 107 Schema strict 编译、118 fixture 条目（210 文件哈希、92 请求、91 响应、81 行 NDJSON）独立校验、9+11 项变异实证和生成链实测。全程只读，未修改 `packages/contracts/`，未运行 `freeze:baseline`。

## 1. 官方检查结果（第一步）

```
cd packages/contracts && npm run check
→ generate: 107 schemas, 118 fixtures
→ lint passed: 12 APIs, 107 schemas
→ validate passed: 107 schemas, 118 fixtures
→ breaking-change check skipped: checked-in baseline is legacy/incomplete
   and is not used for candidate approval.
```

与预期完全一致。注意并按任务要求明确记录：**breaking check 当前是"明示跳过"而非"正式通过"**——这是冻结前的预期状态；只有集成负责人执行 `freeze:baseline -- --approve` 生成完整 baseline 后，breaking 检查才具备真实门禁意义。沙箱实证：无 `--approve` 直接拒绝执行（exit=1），带 `--approve` 产出的 baseline 覆盖 OpenAPI（14 paths）+ 全部 107 Schema + errors（31）+ warnings（10）+ fixture manifest（118）。

## 2. CCR-11a..11h 逐项结果

### CCR-11a JD 与 API-06 对齐 —— PASS（亲验）

- `JD.schema.json` 已含 `education[]`、`experienceYears`（`ExperienceYearsRange|null`）、`languageRequirements[]`，且均为 required。
- `JdAnalysisResult.schema.json` 已改用 `hardSkills[]`/`softSkills[]`（JdAnalysisFieldEvidence 数组），不再要求前端拆分单一 skills 列表；与 JD 实体字段一一对应，API-06 结果可无歧义落库（evidence `.value` 承载值，实体存结构化字段，映射唯一）。
- `ExperienceYearsRange.schema.json`：`minimumYears/maximumYears/rawText` 三字段 required 但可空，`anyOf` 强制至少一个有效值；独立阴性用例证实 `{}`、全 null、空 rawText 均被拒绝，仅 min / 仅 max / 仅 rawText / min+max 均通过。
- 非阻塞观察：未约束 `minimumYears > maximumYears` 的反区间（5,3 会被接受），建议领域层补一条校验规则，不动契约。

### CCR-11b AiTaskState 对齐 TRD §7.2 —— PASS（亲验）

- status 枚举精确为 `draft/queued/running/partial/validating/reviewable/committed/cancelled/failed/expired` 十态。
- `requestId`、`retryOfRequestId`（可空）、`expiresAt`（可空）、`updatedAt`、`lastSequence` 全部齐备。
- `reviewable`（候选待审）与 `committed`（已写入）为不同状态：配合 AiTaskState 仅存任务态、实体写入走独立事务的设计，可保证"AI 候选未经确认不写入事实实体"（TRD 0.2 约束 3）；`expired` + `expiresAt` 使过期清理语义完整，且修订说明明确"过期永不自动提交事实实体"。
- 非阻塞观察：MatchTask/ImportTask 的 stage 保留 `unknown` 兼容值而 AiTaskState 的 status 没有，三个本地流程 Schema 的兼容值策略不完全一致；不影响实现。

### CCR-11c 可恢复的 MatchTask / ImportTask / WizardDraft —— PASS（亲验）

- **MatchTask**：`inputRevisions{resumeRevision,jdRevision}`、`report`（MatchReport|null）、`reportPartial`（API07PartialData|null）、`proposals[]`、`rewritePartial`（API08PartialData|null）、`decisions[]`（proposalId + decision: pending/accepted/accepted-edited/rejected/restored + editedText + decidedAt）、`reviewedChangeIds`、`expiresAt`。覆盖 F09-AC07 刷新恢复所需的全部状态。
- **ImportTask**：stage 枚举含 `committing`（九阶段与 TRD §6.3 一致）；`parseResult`、`structureResult`、`reviewDraft`（ResumeContent）、`unclassifiedFragmentDecisions[]`（disposition: pending/included/excluded/mapped + RFC 6901 targetField）、`expiresAt`。F03 取消/超时/刷新恢复有完整载体。
- **WizardDraft**：`masterResumeName`、`language`、`templateId`、`paper`、`currentStep`、`content`、`expiresAt`。F02-AC01"恢复最后确认步骤和全部字段"可完整实现。
- 覆盖提示（非阻塞）：上述本地流程 Schema 与 ViewConfig 均无对应 fixture，新增字段目前只有 Schema 层验证，建议 M1 前端实现时在 `packages/test-fixtures` 补本地任务态夹具。

### CCR-11d ExtensionHandoff 安全字段 —— PASS（亲验 + 独立实证）

- `nonce`：`^[0-9a-fA-F]{32}$`，即 128-bit hex。
- `targetOrigin`：pattern 仅允许 `https://host[:port]` 或开发环境 `http://localhost|127.0.0.1[:port]`，pattern 本身排除 path/query/fragment。
- 8 个 handoff fixtures（2 正例 + 6 负例）齐全：`handoff-https-origin`、`handoff-local-origin`、`handoff-invalid-nonce-format`、`handoff-target-origin-path`、`handoff-presented-nonce-mismatch`、`handoff-receiving-origin-mismatch`、`handoff-expired`、`handoff-replay`。
- 独立验证确认六种失败场景**各自精确命中声明的校验环节**：nonce 格式非法与 targetOrigin 含 path 在 Schema 层拦截；presentedNonce 不匹配、receivingOrigin 不匹配、运行期过期（now ≥ expiresAt）、consumedAt 重放在领域层拒绝；`handoff-expired` 负载 expiresAt > createdAt 静态自洽，过期确由运行期 `now` 判定——**没有再用 expiresAt<createdAt 冒充 TTL 测试**。内存注入六类缺陷均被捕获。

### CCR-11e ViewConfig 视图配置 —— PASS（亲验）

- `columns[]` 已对象化：`{id, visible, width(nullable), frozen(none/left/right)}`，数组顺序即列顺序——列顺序/显隐/宽度/冻结全部可恢复。
- `density`（compact/comfortable/spacious）、`boardCardFields[]`、`calendarRange{startDate,endDate}|null`、`filters`（受约束 map：propertyNames pattern + 限定值类型）、`grouping`、`sort[]` 齐备。F10 四视图共享配置可完整持久化与恢复。

### CCR-11f TemplateDescriptor —— PASS（亲验）

- 已新增 `supportedPaper[]`（A4/Letter 子集）、`rendererVersion`、`designRationale`，均为 required。
- `supportedLanguages`/`scenarios` 作为 TRD languages/scene 语义等价的处理已写入决策日志（CCR-11f 行）。
- 六类场景 fixtures（`common/template-ats/engineering/consulting/campus-academic/creative-product/international-bilingual.json`）存在且全部通过 Schema 校验。

### CCR-11g API-08 事实安全 fixtures —— PASS（独立实证）

- `immutable-fact-detection` 保留；新增 `normalization-only`（正例）与 `normalization-only-number-change-negative`（负例）。
- 正例：`riskFlags=["date-change"]` 非空、`normalizedOnly=true`、事实记号多重集在 originalText→suggestedText 间不变（`2024/01`→`2024-01` 仅分隔符规范化）；`EvidenceRef.quote` 逐字包含于 proposal.originalText。
- 负例：数字 30→20 却标 normalizedOnly=true，Schema 层通过、领域校验真实拒绝（事实记号 `["12","30"]→["12","20"]`），manifest `expectValidationFailure=true` 与实际失败层一致。已确认验证器不是用 expectValidationFailure 跳过检查：该标记只做断言反转，负例若通过校验反而报错（9 项变异实证之一）。

### CCR-11h 工具链与校验严格化 —— PASS（代码级取证 + 变异实证）

- `discriminator`/`x-discriminator` 在全部 107 个 Schema 中 0 命中；strict 编译零告警（上轮 103 条 strictRequired 告警也已随 EvidenceRef 分支重构清零）。
- `validate-contracts.mjs:13` Ajv `strict: true` + `validateFormats: true`；仅注册 `x-jdlens-contract-version`、`x-jdlens-source-hashes`、`x-jdlens-map` 三个自定义关键字。
- SSE 不变量检查已实现：sequence 严格递增、eventId 唯一、终态唯一（cancelled 必须 0 终态，其余恰好 1 个 completed/failed）——变异实证 9/9 PROVEN。
- `generate-contracts.mjs` 已删除静默刷新 baseline 逻辑（仅保留 mkdir）。
- `freeze-baseline.mjs` 无 `--approve` 即 throw；baseline 范围完整（OpenAPI + 107 Schema + errors + warnings + manifest）。
- `check-breaking.mjs` 已实现字段删除/改名（递归）、optional→required、类型收窄、枚举删除、$ref 变化、error/warning code 与语义（httpStatus/retryable/defaultMessage）整条对比、fixture 删除——11 项变异实证全部 PROVEN；对 legacy baseline 明示 skipped，显式 `--base` 指向 legacy 时拒绝。
- 非阻塞残余盲区：① `const`/`pattern`/`minimum` 等约束值变化不比较；② 旧版 requestBody-required 检查在新版被移除，建议补回；③ 响应头/参数变化不比较；④ `--approve` 仅为命令行旗标，不验证审批人身份（符合其"防手滑"定位）。

## 3. 两项 integration pre-delta correction —— 均 PASS

1. **API-08 quote 真实性**：`validate-contracts.mjs` 新增 `api08EvidenceMismatch` 领域校验（entityType=resume 且 quote 非空时必须 ⊂ originalText），正例 quote 逐字命中；变异实验证明 quote 不在原文时真实失败。
2. **ExtensionHandoff validationContext**：fixtures 携带 `receivingOrigin/presentedNonce/now`；验证器分别检查 context 形状、origin 一致、nonce 一致、createdAt<expiresAt、运行期未过期、重放，与 Schema 格式检查分层——六类失败互不串扰（详见 CCR-11d）。

另记录：上一轮非阻塞建议中，N-1（sourceText entityId 文档化）、N-2（PartialDate day 依赖 month，已加 if/then）、N-4（ChangeProposal.targetField 已加 RFC 6901 pattern）、N-5（Resume 顶层 targetRoles 权威性已文档化）、N-6（OpenAPI server 说明已文档化）均已在本次 delta 中顺带解决。

## 4. 107 Schema / 118 fixture 验证结果

| 项 | 结果 |
|---|---|
| Schema strict 编译（Ajv 2020-12 + formats） | 107/107 PASS，strict 告警 0 |
| `$id` 唯一性与命名规则 | 107/107 PASS |
| manifest SHA-256 | 210/210 文件 PASS |
| fixture 逐 Schema（92 请求 + 91 响应） | 0 失败；错误/Warning code 全部在目录内 |
| NDJSON（27 流 × 81 行） | 逐行通过；sequence/eventId/终态不变量保持；9 个 completed 载荷过 Result Schema |
| 阴性对照（含上轮 10 项 + 本轮 handoff 六类 + API-08 数字篡改） | 全部被真实拒绝 |
| 孤儿文件 / 清单外条目 | 0 |
| 与上轮差异 | Schema +1（ExperienceYearsRange）；fixture +16（6 模板 + 8 handoff + 2 API-08 normalization）；抽查旧 fixture 哈希未被意外改动 |

## 5. 生成链结论（复核）

- **openapi-typescript**：经 `$ref` base 重写（虚构域名 `https://schemas.jdlens.local/` 仍是开箱阻断点，重写步骤已固化进生成链设计）生成 169ms，`tsc --noEmit --strict` 零错误；14 操作齐全，API-11 在非标准 discriminator 移除后仍正确生成四分支可辨识联合。
- **json-schema-to-typescript**：107/107 全量编译成功且 tsc 零错误，新增的 ExperienceYearsRange 与改版的 AiTaskState/MatchTask/ImportTask/WizardDraft/ExtensionHandoff/ViewConfig/TemplateDescriptor 全部在内。
- **前端仍无需手写任何重复业务类型。**
- **SSE 自定义适配结论不变**：27 个流式类型经 json-schema-to-typescript 另行生成；事件判别、if/then 条件约束靠运行时 Ajv 窄化（与交付方 validate 的 SSE 不变量检查互补）。该分工是既定设计，不构成契约问题。

## 6. 阻塞问题

**无。** 本轮未发现阻塞问题。遗留观察项（均非阻塞，已在对应条目记录）：ExperienceYearsRange 反区间未约束、本地流程 Schema 无 fixture、check-breaking 三条残余盲区、AiTaskState 无 unknown 兼容值。

## 7. 是否建议执行 freeze:baseline

**建议。** 集成负责人执行 `npm run freeze:baseline -- --approve`，使完整 baseline（OpenAPI + 107 Schema + errors + warnings + manifest）生效，breaking 检查从"明示跳过"转为真实门禁。该操作保留给集成负责人，本轮未执行。

## 8. 是否建议冻结为 2.0.0

**建议冻结**，顺序如下：

1. 集成负责人执行 `freeze:baseline -- --approve`；
2. 版本提升：`contractVersion`、`HealthStatus.contractVersion` const、`X-Contract-Version` 头 const、各 Schema 的 `x-jdlens-contract-version` 从 `2.0.0-draft.1` 升为 `2.0.0`，重新生成并复跑 `npm run check`（此时 breaking check 应对新 baseline 通过）；
3. 冻结生效后，前端启动 M0 B 组（contract-client 生成链、实体校验接入 local-data、fixtures 联调、备份实现），随后按 TRD §10 进入 M1。

前端确认：冻结后不需要手写重复类型，SSE 适配与运行时 Ajv 校验已纳入前端 M0 B 组计划。
