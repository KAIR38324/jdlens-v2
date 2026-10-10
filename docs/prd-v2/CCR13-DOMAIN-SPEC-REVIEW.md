# CCR-13 Task3 独立规格审查

日期：2026-10-10。审查者：`/root/ccr13_domain_spec_review`，未参与生产实现。**有限意见：SPEC CONFORMANT 候选；未发现本次可复现的 A 类规格阻塞或新的 B 类登记项。** 建议进入 fresh 独立质量审查与 root 验收；本报告不裁决集成 PASS，不批准合并或启动 Task4。

## 精确身份与只读范围

- 唯一审查树：`C:/Users/KAIR/.codex/worktrees/ccr13-domain-spec/JDLENS-V2`；分支：`codex/review-ccr13-domain-spec`。
- 本树所有实际门禁和探针受测 HEAD：`f37458195f0b4f4dab84d9100d209c2cf275d6b1`；开始及门禁/探针完成后均 clean。
- 作者最终候选：`f087e73350c2cbe611a945e116ddab679a9c6f2d`；生产与自有测试：`a63bd3ecf65f55292e70302d0d248c13207cd276`；作者基线：`2569296a764a6ed1cb2041a72aa1ae2242e4dcc9`。本树 apps/packages/锁/根配置对作者最终候选零 diff。
- 完整阅读本树 AGENTS、主持手册/INTEGRATION-STATE、原 P00 PRD、Frontend TRD、M0 冻结报告/决策日志、获批组装 PRD/CCR13、Task3 完整实施/规格提示词和作者交付、Tasks1/2 最终规格/质量/集成报告。权威字段采用显式 `generated/current` 2.1 类型；没有读取旧 JDLENS。
- 一次有限源码审查：新模块完整 331 行、新自有测试完整 384 行、index 新增导出，及实际复用的公开 `numbersPreserved`/`canonicalStringify`。读取对应 current 生成类型与必要正式 fixture 作为字段/路径依据，没有重新深审已关闭的冻结/客户端机制。
- 唯一自主 tracked 写入是本文。自有探针、输入/输出、原始日志在 ignored `temp/ccr13-domain-spec/`；没有改生产、旧 tests、冻结契约、client/mock/local-data/apps、锁、main 或主持记录。没有修生产、merge/push、启动服务或浏览器。

## 有限规格对照

以下行号均相对于 `packages/domain/src/resume-assembly.ts`。

