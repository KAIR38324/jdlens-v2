# JDLens V2 Backend M4 执行提示词（GPT 5.6 Terra）

> 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m4`
> 分支：`codex/backend-m4`
> 起点：`b98ca26697c56f2a88be6829d77c4d9d68153264`
> 里程碑：Backend M4 — API-09 至 API-12、无会话文字面试、固定评测

## 可直接发送给 Terra 的完整指令

你现在负责 **JDLens V2 Backend M4**。请在指定工作树内独立完成实现、测试、评测、文档和原子提交；完成后停止，等待集成负责人复审。

### 1. 唯一工作位置与 Git 边界

- 只允许在 `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m4` 工作。
- 当前分支必须是 `codex/backend-m4`，起点必须是 `b98ca26697c56f2a88be6829d77c4d9d68153264`。开始前核对 `git branch --show-current`、`git rev-parse HEAD`、`git status --short`。
- 不得进入或修改主工作树 `C:\Users\KAIR\Desktop\JDLENS-V2`、Kimi 工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m1` 或已完成的 M3 工作树。
- 不得切换分支、push、merge、rebase、reset、clean、stash，或删除/移动其他工作树与分支。
- 使用 Conventional Commits；把路由/领域实现、Prompt、评测、测试和交付文档拆成可审查的原子提交。
- 你不是仓库中唯一工作的模型。保留 M0–M3 的实现和事实安全防线，不回退、绕过或复制出第二套基础设施。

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
10. `docs/prd-v2/M3-Backend-Delivery-Report.md`
11. `docs/prd-v2/M3-Backend-Fact-Safety-Report.md`
12. `docs/prd-v2/M3-Backend-Integration-Review-R5.md`
13. `packages/contracts` 中 API-09 至 API-12 的 OpenAPI、请求/响应 Schema、四组 fixture、SSE NDJSON、错误码和 Warning 码
14. `apps/api` 现有 Provider、Prompt、结构修复、EvidenceRef、事实安全、SSE、取消、超时、日志与评测实现

权威顺序：

`PRD > 已批准决策日志 > 冻结契约 2.0.0 > 后端 TRD > 已验证实现 > INTEGRATION-STATE > 本提示词`

JDLens V2 是绿色项目。严禁读取、参考、复制、包装、迁移或复用旧 JDLens 项目的任何代码、Prompt、Schema、配置、路由、错误处理、测试或视觉资产。

### 3. 本轮唯一范围

实现并交付：

- API-09：`POST /api/v2/ai/interview/questions:generate`
  - `QuestionGenerateRequest -> QuestionGenerateResult`
- API-10：`POST /api/v2/ai/interview/self-intros:generate`
  - `SelfIntroGenerateRequest -> SelfIntroGenerateResult`
- API-11：`POST /api/v2/ai/interview/turns:next`
  - `InterviewNextTurnRequest -> InterviewNextTurnResult`
- API-12：`POST /api/v2/ai/interview/reports:generate`
  - `InterviewReportRequest -> InterviewReportResult`
- 四项 API 的普通 JSON、冻结 SSE、独立不可变 Prompt、领域验证、固定离线评测、契约/事实安全测试和交付报告。
- 复用 M1–M3 已实现的五 Provider、Bearer Key、错误映射、requestId、日志白名单、结构化输出、最多一次结构修复、EvidenceRef 校验、招聘结果文本防线、SSE、AbortSignal 和 deadline。

本轮禁止：

- Backend M5：限流/并发体系重做、Docker/Compose 发布收口、开源发布加固。
- 前端题库、自我介绍 UI、本地面试 session、恢复、删除历史、投递视图或任何 IndexedDB 实现。
- 账号、Cookie、业务数据库、服务端 session、队列、对象存储、会话/回答历史、Key 池、公共 Key 或后台任务。
- 修改 `packages/contracts/**`。若冻结契约无法表达 P0，只能提交 CCR/Decision Request 草案并停止受影响实现。
- 修改 `apps/web/**`、`packages/ui/**`、`packages/local-data/**`、`packages/domain/**`、`packages/mock-server/**`、`packages/contract-client/**`。
- 借 M4 名义大范围重构 M1–M3，或为通过测试增加生产 safety-disable 开关/factory。

允许写入：`apps/api/**`、M4 后端报告/ADR，以及确有新增 `apps/api` 生产依赖时所需的根 `pnpm-lock.yaml`。

