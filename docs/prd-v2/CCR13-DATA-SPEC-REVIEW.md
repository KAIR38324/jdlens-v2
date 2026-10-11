# CCR-13 Task4 独立规格复核

日期：2026-10-11。审查者：`/root/ccr13_data_spec_review`，未参与生产实现或 root 的独立质量/集成裁决。**有限意见：CHANGES_REQUIRED。本树实证复现 A02：合法 2.1 备份省略可选 custom 集合时被拒绝；另登记 root 全仓构建发现的 A01 作为上游待收口项。** 原候选的其余六个有限数据主题符合。仅原作者修生产；本报告不裁决集成 PASS、不授权合并或启动 Task5。

## 精确身份、依据和边界

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-data-spec/JDLENS-V2`；独占分支：`codex/review-ccr13-data-spec`。
- 全部八项包门禁、七主题探针及本轮身份核验受测 HEAD：`6efb67080a99a76a807979ed23dfebdc2c4f8b55`。开始和检查结束均 clean；与作者精确候选 `0ceaefacf989774b450d11e85f9afd67c8a9f147` 的 apps/packages/scripts/锁/根配置零 diff。
- 作者生产：domain `5fc84fa956e06351f2a1a266f8cc16e876498fc9`、local-data `030dd9f7fc04c494c6c4d0916f143ded31b47f5b`；原基线 `e1ce529d031f21070911e95dae88aa3285669c7e`。
- 完整读取本树 AGENTS、主持手册、INTEGRATION-STATE、Task4 SPEC/实施提示词、组装 PRD、批准 CCR13、六旧断言批准记录和作者 DATA-DELIVERY；原 PRD、Frontend TRD、M0 冻结/决策日志与 Tasks1–3 最终规格/质量/集成结论作为权威背景。派工中的 `M0-Contract-Decision-CCR13-Resume-Assembly.md` 无实际文件；精确 CCR 依据为 `RESUME-ASSEMBLY-CCR13.md` 和决策日志 CCR-13 节。未读取旧 JDLENS。
- 一次有限生产源审：全部候选生产 diff、新本地任务方法及其旧 gateway/迁移/恢复上下文、正式 current DTO/备份和定位 Schema。Tasks1–3 已关闭机制与自然语言词表不重审。作者新增 tests/green 数字仅作候选说明，独立探针不复制作者四个新测试/helper。
- 自主 tracked 写入仅本文；自有配置、合成数据、ZIP、脚本与原始日志仅在 ignored `temp/ccr13-data-spec/`。未改生产/契约/旧断言/support/锁/main/运营记录，未写其他树，未修发现、merge/push、启动服务或浏览器。

## A02：合法 2.1 可选集合缺省不能恢复

**分级 A：已批准备份契约兼容与核心恢复路径失败。** 不是损坏包被拒绝，也不是要求旧 2.0 接受新集合。

- 权威：Frontend TRD §14.4 明定 2.1 十旧集合必填，custom 可选；缺省时不得伪声明其文件/count/hash。冻结 `packages/contracts/schemas/v2.1/BackupPackage.schema.json:111` 定义 custom，`:120` 的 entities.required 仍仅十旧集合。普通 export 固定包含空 custom，不取消 importer 对其他合法包的支持。
- 输入：自有 `rawPackage` 根据原 canonical manifest 规则独立构造非空十旧集合的 **2.1.0** ZIP，没有 custom 集合/文件/count/hash。十种实体逐项旧 validator 合法、12 条旧关系无悬挂；十文件 SHA 和整个原 manifest checksum 在创建时直接签名。没有从新版 export 删除字段后调用生产 builder 重算签名。
- 正控：同一独立签名算法的原 2.0 ZIP 在 S2 被生产检查和恢复接受；S7 原 2.1 manifest 的实际 `validateCurrentSchema('BackupPackage')` 返回 `{valid:true,errors:[]}`。
- 实际入口：`inspectBackupZip` 返回 `valid=false`，三项 issues 精确为 `缺少实体文件 entities/customResumes.json`、`missing entity collection: customResumes`、`counts.customResumes declares undefined but entities contain 0`。`restoreBackupZip(...,{mode:'replace'})` 抛 `BackupInspectionError`，目标库前后相等。
- 位置：`packages/local-data/src/backup.ts:242` 取全 11 keys，`:250` 对未声明 custom 仍强制取实体文件；`packages/domain/src/backup.ts:130`、`:144` 固定遍历全部 11，`:148` 把缺省 custom 当 missing collection/count 错误。checksum 本身没有不匹配。
- 原始证据：`probe-executed-first.log/.exit`、`probe-first-results.json` 的 S7、`optional-2.1-first.zip`；不可变完整最终输入/输出为 `probe-final-results.json` 的 S7，ZIP `optional-2.1.zip`，真实 restore 错误也已记录。探针 `probe.test.mjs:246`–`:255` 保留“合法包必须接受”的断言，最终仍红，没有把拒绝改成通过来制造 green。
- 有限收口建议：对已支持 2.1 区分 optional 缺省与实际声明。缺省三者都不存在才合法；有声明则严格检查集合/file/count/hash一致，原 checksum/Schema/图全部通过后才补空。保留 2.0 与显式 2.1 正控、坏原 checksum/未知版本/缺旧文件拒绝。冻结源无需更改。

## A01：root 全仓构建失败（上游证据）

root 在其独占 review 树受测 `f4e9a22` 执行零缓存 root check，真实 exit1。已只读核其 `temp/ccr13-data-review/gates/root-check.log:245`–`:251`：三个旧 Web collection 标签字典遗漏新增 customResumes；旧 `e2e/full-qa-offline-restore.spec.ts:140` 把 raw 可选 `BackupPackage.entities` 传给完整 EntityCollection helper，TypeScript 拒绝。两包八 gate/contracts 通过不抵消全仓构建失败。

这是 root 发现并登记的 Task4-A01，本树没有运行 root check，不把该结果计作本树实跑。root 已向原作者有限授权三字典新增一标签，以及唯一旧 e2e 调用在已验证 manifest 处用完整空集合补齐输入/必要 import；原断言/fixtures/budgets 保持，invalid manifest 不 normalize、不洗 checksum。当前仍 pending，等待精确 clean 新候选和 root 指定定向复核。

## 一次有限源审对照

| 要求 | 源码与当前有限结论 |
| --- | --- |
| V1 原定义与真实有数据升级 | `db/business.ts:27` 原十三表 literal 对基线字节相等，`:44` 新增 v2/custom 索引，复用原两阶段迁移。S1 实际创建 V1 十业务集合皆非空，保留另三表与旧 checkpoint；v2/from1 和旧原文/ID/revision/索引相等。升级故障/rollback 不重复质量职责。 |
| generated task 与稳定身份 | `gateways/business.ts:265` 类型由生成 Pick/Extract 组合；`:288`、`:294` 严格 payload 和 row 身份；`:863` 首草稿固定 task/result/snapshot。`:878` 配置变化增加 inputRevision/新 snapshot、失效请求并清除旧 validatedResult。旧 opaque task/通用完成入口拒越过 assembly 专用入口，未建新任务表/私有持久 DTO。 |
| 校验后原子提交与重复保护 | `:947` 经 Task3 完整构造才写 saving；`:982` 一个真实 Dexie TX 读 task/source/asset，校 CAS/input/snapshot/request，创建资产/索引/completed。`:1007` completed 重试验证稳定身份后直接返原 ID；S3 两并行调用只一 created，一 completed，人工编辑后旧输入重试不覆写内容/revision/历史。无伪 Activity。 |
| 来源明确处理 | `:920` 显式 sourceRevisionDecision；`:1018` 在保存 TX 内读源存在、归档和确认 revision。S4 未处理新 revision 拒绝，saving 草稿保留且零资产；use-captured 保留原7正文，新母版8不混入；reload-required拒绝，重新配置重捕获8/新snapshot/revision后可保存。 |
| 保存中取消/输入变更 | 非持久 registry/signal、tx.abort 与 waitFor 外 race/ finally listener cleanup 的源路径已读。实际暂停取消、故障/Quota/clear迟到写与 restore rollback 留 fresh QUALITY/root；本规格不以源审或作者 green 宣称这些已独立通过。 |
| 包版/实体版与原签名 | validator 精确白名单 2.0/2.1，Custom仅2.1。`backup.ts:230` 先按原包版 strict Schema；`:242` 后文件闭集/count/hash，`:275` 原 checksum/实体/图，`:282` 仅成功后补空。S2原2.0与S6坏checksum证明确实先验；S5新2.1保留真正旧2.0实体。可选缺省唯一发现见A02。 |
| Application/依赖与历史 | domain `application-custom-resume.ts:4` 复制独立完整快照并标2.1，拒仍活跃variant；local `:375`、`:389` 校新引用/版本/身份与live存在。新依赖加入domain图；`:666` 保存时重查完整Custom删除计划，`:233` 删除标记保留投递时旧快照；不扩旧 linkedAssetSnapshots.assetType，不把Custom作为旧Match/面试母版。S5实证原投递事实不会被后编辑覆盖。 |
| 搜索/重建/归档/清空/恢复 | 新集合进入type闭集和generic CRUD/CAS，搜索提取含方向/行业，索引版本2；`:1476`重建和`:818`clear按新全集，恢复`:1593`单TX/图校验。S3真实名称/行业search与rebuild通过；S5删除无孤立Custom搜索。归档/撤销/clear的完整独立生命周期矩阵属质量，后续库/UI适配属Tasks5–9。 |

表中省略包前缀的 gateway/backup 是 `packages/local-data/src/`，domain位置已明确。源审符合部分不等于所有相关用户流程已验收。

## 本树七个独立有限主题

实际调用未修改的公开 `packages/local-data/src/index.ts` gateway/backup 与 domain public entry、真实 current/legacy validators；底层为 fake-indexeddb 的真实 Dexie。仅 V1建立与索引/原行读取使用自有 Dexie raw数据库。全部合成，无真实个人数据/Key/API/Provider。recorder 每次使用 `structuredClone`，后续编辑不会污染已记录输出。

| 主题 | 实际输入与最终输出 |
| --- | --- |
| S1 有数据 V1→V2 | 十合法旧2.0类型皆一条/revision7，原Resume/JD/Variant/Application/Event/Question/SelfIntro/Mock完整12边；另旧opaque任务/搜索/三meta含v1 completed checkpoint。真实升级verno2/v2 completed from1，十业务行/另任务与搜索原行全相等；旧checkpoint和sentinel不变；十三原主键/索引相等，新Custom精确四索引。 |
| S2 原2.0 ZIP | 独立原十文件+manifest闭集。检查 valid、无写、仅恢复view补custom=[]；checksum仍原值、raw bytes/原manifest无修改。replace恢复十旧实体/IDs/revision7/全图与原件相等。 |
| S3 稳定提交/人工编辑 | 两真实并行同task提交→created/completed，同一个resultId/一资产；人工改名和bullet并CAS保存后迟到重复→completed，产物等于新编辑revision，创建原文快照与母版保持；名称和“新能源”方向可搜，重建后仍可搜。 |
| S4 来源变更 | revision7捕获/已验证后母版变8；未经决策保存被拒，saving未丢/零资产。明确use-captured并确认8后保存的是原7事实；另一任务reload-required拒绝，重新载入产生新input/snapshot并保存8事实。 |
| S5 混合2.1/历史 | 新facts Custom+方向industry、新2.1自定义投递与原十类2.0旧实体同时导出。新包精确12文件、不含taskStates；inspect、fresh replace和保留旧图merge逐对象相等。母版删除impact含Custom且直接remove拒；先投递后编辑Custom再snapshot删除：live ID=null，完整历史仍投递当时原文、deleted=true，旧snapshot枚举不变，无Custom孤立search；删后历史备份replace也相等。 |
| S6 三有限阴性 | 仅改原checksum、未知2.2包版、移除questions旧文件分别检查false/restore拒绝，库前后相等。坏checksum的失败manifest没有先补custom，也没有签名重算修复。 |
| S7 可选缺省 | 当前Schema合法/签名合法十旧集合2.1，却被检查/恢复拒绝，唯一最终产品红，A02。 |

最终是 **一个 Vitest 文件/七个主题，六通过一失败**；S6包含三个控制，JSON共11条记录，不将记录数或三轮同题运行相加为独立 test 数。原日志/输入输出见 `probe-final.log/.exit`、`probe-final-results.json` 与实际 harness `probe.test.mjs`。

## 实际门禁、harness修正与原件

Node v25.6.1、pnpm10.5.2、Vitest3.2.7；安装沿用 root 已完成的本树 frozen offline exit0，不改依赖/锁。八项由 `run-gates.ps1` 从根严格串行，每项实际exit/elapsed/精确HEAD/status写 `gate-results.json`。

| 实际命令 `pnpm.cmd --filter @jdlens/<package> run <gate>` | lint | typecheck | test | build |
| --- | ---: | ---: | --- | ---: |
| domain | 0 / 5.564s | 0 / 2.945s | 0 / 17.532s；14文件270/270 | 0 / 3.593s |
| local-data | 0 / 7.632s | 0 / 3.006s | 0 / 15.710s；24文件201/201 | 0 / 3.073s |

两包无独立test:contract脚本。作者的270/201与八green只作对账，以上全部是本树实际重跑；没有 contracts生成器/root全仓并发或挪用root成功。

有限探针每次原件保全：

- `probe-first.log/.exit`：exit1，默认Vitest temp排除和Windows include路径使测试未执行；自有配置 `vitest-first.config.mjs` 保留。只改config root/include/exclude。随后误用 `run test -- --config` 的 `probe-config-fixed.log/.exit` 实际exit0，但运行的是原包201，不是独立探针；该冗余包运行不当独立证据。
- `probe-executed-first.log/.exit`：正确命令 `pnpm.cmd --filter @jdlens/local-data run test --config ../../temp/ccr13-data-spec/vitest.config.mjs`，exit1/七题二绿五红。四题是自有oracle/输入错误：重开Dexie索引枚举顺序不同、locator遗漏正式kind=item；第五S7为生产A02。全部源码/结果/原ZIP保留。
- 自有 harness 只按正式形状补kind、比较索引集合排序，修正未曾执行的“排除task”断言为排除taskStates集合（正式资产assemblyTaskId合法）。`probe-harness-fixed.log/.exit`：exit1/五绿两红；S3误读SearchHit.entityId，真实公开形状为entity.meta.id；S7仍A02。保留本轮源码/结果。
- 只修S3自有字段读取并另存结果，`probe-final.log/.exit`：exit1/六绿一红。没有生产修复、原断言/skip/timeout变化或新增词表；合法S7接受断言原样红。首轮不可变原件和所有文件大小/SHA见`identity.json.evidence`。

## 身份、NOT RUN 与停止

`node temp/ccr13-data-spec/identity.mjs` 实际exit0：作者基线→候选闭集24路径，仅许可domain/local源码/新测、获批六旧测与作者报告；30其余旧tests/support逐Buffer等于基线，六获批文件实际SHA精确匹配批准记录。Task3 `resume-assembly.ts`/其旧test与锁原字节相等，V1literal不变；正式contracts tree持续`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。组合生产对精确作者候选零diff，检查后无tracked生产修改；报告外仅ignored证据。`git diff --check`通过，提交前另查cached diff。

本次独立A登记1（A02）；root上游A登记1（A01）；新B登记0。Task3既有表达误杀B不重开、不据它减免后续真实方向验收。有限返修只登记项与直接回归；需原作者新clean精确候选后由root明确派定向复核。

**NOT RUN：** 本树root全仓check、contracts/client生成/冻结检查、高风险暂停保存取消/TX throw/Quota/restore rollback独立质量矩阵、真实浏览器/原生跨标签IndexedDB、服务/API13/付费Provider/Key、UI/AS01–20/三视口/axe/PDF/Task5。纯数据happy path/ZIP不代替这些实际用户流程；未启动或重审已关闭Tasks1–3、旧QA/UX/Home，未merge/push/部署/Release。

本文本地Conventional报告提交并核clean精确HEAD后停写交root。报告自身SHA由交付消息与`git log -1 --format=%H -- docs/prd-v2/CCR13-DATA-SPEC-REVIEW.md`核验；最终接受和主线门禁仍只由root裁决。
