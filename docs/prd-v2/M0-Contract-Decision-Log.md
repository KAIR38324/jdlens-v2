# M0 Contract Decision Log

- contractVersion: `2.0.0`
- status: **frozen / approved for M0 B group and M1 implementation**
- authority: PRD > approved change > shared contract/TRD > implementation

## Version note

The reviewed `2.0.0-draft.1` candidate passed the frontend consumer delta review and was promoted by the integration owner to the frozen `2.0.0` contract.

| Review item | CCR | Decision | Contract treatment |
|---|---|---|---|
| G-01 | CCR-01 | accepted | 已产出全部注册实体、表达层、本地流程、请求、结果与信封字段级 Schema；Resume 采用 content/presentation 显式组合。 |
| G-02 | CCR-02 | modified | EvidenceRef 采用 RFC 6901 fieldPath、稳定 entityId/itemId、quote 或 Unicode code point 半开区间 range；保留 entityId 以满足 TRD 的实体定位。 |
| G-03 | CCR-03 | accepted | 九个流式 API 均有专属 PartialData、StreamProgress 与 stage 枚举；partial 是已完成条目的前缀快照，覆盖上一 partial。 |
| G-04 | CCR-04 | accepted | Warning 增加 code/message/severity/path/action，并新增 warning codes 与中文行为映射。 |
| G-05 | CCR-05 | accepted | 所有 AI 成功信封必填 promptVersion；usage 保持可选；流式 completed 同步回传 provider/model/promptVersion 与可选 usage。 |
| G-06 | CCR-06 | accepted | TextBlock 含 request-scoped 稳定 blockId；FileParseOptions 已字段化；ErrorDetail 增加 upstreamStatusClass。 |
| G-07 | CCR-10 | accepted | 本地 JdFieldEvidence 允许 user，API-06 使用 JdAnalysisFieldEvidence 子集。 |
| G-08 | CCR-07 | accepted | CapturePayload 作为本地共享契约加入 Schema；不新增 HTTP handoff API。 |
| G-09 | CCR-08 | modified | 不新增 /api/v2/health；按 TRD 契约化 /health/live 与 /health/ready，且不返回 aiReachable，Provider 可用性只由 API-01 主动检测。 |
| G-10 | CCR-10 | accepted | 新增 PartialDate 与 SalaryRange；经历当前状态由 current 字段表达。 |
| G-11 | CCR-09 | accepted | Application 增加可选 linkedAssetSnapshots。 |
| G-12 | CCR-10 | modified | outputLanguage 仅 zh-CN/en-US；API-11 结果为 discriminated union；取消不发终态；ViewConfig.scope 固定；错误 path 为 RFC 6901。 |
| CCR-11a | CCR-11a | accepted | JD 与 API-06 显式对齐：增加 education、ExperienceYearsRange、languageRequirements，并将 skills 拆分为 hardSkills/softSkills；前端不承担私有分类规则。 |
| CCR-11b | CCR-11b | accepted | AiTaskState 对齐前端 TRD §7.2，使用 draft 至 committed 及 cancelled/failed/expired 状态，补齐 request、重试、过期、更新时间和序列字段。 |
| CCR-11c | CCR-11c | accepted | MatchTask、ImportTask、WizardDraft 持久化恢复所需的输入版本、partial、审核决定、解析/结构化结果、向导完成字段及统一 expiresAt。 |
| CCR-11d | CCR-11d | accepted | ExtensionHandoff 增加 128-bit hex nonce 与严格 origin targetOrigin，并补齐 HTTPS、本地开发、错误 nonce/origin、过期和重放 fixtures。 |
| CCR-11e | CCR-11e | accepted | ViewConfig 使用受约束 filters map，并增加对象化列配置、density、boardCardFields、calendarRange 与共享 grouping/sort。 |
| CCR-11f | CCR-11f | accepted | TemplateDescriptor 保留 supportedLanguages/scenarios 作为 TRD languages/scene 的语义等价字段，并新增 supportedPaper、rendererVersion、designRationale 及六场景 fixtures。 |
| CCR-11g | CCR-11g | accepted | 保留 immutable-fact-detection，并增加 normalization-only 与数字实际变化却伪标 normalizedOnly 的阴性对照；领域校验拒绝后者。 |
| CCR-11h | CCR-11h | accepted | 移除非标准 discriminator；Ajv 2020-12 strict 模式只显式注册 x-jdlens-* 注解；增强 SSE、baseline 和 breaking 检查，并新增审批式 baseline 冻结命令。 |
| CCR-12 | CCR-12 | accepted | 修正 API-09/11/12 成功 fixtures 的 EvidenceRef 来源绑定：API-09 引用请求内 JD，API-11/12 引用请求内 interviewTurn；API-10 保持 Resume 引用。Schema、OpenAPI、类型与 P0 范围均不变。 |