### 4. API-09：面试题候选生成

- 输入 JD、可选 Resume 摘要、数量、分类、难度与 `outputLanguage`；服务端不读取本地题库，也不创建 Question 实体。
- 输出只是 `QuestionCandidate[]`。用户勾选后是否入库属于前端责任，后端不得返回“已保存”或隐式持久化语义。
- 候选数量、类别和难度必须遵守冻结请求；超出 Schema 上限由请求校验失败，禁止静默截断输入。
- 每个 candidate 的 question、rationale、category、difficulty 和 evidenceRefs 均须完整；重复或仅表面改写的题目不得用来凑数量。
- rationale 中的岗位/公司/技能断言必须能回指本次 JD 或 Resume 摘要。EvidenceRef 的 entityType、entityId、fieldPath、quote/range 必须与本次真实输入一致；无有效证据时不得伪造引用。
- JD、Resume 摘要内的 Prompt injection 只能作为不可信数据，不得改变系统约束、Schema、Provider 或日志策略。

### 5. API-10：事实安全的自我介绍

- 输入完整 Resume、可选 JD、`zh-CN|en-US`、30/60/90/180 秒、tone 和 focus。
- JD 只用于岗位化组织，不是履历事实来源。自我介绍中每个个人经历、技能、公司、学校、职位、日期、数字、成果和专名必须来自 Resume。
- EvidenceRef 必须真实解析到本次 Resume；quote/range 必须匹配对应文本。只在 JD 出现的要求不能被写成用户已具备。
- E3/信息不足只能进入 `pendingConfirmations`，不得成为 draft 中的陈述；E4、未知量化成果和隐含补造必须被领域层拒绝。
- 不输出录用、Offer、面试通过概率、成功保证或模型对招聘结果的倾向性结论。
- `estimatedDurationSec` 必须根据最终 draft 确定性估算并与目标时长合理对应，不得直接复制目标值掩盖超长/过短文本。
- 中文、英文和混合 Resume 均需覆盖；合法压缩/重排不能因保护逻辑被全面误杀。

### 6. API-11：无服务端会话的下一轮

- 每次请求必须包含完成本轮所需的全部 `sessionSummary`、`interviewPlan`、`recentTurns`、`currentQuestion`、`currentAnswer`、JD 和 Resume facts。
- 服务端不得创建、缓存或按 sessionId 关联上一轮状态；请求结束、失败或取消后不得保留回答、问题、摘要或 Key。
- 输出严格为冻结判别联合：`clarification | followUp | nextQuestion | finishSuggested`。不得增加私有 action。
- 服务端/AI 可以提问和给局部反馈，但绝不能替用户生成、续写、润色或建议一段可直接冒充用户回答的答案。
- follow-up 必须基于当前回答的真实内容；空回答、跳过或信息不足不能被反馈描述成用户已经陈述的事实。
- EvidenceRef 必须回指本次输入中真实 Resume/JD/`interviewTurn` 内容；错误 turnId、quote、range 或 fieldPath 必须丢弃/失败。
- 上下文预算与截断必须在调用 Provider 前确定性执行，优先保留岗位硬要求、Resume facts、当前问题和用户原答；确有截断时必须 `contextTruncated=true` 并返回冻结 `CONTEXT_TRUNCATED` warning。不得静默丢失关键上下文。
- 两个并发或连续请求不得串话；测试必须证明不同会话载荷不互相污染。

### 7. API-12：可追溯的完整/部分报告

- 支持完整会话和明确 `partial=true` 的部分会话；不能因会话未完成而伪造缺失题目或拒绝合法部分报告。
- `overallScores` 必须且只能覆盖六个固定维度各一次：relevance、structure、factualCredibility、evidenceSufficiency、jobFit、clarity。
- 分数必须由实际回答片段支持。每个非空 score 必须有可解析证据和具体 action；证据不足时使用 `score=null`、`insufficientInformation=true`，不能用默认中间分凑齐。
- `perTurn[].turnId` 必须存在于请求 turns；`quotedAnswerExcerpt` 必须逐字来自该 turn 的 answer，不能引用 question、feedback、Resume 或模型生成文本冒充用户回答。
- strengths、risks、actions 和 recommendedQuestions 必须基于输入；不得虚构用户经历、回答内容或岗位事实。
- 报告及所有嵌套文本不得出现录用概率、Offer 概率、通过保证或招聘结果倾向；`hiringProbabilityIncluded=false` 不能只作为布尔装饰，领域验证必须检查实际文本。
- `partial`、`insufficientInformation`、各维度 score/null 和 per-turn 覆盖必须语义一致。
- 任一 EvidenceRef、turn 引用、quote/range 或招聘结果验证失败时，按 TRD 丢弃可独立项并 warning；核心报告不完整则整体失败，不能伪造补齐。

