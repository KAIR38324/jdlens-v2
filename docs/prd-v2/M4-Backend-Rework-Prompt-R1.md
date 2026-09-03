# Backend M4 定向返修提示词（交付 GPT 5.6 Terra）

继续在原工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m4`、原分支 `codex/backend-m4`、当前 HEAD `8a9a3e261eb245d7e3c7c800c686455630791d63` 工作。

这是 Backend M4 首审后的唯一一次定向返修。开始前完整阅读工作树 `AGENTS.md`、PRD、Backend TRD、当前 M4 两份交付报告，以及主仓 `C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M4-Backend-Integration-Review.md`。只关闭 M4-A01～A04；不得启动 M5、修改冻结契约/fixtures、前端或共享包。

## M4-A01：API-10 草稿事实必须由 Resume 支撑

- 不能用“一条合法 EvidenceRef 存在”代替草稿事实校验。
- 建立 request-scoped Resume 事实账本或等价保护，至少覆盖公司、职位、学校、日期/年限、数字+单位、专名和量化成果的新增、替换、删除/反转。
- EvidenceRef 要能支撑输出中的相应事实；不确定内容进入 `pendingConfirmations` 或 fail closed。
- 必须拒绝：`曾在火星科技担任 CTO 十年，带领 500 人团队创造 10 亿元收入`，而请求 Resume 不含这些事实。
- 保留真实 Resume 事实的中英文、30/60/90/180 秒正常生成。

## M4-A02：API-12 逐题证据绑定本题

- overall score 可引用请求内任意有效 turn。
- `perTurn[i].scores[*].evidenceRefs[*].entityId` 必须等于 `perTurn[i].turnId`，quote/range 必须来自该题 answer。
- 用至少两题的真实请求证明：第二题引用第一题评分会返回 `502 PARSE_AI_OUTPUT_INVALID`；正确同题引用、partial 和 insufficient 仍通过。
- JSON 与 SSE completed 都要走冻结 Schema 和同一领域校验。

## M4-A03：本轮反馈、禁止代答、禁止招聘结果

- API-11 的“本轮”具体事实反馈只能由 currentQuestion/currentAnswer 对应 turn 支撑；历史答案不能冒充本轮证据。
- 在所有用户可见字段上阻断明确的 answer-writing/照读/完整示范答案语义，同时允许追问、结构建议和局部改进建议。
- 在所有用户可见字段上以“招聘结果概念 + 概率/倾向/确定性”的关系阻断录用/offer/岗位获得结论，不能只追加精确短语；保留纯行动建议正例。
- 固定拒绝本审报告中的五个真实 HTTP 200 反例，并增加对应中英文合法正例。不要扩展为无限词表竞赛。

## M4-A04：恢复可信门禁

- 修正 API-11 并发隔离测试对 Prompt 的读取路径：当前 `untrustedInput.input` 与生产消息结构不一致。
- 测试必须真实并发执行两个不同 turnId/answer 请求，分别返回 200，且响应 entityId/quote 只属于各自请求。
- 不得删除、skip、串行化、sleep 重试或弱化断言；至少连续重复执行该测试。

## Eval 与直接回归

- 把 M4-A01～A03 的已登记反例和必要正例加入真实 Fastify JSON/SSE 场景。
- `pass` 必须取决于真实 HTTP 状态、响应内容和冻结 Schema；`severeFactErrors` 不能硬编码。
- 连续两次 `eval:m4` 产物字节一致；不得只增加场景标签而不改变真实载荷。

## 不可违反的边界

- 不修改 `packages/contracts/**`（包括 fixtures/baseline）、`apps/web/**`、共享包或锁文件。
- 不读取、参考或复制旧仓 `C:\Users\KAIR\Desktop\JDLENS` 的代码。
- 不启动 Backend M5，不 push，不合并 main，不改其他工作树，不使用 destructive git 命令。
- 保留 CCR-12、request-scoped 无状态、一次结构修复、SSE 单终态、取消/超时和既有 M2/M3 防线。

## 完成门槛

按停止式顺序执行并记录真实结果：

1. `pnpm --filter @jdlens/contracts run check`
2. API lint、typecheck、test、test:contract、`eval:m4`、build
3. 连续两次 `eval:m4` SHA-256 一致
4. `TURBO_FORCE=true pnpm run check`
5. `git diff --check`
6. 证明 `packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 相对 `8a9a3e2` 零改动
7. `git status --short` 无输出

原子提交，更新 M4 交付报告和面试安全报告。最后只返回：新 HEAD、提交列表、M4-A01～A04 对照、已登记真实反例/正例的 JSON/SSE 结果、测试/eval/确定性结果、禁区零改动和工作区清洁证明。到此停止，不启动 M5。

