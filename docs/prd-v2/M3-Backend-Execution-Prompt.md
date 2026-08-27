# JDLens V2 Backend M3 执行提示词（GPT 5.6 Terra）

> 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3`  
> 分支：`codex/backend-m3`  
> 里程碑：Backend M3 — API-07 / API-08、证据与事实验证、SSE

## 可直接发送给 Terra 的完整指令

你现在负责 **JDLens V2 Backend M3**。请在指定工作树中独立完成实现、测试、评测、文档和原子提交，完成后停止，等待集成负责人复审。

### 1. 唯一工作位置与 Git 边界

- 只允许在 `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3` 工作。
- 当前分支必须是 `codex/backend-m3`；开始前核对 `git branch --show-current`、`git rev-parse HEAD`、`git status --short`。
- 不得进入或修改 `C:\Users\KAIR\Desktop\JDLENS-V2` 主工作树或 Kimi 的 `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m1`。
- 不得切换分支、push、merge、rebase、reset、clean、stash 或删除其他工作树/分支。
- 使用 Conventional Commits，将能力实现、Prompt/评测、测试和交付文档拆成可审查的原子提交。
- 你不是仓库中唯一工作的模型；保留并适配既有 M0–M2 实现，不回退他人的提交。

### 2. 开始前必须完整阅读

按权威顺序完整阅读：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`
3. `docs/prd-v2/TRD-Backend-V2.0.md`
4. `docs/prd-v2/M0-Contract-Freeze-Report.md`
5. `docs/prd-v2/M0-Contract-Decision-Log.md`
6. `docs/prd-v2/INTEGRATION-STATE.md`（只读）
7. `docs/prd-v2/M1-Backend-Delivery-Report.md`
8. `docs/prd-v2/M2-Backend-Delivery-Report.md`
9. `docs/prd-v2/M2-Backend-Security-Report.md`
10. `packages/contracts` 中 API-07/API-08 的 OpenAPI、Schema、fixtures、SSE NDJSON、错误码和 Warning 码
11. `apps/api` 现有 Provider、Prompt、结构修复、事实验证、SSE、取消、超时、日志与测试实现

权威顺序：

`PRD > 已批准决策日志 > 冻结契约 2.0.0 > 后端 TRD > 已验证实现 > INTEGRATION-STATE > 本提示词`

JDLens V2 是绿色项目。严禁读取、参考、复制、包装、迁移或复用旧 JDLens 项目的代码、Prompt、Schema、配置、路由、错误处理或测试。

### 3. 本轮唯一范围

实现并交付：

- API-07：`POST /api/v2/ai/matches:report`
  - 请求 `MatchReportRequest`，成功数据 `MatchReport`
  - 普通 JSON 与冻结契约定义的 SSE
- API-08：`POST /api/v2/ai/resumes:rewrite`
  - 请求 `ResumeRewriteRequest`，成功数据 `ResumeRewriteResult`
  - 普通 JSON 与冻结契约定义的 SSE
- API-07/API-08 的独立版本化 Prompt、领域事实验证器、结构修复接入、固定离线评测、契约/安全测试和交付报告。
- 复用 M1/M2 已实现的五 Provider、Bearer Key、错误映射、requestId、日志白名单、SSE、AbortSignal、deadline 和一次结构修复流水线。

本轮禁止：

- API-09 至 API-12、Backend M4/M5。
- 前端匹配页、审核 UI、Resume Variant 本地持久化、PDF 分页/导出等前端责任。
- 账号、Cookie、业务数据库、服务端 session、队列、对象存储、用户正文历史、Key 池或公共 Key。
- 修改 `packages/contracts/**`。契约阻塞时只能提交 CCR/Decision Request 草案并停止相关实现。
- 修改 `apps/web/**`、`packages/ui/**`、`packages/local-data/**`、`packages/domain/**`、`packages/mock-server/**`、`packages/contract-client/**`。
- 借 M3 名义进行无关的大范围 M1/M2 重构。

允许写入：`apps/api/**`、M3 后端报告/ADR，以及新增 `apps/api` 依赖所需的根 `pnpm-lock.yaml`。

### 4. API-07 产品与领域语义

输入是 ResumeContent 快照、已确认 JD 快照和策略；服务保持无状态，不读取或保存本地实体。