## Freeze decision

- No item is marked `rejected` or `PRODUCT_DECISION_REQUIRED`; P0 and Chapter 15 boundaries are unchanged.
- CCR-08 remains modified because health endpoints must not imply that external AI providers are healthy.
- Breaking changes now require the PRD/TRD change process and explicit product/integration approval.

## CCR-13 approved increment (2026-10-10)

Product owner explicitly approved “批准，按这个方案开发（推荐）”; integration owner /root approved the concrete RESUME-ASSEMBLY-CCR13.md scope. Historical M0 2.0.0 freeze above remains unchanged. New 2.1.0 artifacts are an **approved-scope candidate, not independently reviewed or frozen** until root accepts the exact delivery.

Approved: new CustomResume full independent asset with selected original facts/source revision/mappings, truthful facts or direction-ai metadata, stable task/result IDs; generated ResumeAssemblyTask payload for taskStates.kind=assemblyTask; JSON-only API-13 compose with strict suggestions/rewrite modes and immutable request evidence; optional Application customResumeId (only new live custom reference exclusive with live variant) and separate full customResumeSnapshot; optional BackupPackage.entities.customResumes and explicit bundle/entity version dispatch. User's active direction-generation click authorizes validated E1/E2 auto-save for this flow; old JD per-proposal review stays.

Compatibility decision: retain original 2.0 Schema/OpenAPI/catalog/fixture/baseline artifacts and sourceHashes verbatim; independent 2.1 source/manifest/output/Ajv. API-01–12/health keep exact 2.0 identity/shape, only API-13 responds 2.1, consumers use exact operation version whitelists. Original Resume/Variant required fields/enums and legacy linkedAssetSnapshots.assetType stay. Old backup original checksum/hash/schema/graph validates before normalizing empty customResumes. New package may contain old entities. No new task store, fabricated JD/provider, handwritten shared DTO, custom resume interview/JD re-entry, activity audit expansion or other breaking change is approved. Exact structural diff must compare official 2.0 baseline; a new candidate baseline cannot substitute for it.

Implementation paths: packages/contracts/manifest.json; schemas/v2.1; openapi/jdlens-api.v2.1.yaml; fixtures/v2.1; releases/2.1.0; baselines/jdlens-api.2.1.0-candidate.json. Original M0 files remain in their original paths. This entry records prior product/integration authorization, not an author PASS/merge/push/release decision.

## CCR-15 approved local increment (2026-12-03)

Product approved “批准随整库备份迁移（推荐）” and “批准按需启用与回退（推荐）”. The integration owner approved the two exact schemas bound to candidate manifest SHA-256 `851ad66397ed67b0af8315789060ffc6831c4c580947bbda6d0da2c603232507`. The new local extension brings `ResumeVersion` and history-aware full backup format `2.2.0` to the three résumé asset types. The approved HTTP registry and its `2.0.0` and `2.1.0` contracts continue to govern API behavior. The extension consumes generated types and validates old packages in their original form before interpreting them as containing zero histories.

First use requires a verified old-reader-compatible backup, opt-in storage cutover, and an explicit rollback path through a current `2.1.0` compatible archive. Existing business entities retain their schema and identity. The source retirement and activation marker commit together. See [CCR-15 scope and acceptance](RESUME-VERSION-HISTORY-CCR-DRAFT.md).
