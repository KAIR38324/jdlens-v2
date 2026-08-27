# JDLens V2 M3 后端事实安全报告

- 状态：PASS（后端 API-07/API-08）
- 契约：`2.0.0` frozen，未修改
- 范围：单请求内存中的 MatchReport 与 ResumeRewrite；无业务持久化、session、队列或正文历史。

## 威胁模型与防线

| 威胁 | 防线 | 结果 |
|---|---|---|
| 无证据的“已具备”或履历 `met` | EvidenceRef 的 entityId、itemId、fieldPath、quote、Unicode range 回指本次 ResumeContent | 阻断 completed，结构修复后重验 |
| 伪造公司、职位、学校、日期、数字、专名 | protected-token 比较；normalization 必须等价且带风险标志 | 不合格 proposal 丢弃并计入 rejected E4 |
| 错 target / originalText | RFC 6901 Pointer 解析、真实字段解析、源字符串全等 | 单项丢弃 |
| JD 外推 | jdRequirement 必须回指本次 JD rawText 或明确字段 | 单项丢弃 |
| E1/E2 无证据、E3 携带陈述、E4 混入 | E1/E2 至少一条有效证据；E3 `suggestedText=null` 且有 question；其它等级视为 E4 | 不进入 proposals / partial |
| 用户文本 Prompt injection | Resume/JD/修复原输出放入不可信 JSON user envelope；无工具能力 | 不影响 system、Provider、日志或 Schema |
| SSE 竞态 | 事件 Schema、sequence、唯一终态、AbortSignal、deadline | completed/failed 唯一；客户端 abort 无伪终态 |

## 三层验证

1. **Schema**：入口、成功信封、completed 与每个 SSE event 使用冻结 AJV 2020-12 Schema。
2. **领域**：API-07 的证据状态；API-08 的 target/original/JD/E1–E4/immutable/protected facts/normalization。
3. **运行时与 SSE**：输出后再验证，修复最多一次、修复输入有界且不可信；partial 仅在领域检查通过后写出，deadline 发送一个 `failed/TIMEOUT`，断连中止上游。

## 阴性证据

`m3.contract.test.ts` 覆盖无效 quote/range、无证据 demonstrated、受保护数字变更、E4、immutable path、originalText 不一致、normalization 静默改变、未知 Prompt、缺 Key 和 timeout。`m3-eval.ts` 额外执行 E1/E2/E3/E4、公司/学校/日期/数字/职位/专名 mutation、英文/中文/混合、事实不足、结构失败、Prompt injection 与 SSE completed；每个 mutation 记录 target、replacement 与 expected/actual changed paths。

确定性离线评测为 15/15，通过且严重事实错误为 0；哈希 `5128a4ae0755e06c6900672713e1101146958b6e075a318b03ee255861503fc4`。它不评估真实 Provider 的在线质量。

## 剩余风险

语义等价与专名识别不可能仅靠静态 token 完全判定，因此系统宁可丢弃不可信项或要求 E3 问题，也不将其包装成事实。前端的用户审核、采纳和版本派生仍是其独立责任。无待批 CCR 或 Decision Request。
