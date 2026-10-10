# CCR-13 Task1 独立规格审查

日期：2026-10-10。审查者：`/root/ccr13_spec_review`。角色：第一道独立规格审查，不是契约作者或集成裁决者。

**有限结论：受审候选的实体/API/兼容规格符合 Task1，未发现新的 A 类核心规格阻塞；建议进入已登记项收口与主持验收。** 一项 B 类 fixture 校验一致性观察见第 3 节。产品文档哈希同步与受控正式冻结分别是第 4 节的待完成集成步骤。本报告不宣布全项目 PASS、功能完成、契约冻结或合并许可。

## 1. 身份、权威与写入边界

- 唯一审查树：`C:/Users/KAIR/.codex/worktrees/ccr13-spec-review/JDLENS-V2`；分支 `codex/review-ccr13-spec`。
- 初始 clean 组合 HEAD：`61877fbf07d4a81277decbed66e4df44d3eb6a8f`。
- 精确作者交付候选：`c77f865202840f2c7cd22fe67f0328586c8480da`；实现提交：`0c6a9f75bde913c2b9deadbc2ef83ed32b92f97a`；作者差异基线：`a5a26ee8234f8ed5054c496e8a97dd8016588276`。组合 HEAD 与作者候选的 `packages/contracts` 提交内容零 diff。
- 完整阅读本树 AGENTS、PRD-V2.0-P00、两份 TRD、M0-Contract-Freeze-Report、M0-Contract-Decision-Log、RESUME-ASSEMBLY-PRD、获批 CCR13、完整 Task1 派工文本、有限 CONTRACT-AUDIT；主持手册和 INTEGRATION-STATE 只作只读背景。未读取旧 JDLENS，未以作者交付自检报告代替源审。
- 实际审查 `contract-source-2.1.mjs`、生成/校验/兼容脚本、新 fixtures/测试、必要生成 Schema 与 OpenAPI，以及对官方 2.0 baseline 的精确结构差异。
- 仅提交本文。独立探针、结果和日志在 ignored `temp/ccr13-spec-review/`。未改生产、消费者、锁、已有断言、历史报告、主线运营记录；未修复发现、merge、push、启动服务或浏览器。

## 2. Task1 规格对照

| 已批准要求 | 实际定义与有限实证 |
|---|---|
| 独立完整 CustomResume，真实生成方式 | 复用 EntityMeta/ResumeContent/ResumePresentation；整数 sourceResumeVersion、来源母版、非空 scoped selection、选中原文 sourceContentSnapshot、task/result UUID、导出历史。facts 分支封闭且不允许 providerId；direction-ai 必须有真实 provider/model/promptVersion/requestId 和方向。不是 Variant 放宽、伪 JD 或假母版。 |
| 选择与三路径映射 | category/custom sectionId/itemId 分支严格；item binding 区分 sourcePath/snapshotPath/targetPath，leaf mapping 区分 sourceFieldPath/snapshotFieldPath/targetFieldPath。work/3→snapshot/work/0 正向通过；把证据偷换回 work/3 会失败。跨 work/customSections 相同 itemId 合法，同一选中 scope 的重复 itemId 不合法。 |
| 可恢复草稿与严格成品门槛 | ResumeAssemblyTask 为严格七阶段联合；draft/failed/cancelled 可持久化空名、无母版、空选择，generating/validating/saving/completed 要求完整输入，saving/completed 要求 validatedResult，completed 要求 commit。包含固定 taskId/resultId、inputRevision/snapshotId、来源与选中快照、请求身份/快照及提交信息。旧 AiTaskState.capability 未扩展；任务表接入由后续 local-data Task 执行。 |
| JSON API-13 两 mode，受控目标与请求内证据 | `POST /api/v2/ai/resumes:compose`，selection-suggestions/rewrite 严格判别；无 SSE。ProviderInvocation/Bearer/成功错误信封复用旧语义。rewrite 发 selected snapshot，校验拒绝额外未选卡片；仅简介和既有 bullet 叶子可写。新 EvidenceRef 只引用本次 input.snapshot，再由 scoped mapping 追溯母版。无 jdRequirement/Key 字段；E1/E2 只在 proposals，E3 只在 missingQuestions，E4 只计拒绝数。 |
| Application 与备份增量 | 仅两个可选 custom 字段和 live nonnull 互斥规则；linkedAssetSnapshots 原定义逐对象相等。原 variant/null/无 custom 合法形状均保留。Backup 原十集合必填且只新增可选 customResumes；旧 2.0 合法包可由独立旧/current validator 接受，2.1 包包含旧 2.0 实体。taskStates/Key 不进入业务备份 Schema。 |
| 旧原件与版本身份 | 原 327 工件和 M0 冻结报告逐 Git 字节比较相等。manifest 给出 current/legacy、明确目录与 API-01–13/health 版本白名单；旧操作与 health 全对象保持原 2.0 引用、身份、shape，新 API13 成功与错误响应才是 2.1。同 `$id` 由两个独立 Ajv 实例验证。 |
| 真实兼容门禁 | 默认 check 实际跑旧 107 Schema/118 fixtures、新 127 Schema/19 fixtures、原 262 合法 payload/events、17 tests；显式对官方 2.0 baseline 检查旧 107 定义，只有 Application 三处与 Backup 一处获批增量。新定义 20 个。required 删除、enum 扩展、const 与旧 operation header 变化被独立 mutation 比较识别；缺官方 baseline 的 current checker 显式失败，不以 candidate 自比替代兼容。 |

