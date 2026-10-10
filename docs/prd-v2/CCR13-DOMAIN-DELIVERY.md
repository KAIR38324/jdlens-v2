# CCR-13 Task3 纯领域交付候选

状态：作者已实现并完成包级门禁，等待 fresh 独立规格审查、质量审查与 root 最终裁决。本报告不代表 PASS / REVIEWED / MERGED，也不启动 Task4。

## 提交与文件范围

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-domain/JDLENS-V2`
- 唯一分支：`codex/resume-assembly-domain`
- 精确基线：`2569296a764a6ed1cb2041a72aa1ae2242e4dcc9`
- 生产及自有测试提交：`a63bd3ecf65f55292e70302d0d248c13207cd276`，`feat(domain): implement CCR-13 factual resume assembly`
- 本报告另作独立 Conventional Commit；最终报告 HEAD 与 clean 状态由提交后实际 Git 输出交接。

生产提交仅包含以下三个允许路径，735 行新增：

| 路径 | 改动 |
| --- | --- |
| `packages/domain/src/resume-assembly.ts` | 新纯领域实现 |
| `packages/domain/src/index.ts` | 仅新增公开导出 |
| `packages/domain/src/__tests__/resume-assembly.test.ts` | 新自有测试，65 项 |

报告提交仅包含 `docs/prd-v2/CCR13-DOMAIN-DELIVERY.md`。生产提交前实际 `git diff --cached --check` 无错误；对基线的 contracts、contract-client、local-data、apps、锁、根配置、AGENTS 与历史 docs diff 为空。旧测试、旧 match 工具及主持文件零修改。未读取旧 JDLENS，未生成或修改冻结工件。`temp/ccr13-domain` 原始日志和 domain `dist` 由 `.gitignore` 排除，未提交。

已读本树 AGENTS、完整 P00 PRD、相关前端 TRD、M0 冻结报告与决策日志、组装 PRD/CCR13、Task1/2 交付及最终独立报告、主持手册/INTEGRATION-STATE 和本次派工。共享类型使用显式 `@jdlens/contract-client/generated/current` 的 2.1 生成结构；使用 `ResumeAssemblyProposal`，没有复制旧 `ChangeProposal` 或创建第二持久任务 DTO。

## 公开签名与调用边界

以下均由 `@jdlens/domain` 公开导出：

```ts
assembleResume(input: AssembleResumeInput): AssembledResume
prepareAssemblyRewrite(input: PrepareAssemblyRewriteInput): AssemblyRewriteRequest
applyAssemblyRewrite(input: ApplyAssemblyRewriteInput): AppliedAssemblyRewrite
buildCustomResume(input: BuildCustomResumeInput): BuiltCustomResume
assemblyExpressionSafety(original: string, suggested: string):
  | { safe: true }
  | { safe: false; reason: "number-change" | "hiring-guarantee" | "unsupported-expression" }