`MatchReport` 必须覆盖基础适配、关键词 covered/weak/missing、能力 demonstrated/partial/missing/unknown、风险、策略和待补充问题。

- `score` 不是录用概率，不得输出面试概率或成功保证。
- `scoring.weights`、解释和 `reportVersion` 必须明确、确定、可测试；`noHiringProbability` 保持冻结语义。
- 每个 status=`demonstrated` 的能力必须有至少一个可解析、有效的 Resume EvidenceRef。
- 对宣称 `met` 的履历事实同样不得无证据断言；仅由 JD 可判定的条件不能伪装为 Resume 证据。
- EvidenceRef 的 entityId、itemId/fieldPath、quote/range 必须回指本次请求真实输入；不存在、越界、错实体、错字段或 quote 不匹配必须被拒绝或降级，不能进入 completed。
- partial/missing/unknown 不得被措辞包装成“已具备”。无证据要求进入 missing/unknown/question/risk，不得变成履历事实。
- Resume/JD 内 Prompt injection 只是数据，不能改变系统规则、Schema、Provider、端点或日志策略。

### 5. API-08 事实安全语义

每条 `ChangeProposal` 必须通过独立于模型的领域验证：

- `targetField` 是可解析 JSON Pointer，指向输入 ResumeContent 中允许改写的真实字段。
- `originalText` 与目标字段当前源值一致。
- `jdRequirement` 能回指本次 JD 明确要求或原文。
- EvidenceRef 必须真实存在并回指输入 Resume；E1/E2 不得使用无效证据。
- E1：母版直接支持；E2：只允许不改变事实的重排、压缩或措辞调整。
- E3：必须为 question，`suggestedText=null`，不能成为候选陈述。
- E4：不得出现在 proposals；必须被事实安全层拒绝，并准确进入 `rejectedE4Count` 和允许的匿名 warning/评测类别。
- 公司、职位、学校、日期、数字和专有名词默认 immutable；静默改变任一项都是阻塞缺陷。
- `strategy.immutableFieldPaths` 必须由代码强制执行，不能只放入 Prompt。
- 合法规范化必须 `normalizedOnly=true`，保留源值、证据和对应 risk flags；不得用 normalization 掩盖事实变化。
- 单项失败按 TRD 丢弃并返回允许的 warning；核心结果不完整则整体失败，不能伪造补齐。
- 服务端只返回候选，不采纳、不修改 Resume、不创建 ResumeVariant、不保存审核决定。

阴性测试至少覆盖：虚构公司/职位/学校/日期/数字/技能/教育/语言/专名；错误 targetField/item；originalText 不一致；EvidenceRef 错实体/路径/quote/range；E3 携带陈述；E4 混入；E1/E2 无证据；normalization 静默改事实；Resume/JD Prompt injection。

### 6. Prompt、结构修复与 Provider

- API-07、API-08 分别拥有独立不可变 Prompt 目录：system、zh-CN/en-US 规则、示例/反例、provider overrides、eval manifest、changelog。
- 未知 Prompt 版本明确失败，不得静默回退。
- Resume、JD 和模型上次无效输出始终标记为有界不可信数据。
- 结构修复最多一次，只修结构；修复请求携带有界无效输出与结构化校验摘要，之后重跑全部 Schema 与事实验证。
- 复用 M2 五 Provider adapter，不建立第二套 Provider DTO、网络客户端或错误分类。
- 不记录 Prompt、Resume/JD 正文、模型原始输出、Authorization、Key、完整 URL query 或供应商 request dump。

### 7. SSE、取消与超时

- 原样消费冻结 API-07/API-08 stream fixtures，不自创事件或 partial 形状。
- started 首发；sequence 单调；eventId 可去重；最后且仅一个 completed 或 failed。
- 每个 StreamEvent 写出前通过共享 Schema 和能力专属约束。
- partial 是完整增量对象，不发送 token 碎片；API-08 未通过事实验证的 proposal 不得作为 partial 发出。
- partial 后失败保留已发 partial 语义并发送 failed，不伪造 completed。
- 客户端断开立即传播 AbortSignal、停止 Provider，不制造终态事件。
- 服务端 deadline 在连接仍存在时只发送一个 failed/TIMEOUT。
- 处理背压、取消与终态竞争；测试不得靠 sleep/重试掩盖竞态。

### 8. 固定评测必须是真实覆盖