Schema 与 fixture invariants 是契约证据，不是生产自然语言事实安全引擎。名字/日期/机构/数字关系保护、真实事务防重/来源 race、ZIP 文件闭集和版本分发、UI/PDF 等仍由后续 Tasks 落地。本审查没有将这些后续生产实现缺失判为 Task1 缺陷。

## 3. B-01：fixture invariant 未核 proposalId 唯一性

- 位置：`packages/contracts/scripts/assembly-invariants.mjs:95`、`:96`；新 result 结构在 `packages/contracts/scripts/contract-source-2.1.mjs:62`、`:65`。
- 输入：独立探针从 rewrite fixture 生成两个合法不同 allowedTargets，分别绑定 work 和 customSections；二者使用同 itemId 但 category/sectionId 不同，原文和证据各自可解析。正向请求/结果均通过。随后仅把第二项 proposalId 改为第一项 proposalId，targetId/mapping/证据保持不同且合法。
- 命令：`pnpm exec node temp/ccr13-spec-review/probe.mjs`。
- 实际结果：`ResumeComposeResult` Schema 接受；`validateComposeExchange` 返回 `[]`。当前 helper 只去重 targetId，未建立 proposalId 集合。
- 对照：后端 TRD §18.2 明写“重复 target/proposal ID/建议定位拒绝”。fixture 可执行规格没有覆盖 proposal ID 的该项要求。
- 分级理由：B，当前包明确声明 helper 不是生产事实安全引擎；此输入仍只命中两个确定的不同允许目标，未复现未选写入、错事实归属或生产保存。建议契约作者有限补齐可执行规格/独立阴性，后续 API/domain 消费必须核 ID 唯一性。审查者没有实施修复，不据此扩展全仓审查。

## 4. 已登记集成收口与冻结控制

### I-01 产品文档 sourceHash 同步

本树首次 contracts check 在生成前是精确 candidate 的工件；本树 RESUME-ASSEMBLY-PRD 已含主持后加的“主动勾选隐藏内容须在成品可见”规则，作者起点的该文档 hash 仍为 `e13af7b26a2a3f93c74fb5362284a814b4bc97a19fc113bd6f9ee6176379474f`。生成后使用获批文档 hash `fe6c80d752f62107314bb723be415c1d0042ee87c3dedff5aab16ccc854fedad`。

实际产生 131 个 current 输出 dirty：127 Schema，加新 OpenAPI/fixture manifest/release hash manifest/candidate baseline。递归 JSON 对比整个 candidate baseline，仅排除这个准确文档 hash key 后，全部内容相等；Schema/API 语义差异 0。旧原件/历史报告零 diff。这是主持已登记的批准输入同步项，不是旧 2.0 原件被改写。

