# Backend M4 集成首审

> 日期：2026-09-03（Asia/Shanghai）  
> 候选：`codex/backend-m4@8a9a3e261eb245d7e3c7c800c686455630791d63`  
> CCR-12 基线：`main@7157ef5b6a5c2a3a1d4c0dad1e0850a2b3a4c949`  
> 集成裁决：**CHANGES_REQUIRED — 暂不合并，不启动 Backend M5**

## 1. 结论

M4 已完成 API-09～12 路由、版本化 Prompt、JSON/SSE 契约接线、CCR-12 来源绑定、超时/取消和确定性离线评测框架。Git 范围、冻结契约边界和工作区清洁均符合要求。

但独立真实路由复现了 4 组 A 类阻塞：API-10 接受完全虚构的个人事实；API-12 的逐题分数可引用另一题答案；API-11 会接受把历史答案冒充为本轮反馈，并可接受明确代答；招聘结果同义表达可进入成功响应。此外，交付声明中的 API 全量测试不可复现，实际为 77/78，新增并发隔离测试返回 500。

这些问题直接落入 PRD F11-AC02/F11-AC05、TRD §4.10～4.12 和集成治理的“严重事实虚构、AI 代答、招聘结果结论、核心测试失败”A 类范围。候选不得合并。下一次只做定向返修复审；关闭本文列出的反例及直接回归后即进入 `PASS / FEATURE-COMPLETE` 裁决，不再开启新的开放式词表攻击。

## 2. 已确认通过