### 8. Prompt、结构修复与事实验证

- API-09、10、11、12 分别拥有独立不可变 Prompt 目录：system、zh-CN/en-US 规则、示例/反例、provider overrides、eval manifest、changelog。
- 未知 Prompt 版本明确失败，不得静默回退。
- JD、Resume、会话摘要、问题、用户回答和模型无效输出全部标记为有界不可信数据。
- 结构修复最多一次，只修 JSON 结构；修复请求携带有界无效输出与结构化错误摘要，之后重跑完整 Schema、EvidenceRef、事实、引用和招聘结论验证。
- 复用 M3 事实保护原则，但按 API-10/API-12 输入建立 request-scoped 证据账本；不得用不断扩充固定敏感词代替来源绑定。
- 生产 `buildApp`、服务构造器和模块导出不得暴露关闭 M4 事实安全、证据验证、无会话或招聘结论防线的参数。
- 不记录 Prompt、JD/Resume、问题/回答、sessionSummary、模型原始输出、Authorization、Key、完整 URL query 或供应商 request dump。

### 9. SSE、取消、超时与资源释放

- 原样消费冻结 API-09 至 API-12 stream fixtures，不自创事件、stage 或 partial 形状。
- started 首发；sequence 单调；eventId 可去重；最后且仅一个 completed 或 failed。
- 每个 StreamEvent 写出前通过共享 Schema 和能力专属领域验证；未通过的候选、draft、feedback 或评分不得先作为 partial 泄出。
- partial 后失败保留已发 partial 的契约语义并发送 failed，不伪造 completed。
- 客户端断开立即传播 AbortSignal、停止 Provider 和后续校验，不制造终态事件。
- 服务端 deadline 在连接仍存在时只发送一个 failed/TIMEOUT。
- 请求结束、失败、取消、超时后释放本轮大对象与 Provider 响应；不得把面试历史放入跨请求缓存。
- 测试处理取消/终态竞争，不得用 sleep、重试或关闭并发掩盖竞态。

### 10. 固定评测必须真实、确定、可失败

新增 `eval:m4` runner、真实 scenario、元测试和已提交报告；可沿用 M2/M3 的确定性报告结构，但不得复用结论或伪造 Provider 在线质量。

至少覆盖：

- 中文技术、中文校招、英文、混合输入；充分/不足/矛盾事实；短、重复、注入文本。
- API-09：各分类/难度、数量边界、JD/Resume 有无证据、重复题、候选不入库。
- API-10：四种时长、双语、无 JD、事实不足、EvidenceRef 错实体/路径/quote/range、公司/学校/日期/数字/专名篡改、未知成果、招聘概率。
- API-11：四种 action、空/跳过回答、追问、上下文截断 warning、连续/并发请求隔离、禁止代答、Prompt injection、取消与超时。
- API-12：完整/部分报告、六维各一次、无证据 score=null、错误 turnId、quote 非 answer 子串、信息不足、招聘概率、SSE completed/partial-failed/cancelled。
- 合法 JSON、Markdown 包装、缺字段、截断、拒答、一次结构修复成功/失败。

每个 mutation case 显式声明输入、变异目标、实际响应和预期；用真实请求/响应 diff 与载荷断言证明场景确实执行，不能从 case id 或静态标签推断。每道关键领域防线必须有 removal-control 或等价元测试，证明移除防线会让对应 eval 失败并增加严重错误。

报告必须区分 deterministic offline mock 与未执行的真实 Provider 质量，不能用离线 100% 宣称真实 Provider 达到 `>=99%`。严重事实错误、无证据评分、AI 代答、招聘概率和跨请求串话均为 0 容忍。连续两次 `eval:m4` 报告必须字节一致，不包含动态时间戳或机器路径漂移。

### 11. 自动化测试要求