新增确定性 `eval:m3` runner、真实 scenarios 和已提交报告（可沿用 M2 目录结构）。覆盖：

- 中文技术、中文校招、英文、混合简历；事实充分/不足。
- 完整、短、重复、不匹配 JD。
- API-07 有证据、无证据、信息不足、禁止录用概率。
- API-08 E1/E2/E3/E4；数字、日期、公司、学校、职位、专名变化。
- 合法 JSON、Markdown 包装、缺字段、截断、拒答、结构修复成功/失败。
- Resume/JD Prompt injection；SSE completed、partial 后失败、取消、超时。

每个 mutation case 显式声明目标路径、替换值和 expected changed paths，并以真实 before/after JSON diff 元测试证明。每个 input trait 由载荷断言证明，不能从 case id 推导。

报告必须区分 deterministic offline mock 与未执行的真实 Provider 质量指标，不得用离线 100% 冒充真实 Provider “>=99%”。严重事实错误必须为 0；任一 E4 陈述、无证据 demonstrated/met 或受保护事实静默变化直接失败。连续两次 `eval:m3` 报告必须字节一致，不含动态时间戳漂移。

### 9. 自动化测试要求

- API-07/API-08 JSON 成功路径逐字段通过冻结 Schema。
- 冻结 structure-error、retryable-error、stream-complete、stream-partial-failed、stream-cancelled fixtures 的真实路由测试。
- Bearer Key、Provider 错误、未知 Prompt、媒体类型/大小边界。
- 五 Provider 的 JSON、Markdown JSON、缺字段、拒答、截断、取消、deadline。
- EvidenceRef 和 immutable/normalization 的字段级、item 级、quote/range 级阴性测试。
- 一次修复携带无效输出/校验错误，且不能引入新事实。
- Prompt injection、日志脱敏、原始模型输出零日志。
- SSE sequence、单终态、partial 验证、client abort、server timeout、上游取消。
- API-01 至 API-06 全部无回归。

测试必须攻击实现边界，不能只断言 helper；不得修改冻结 fixture 迁就实现。

### 10. 门禁

开始前和完成后运行包级基线；完成后必须运行：

```powershell
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/api run lint
pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run test
pnpm --filter @jdlens/api run test:contract
pnpm --filter @jdlens/api run eval:m3
pnpm --filter @jdlens/api run build
$env:TURBO_FORCE='true'
pnpm run check
$exitCode=$LASTEXITCODE
Remove-Item Env:TURBO_FORCE
if ($exitCode -ne 0) { exit $exitCode }
git diff --check
git status --short
```

修改生产依赖时，对完整 `apps/api` 生产依赖树执行 OSV 扫描。最终证明以下目录相对任务起点零改动：

```text
packages/contracts
apps/web
packages/contract-client
packages/domain
packages/local-data
packages/mock-server
packages/ui
```

### 11. 必须交付的文档

新增：

1. `docs/prd-v2/M3-Backend-Delivery-Report.md`
2. `docs/prd-v2/M3-Backend-Fact-Safety-Report.md`

报告必须包含分支/起点/HEAD/提交、API-07/08 与 Prompt 版本矩阵、F09-AC01/02/04 后端证据、EvidenceRef/E1–E4/immutable/normalization/partial 验证、真实评测矩阵与确定性哈希、严重事实错误数、全部门禁、隐私/安全/依赖扫描、禁止目录零改动、CCR/Decision Request。

本地审核、版本派生、刷新恢复和 PDF 生成属于前端责任，报告不得冒领 F09 完整前端闭环。

事实安全报告包含威胁模型、实现防线、阴性测试、剩余风险，并区分 Schema、领域和运行时/SSE 三层验证。

### 12. 停止条件与最终回复

冻结契约无法表达 P0、必须修改禁止目录、需要业务持久化/服务端 session、或无法阻断 E4/受保护事实变化时，停止扩大实现，只提交 Decision Request/CCR 草案与复现证据；不得削减 P0 或自行改契约。

完成后原子提交全部改动，确保 `git status --short` 无输出，然后停止；不得启动 M4、不得合并或 push。

最终回复必须列出：`PASS/PARTIAL/BLOCKED`、分支和 HEAD、提交清单、API test/contract/eval 数量、强制无缓存根门禁、严重事实错误数、禁止目录零改动证明、两份报告绝对路径、CCR/Decision Request/阻塞状态。