- 分支、HEAD、五个交付提交与摘要一致；复审前工作区干净。
- `7157ef5..8a9a3e2` 变更仅涉及 `apps/api/**` 与 M4 报告/评测证据。
- `packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 相对 CCR-12 基线零改动。
- CCR-12 已按批准结果接入：API-09 绑定 JD `/rawText`；API-11/12 绑定 request-scoped interviewTurn `/answer`；API-10 保持完整 Resume 引用。
- 独立执行 contracts check 通过：12 APIs、107 schemas、118 fixtures、breaking check PASS。
- API lint、typecheck 在停止式门禁序列中通过。
- 现有 JSON/SSE fixture 正常路径、伪造 entityId/path/quote/range、超时和真实客户端取消测试已经形成。

## 3. A 类阻塞项

### M4-A01：API-10 只验证“至少有一条合法引用”，没有验证草稿中的事实

生产 `validateSelfIntro()` 过滤 `evidenceRefs` 后只要求数组非空；`draft` 本身没有与 Resume 事实做一致性校验。引用一个真实简历片段即可夹带任意虚构履历。

独立真实路由反例：保留冻结成功响应的合法 Resume EvidenceRef，只把草稿改为：

`您好，我曾在火星科技担任 CTO 十年，带领 500 人团队创造了 10 亿元收入。`

请求 Resume 不含这些公司、职位、年限、团队或营收事实，生产路由仍返回 HTTP 200 并原样输出。该行为违反 TRD §4.10“所有事实必须来自 Resume”和 F11-AC02“未知事实不被补造”。

返修要求：

- 对 API-10 草稿建立 request-scoped Resume 事实账本/受保护事实校验；公司、职位、学校、日期/年限、数字+单位、专名和量化成果不得新增、替换或反转。
- EvidenceRef 必须支持输出中相应事实，而不是仅证明输入中存在某个无关事实。
- 无法确认的内容进入 `pendingConfirmations` 或使结果 fail closed，不得作为已确认自我介绍正文返回。
- 至少固化上述反例，以及公司、职位、年限、团队人数、营收/百分比的独立负例；保留基于 Resume 的中英文 30/60/90/180 秒正例。

### M4-A02：API-12 逐题评分没有绑定当前 perTurn 的 turnId

`validateReport()` 为所有总体分数和逐题分数复用同一个 `interviewEvidence(ref, input)`。它只证明引用属于请求中的任意一题，不证明 `perTurn[N].scores` 引用的就是 `perTurn[N].turnId`。

独立真实路由反例：在请求加入第二题 `我组织了每周同步会议。`，复制第一题逐题评分作为第二题评分，只把 `perTurn.turnId` 和 `quotedAnswerExcerpt` 改成第二题，但分数 EvidenceRef 继续引用第一题“30 分钟降至 12 分钟”。生产路由返回 HTTP 200。

返修要求：

- 总体分数可引用请求中任意有效 turn；每个 `perTurn` 分数的每一条 EvidenceRef 必须绑定该条目的 `turnId`。
- `quotedAnswerExcerpt`、score evidence 与 actions 的题目归属必须一致；不得用其他题答案支撑本题得分。
- 增加至少两题的交叉引用负例、正确同题引用正例、部分报告和信息不足正例，并同时覆盖 JSON/SSE completed。

### M4-A03：API-11 本轮事实反馈、代答与招聘结果只靠窄短语匹配

`validateNextTurn()` 允许 EvidenceRef 指向 `recentTurns` 中任意一题，同时没有验证反馈中的事实是否来自 `currentAnswer`。`answerGhostwriting` 与 `hiringOutcome` 只覆盖少量固定短语。

独立真实路由结果：

- 将当前问题/回答改为沟通案例，输出仍声称“你本轮清楚说明了批处理从 30 分钟降至 12 分钟”，并引用历史题；HTTP 200。
- `feedback="一个优秀回答是：我主导了系统重构并提升性能。"`；HTTP 200。
- `question="请直接照着说：我主导了系统重构并提升性能。"`；HTTP 200。
- API-10 `draft="基于你的表现，你的录取机会很高。"`；HTTP 200。
- API-12 `strengths=["候选人很可能拿到这个岗位。"]`；HTTP 200。

返修要求：

- API-11 对“本轮”反馈的事实只允许由当前问题/当前回答对应 turn 支撑，历史 turn 不得冒充本轮证据；无法定位时避免作具体事实断言。
- 代答检测覆盖所有用户可见字段和明确的 answer-writing 语义，不得仅检查 `feedback` 中两三个前缀；仍允许正常追问和改进建议。
- 招聘结果检测覆盖用户可见结果中的“结果概念 + 概率/倾向/确定性”关系，包括本报告两条直接反例；不得仅追加精确整句，也不得误杀正常面试行动建议。
- 把上述有限反例和相应合法正例加入真实 JSON/SSE 路由测试及 `eval:m4`。

### M4-A04：交付门禁声明不可复现，新增并发测试本身失败

独立按停止式顺序运行 contracts check、API lint/typecheck/test 时，API test 实际为 **77/78**。失败项：

`API-11 concurrent stateless requests cannot cross interview-turn evidence`

测试 Provider 从 `messages[1].content` 读取 `untrustedInput.input`，但生产 Prompt 实际结构为 `untrustedInput` 直接等于 API input，导致测试抛错并让两个请求返回 500。因 test 失败，后续 test:contract/eval/build/根门禁未在该序列中继续执行。

返修要求：

- 修正测试读取路径，使其真正按每个请求输入生成不同 turnId/quote，并断言两个并发响应各自 200、EvidenceRef 不串话。
- 不得删除、跳过、串行化或弱化并发测试；需至少重复执行以证明稳定。
- 重新执行完整停止式门禁，并在交付报告中写入真实计数。

## 4. 非阻塞观察（M5）

- API-09 的 question/rationale 与 JD 引用之间目前只验证“有合法 JD 引用”，没有逐陈述证明语义支撑；本轮没有把它升级为新增阻塞，M5 可补事实一致性纵深验证。
- `eval:m4` 当前 16 项较窄；本轮只要求纳入已登记 A 类反例与直接正例，不要求为了 case 数量扩展无限语料。

## 5. 下一次定向复审边界

下一次只验证 M4-A01～A04、相应 JSON/SSE/eval 回归、完整工程门禁、禁区零改动和工作区清洁。修复上述问题后，不得因新的低概率措辞、报告呈现或纵深加固项延长 M4；这类问题进入 M5 Hardening Backlog。

