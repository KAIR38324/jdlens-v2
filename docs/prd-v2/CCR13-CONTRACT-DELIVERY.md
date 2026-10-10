# CCR-13 Task1 契约交付候选

日期：2026-10-10。状态：作者完成的 clean candidate，等待 /root 独立规格/质量审核与集成门禁；不是 PASS、合并、发布或 2.1 冻结结论。

## 身份与授权

- 分支：`codex/resume-assembly-contract`。
- 独占工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-contract/JDLENS-V2`。
- 精确起点：`a5a26ee8234f8ed5054c496e8a97dd8016588276`。
- 契约及权威增量提交：`0c6a9f75bde913c2b9deadbc2ef83ed32b92f97a`，`feat(contracts): add approved CCR-13 resume assembly increment`。
- 产品负责人 2026-10-10 的明确批准：“批准，按这个方案开发（推荐）”；/root 授权本 Task1 的具体范围、独立工作树、原子提交和候选交付。批准范围已追加到 M0-Contract-Decision-Log，原 M0 冻结报告没有重写。
- 写入仅限 `packages/contracts/**`、原 PRD/前后端 TRD 的新章节、决策日志追加和本报告。未写 apps、其他 packages、锁文件、根配置、handbook、INTEGRATION-STATE 或其他工作树；没有合并、push、部署、服务启动或浏览器操作。

## 具体交付

`packages/contracts/manifest.json` 明示有限 current/legacy 布局与逐能力响应版本白名单。旧 `schemas/v2`、`fixtures/v2`、OpenAPI/catalogs/baselines 继续是原冻结工件；新 `schemas/v2.1`、`fixtures/v2.1`、`openapi/jdlens-api.v2.1.yaml`、`releases/2.1.0` 和独立 source 是显式 2.1 候选。相同 `$id` 使用独立 Ajv。旧 API-01–12/health 的操作形状、旧引用与 2.0.0 header/const 保留，只有 JSON API-13 使用 2.1.0；消费者不能放开任意 2.x。包 npm metadata 保持历史 tooling 2.0.0，版本消费以 manifest 为准。

新 bundle 共 127 Schema（原 107 + 新 20）及 19 个新的合成 fixtures，包含 CustomResume、组装身份/选择/定位/映射/创建 metadata、两 mode 的 compose 输入/输出、任务和 API-13 success。没有复制成私有共享 DTO、伪造 JD 或 facts 创建 provider。Resume 仍是唯一事实母版；ResumeVariant 的真实 JD/generationMeta 没有改变。

CustomResume 是完整独立内容/排版实体，保存所选原文、母版整数 CAS revision、稳定 selection/source/snapshot/target 映射、真实 facts/direction-ai provenance、固定 task/result 身份及导出历史。Task 是现 taskStates.kind=assemblyTask 的生成 payload，七阶段闭集；首次 draft 固定 resultId，允许空名称、未选母版与空 selection，active 阶段与成品要求完整输入/至少一张非 basics 卡片。requestSnapshot、validatedResult 和 commit 身份支持恢复、重试与提交幂等；没有扩旧 AiTaskState.capability 或新增任务表。

API-13 是无 SSE 的严格 selection-suggestions/rewrite 联合。建议有 scoped locator、理由与证据；rewrite 只发选中原文、方向和允许目标。只开放简介/既有 bullet 字符串，明确三种路径与原文身份；E1/E2 才能成为表达提案，E3 是问题，E4 是拒绝数量，无 jdRequirement。API-13 EvidenceRef.fieldPath 仅解析不可变 request input.snapshot，母版路径由本地捕获快照追溯；`source /work/3 → snapshot /work/0` 有实际正负例，不追改旧母版为全局 itemId 唯一。

旧 Application 仅增加可选 customResumeId/customResumeSnapshot，并禁止两个非 null live 简历引用同时存在。旧 linkedAssetSnapshots.assetType 枚举不扩展。BackupPackage 仅新增可选 entities.customResumes，旧十个 required 集合保持；2.1 bundle 可含 2.0 实体。前端 TRD 明定版本/文件/集合闭集、原始 hash/checksum/Schema/图先验证再补空集合、零写失败和事务恢复；任务、Key、原始 AI 响应不进入备份。新 backup-original-2.0 fixture 是新的合成兼容样本，没有被宣称为原 M0 fixture。

## 实际验证

所有命令从本工作树根目录运行。`pnpm install --offline --frozen-lockfile` 成功，依赖从缓存复用，锁文件没有改动。没有运行其他包/服务或主线门禁。

| 命令/检查 | 实际结果 |
| --- | --- |
| `pnpm --filter @jdlens/contracts run check` | 最终 exit 0；串行 generate、legacy/current lint、legacy/current validate、17 tests、正式 2.0 baseline breaking comparison 均实跑 |
| 原 lint/validate | 107 原 Schema、118 原 fixtures，包含原域/SSE 阴性断言，成功；没有改原断言或 fixtures |
| 当前独立 strict Ajv/fixtures | 127 Schema、19 新 fixtures 成功；262 个原合法 payload/events 也在 current 下验证成功 |
| `node --test packages/contracts/tests/ccr13.test.mjs`（包内等价路径由 check 执行） | 17 passed，0 failed，0 skipped/cancelled |
| 官方 2.0 baseline 比较 | 原 checker 显式指定 `baselines/jdlens-api.2.0.0.json`，exit 0；补充递归精确 diff 也 exit 0，没有缺 baseline skip |
| 原工件 SHA-256 | `releases/2.0.0/artifacts.json` 的 327 原工件逐项校验成功；捕获起点为上述精确 start commit |
| 原冻结工件/报告 Git diff | 相对 start commit 无改动，包含旧 Schema、fixtures、OpenAPI、catalogs、review rules、正式/历史 draft baseline 与 M0-Contract-Freeze-Report |
| `git diff --check` / staged 文件范围 | exit 0；所有变更在批准边界内，无凭据/业务数据/缓存/构建输出提交 |
| 提交后两次 `pnpm --filter @jdlens/contracts run generate` | 两次均 exit 0；每次结束立即检查 Git status，均 clean，无旧工件写入 |

测试覆盖严格 mode/extra 字段/非法 path、原文/证据错绑、scoped 歧义/未知目标、过滤映射、E4 不能成提案、数字变动、任务身份/终态 commit、空成品 selection、不完整 draft 持久化、新引用互斥、备份额外集合/任务拒绝，以及原 canonical 包 checksum、每实际 collection 文件 hash、创建快照 hash 与旧形状备份先验证再归一化。

按 test-driven-development 技能留下实际红→绿过程：最初 9 项因缺少新 bundle 全红；空成品/陈旧嵌入请求阴性先红后修复；草稿新增验证出现 12 绿/1 红，调整同一生成 Task 判别联合后 13 绿；canonical hash 与原形状 backup 样本验证先出现 13 绿/4 红，修正新 fixture 源后最终 17 绿。期间生成器缺 components.schemas、strictRequired 和合成 Application 缺 required 字段错误已修正；最终没有遗留失败。

## 原基线的精确兼容结论

比较正式 2.0 baseline 的 107 个旧 Schema，排除单独标明的 2.1 version/source-hash 注解后，只有以下 4 个批准增量路径：

1. `Application.schema.json/properties/customResumeId`。
2. `Application.schema.json/properties/customResumeSnapshot`。
3. `Application.schema.json/allOf`（仅两个新/旧 live 引用同时非 null 的互斥）。
4. `BackupPackage.schema.json/properties/entities/properties/customResumes`。

原 required 删除/增加、原 enum 增加/删除、原 const、旧 HTTP/header 操作差异均为零，另有明确的 20 个新定义与一条新 API-13 路径。测试直接变异 required 删除、enum 增加、const/header 验证补充 checker 可以抓到这些原 checker 盲区。原 catalogs 与原 fixture manifest 精确相同。新 authority/generation source hashes 仅进入新工件，不重新生成原 sourceHashes。

`baselines/jdlens-api.2.1.0-candidate.json` 明确是 **candidate-not-frozen**，不能代替正式 2.0 baseline 比较；待 /root 对精确候选审查后决定是否冻结。作者没有运行冻结审批，也没有自行记录 PASS。

## 交接边界与剩余实现

Task1 只交共享契约与有限可执行规格。assembly-invariants 是 fixture 用的身份/映射/证据及数字 token 检查，不是生产自然语言事实安全引擎；后续 backend/domain 仍须验证机构、角色、日期、专名、数字量纲关系和新增事实。备份 ZIP 安全读取/真实图/故障回滚、CAS 原子落库、UI/PDF、取消/迟到响应和完整 AS-01–20 都由后续消费者实现与独立验收。

未运行 `pnpm run check` 全仓门禁：/root 规定本 Task1 不运行生成消费者或其他工作树门禁，后续 Task2 才接新 manifest 与 2.1 类型/validators/API-13。没有修改旧公开 107 validator 断言或默认 2.0 消费者，也没有将尚未执行的消费者检查报告为通过或具体失败。现交精确 clean candidate 后停写，供独立规格/质量审核及 /root gate。

## R1：批准产品文档的源哈希精确同步

2026-10-10，/root 与独立规格 reviewer 完整 contracts check 均成功后，登记了组合分支中批准产品文档 SHA 的同步项。/root 显式授权本树额外有限写入 RESUME-ASSEMBLY-PRD.md，运行 `git restore --source 6d7586f63750e740afa0ee237bf0273c952e6852 -- docs/prd-v2/RESUME-ASSEMBLY-PRD.md`，只同步主动勾选原隐藏条目/段落必须在成品可见的已批准一句规则。

- 独立返修提交：`573bb7ee83cf847ec197f89415dd46ed4de6eae8`，`fix(contracts): sync approved assembly PRD source hash`；前一候选 HEAD 为 `c77f865202840f2c7cd22fe67f0328586c8480da`。
- 产品文件与批准 commit 的对应 blob 逐字节相同。其 SHA 从 `e13af7b26a2a3f93c74fb5362284a814b4bc97a19fc113bd6f9ee6176379474f` 更新为 `fe6c80d752f62107314bb723be415c1d0042ee87c3dedff5aab16ccc854fedad`。
- 使用正式 generator 重生成原 current 候选。132 个变更文件仅为批准产品文档、127 个 Schema 的该 source-hash 注解、current OpenAPI/fixture manifest 的同项、派生 artifact hash 和现有 candidate baseline 中连带哈希。逐个 JSON 递归比对，仅移除该批准来源键并独立验证派生文件哈希后，与 c77 内容完全相等；契约语义差异 0。没有修改生成源码、测试断言、Schema 规则、原 2.0 原件或其他权威记录。
- R1 再次完整运行 `pnpm --filter @jdlens/contracts run check`，exit 0：107/118 legacy、127/19 current、262 原合法 payload/events、17 tests、327 原工件 SHA 与显式正式 2.0 baseline 比较均实跑成功；无 skipped/failed tests。兼容差异仍仅原批准 4 项；required/enums/const/旧 headers 差异仍 0。
- 返修提交后再次连续运行正式 generate 两次，每次 exit 0 且立即 Git status clean。`git diff --check` 成功；原源码/测试/2.0 工件相对 c77 的 diff 为零。之后只追加本 R1 报告并单独提交，交新 clean HEAD 后停写。
- 没有扩测试主题、启动消费者/全仓门禁、实施冻结或创建另一 baseline。现有 2.1 baseline 仍为 candidate-not-frozen，独立规格/质量审核、精确冻结与集成结论仍由 /root 作出。

## R2：提案身份与受控 2.1 发布机制

2026-10-10，/root 只授权补登记的 proposalId 去重和可运行的受控 2.1 冻结路径。独立实现提交：`6fd481ad1ac1d0fbf73fe8cc6e2c44cc7c9cb7f8`，`fix(contracts): enforce proposal identities and controlled release approval`；来源为 R1 clean HEAD `0a25fef9f15a2c3c6cb235227743134fc4788053`。本 R2 没有改新旧 Schema/API 业务语义、获批 PRD/TRD、母版事实规则或其他包，没有开始 Task2。

- proposalId：真实构造两个不同合法 allowedTarget，正例的两个不同 proposalId 通过；将第二个 ID 改成第一个时测试先实际失败，再为 validateComposeExchange 增加独立 proposalIds Set，修复后通过。原 targetId 去重与其他规则保留，不修改旧断言或 fixtures。
- 冻结入口：`freeze:baseline --approve --version 2.1.0 --expected-candidate-sha256 <精确获审64位SHA>`。CLI 拒缺明确批准/版本/预期 SHA、错版本、哈希不符、未知/重复参数及任何已有正式基线/审批；审批前验证来源、candidate/工件一致性、闭集及原 327 哈希。2.0 没有可改写路径。README 提供完整 pnpm 命令，作者没有在真实树运行批准。
- 精确身份：候选原件保留在原 candidate 路径。批准后创建独立 `baselines/jdlens-api.2.1.0.json` 与 `releases/2.1.0/approval.json`；registry 明示 frozen、正式 baseline/审批路径、获审 candidate SHA 与正式 baseline SHA。审批记录绑定时间、candidate、正式 baseline、artifact manifest、全部 152 个最终文件身份与来源指纹。发布只改状态/说明及审批元数据，Schema 原件不写；正式 baseline 除允许发布元数据外须与精确候选相等。
- 冻结后的 generator：检测正式基线/审批/registry 或任何发布工件的 frozen 标记即进入共用 verifyFrozenRelease；验证正式基线与审批绑定、来源、每个获审文件、source/schema/fixture/release/baseline/OpenAPI 闭集及原 327 SHA，成功零写，漂移明确失败零重写。即使 formal/receipt 丢失并错误回退 registry 的 candidate 状态，剩余 frozen 标记也不能触发重生成。default check 仍串行执行旧校验和官方 2.0 比较，不以“跳过生成”代替验证。
- 来源防线：固定 23 项指纹为 6 个获批权威文档、16 个完整契约脚本与 package.json 命令清单；包含新增 lifecycle、freeze CLI、generator wrapper、invariants 与所有验证控制。脚本目录额外文件也拒绝。批准产品 PRD SHA 仍是 R1 的 `fe6c80d752f62107314bb723be415c1d0042ee87c3dedff5aab16ccc854fedad`。
- 隔离真实 CLI：新增 freeze.test.mjs，在受控 OS 临时复制树执行同一生产脚本，核批准正例、缺批准/错版本/缺 SHA/错 SHA/未知参数、重复批准拒绝、两次 frozen generate 不写、12 类来源/工件/审批/缺失/额外文件/受损冻结标记漂移失败零写，以及 candidate 工件漂移审批拒绝。原冻结 CLI 首次实跑为 2 绿/3 红，新增机制后 5 绿；脚本闭集、包命令来源及受损冻结标记的额外有限阴性也分别先红再修复为绿。
- 最终实跑：`pnpm --filter @jdlens/contracts run check` exit 0；23 passed、0 failed/skipped/cancelled（18 契约 + 5 隔离冻结 tests），原 107 Schema/118 fixtures、新 127/19、262 原合法 payload/events、327 原字节哈希和正式 2.0 baseline 比较全部执行。仍仅原批准 4 项兼容增量，required/enums/const/旧 headers 差异为零。相对 R1 递归去除来源哈希注解后，127 Schema、OpenAPI 和候选 baseline 语义精确相同；本次连带工件变化只有来源/派生哈希。
- 实现提交后真实连续 generate 两次，每次 exit 0 且 Git clean；文件边界与 git diff --check 成功。真实树 formal baseline 与 approval 文件都不存在，当前仍是 candidate-not-frozen，精确 candidate SHA 为 `8c8f12e05ac30824185fa806c39b3b221bf215a1788f4e24f0fafb6aa2c81d09`。

冻结机制已可审查；真实 2.1 批准命令仍待 /root 对精确 R1/R2 候选完成规格、fresh 质量和门禁后另行授权。作者只交 clean candidate 并停写，没有自行裁决 PASS、实际冻结、合并、push 或启动其他消费者。

## R3：质量 A-01 注册表绑定与 B-01 部分写入回滚

2026-10-10，/root 在有限派工 CCR13-CONTRACT-REWORK-R3.md 中授权修复质量首次深审登记的两个机制项；独立 quality probe 和 /root 自有复现均作为只读证据。实现提交：`ee418d69de4b655264eecb409fd822ed16db8f55`，`fix(contracts): bind reviewed registry and roll back partial approval writes`；返修起点为 R2 clean `ea286f955669e0cee3cfa494683371b8cc155b56`。

- A-01 真实复现：只改 registry.API-13.responseVersion 为 2.0.0，原 candidate SHA 不变，旧 CLI 仍可批准；冻结后改 registry 并同步 receipt 的 manifest hash，也未阻断生成。新有限测试先实跑失败，确认精确身份绑定缺口。
- generator 将同一次构建的完整 manifest 深拷贝成候选 baseline.candidateRegistry，使获审 candidate SHA 绑定所有版本目录/集合、操作闭集、request/result/responseVersion/supportedResponseVersions、catalog 与 schemaIdentityPolicy。actual manifest 和 snapshot 的全部语义精确相等，没有新手写半张表。lifecycle 与 lint 共用 exact compare；冻结时只允许固定的 frozen 状态、正式 baseline/approval 路径及精确 SHA 发布字段，其余 core 及对象闭集仍逐项精确匹配。改写 receipt hash 不能补批未经审查的 core。
- B-01 真实复现：对新 receipt 写 32 字节后抛 ENOSPC，旧实现留下残文件。现在先 `openSync('wx')` 独占成功，再立即登记 ownedNew，按 fd 写并 finally close；发生部分写入只移除本调用确实创建的文件，原有工件按原字节完整恢复。独占失败没有预登记/删除他人审批，原有文件的部分写入回滚保留。
- 隔离实际 CLI 红→绿：R3 四项新增 tests 首跑为 1 绿/3 红，修复后 4 绿。注册表测试覆盖固定 10 项变更（API-13 响应版本、任意 2.x 白名单、request/result、两版目录、集合、catalog、身份政策与额外操作）且 candidate SHA 不变时全部拒绝零写；frozen core 即使 receipt hash 被改写仍拒绝零写。fault preload 对 openSync 建 fd→path 映射，真正向新 receipt/原 OpenAPI 写入 32 字节再抛 ENOSPC，验证全部原字节和不存在的新文件恢复；EEXIST 竞争控制保留他人文件并回滚自身文件。原 probe 的新文件故障复核需使用 fd-aware 注入。
- 完整 `pnpm --filter @jdlens/contracts run check` exit 0：27 passed、0 failed/skipped/cancelled（18 契约 + 9 冻结 tests），原 107 Schema/118 fixtures、新 127/19、262 原合法 payload/events、327 原工件 SHA 与显式正式 2.0 baseline 比较均真实执行。兼容仍仅原批准 4 项，required/enums/const/旧 HTTP headers 差异为零。
- 相对 R2 的实际语义审计：完整 candidateRegistry 与 actual manifest/原 manifest 相同；去除来源哈希和本次允许新增的 candidateRegistry 后，127 Schema、API 操作和 candidate baseline 业务语义精确相同。源与发布链维持固定 23 项指纹；获批产品 PRD 的原 SHA 不变。没有改业务 Schema/source、原 fixtures/断言、authority 文档、消费者或其他树。
- 实现提交后两次正式 generate 均 exit 0 且逐次 Git clean；git diff --check 和文件边界校验成功。真实 `baselines/jdlens-api.2.1.0.json` / `releases/2.1.0/approval.json` 仍不存在。本次候选 SHA：`ea1c33d4005d829867ed46057f3e8595957f6683a2d8cb85688008f921fe36ed`。

本 R3 是已登记 A/B 的有限返修，未扩测试主题、版本业务语义或功能范围。报告单独提交后停在 clean candidate；真实批准、质量复核/集成结论及后续 Task2 仍由 /root 决定，作者没有自行 PASS、freeze、merge 或 push。