作者应同步准确批准文档并串行重生成/完整 check，交新 clean 候选；root 再核该精确增量。审查者按派工保留本轮 generated dirty，没有 restore 或提交它们。两次独立 generate 均 exit0，并逐 SHA 比较连续输出 151 文件完全相同；**生成幂等已证，针对初始 candidate 的 clean-generation 未达成**，不能把 check exit0当 clean 证明。

### I-02 接受精确候选之后的正式 2.1 冻结

本阶段 baseline 正确标成 candidate-not-frozen，作者没有自批冻结。现 `freeze-baseline.mjs:4` 仍导入旧 2.0 源，`:26` 只写 2.0 目标，`:27` 拒绝覆盖原件；本次未执行冻结命令。`generate-current.mjs:36`、`:38`、`:57`、`:65`、`:66` 又固定生成 candidate 身份。

因此 root 接受精确候选后还需控制收口：独立 2.1 正式 baseline/审批记录、manifest 正确 frozen 身份和不会被普通 generate 覆回 candidate 的持久发布状态。可增加受精确授权保护的 2.1 冻结入口，从 manifest/release source 选择准确 bundle，核受审工件哈希、拒绝覆盖旧/已冻结 baseline，仍永久实际比较正式 2.0 baseline。这里列的是冻结步骤与有限工具建议，不把“暂未冻结”裁为作者越界或本次新 A 类发现；不在本树实施。

## 5. 实跑命令与证据

| 命令 / 核验 | 真实结果 |
|---|---|
| `pnpm --filter @jdlens/contracts run check` | exit0；旧 lint 12 API/107 Schema，validate 107/118；current 127/19，旧 262 payload/events；17/17 tests，0 skip/cancel；旧正式 baseline 与 current 精确兼容比较通过。日志 `temp/ccr13-spec-review/check.log`。 |
| `pnpm --filter @jdlens/contracts run generate` 两次独立追加串行运行 | 均 exit0；每次 127 Schema/19 fixtures。连续输出 SHA 151/151 相同。日志 `generate-second.log`、`generate-third.log`；结果 `generation-result.json`。 |
| `pnpm exec node temp/ccr13-spec-review/probe.mjs` | 修正自有探针后 exit0；8 组独立有限检查实际通过，另 B-01 的接收行为完整记录。`probe-result.json` / `probe.log`。初跑漏 range.unit，Schema 按预期拒绝；这是自有 harness 输入错误，原日志保存在 `probe-first-harness-error.log`，未改生产/旧断言。 |
| `pnpm exec node temp/ccr13-spec-review/generation-evidence.mjs capture/compare` | exit0；SHA 幂等与准确 PRD hash 以外的 candidate baseline 深度相等证明。 |
| 327 原件、M0 冻结报告与基线 Git bytes | 独立探针逐字节相等；旧目录/历史报告 candidate diff 与工作区 diff 均零。 |
| 作者基线→候选禁区 / 组合→候选 contracts | apps/client/domain/local-data/mock/ui/锁零路径 diff；组合 contracts 零提交 diff。 |
| `git diff --check` | exit0。 |

NOT RUN：根 check、消费者生成/包测试/生产 build、真实 API route/Provider/自然语言防线 mutation、Dexie/ZIP/迁移/事务故障注入、浏览器/真实 PDF/视觉/a11y、外部网络/付费 Key、正式 freeze。它们属于后续 Tasks 或主持精确候选集成验收，本报告不挪用旧检查作本次结果。

## 6. 停止点与提交可追溯性

审查只对 `61877fbf07d4a81277decbed66e4df44d3eb6a8f` 的精确组合及上述已实证 metadata-only 生成结果负责，不声称已审作者后续 R1。后续只核 I-01 精确同步增量、B-01（若本阶段修订）和 I-02 控制步骤，不新增审查主题。

本报告以 Conventional Commit 独立提交；提交 hash 由交付消息及 `git log -1 --format=%H -- docs/prd-v2/CCR13-SPEC-REVIEW.md` 查核，避免把报告自身 hash 写入自身内容。报告提交不包含 generated dirty。当前工作区保留 I-01 的 131 个 generated 输出，故此停止点**不是 clean 源码候选**；待 root 核证并另行授权精确恢复或组合同步候选。不修改 main / INTEGRATION-STATE / handbook；停写交回 root。
