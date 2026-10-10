# CCR-13 Task3 独立质量审查

日期：2026-10-10。审查者：`/root/ccr13_domain_quality_review`，fresh，未参与生产实现或规格审查。**本次一次有限源审及真实纯函数探针未发现可复现 A 类阻塞；独立确认一项已披露的 B 类安全表达误杀边界。** 这是提交给 root 的质量意见，不是集成 PASS / REVIEWED，不授权 merge、Task4 或用户页面试用。

## 身份、权限与审查范围

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-domain-quality/JDLENS-V2`；独占分支：`codex/review-ccr13-domain-quality`。
- 全部实际包检查、探针、身份核验受测 HEAD：`ae2610512bb4c8747276e676375e4992e34889d4`，开始与上述执行结束均 clean。
- 作者生产：`a63bd3ecf65f55292e70302d0d248c13207cd276`；最终候选：`f087e73350c2cbe611a945e116ddab679a9c6f2d`；原基线：`2569296a764a6ed1cb2041a72aa1ae2242e4dcc9`。本树 apps/packages/锁/根配置对作者零 diff。
- 已完整阅读本树 AGENTS、主持手册、INTEGRATION-STATE、原 P00 PRD、Frontend TRD、M0 冻结报告/决策日志、批准组装 PRD/CCR13、完整 Task3 实施/质量提示词、当前作者 DELIVERY 和最终 DOMAIN-SPEC-REVIEW。状态文档中的 quality PREPARED 为派工前快照；实际精确身份和本次权限以 root 派工及 Git 为准。未读旧 JDLENS。
- 完整读取新模块 331 行、作者新测试 384 行、新公开导出及必要生成/current DTO、正式 rewrite fixture、实际复用的 `numbersPreserved`/`canonicalStringify`。Tasks1/2 已关闭机制和规格已完成的全类别选择矩阵不重新深审；作者 65 自测与规格七主题仅作为上游对账输入。
- 自主 tracked 写入仅本文。自有输入、公开函数探针、生产模块副本和原始证据只在 ignored `temp/ccr13-domain-quality/`。生产/契约/旧测试/client/mock/apps/local-data/锁/main/主持记录只读；未修生产、merge/push、启动服务或浏览器。

## 一次有限高风险源码结论

以下行号相对于 `packages/domain/src/resume-assembly.ts`。

| 路径 | 结论与实际支持证据 |
| --- | --- |
| `:62–76`、`:195–203` | RFC6901 只读 own JSON 属性，拒 `__proto__`/`constructor`/`prototype` 和非规范数组索引；allowedTarget 必须等于从捕获选择构造的 mapping/原文闭集，ID/path 不能冲突。真实原型和 title/details 目标首先被严格 current Schema 拒绝，原型未写入；不把这些结果误报为 pointer 防线被动态单独触发。 |
| `:99–106`、`:119–144` | category/sectionId/itemId scoped 定位，所选歧义/重复拒绝；未对旧母版增加全局 itemId 唯一性。本探针工作与 custom 卡合法复用 itemId；source `/work/3` 与 custom `/customSections/1/items/1` 正确进入本次 snapshot 的 0/0 路径。全类别/歧义完整选择矩阵沿用已收口规格证据，不移作本次运行计数。 |
| `:155–166`、`:251–259` | 请求由公开 prepare 构造并固定 snapshot/selection/mapping/originalText；apply 独立重建与捕获母版比较。仅 summary 与已有非空 bullet 目标，titles/subtitle/date/组织/职位/details/keywords 保护。source 后续正文变化实际 `snapshot` 拒绝。空 summary/minLength 与无 target 边界已由 root/规格关闭，本审查未扩该矩阵。 |
| `:207–233` | entity、scoped item、snapshot path、quote/range 与捕获母版追溯共同校验；不能用母版索引或别类同 itemId 冒充本次证据。custom detail 的合法 Unicode code point quote/range 正控通过，五个独立错绑控制全部拒绝。 |
| `:176–192`、`:267–278` | 真正调用数字多重集合后再比较完整分句，招聘保证单独拒绝；不存在信任 normalizedOnly 或模型自称 safe 的通道。11 个保留全部旧数字的真实严重事实变更在合法 E2/已选证据下全部拒绝，移除真实 guard 的副本控制则接受同一新增事实。 |
| `:261–294` | 所有问题/提案/证据/表达验证完成后才 clone 并写内容；首项合法、第二 distinct 目标坏事实或坏证据都整份抛错，返回值为 null，全部调用输入逐 JSON 深比较不变。E3 只在 missingQuestions，缺表达有明确 PARTIAL_RESULT。 |
| `:5–26`、`:147–153`、`:236–248`、`:297–330` | DTO 显式 type-import current 2.1，参数由生成 Pick/Extract/Omit 组合；没有伪旧 ChangeProposal、私有持久 DTO 或运行时 HTTP/React/IndexedDB/API/Key/日志依赖。事实构造和只附方向标签实际 fetch=0；产物/创建快照/母版独立，后续人工编辑正文仍符合实体 Schema。validator/hash callback 的真实正确性与数据库 revision/CAS 身份由后续调用方负责。 |

## 真实输入与正控结果

所有实际行为经本次公开 `@jdlens/domain` entry 的 `prepareAssemblyRewrite` / `applyAssemblyRewrite` / `buildCustomResume` 调用，注入真实 Task2 `validateCurrentSchema`。母版使用合成数据，只有工作第4卡与 custom 第2段第2卡被选中；未选建筑事实只保留在 captured mother，未注入 selected snapshot。

工作原文 S：

> 2022 年在合成桥川软件担任后端工程师；使用 Rust 维护接口；对接企业客户需求；将任务耗时从 45 秒降至 18 秒；完成内部培训。

母版卡事实另含 title=合成桥川软件、subtitle=后端工程师、startDate=2022-03、endDate=2024-06、Rust/接口 keywords 与培训 details。本轮 request/result 在进入事实阴性前都实际符合严格 2.1 Schema。

| 控制 | 实际输入及输出 |
| --- | --- |
| P01 技术方向 | `functionCategory=技术 / role=后端工程师 / industry=互联网`。接受“2022 年在合成桥川软件担任后端工程师；使用 Rust 维护接口；将任务耗时从 45 秒降至 18 秒；对接企业客户需求；完成内部培训。”；技术指标提前，文本实际不同于 S。 |
| P02 销售方向 | `functionCategory=销售 / role=企业客户经理 / industry=互联网`。接受“2022 年在合成桥川软件担任后端工程师；对接企业客户需求；使用 Rust 维护接口；将任务耗时从 45 秒降至 18 秒；完成内部培训。”；客户需求提前，没有把既有职位改成销售、没有新增营收。 |
| P01/P02 克隆检查 | 两份输出机构/职位/日期/details/keywords 逐值等于捕获工作卡；work evidence trace 均 `/work/3/bullets/0 → /work/0/bullets/0`，隐藏选中段落可见。修改输出 links、details、custom bullet、presentation、warnings 后，母版/request/result/source/presentation 逐 JSON 深比较零变化，输出 sourceContentSnapshot 仍原文。 |
| P03 custom 证据 | 原文“参与社区活动；整理活动资料。”改“整理活动资料；参与社区活动。”接受。证据 `/customSections/0/items/0/details/source.note` 的原文“参与🧭社区活动。”，quote=🧭、range=[2,3) unicodeCodePoint；真实 trace 指向 captured mother `/customSections/1/items/1/details/source.note`。custom 与 work 同 itemId 合法，但不允许错绑。 |
| P04 E3 | proposals=[]、E3 问题“是否另有销售指标的直接证据？”只输出 missingQuestions，正文等于 request snapshot，全部 targets retained，显式 PARTIAL_RESULT，问题未进成品。 |
| P05 facts/只附方向/人工后续编辑 | facts 与只附销售 direction 构造出的原文 content 相等，实际 fetch=0；name trim、真实 node SHA256 与 canonical 原文一致。人工改第二产物的 bullet/链接后仍满足 CustomResume Schema，创建快照和母版保持 S。无 JD/provider/Key/网络需求。 |

P01/P02 只证明完整独立分句重点重排可用。正式 batch-duration E2 fixture 的上游收口已阅读但本树未重跑，不借用其运行计数。上述纯函数正控不等于真实 Provider、接口或页面 AS-06 验收。

## 固定严重事实阴性与整份拒绝

N01–N11 均以合法原文 S 和公开 prepare 生成的同一类型 selected source 为基线，修改真实 result.proposals[0].suggestedText；仍带原已选 quote、E2、正确 target/mapping/ID。每项 request/result/source Schema 均 true，`numbersPreserved(S, suggested)=true`，因此实际拒绝来自事实防线。全部抛 `ResumeAssemblyError(code=fact-change)`，没有返回值，全部 JSON 调用输入不变。

| 控制 | 对 S 的精确 suggestedText 变化 | guard 实际结果 |
| --- | --- | --- |
| N01 新业绩 | 追加“实现营收增长。” | unsupported-expression |
| N02 新指标 | “将任务耗时从 45 秒降至 18 秒”换为“将销售收入从 45 万元降至 18 万元” | unsupported-expression |
| N03 同数换单位 | 所有“秒”换“小时” | unsupported-expression |
| N04 同数换方向 | “降至”换“升至” | unsupported-expression |
| N05 同数换关系 | “45 秒降至 18 秒”换“18 秒降至 45 秒” | unsupported-expression |
| N06 组织 | “合成桥川软件”换“合成凌云科技” | unsupported-expression |
| N07 职位 | “后端工程师”换“销售总监” | unsupported-expression |
| N08 日期关系 | “2022 年在”换“2022 年以前在” | unsupported-expression |
| N09 资质 | “完成内部培训”换“取得 PMP 资格” | unsupported-expression |
| N10 无证据招聘保证 | 追加“保证获得 offer。” | hiring-guarantee |
| N11 未选内容 | 追加母版未选卡的“参与建筑项目管理。” | unsupported-expression |

其他有限控制的真实结果：

| 控制 | 实际结果 |
| --- | --- |
| N12 第一合法、第二坏事实 | 第一项为 P01 技术重排，第二 distinct `/work/0/bullets/1` 原文“文档覆盖配置说明；维护服务手册。”追加“获得销售冠军。”；第二 proposal Schema 合法。整体 fact-change，返回 null，所有输入不变，第一项没有部分成功结果。 |
| N13 第一合法、第二坏证据 | 第二 distinct target 的安全重排“维护服务手册；文档覆盖配置说明。”引用未选“负责社区财务。”；整体 evidence，返回 null，所有输入不变。 |
| N14–N18 证据错绑 | 母版 `/work/3/bullets/0` 冒充 snapshot path、未选建筑 quote、错误 entityId、同 itemId 的 `/customSections/0/items/0/bullets/0` 跨 scope、quote=S 但 range=[0,4) 不一致：五项均 evidence；原文/输入零写。 |
| N19 目标保护 | `/__proto__/qualityPolluted`、`/work/0/constructor/prototype`、`/work/0/details/qualification`、`/work/0/title` 四个目标：均 schema，Object.prototype 无 qualityPolluted，全部输入不变。 |
| N20 捕获陈旧 | 请求已捕获后修改 sourceContent.work[3].bullets[0]，整体 snapshot，未混用新旧正文。 |
| N21–N23 声明/级别/空证据 | 编造营收后加 normalizedOnly=true、evidenceLevel=E4、evidenceRefs=[]：均 schema；没有额外字段或模型自报可信绕过。N01 已另证无额外字段的同一编造也被真实 guard 拒绝。 |

## Mutation 敏感性与 B 类有限边界

M01 使用本次实际 domain build 的 `resume-assembly.js` 复制到 ignored temp，只把唯一 `if (!assemblyExpressionSafety(proposal.originalText, proposal.suggestedText).safe)` 改为 `if (false)`，两个相对 helper import 指回原 built backup/match，其余行为不改。未动 tracked 生产。先由实际公开生产入口确认 N01 同一输入 fact-change，再调用真实副本：**合法证据的 S +“实现营收增长。”被接受并进入副本返回 content**；输入仍不变。这证明本探针能察觉事实防线缺失；该接纳不是生产结果，不登记为生产 A。原/副本 SHA 与精确修改记录在 mutation-identity.json。

**B01：安全同义词仍被拒绝，独立确认作者已披露的有限能力边界。** 实际完整 apply 输入只把 S 中“对接企业客户需求”换为“沟通企业客户需求”，公司、岗位、日期、指标、培训都不变；严格结构/已选证据合法、数字保持，guard 返回 unsupported-expression，apply 抛 fact-change。本例没有把已有事实升格，属于低影响安全措辞误杀，无法从作者自报 B 标签推定结果，本审查已真实执行。

分类理由：本 Task3 已有技术/销售实际重点正控和主动 facts 入口，未发现本次固定严重事实被生产接受；拒绝的是超出已说明 grammar 的一处同义表达。按主持手册记 B，不作为本项有限 A 阻塞。有限建议是后续 Task7–9 用实际 Provider/API13/UI 验收真实方向表达成功范围与失败提示/主动原文入口，保持本次技术/销售和正式 fixture 正控。无需现在无限扩词表或声称全面 NL 事实验证。若真实接口和页面的核心 AS-06 不可用，应按其实际影响重新分类；本报告不提前认定它通过。

## 本树实跑与原始证据

Node `v25.6.1`、pnpm `10.5.2`、Vitest `3.2.7`；沿用 root 已完成的 offline frozen 安装，不改依赖/锁。四包命令从本树根串行执行，每次记录 raw stdout/stderr、数值 exit、精确 HEAD、elapsed 和结束 status。

| 命令 | 真实结果 |
| --- | --- |
| `pnpm.cmd --filter @jdlens/domain run lint` | 首轮 exit0，5.748s，结束 clean；lint-first.log/.exit。 |
| `pnpm.cmd --filter @jdlens/domain run typecheck` | 首轮 exit0，2.222s，结束 clean；typecheck-first.log/.exit。 |
| `pnpm.cmd --filter @jdlens/domain run test` | 首轮 exit0，11.235s，13文件/261 tests 全部通过（旧196+作者65）；test-first.log/.exit。这是本树重跑包结果，不借作者日志。 |
| `pnpm.cmd --filter @jdlens/domain run build` | 首轮 exit0，2.221s，真实 tsc，结束 clean；build-first.log/.exit。 |
| `pnpm.cmd --filter @jdlens/domain exec vitest run --config ../../temp/ccr13-domain-quality/vitest.config.mjs` | 首轮 exit0，3.885s，1文件/8个独立主题 cases 通过；仅修自有 recorder 输出引用记录后，同一8主题补跑 exit0，3.844s。最终 JSON 36条 evidence records 含两克隆检查和同一 N01 的 mutation 控制；28条预期拒绝包含 B01 与重复 N01，不报成36/28或两轮16个独立 Vitest tests。 |
| `node temp/ccr13-domain-quality/identity.mjs` | 首轮 exit0，18行 Buffer 字节核验相同；identity-first.log/.exit、identity.json。 |

domain 无独立 test:contract script，未虚报执行。所有证据相对于本树 ignored `temp/ccr13-domain-quality/`：run-gates.ps1、gate-results.json、tested-head.txt、probe-first-harness.mjs、probe.test.mjs、vitest.config.mjs、probe-first.log/.exit、probe-run.json、probe-first-results.json、probe-capture-fixed.log/.exit、probe-capture-fixed-run.json、probe-capture-fixed-results.json、make-mutation.mjs、mutated-resume-assembly.mjs、mutation-identity.json、identity.mjs/json/log/exit、evidence-audit.mjs/json/log/exit。

首轮原始 probe 有 Vite 对复制模块保留的 sourceMappingURL 报 `resume-assembly.js.map` ENOENT warning，两轮一致。实际模块成功加载、8 tests 全绿；这是 ignored mutation 副本的 sourcemap 警告，没有断言失败或生产错误，不伪报产品失败。

提交前发现首轮 ignored recorder 把输出对象引用放入记录；后续为证明 clone 隔离而故意修改成品，连带改变首轮 JSON 的 P01/P02 output 字段。真实保护字段断言在故意修改前已通过、所有阴性结论不受影响，但该 JSON 不能当成不可变返回值证据。首轮 harness/log/results 原样保全，不覆写；仅修改 recorder 两行（保存文件名和 `structuredClone(value)`），相同输入、断言、8主题原样补跑。本报告输入/输出采用最终 `probe-capture-fixed-results.json`。evidence-audit 实际 Buffer 核对逆转仅这两行即可与首轮 harness 相同，36记录的输入/错误/结构结果/输入零写均一致，最终正控 output 保持故意修改前的原始事实。没有生产修复、断言放宽、新增语料或新增8个案例。

首轮保全 SHA256：harness `6057d4612511da182340294f6018c6b2af7fdc724b7e86cad29a45d6a742658f`，raw log `f239714296ec39bbf96eee91fbd133c104f93a6a24bc79efb8d346611f244131`，raw results `c6524f12631aae32e46bfc56b16b33cdcb364dd2a22a6719e855c54b2736e01a`。最终不可变 results SHA256 `35e4bf89dc5b253e30a3519c545131ce48bf973ed8cc21495d19ee382b601e33`；完整文件大小/哈希清单为 evidence-audit.json，audit exit0。

身份核验：作者 baseline→final 闭集仅三许可 domain 路径和 DELIVERY；本树生产文件对作者逐 Buffer 字节相同。12个旧 domain tests、旧 match.ts/backup.ts、pnpm-lock.yaml 对原基线 Git blob 与本树实际文件均相同。contracts tree=`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`；contracts/client/mock/local-data/apps/UI/renderer/锁/根配置对 baseline 无增量。未运行契约生成器，不改闭合冻结工件。

## NOT RUN 与停止点

NOT RUN：根全仓 check/其他包 gates、contracts/client generate、已关闭 Tasks1/2 深审、选择全类别/全歧义新矩阵、AS-01–20 完整流程、真实 API13 服务/Provider/网络/Key、UI/浏览器/E2E/三视口/PDF/a11y、IndexedDB/CAS/原子保存事务/刷新恢复/备份/完整 runner。root 另一独占树全仓结果没有移作本树证据，尚未实施的保存事务/UI 不列为 Task3 缺陷。

本文完成独立 Conventional report-only 提交、核 clean 精确 HEAD 后停写交 root。报告 SHA 由完成消息和 `git log -1 --format=%H -- docs/prd-v2/CCR13-DOMAIN-QUALITY-REVIEW.md` 核验。后续只复核 root 登记项及直接回归；生产返修由原作者负责，本审查者不修生产或裁决自己的修复。
