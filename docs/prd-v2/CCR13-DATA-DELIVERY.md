# CCR-13 Task4 本地数据交付候选

日期：2026-10-11。作者职责仅为 Task4；本文是作者候选证据，不是集成 PASS / REVIEWED。root 另行规格、质量、有限独立阴性和全仓 / main 回归裁决。

## 精确身份和提交

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-data/JDLENS-V2`；分支 `codex/resume-assembly-data`。
- 起点：`e1ce529d031f21070911e95dae88aa3285669c7e`。
- 领域生产与自有测试：`5fc84fa956e06351f2a1a266f8cc16e876498fc9`，`feat(domain): add custom resume references and versioned backups`。
- 本地数据生产、自有测试及获批精确旧断言增强：`030dd9f7fc04c494c6c4d0916f143ded31b47f5b`，`feat(local-data): persist resume assembly atomically with V1 recovery`。
- 最终八项包门禁受测 HEAD 是 `030dd9f7fc04c494c6c4d0916f143ded31b47f5b`，受测前后 clean。本文独立文档提交后生产源不变；最终文档提交 HEAD / clean 由交付消息给出。

## 实现和使用边界

`BUSINESS_SCHEMA_V1` 原十三表 literal 未变。Dexie v2 仅增加 `customResumes`，索引为 `id, parentResumeId, updatedAt, archivedAt, language`。升级不转换旧实体 ID、revision、正文、schemaVersion 或旧索引；复用原两阶段迁移协议，版本升级失败保留旧库和可读 failed checkpoint，重试可成功。

Custom 类型直接复用 current 2.1 生成入口；Application 新字段使用生成类型 Pick，备份顶层用生成类型组合。包版本与实体版本分别只接受 `2.0.0` / `2.1.0`，Custom 只接受 2.1。旧实体保留自己的合法 2.0 版本；增加 custom live / snapshot 字段必须明确使用 Application 2.1，不能塞入 2.0 实体。没有修改 contracts、client 或 Task3 筛选 / guard。

`taskStates.kind=assemblyTask` 的 payload 严格校验生成 `ResumeAssemblyTask`，没有第二张任务表或私有持久 DTO。首次空草稿固定 taskId、resultId 和 snapshotId。公开入口为 `createAssemblyDraft`、`getAssemblyTask`、`listAssemblySources`、`configureAssemblyTask`、`confirmAssemblySource`、`startAssemblyRequest`、`validateAssemblyTask`、`cancelAssemblyTask`、`commitAssemblyTask`。不完整草稿合法；活动阶段要求完整输入。旧 opaque task CRUD / 原子完成 helper 拒绝越过这些入口覆写 assemblyTask 或完成 Custom。

选择母版在事务内捕获其完整正文 / presentation；Task3 从捕获正文构造选中原文，并独立 clone 两份。配置变化推进 inputRevision、更换 snapshotId、使旧 request invalidated 并移除旧 validatedResult / commit。请求发送前与完整 capture / selection / direction / 固定目标重新核对；完整 AI 返回先经 Task3 结构、身份、原文、证据和事实 guard 验证才产生 validatedResult，原始 AI 返回不持久化。重试保持 resultId / inputRevision / snapshotId，并绑定新 requestId；截断、陈旧、已取消、已失效或过期输入不能提交。

`commitAssemblyTask` 在同一实际 Dexie rw TX 内读 task、源母版、已成功资产，核 CAS、input / snapshot / result / request 身份、确认的当前源 revision、来源存在 / 归档状态及完整 validatedResult，再一次提交 Custom、搜索索引、completed task / commit。没有新增 Activity 或伪造旧 assetType。失败全部回滚，原 saving 草稿及已验证结果保留可重试；同任务并行 / 刷新完成只返回同一个稳定资产 ID，不覆盖成功后的人工编辑，completed 不倒退。不同任务同名各有自己的资产。

源更新由用户显式选择继续 capture 或 reload；`confirmAssemblySource` 保存正式 sourceRevisionDecision，commit 的非持久参数 `confirmedSourceRevision` 绑定用户确认的当前 revision，并在 TX 内重检。继续 capture 保存原捕获正文，绝不偷偷混入新正文；reload-required 拒绝提交，重新选择后捕获新版本 / 新 inputRevision。缺失或归档来源拒绝；默认来源列表排除归档。来源与保存同 TX 锁定；保存事务已经取得锁后才排队的源归档在保存提交后执行，资产仍持有原文独立快照。

非持久 AbortSignal 可直接 `tx.abort()` 未完成的保存。同 realm 多 gateway 的输入更改、取消、清空 / replace / 任务删除在排队下一笔数据事务前先中断注册的保存。取消在 Dexie.waitFor 内发生时同时从外层 Promise race 结束 transaction scope；finally 移除 signal listener 和活动注册项。测试是 fake-indexeddb 的真实 Dexie 事务；未声称运行真实浏览器跨标签页。

## 备份、依赖和引用闭环

原 2.0 包按原 schema、原十集合 / 文件闭集、count、文件 hash、原 checksum、实体版本和依赖图完整检查后，才在内存 restore view 补 `customResumes=[]`。不先 normalize 再重算旧 checksum。当前 export 固定 2.1，包含全部十一集合，可同时保存真实旧 2.0 实体与新 2.1 Custom / Application。未知 2.x 拒绝；未声明 count / hash、缺文件、多文件、损坏和图不一致拒绝，既有 benign OS 文件白名单、ZIP 完整性检查和预算未改。任务、Key、Provider 配置、临时 raw 不进入备份。export 从一个一致读 TX 取集合；恢复在单个 TX 保持原身份并重建搜索，merge 审批继续绑定精确双方 revision，恢复故障保全原库。

Custom 纳入依赖图、删除影响、搜索 / 索引版本 2 / 重建、归档 / 恢复、图删除 undo 和清空。母版的 Custom parent 是必填依赖；直接 remove 或不完整 / 陈旧图计划拒绝，必须显式选择并确认完整依赖。Custom 的应用引用可解除，删除时保留正式完整 `customResumeSnapshot`；已有投递快照只标 deleted，保持投递时独立正文，不用后续资产编辑覆盖历史。旧 linkedAssetSnapshots 枚举保持原样。`linkApplicationCustomResume` 创建独立完整 snapshot，并要求先解除活跃 Variant。Custom 不进入 Interview / 旧 Match 的来源关系，不按 parentResumeId 猜资产类型。删除、重建和 clear 无孤立搜索 / 迟到资产复活。

## 实际红绿和中间失败

证据统一位于本工作树 ignored `temp/ccr13-data/`，保留每轮日志和实际退出码，没有删失败日志。

| 证据 | 实际结果 | 解释 / 后续 |
|---|---|---|
| `first-red.log/.exit` | exit 1，fixture URL ENOENT，未执行测试 | harness 路径修正；不计产品 red 数 |
| `baseline-red.log/.exit` | exit 1，Vitest 4 项实际失败；尾部另有 pnpm exec runner `vitest` not found | 缺 v2 / Custom 与专用草稿 / 保存接口的真实 red，包装故障单列；不以日志猜最终命令退出码 |
| `core-green-attempt.log/.exit` | 4/4，exit 0 | 改用根 pnpm package script 直接执行 |
| `local-all-initial.log/.exit` | 160 项：149 绿 / 11 红，exit 1 | 3 项旧 backup 返回值回归按原断言修生产；8 项新版本 / 集合精确旧断言经 root 批准增强 |
| `lifecycle-first.log/.exit` | 23 项：18 绿 / 5 红，exit 1 | 4 个保存 TX 取消在原 5000ms 预算超时，是生产 Promise hang；另 1 项 AI fixture 漏 rejectedE4Count，是 harness 错误 |
| `abort-diagnostic.log/.exit` | 定向 signal 1 项 timeout，exit 1；17 项由 -t 过滤 | 保留定位日志；最终代码无 skip / 扩 timeout |
| `lifecycle-green.log/.exit` | 23/23，exit 0 | TX abort 与 scope 返回及时完成、listener 释放 |
| `lifecycle-final-targeted.log/.exit` | 生命周期 21/21，exit 0 | 扩充完整 E2 入库 / retry、过期保存、正式历史快照、完整父依赖删除等 |
| `backup-first.log/.exit` | 19/19，exit 0 | 新旧包、闭集、版本、损坏阴性、merge / replace 与 Quota 回滚 |
| `domain-new-first.log/.exit` | 9 项：8 绿 / 1 红，exit 1 | 新测试误期待中文三字 token；既有 tokenizer 是 bigram，未改旧规则 |
| 新 domain / final local tests | exit 0 | 独立期待“新能” / “能源”，并以真实 gateway `search('新能源')` 证明行业可搜 |

新的 populated V1 测试另外使用十种真实合法旧 2.0 实体，每种非空，写入实际 V1 的全部旧业务集合，保留关联 ID / revision 7 / 正文 / 索引，并验证 JD、Variant、Application、Event、Question、SelfIntro、MockInterview 的完整图。先运行全部旧实体 schema 与 graph 校验，再注入真实升级失败，实查旧 version=1 / marker=1 / 全业务 rows 不变 / 可读 failed checkpoint，最后重试 v2/from1，旧 v1 completed checkpoint 字节不变，全部实体导出与原图相等。原任意 row 存储保全测试也保留，但不把它冒充合法业务关系证据。

获批旧测试增强只有 local-data 的 `schema.test.ts`、`migrations.test.ts`、`migration-recovery.test.ts`、`search.test.ts`、`validation.test.ts`、`pre-uat-api-privacy.test.ts`。先给真实 red / 原行 / 更强替代，root 限定批准并读完整 diff 后登记 SHA。`approved-old-tests.diff` SHA256 为 `f4c54397996167730d538693e96e19a2032ee23d4519aeaa0ab6a2b8a55e1383`，此后六文件未再更改。V1 独立 oracle / 第一项恒等测试、手工 V1 故障回滚、旧搜索查询、T26 正文 / Key 排除保留；新增 live14 独立索引 oracle、latest2/from0、旧10+新Custom11闭集、旧实体仍2.0 / 当前2.1文件闭集。`backup.test.ts` 和全部旧 domain tests 未改。

## 最终包门禁和身份

均从 repository root 直接执行 `pnpm --filter @jdlens/<package> run <gate>`，逐条记录真实 `$LASTEXITCODE`，在精确生产 HEAD 串行完成，无 contracts generator 并发。

| Package | lint | typecheck | test | build |
|---|---:|---:|---:|---:|
| domain | 0 | 0 | 0；270/270，14 files | 0 |
| local-data | 0 | 0 | 0；201/201，24 files | 0 |

自有新增 domain 9 项、local-data 45 项（迁移 / 草稿 5，事务 / 引用生命周期 21，备份 19）；原 domain 261 项和 local-data 156 项仍执行。完整 final tests 无 fail / skip。两包没有单独 test:contract script。

原始门禁：`final-domain-{lint,typecheck,test,build}.log/.exit`、`final-local-data-{lint,typecheck,test,build}.log/.exit`；命令 / 秒数 / exit / 精确 HEAD：`final-gates.json`。`identity.mjs`、`identity.json`、`identity.log/.exit` 实际 exit 0：生产差异只有许可的 23 个路径，unexpected=[]，contracts / client / mock / UI / apps / lock / 根配置 / Task3 模块 Git blob/tree 无变，V1 literal 相等；其余 30 个旧 test/helper 文件逐 Git blob 无变。文档提交后再核 identity 与 clean。

## NOT RUN 和交付停止点

本作者未运行 root 全仓 check / TURBO_FORCE、contracts check / 生成器、浏览器 / AS01–20、真实跨标签页原生 IndexedDB、实际 API13 服务、真实 Key / Provider / 个人数据、PDF / UI / Task5；未 merge、push、部署或 Release。前述 gates、ZIP 和 fake-indexeddb 事务证据不替代这些后续验收。交付 clean 候选后停止写入，等待 root 的独立裁决。

## 登记 A01 / A02 有限返修（2026-10-11）

本节追加首次 clean 候选 `0ceaefacf989774b450d11e85f9afd67c8a9f147` 之后的证据，保留前述首红、修复和首次门禁历史。root 重新授权原 Task4 作者在原树最小返修，并有限增加五个 Web 文件例外；不是 Task5 / Task6 实施，亦不是作者裁决集成 PASS。

### A01：完整消费者门禁的四处类型错误及直接测试桩回归

root 的精确组合受测 HEAD `f4e9a22e87a56eeadc68a461f1ab5267193937c2` 两包八项门禁 exit 0，contracts exit 0 / 82.243s，强制根 check exit 1 / 78.468s。原 `root-check.log:245–251` 实际四处 TypeScript 错误：BackupPanel、JdsClient、ResumesClient 的完整 `Record<EntityCollectionKey, string>` 少 Custom 标签；唯一旧 offline restore E2E helper 要求完整 EntityCollection，而 raw BackupPackage 的 Custom 正式可选。这是 root 独立运行记录，本作者没有运行该全仓 check。完整原日志与结果复制保全为 `a01-root-first-red.log`、`a01-root-first-gates.json`，原件仍在 root review 树。

三个完整字典各只增加 `customResumes: "自定义简历"`。唯一 E2E helper 调用改为先提供 `emptyEntityCollection()` 默认集合，再覆盖已验证 manifest.entities；仅增加该现有 domain 导入。没有把字典缩为 Partial、缩小 key、使用 any，或断言 raw 一定有 Custom。原包 checksum / invalid manifest 非 null 处理、helper 类型和旧测试断言保持。起点四文件 SHA / Git blob 在 `a01-start.json`，完整 diff 在 `a01-four-files.diff`，SHA256 `c1641984f4c5078cb808c571bcd64c6b15cf788b51af489f13926da125716fe7`；root 逐文件核对并接受精确补丁。

首次作者十二 gate 在 clean `eeab9528eecb32bdf5eb4156f280c5b4e8d5c582` 实际执行：两包八项与 Web lint / typecheck / 正常 build 都 exit 0，Web test exit 1 / 42.417s，540 项中 528 绿 / 12 红。正常 build exit 0 / 74.303s，19 页。原 `a01-gates.json`、`a01-*.log/.exit` 完整保留。12 红均在未修改的旧 `data-backup.test.tsx`：hoisted KEYS 只初始化旧十个 Map，export stub 遍历当前十一集合时在 line 64 读取不存在 Map 的 values；首 UI case 同因导出失败。这是新增集合后的测试桩兼容遗漏，未通过生产 fallback 隐藏。

root 在核首红、原 SHA256 `ff31dab464d7734f3988b999ea1279f9775acfe35736c4a305014880cc1b0cb0` 后，只批准该 hoisted KEYS 增加一行 `"customResumes"`。完整 `a01-setup.diff` SHA256 `0eea6ca3e224dded548ef548334f821c4d9cfee415aad13d09ea5b4720531bf2` 经 root 接受。全部旧十项、16 cases、断言、fixture、timeout 和 invalid manifest 要求逐字保留。定向原测试 16/16 exit 0，证据 `a01-setup-targeted-green.log/.exit`。

五个获批 Web 文件最终 SHA256（此后未变）：

| 文件 | SHA256 |
|---|---|
| `app/app/data/_components/BackupPanel.tsx` | `775969f30f5957e3b9a6214cda5f63f478bee760b8fd8aec2f33c4384ed36a02` |
| `app/app/jds/_components/JdsClient.tsx` | `caea3e9fb6037b42a05b789cf2b6743b998ceff33f235fa62dfd9ae4a192afcb` |
| `app/app/resumes/_components/ResumesClient.tsx` | `01e14a53402be58bc1528f4db5c809d2453ad545167ce73893a70c973329e6b1` |
| `e2e/full-qa-offline-restore.spec.ts` | `48a85a7be94fa8fec2f2b47dffdeb4129ff518fb6b14f3d9eb56c308b10feb90` |
| `app/__tests__/data-backup.test.tsx` | `dcee17aa20d78ae8ee0a0883a812475fae85cfbefd17a99a8a347a9c996ee12c` |

### A02：合法 raw 2.1 包的可选 Custom 缺省

冻结 current BackupPackage.entities.required 仍只有旧十集合，TRD Frontend §14.4 明确 Custom 可选，缺省时不能伪声明其文件 / count / hash。原生产 verifier / inspector 按版本固定十一集合，误拒有原始有效签名的合法缺省包。SPEC 和 root 各自实际复现后登记；root 独立构造的 Schema valid=true / inspector false 记录复制为 `a02-optional-root-executed-first.log/.exit`、`a02-optional-root-first.json`。root 的首次依赖定位 harness 故障不计产品 red，作者没有借用 SPEC ZIP 作为自有测试输入。

作者新增独立 raw 2.1 有数据旧十集合签名测试，修生产前实际 domain 12 项中 11 绿 / 1 红、local-data 27 项中 25 绿 / 2 红，均 exit 1；日志 `a02-domain-first-red.log/.exit`、`a02-local-first-red.log/.exit` 保留。生产修复后定向 12/12、27/27 exit 0，日志 `a02-{domain,local}-targeted-green.log/.exit`。没有修改冻结 Schema 或任何旧包断言。

`backupCollectionKeys(version)` 继续描述导出全集，2.1 导出明确十一集合及空 Custom 文件 / count / hash；传入 raw entities 时才根据实际是否声明 Custom 选择十或十一集合。verifier 和 ZIP inspector 使用同一实际声明分派；缺省但伪 Custom file / count / hash 拒绝，原十集合仍必填。原始 checksum、文件 hash、Schema 和完整图验证成功后才补 Custom 空数组；invalid manifest 保持 raw。新增 merge / replace 合法缺省恢复与重新显式十一集合导出证明，以及六个有限零写阴性：phantom file / count / hash、按 normalized 数据伪造 checksum、缺旧集合、缺旧文件。

原自有 `missing-custom` 场景仍有 Application live 引用被删除的 Custom，拒绝符合依赖图；label 改为 `missing-live-custom` 并加强 dependency issue 断言。它不作为合法缺省拒绝的证据，亦未把悬挂引用误改为 positive。真正合法缺省使用独立完整旧图验证。

### 返修提交、最终十二 gate 和停止点

- Web 三标签 / 唯一 E2E 调用：`eeab9528eecb32bdf5eb4156f280c5b4e8d5c582`，`fix(web): wire custom resume collection into existing consumers`。
- 唯一旧 Web setup：`5b57c115c4c88894e005fbeb6e7b747745e940ae`，`test(web): initialize custom collection in backup gateway stub`。
- domain A02 与自有测试：`1f066080cda26c8766c6cf5a67691ac6f376c8a2`，`fix(domain): honor optional custom collection in raw backups`。
- local-data A02 与自有测试：`5b11df30e29d76268d3cb7c3bf5d9f8e9d0b3653`，`fix(local-data): inspect optional custom backup files by declaration`。

最终十二项门禁以精确 clean 生产 HEAD `5b11df30e29d76268d3cb7c3bf5d9f8e9d0b3653` 从根逐条串行执行；真实命令、退出码、耗时和 HEAD 在 `rework-final-gates.json`，原始日志 / exit 在 `rework-final-{domain,local-data,web}-{lint,typecheck,test,build}.log/.exit`。正常 build 的 `NEXT_PUBLIC_JDLENS_API_BASE`、`NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED` 均未设置，记录 `a01-normal-build-env.json`；未修改 Next routing / config / build 脚本。

| Package | lint | typecheck | test | build |
|---|---:|---:|---:|---:|
| domain | 0 | 0 | 0；273/273，14 files | 0 |
| local-data | 0 | 0 | 0；209/209，24 files | 0 |
| web | 0 | 0 | 0；540/540，47 files | 0；62.922s，正常 19 页 |

最终 tests 无 fail / skip；旧 domain 261、local-data 156、Web 540 仍全部执行。`rework-final-identity.mjs/.json/.log/.exit` 实际 exit 0：相对首次候选只有本次九个源 / 自有测试 / 获批旧 setup 路径，最终报告再增加一个文档路径；相对 Task4 起点累计 29 个许可路径。全部五个获批 Web SHA、原六个获批 local-data SHA 保持，其他 280 个 Web Git blob 无变；contracts / client / mock / UI / API / root config / lock / Task3 模块不变，V1 literal 不变。报告独立提交后再核 identity / clean，最终 HEAD 由交付消息给出。

本轮未运行 root 强制全仓 / contracts check / generator、浏览器 / AS01–20、原生跨标签页事务、实际 API13 / Provider / Key / 个人数据、真实 PDF / 新资产 UI / Task5。既有 Web 单元测试和正常 build 不代替这些验收。完成报告提交和 clean 身份核对后 STOP，等待 root 对 A01 / A02 的独立复核及全仓裁决；未 merge、push、部署或 Release。