```

`ResumeAssemblyError` 也公开导出；`code` 为 `schema | selection | snapshot | target | evidence | fact-change`。上列输入/输出类型、`AssemblyEvidenceTrace`、`AssemblyRewriteRequest`、`AssemblyRewriteResult` 均导出。

- `AssembleResumeInput`：`sourceContent: ResumeContent`、`sourcePresentation: ResumePresentation`、`selectedItems: readonly ResumeAssemblyItemLocator[]`、`includeSummary: boolean`、`validator: SchemaValidator`。结果从 `CustomResume` Pick 得到 content/presentation/sourceContentSnapshot/selection，另返回生成 `ResumeAssemblyFieldMapping[]`。
- `AssemblyRewriteRequest/Result`：分别为生成 `ResumeComposeRequest/Result` 的 `Extract<..., { mode: "rewrite" }>`。
- `PrepareAssemblyRewriteInput`：在组装参数上增加生成 request 的 `Omit<..., "input">`，其 input 为生成 input 去除 snapshot/selection/allowedTargets；以及 `newTargetId: () => ResumeAssemblyAllowedTarget["targetId"]`。函数创建选中原文请求和已有可改目标，runner 应在 dispatch 前持久捕获它。
- `ApplyAssemblyRewriteInput`：captured sourceContent/sourcePresentation、生成 `ResumeAssemblySource`、上述 rewrite request/result 和 validator。结果含组装数据、appliedIds、retainedTargetIds、逐证据 source/snapshot trace、独立 missingQuestions/warnings。
- `BuildCustomResumeInput`：组装参数，加生成 CustomResume 的 name/language/assemblyTaskId/resultId/direction、生成 source、`now: CustomResume["meta"]["createdAt"]`、生成 facts/direction-ai creationMeta 去除 snapshotHash 的联合、`hashSnapshot: (canonical: string) => ResumeAssemblyCreationMeta["snapshotHash"]`、可选 `rewrite: Pick<ApplyAssemblyRewriteInput, "request" | "result">`。返回完整 CustomResume 和独立 questions/warnings，尚未执行保存事务。

validator 必须由调用方注入 Task2 的严格 `validateCurrentSchema`。此方式复用本包现有纯 `SchemaValidator` 模式，生产实现没有运行时导入 client/API/HTTP/React/IndexedDB/Provider/日志代码。仅复用公开 `numbersPreserved` 与纯 `canonicalStringify`；未采用旧 match 的 custom 路径或契约 fixture invariant helper 作生产 guard。

`hashSnapshot` 必须计算所传 canonical UTF-8 字符串的 SHA256；构造器把选中原文快照传给它并验证输出格式，不证明调用方的 hash/validator 实现正确。runner 仍须提供实际成功 envelope 的 requestId、resolved promptVersion 和授权/生成时间；此构造器接收 result data，不重新执行 HTTP envelope 校验。provider/model 与 request 匹配，request 明定 promptVersion 时也校验匹配。sourceContent 应为创建时捕获母版；实时母版 revision/CAS、任务身份的数据库真实性和事务保存由 Task4 负责。

## 已实现行为

按 category/sectionId/itemId 稳定定位，保留母版卡片顺序，只输出选中完整卡片。基本姓名/联系方式保留；summary 可移除。所有标准类别及 customSections 支持，未选类别过滤为空，未选 custom section 移除。未知、重复、所选歧义与空选拒绝；不同类别/不同 custom section 重复 itemId 合法，未加旧母版全局 UUID 唯一约束。

content、sourceContentSnapshot、presentation 均独立 clone。主动选择的隐藏段落变为可见，sectionOrder 去掉陈旧/重复/未选项并补齐选中类别；templateId、paper、appearance 保留。summary 不依赖 sectionOrder。facts 不需要方向、JD、AI、网络或 provider；方向标签本身不改变任何原文。

只开放既有 bullet 字符串叶和纳入的 summary。title/subtitle、日期、details、keywords、组织/学校/岗位等保护字段从不开放为 rewrite target。生成请求锁定 sourceFieldPath（captured mother）、snapshotFieldPath（本次选中原文请求）、targetFieldPath（初始成品）。正式 custom 路径使用 `/customSections/<arrayIndex>/items/<arrayIndex>`，不使用 sectionId 作数组索引。证明 `/work/3/bullets/0 → /work/0/bullets/0`，包括未修改正式 2.1 request/response fixture 的 E2 正控。

逐项校验 request/result 身份、captured source、原文 snapshot、selection、target/mapping/originalText、EvidenceRef 身份/稳定归属/path/quote/range，并追溯捕获母版。range 使用 Unicode code point 半开区间；quote 与 range 同时存在时必须一致。未知/重复/冲突目标、未选证据、陈旧请求与原型污染路径拒绝。全部提案验证完成后才改独立 clone，任何一项失败抛错，不返回部分应用成功。E3 只输出 questions，E4/额外 normalizedOnly/无证据由严格 Schema 拒绝；缺少某目标的提案保留原文并返回明确 PARTIAL_RESULT 提醒。

空 summary 边界已由 root 对照批准 PRD 与冻结 Schema 确认：ResumeContent.summary minLength 0，但 AllowedTarget/Proposal.originalText minLength 1。因此空 summary 如实保留在 selected snapshot，prepare 跳过其表达目标，不伪造原文、不用方向补事实。没有任何非空已有可改文本时明确 target 错误；用户可主动事实生成，不自动伪装 AI 成功。真实 bullet minLength 1，空 bullet 为非法 ResumeContent；details 的合法空串仅保持原文，始终不是可改目标。

CustomResume 内容与来源原文快照分离，构造 meta.revision=0 待 gateway stamp，保存真实 facts/direction-ai 联合结构。来源映射是创建历史；用户后来人工编辑正文仍合法，不把当前正文永久锁为创建时原文。

## 有限表达 grammar 与限制

支持 NFKC 格式归一、重复空白归一、句末/分句分隔符调整、中性 `工作内容:`/`经历要点:`/`Work details:` 前缀和原有完整独立分句重排。有限条件/因果/指代/引用/问号标记出现时保留原顺序；内部逗号、词边界、引用/问号保留，避免“Certified?”变事实或“不，只…”变成“不只…”。

唯一新增实质句式归一为冻结正控 `优化批处理，将耗时从…降至…` 与原 `将批处理耗时从…降至…` 的匹配；完整批处理主体、值、单位、降至关系仍须保持。没有泛化删除职责动词。数字多重集合检查之后仍比较完整分句，所以同数值换单位/方向/关系、保留旧数字再追加新业绩/资格不能通过。

同一经历实际可用的技术表达为“使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟；对接客户需求。”；销售/客户方向表达为“对接客户需求；使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟。”，没有编造销售收入。正式 E2 fixture “优化批处理，将耗时从 30 分钟降至 12 分钟。”实际通过。

这是有限、可解释的保守防线，不是全面自然语言语义验证。已测严重虚构会拒绝；未知同义词、翻译、跨句概括及安全但未支持的改写也会拒绝。例如“对接客户需求”改“沟通客户需求”返回 unsupported-expression，属于低影响误杀 B 边界，不应以 normalizedOnly/模型自称安全绕过。未扩无限词表/fuzz，也没有宣称解决所有自然语言作用域问题。

## 实际红绿与修正

所有原始日志在本工作树 ignored `temp/ccr13-domain/`，各次配同名 `.exit`。未修改原日志。pnpm recursive exec 失败尾部有“vitest not found”包装信息，但 Vitest 实际已运行，真正原因按前面的原始栈判断。

| 日志 stem | exit | 实际结果/原因 |
| --- | --- | --- |
| `red-missing-module` | 1 | 新模块尚不存在，collection 失败，0 项实际执行；不是伪造 8 项断言红 |
| `core-green-attempt` | 0 | 初始有限核心 8 项通过 |
| `finite-negatives-red` | 1 | 55 项：53 绿/2 红；产品问句升格漏洞，另一个是 harness 对含 validator 函数对象 structuredClone 的 DataCloneError |
| `fixture-red` | 1 | 56 项：54 绿/2 红；正式 E2 正例被旧 grammar 误杀、问句漏洞。harness 已改为仅 clone JSON 数据 |
| `finite-green-attempt` | 0 | 56 项通过；限定 fixture grammar 与问号/引用保护 |
| `summary-red` | 1 | 64 项：61 绿/3 红；summary question 被误判未选卡片；另两个新增正控输入不合法（空 summary target originalText、含 `/~` details key），没有放宽 Schema |
| `boundaries-red` | 1 | 65 项：63 绿/2 红；词边界被抹除的产品缺口、未收口的空 summary target |
| `boundaries-green-attempt` | 1 | 65 项：64 绿/1 红，仅剩空 summary target |
| `empty-target-red` | 1 | 单项过滤执行，1 红/64 被 `-t` 过滤；harness 空 bullet 被 ResumeContent minLength 1 正确拒绝，非生产空 bullet 漏洞 |
| `empty-summary-red` | 1 | 修正合法母版输入后，65 项：64 绿/1 红，prepare 把空 summary 变 target，严格请求 Schema 拒绝 |
| `core-final` | 0 | 65 项全部通过；跳过空 summary target，其余保护闭集不变 |
| `typecheck-initial` | 2 | 生成 locator 重复判别联合和 nonempty selection tuple 构造报错；改用生成 Pick，在已验证唯一/非空构造边界有限类型断言，未改生成类型 |

`-t` 仅用于一次失败定位，源码没有 skip/todo/xfail。最终 test 运行全部旧测试与自有测试，无削弱旧断言、删覆盖或替换旧用例。

## 包级门禁

以下从工作树根分别实际执行，原始 stdout/stderr 和数值 exit 分别保存；生产提交后仅新增报告，没有再次改生产或重跑门禁。

| 命令（Windows 实际可执行名为 pnpm.cmd） | exit | 原始日志 |
| --- | --- | --- |
| `pnpm --filter @jdlens/domain run lint` | 0 | `temp/ccr13-domain/lint.log` / `.exit` |
| `pnpm --filter @jdlens/domain run typecheck` | 0 | `temp/ccr13-domain/typecheck.log` / `.exit` |
| `pnpm --filter @jdlens/domain run test` | 0 | `temp/ccr13-domain/test.log` / `.exit`，13 文件、261 项通过（自有 65） |
| `pnpm --filter @jdlens/domain run build` | 0 | `temp/ccr13-domain/build.log` / `.exit` |

root 事先提供的 offline frozen install exit 0 原始证据为 `temp/ccr13-domain/install.log`。作者 gate 只证明本包候选，不代替 root 候选/main 零缓存完整门禁和独立负例/变异审查。

## NOT RUN 与后续责任

NOT RUN：contracts/client generate、根全仓 check、其他包门禁、浏览器/页面试用、服务/网络调用、IndexedDB/CAS/事务/保存恢复、UI/自动保存接入、完整组装 runner。没有 merge/push/发布、没有 main 或主持记录改动。Task4 持久化与后续 UI/runner 节点由各自所有者和 root 接续；Task3 完成不表示页面已可试用。

作者提交报告并核最终 clean 后停写。独立 spec → quality、root 实证及是否 merge 由主持决定。