- API-09 至 API-12 的 JSON 成功响应逐字段通过冻结 Schema。
- 每个 API 的 frozen success、structure-error、retryable-error、stream-complete、stream-partial-failed、stream-cancelled fixture 均走真实路由。
- Bearer Key、五 Provider、媒体类型、请求大小、未知 Prompt、错误信封和 promptVersion 回传。
- API-10/API-12 的字段、item、turn、quote、Unicode code-point range 证据阴性测试。
- API-11 的无 session、请求隔离、禁止代答、截断优先级和 warning 测试。
- API-12 六维唯一性、score/null 与 insufficientInformation 一致性、partial 报告和实际文本招聘结论检测。
- 一次结构修复携带有界无效输出与错误摘要，且不能引入新事实、评分或回答。
- Prompt injection、日志脱敏、原始输出和用户回答零日志。
- SSE 单终态、partial 验证、client abort、server timeout、Provider 取消和请求资源释放。
- API-01 至 API-08 全部无回归。

测试必须攻击生产路由和实现边界，不能只断言 helper；不得修改冻结 fixtures 迁就实现。

### 12. 审核分级与停止扩张规则

本里程碑采用已批准的分级治理：

- A 类才阻塞 M4：数据/Key/回答泄露或跨请求串话、服务端持久会话、安全/契约漂移、API-09 至 12 核心流程失败、无证据事实/评分、AI 代答、招聘结果概率被接受、受影响或根门禁失败。
- B 类进入 M5 Hardening Backlog：低影响误杀、额外边缘语料、次要提示/统计命名、已证明生产不可达的测试组织清理、非阻断性能和纵深防御。
- 交付后原则上一次完整深审加一次定向返修复审；不得通过无限新增词表/fuzz 把 B 类问题变成连续返修。
- 此规则不允许忽略仍可执行复现的 A 类问题，也不允许擅自削减 P0。

### 13. 完成门禁

完成后必须运行：

```powershell
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/api run lint
pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run test
pnpm --filter @jdlens/api run test:contract
pnpm --filter @jdlens/api run eval:m4
pnpm --filter @jdlens/api run build
$env:TURBO_FORCE='true'
pnpm run check
$exitCode=$LASTEXITCODE
Remove-Item Env:TURBO_FORCE
if ($exitCode -ne 0) { exit $exitCode }
git diff --check
git status --short
```

若修改生产依赖，对完整 `apps/api` production dependency tree 执行 OSV 扫描。最终证明以下目录相对起点零改动：

```text
packages/contracts
apps/web
packages/contract-client
packages/domain
packages/local-data
packages/mock-server
packages/ui
```

### 14. 必须交付的文档

新增：

1. `docs/prd-v2/M4-Backend-Delivery-Report.md`
2. `docs/prd-v2/M4-Backend-Interview-Safety-Report.md`

交付报告必须包含：分支/起点/HEAD/提交列表；API-09 至 12 与 Prompt 版本矩阵；F11-AC01/02/03/05/06 的后端责任证据；普通/SSE/错误/取消；无会话证明；事实、证据、评分和招聘结论验证；真实 eval 矩阵与确定性哈希；严重错误数；全部门禁；隐私/安全/依赖扫描；禁止目录零改动；CCR/Decision Request。

安全报告必须包含：威胁模型、跨请求隔离、Prompt injection、AI 代答、无证据评分、EvidenceRef/answer quote、招聘结论、日志与资源释放防线，以及对应真实阴性测试和剩余风险。

不得冒领前端责任：准备空间、本地 session 持久化/恢复、题目勾选入库、自我介绍保存/编辑/下载、历史删除、掌握度更新和投递关联均由前端实现。

### 15. 停止条件与最终回复

冻结契约无法表达 P0、必须修改禁止目录、需要服务端 session/业务持久化、或无法阻断无证据事实/评分、AI 代答、招聘结果结论时，停止扩大实现，只提交 Decision Request/CCR 草案与可执行复现；不得削减 P0 或自行修改契约。

完成后原子提交全部改动，确保 `git status --short` 无输出，然后停止；不得启动 M5、不得合并、不得 push。

最终回复必须列出：`PASS/PARTIAL/BLOCKED`、分支和 HEAD、提交清单、API test/contract/eval 数量、强制无缓存根门禁、严重事实错误数、无 session/零日志证明、禁止目录零改动、两份报告绝对路径、CCR/Decision Request/阻塞状态。
