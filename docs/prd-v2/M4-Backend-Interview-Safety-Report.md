# M4 后端面试安全报告

- 状态：候选交付，等待集成复审
- 范围：API-09 至 API-12 的单请求执行；无业务数据库、会话、正文历史或 Key 留存。

| 威胁 | 生产防线 | 真实路由证据 |
|---|---|---|
| 伪造来源 | API-09 固定 JD `/rawText`；API-11/12 固定 interviewTurn `/answer`；API-10 完整 Resume 指针；entityId、itemId、quote、Unicode range 均回指本次输入 | 四项 API 的 forged entityId、path、quote、range 都返回 `502 PARSE_AI_OUTPUT_INVALID` |
| 无证据评分 | API-12 每一非空 score 要求至少一个可验证 interview-turn EvidenceRef；空证据只能 score=null/insufficient | 非空评分无证据 fail-closed |
| 串话与持久 session | API-11 的完整上下文由请求提供；没有 session cache、sessionId 查找、队列或历史存储 | 并发隔离由 request-scoped provider call 和无状态服务构造保证；离线取消测试不产生 terminal 伪事件 |
| Prompt injection | 输入、修复原输出均为有界不可信 JSON；系统规则独立于输入 | 注入载荷会到达 mock Provider，但不会改变通过的冻结输出或日志结构 |
| AI 代答 | API-11 Prompt 禁止代答，领域层拒绝明确的 answer-writing 表达 | “You can answer …” 返回 `PARSE_AI_OUTPUT_INVALID` |
| 招聘概率/保证 | 用户可见结果递归扫描中英文 offer/hiring/guarantee/录用等结果语言 | 自我介绍的保证性结果被拒绝 |
| 超时与取消 | 每请求 AbortController 与 deadline；SSE 断连中止 Provider，不伪造终态 | `eval:m4` 覆盖 API-12 timeout 与 API-11 HTTP abort |
| 上下文丢失 | API-11 截断只影响发送给 Provider 的请求副本，保留当前问题/答案并回传 `CONTEXT_TRUNCATED` | 20,000 字符 sessionSummary case 通过并披露 warning |

结构修复最多一次，修复输入限长且包含结构化错误摘要；成功结果会重新经过 Schema、EvidenceRef、事实/评分、引用和招聘结论验证。离线评测不代表真实 Provider 的线上质量。

R1 复现并关闭首审登记 M4-A01～A04：虚构履历、跨题评分、历史回答冒充本轮反馈、明确代答、招聘机会结论和并发 Prompt 读取错误均有真实 Fastify 回归。

R2 关闭 M4-A03-E1 的空引用绕过：本轮反馈事实检查无条件以 `currentAnswer` 为源，`recentTurns` 仅是历史上下文。历史数字事实配合空 `evidenceRefs` 在 JSON 和 SSE 路由均 fail-closed；不含具体事实的通用反馈仍允许空引用。