| 要求 | 源码核对与实际结论 |
| --- | --- |
| 整卡筛选与全类别 | `:51` 枚举七个标准类别及 customSections；`:92–145` 只保留完整选中卡，姓名/联系方式及卡片事实保持，summary 可移除。自有混合建筑/互联网母版选择一个互联网工作/项目/技能并覆盖教育/证书/奖项/语言/两 custom，未选卡不进入成品。 |
| scoped 稳定定位与顺序 | `:99–106` 核 category/sectionId/itemId、重复选择与唯一来源，所选 custom owner 也必须唯一；`:110–127` 根据母版数组顺序过滤并建立 selection。不同标准类别、两个 custom section 复用同 itemId 实际合法；空/未知/重复/所选歧义实际拒绝。逆序勾选两个工作仍按母版原顺序输出。没有增加旧母版全局 ID 约束。 |
| clone/隐藏与排版 | `:108–144` 分开 clone content/sourceContentSnapshot/presentation，清空隐藏引用，sectionOrder 去陈旧/重复/未选项并补齐所选类别；Letter/template/appearance 保持。深层修改成品 bullet、链接、details、appearance 不改变原文快照或母版；主动选中的隐藏段落全部可见。 |
| 三路径与受控目标 | `:119–141` 固定 source/snapshot/target 路径；`:155–166` 只构造已有 bullet 与纳入的非空 summary；`:195–203` 要求目标 mapping 属于捕获闭集、原文相等、ID/path 不冲突。实际 `/work/3/bullets/0 → /work/0/bullets/0`；custom 使用真实数组 RFC6901，`/customSections/1/items/1/bullets/0 → /customSections/0/items/0/bullets/0`。title/subtitle/机构岗位日期/details/keywords 从未开放 target。 |
| 请求、来源与证据绑定 | `:251–259` 先严格校验请求/结果/source，再绑定 task/result/revision/snapshot、captured source、selection 与全部原文 snapshot；`:207–233` 核母版 entityId、scoped item/path、原文 quote 与 Unicode code point 半开 range，映射追溯 captured mother。实际合法 Unicode quote/range 同存通过；错母版、母版索引冒充快照索引、同 ID 的跨 scope 证据、quote/range 矛盾、错 originalText/mapping/target、陈旧 snapshot 拒绝。 |
| 完整验证后应用/E3/E4 | `:261–278` 先核全部问题/提案 ID、目标、证据和表达；`:279` 才开始 clone 与写入，失败没有部分成功结果。实际首个合法表达之后出现坏引用/冲突仍整体抛错，所有输入不变。E3 留在独立 questions，缺提案目标保持原文并明确 PARTIAL_RESULT；E4 的提案被 current Schema 拒绝。原型目标路径被拒绝且原型没有新增属性。 |
| 有限 E1/E2 表达 | `:176–192` 实际复用 `numbersPreserved`，随后比较完整分句与关系；未只靠数字或模型声明安全。自有同经历的技术/客户两种分句重点均可用，组织/岗位/日期等卡片字段相等。严重事实阴性与 guard mutation 由后续 fresh 质量审查另作有限独立证据，本审查没有重跑作者整套矩阵。 |
| 正式 DTO、纯函数与构造 | `:5–26` 只 type-import current 生成 DTO，使用正式 ResumeAssemblyProposal，无伪 jdRequirement/旧 ChangeProposal；`:147–153`、`:236–248`、`:297–306` 用 Pick/Extract/Omit 组合调用参数/结果，没有第二持久 DTO。运行时只复用两个纯 domain helper，没有 React/HTTP/IndexedDB/API/Key/日志依赖。`:309–330` 构造完整独立 CustomResume，真正事实分支无需方向/provider/JD；实际零 fetch，方向标签本身不改正文。人工后续修改正文仍通过正式实体 Schema，sourceContentSnapshot 不变。 |
| 交付与旧行为边界 | 作者基线到最终候选只含三许可 domain 路径和独立交付报告；生产/自有 tests 与报告分开提交。12 个旧 domain tests、旧 match.ts/backup.ts 逐 baseline Git blob 字节相等，断言/skip/覆盖未削弱。这里只验证纯领域职责，没有把尚未实施的事务/页面列成本项缺陷。 |

## 七个独立有限主题与原始结果

实际命令：`pnpm.cmd --filter @jdlens/domain exec vitest run --config ../../temp/ccr13-domain-spec/vitest.config.mjs`，**首轮 exit0**。使用本次 domain build 的公开 dist entry，注入 Task2 实际 `validateCurrentSchema`；单个 Vitest case 封装七个有限主题，另记录 17 个预期拒绝控制，不能把它报为 17 个单独 Vitest tests 或借用作者 65 自测计数。

| 自有输入/主题 | 本树真实输出 |
| --- | --- |
| 一个混合母版，逆序 picks，9 张全类别 scoped 卡，work/project/双 custom 复用 ID；原隐藏段落与 Letter | 所选完整卡逐对象等于原文，未选卡移除，基本信息保持、summary 空；类别/卡片仍依源顺序，隐藏引用清空、顺序引用闭合；内容/快照/排版 clone 独立、母版零写。 |
| 同一工作：`使用 Go 开发接口；维护接口文档；跟进企业客户需求；将任务耗时从 40 秒降至 15 秒。`，技术方向 | 接受 `使用 Go 开发接口；将任务耗时从 40 秒降至 15 秒；维护接口文档；跟进企业客户需求。`；work source3→snapshot0 trace 正确，custom source1/items1→snapshot0/items0 trace 正确，summary 原文与 custom Unicode quote/range 正控也通过。request/result/source 均不变。 |
| 同一工作，销售/客户方向 | 接受 `跟进企业客户需求；使用 Go 开发接口；维护接口文档；将任务耗时从 40 秒降至 15 秒。`；未新增销售收入或岗位，原机构/岗位/日期/details/keywords 保持。 |
| 12 个 rewrite 坏引用/越界/冲突/陈旧/E4 控制，加 4 个选择拒绝控制 | 全部抛 ResumeAssemblyError，无成功返回，全部 JSON 输入逐深比较不变。具体 code 为 evidence/target/snapshot/schema/selection，输入和错误逐项保存在 JSON。没有部分结果或原型写入。 |
| E3-only 问题、未提供表达目标 | 正文等于 request 原文，问题只在 missingQuestions，目标全部 retained，PARTIAL_RESULT 明确；问题未进入简历。 |
| facts 构造、仅附方向标签、真实 SHA256 callback、人工后续编辑 | 资产名称 trim，meta/result 身份一致，facts 无伪 provider/JD；仅附方向不改字。实际 hash 等于公开 canonicalStringify 所得 UTF-8 SHA256；人工改内容不改来源且实体 Schema 合法。fetch 调用 0。 |
| 空 summary 与无现有非空可改文本 | 空 summary 如实进入请求 snapshot，却没有 summary target；去掉既有 bullets 后明确 target 错误（第17个拒绝控制），主动事实组装仍可用，合法空 details.note 保护为原文。 |

证据：`probe.test.ts`、`vitest.config.mjs`、`probe-first.log`/`.exit`、`probe-results.json`。JSON 保留合成母版、picks、请求/提案/结果、trace、每项拒绝输入和真实错误；使用合成数据，没有真实个人数据/Key。没有产品失败或探针 harness 失败需要返修。包 tests 与独立探针分开运行，未修改原测试文件。

## 实际包门禁与身份

Node `v25.6.1`、pnpm `10.5.2`。沿用 root 已完成的 offline frozen install，本审查不改依赖或锁。四项从本树根依次实际运行，每项保存原始 stdout/stderr、数值 exit、elapsed、精确 HEAD 与结束 status。

| 命令 | 本树结果/日志 |
| --- | --- |
| `pnpm.cmd --filter @jdlens/domain run lint` | exit0，5.621s；`lint.log`/`.exit` |
| `pnpm.cmd --filter @jdlens/domain run typecheck` | exit0，2.148s；`typecheck.log`/`.exit` |
| `pnpm.cmd --filter @jdlens/domain run test` | exit0，11.838s；13 文件/261 tests（原196+作者新65），无失败；`test.log`/`.exit` |
| `pnpm.cmd --filter @jdlens/domain run build` | exit0，2.227s；实际 tsc，`build.log`/`.exit` |
| 自有 `node temp/ccr13-domain-spec/identity.mjs` | exit0；作者变更闭集准确四路径，组合源码/禁区/工作区生产 diff 全零；12 原 tests 与两旧 helper Buffer.equals 全相同。`identity.json`/`.log`/`.exit` |
| `git diff --check`，报告提交前 `git diff --cached --check` | exit0；报告提交只含本文。 |

日志均相对于本树 ignored `temp/ccr13-domain-spec/`；汇总为 `gate-results.json`、`tested-head.txt`。四项完成时 status 都为空。domain 无独立 test:contract script，未虚报执行此命令。冻结 contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`；client/mock/local-data/apps/UI/renderer/锁/根配置与作者基线零增量。没有 contracts/client generate 或冻结 CLI 写入。

## 适用边界与停止

表达 guard 明确只支持有限格式归一、完整独立分句重排和冻结 batch-duration 正控句式。未知安全同义词、翻译或跨句概括也可能 fail closed；这是作者已披露的有限能力边界，最终分类由 root 决定。本报告没有宣称全面自然语言事实验证，也没有把分句正控当成完整 AS-06 真实 Provider/页面验收。不请求扩无限词表/fuzz，未发现新的有限生产修复要求。

**NOT RUN：** 根全仓 check/其他包 gate、Tasks1/2 深审/生成/冻结重跑、动态事实严重阴性/guard mutation 的独立质量矩阵、AS-01–20 完整流程、真实 API13/Provider/网络/Key、UI/浏览器/E2E/三视口/PDF/a11y、IndexedDB/CAS/事务/任务保存恢复/备份。root 或作者的上游证据只用于对账，没有移作本树实跑；完整新功能仍未交付。

本文独立 Conventional report-only 提交后，以精确 clean HEAD 停写交回 root；报告自身 SHA 由完成消息及 `git log -1 --format=%H -- docs/prd-v2/CCR13-DOMAIN-SPEC-REVIEW.md` 查核。只由 root 安排 fresh 质量与最终裁决，不在本树修生产、合 main 或提前实施 Task4。
