# JDLens V2 M3 后端事实安全报告

- 状态：PASS（API-07/API-08 R4 安全返修）
- 契约：2.0.0 frozen，未修改
- 范围：单请求内存中的 MatchReport 与 ResumeRewrite；无业务持久化、session、队列或正文历史。

## 威胁模型与防线

| 威胁 | 防线 | 结果 |
|---|---|---|
| 无效或伪造 EvidenceRef | entityId、fieldPath、非空 quote、非零 Unicode range 精确回指本次 ResumeContent；对象数组项强制正确 itemId | 所有 status 的伪引用清除；demonstrated/met 无有效引用则 item 丢弃 |
| 伪造或互换公司、职位、学校、日期、数字、单位、符号、专名、否定 | NFKC/零宽处理后比较原子事实与量化关系 tuple（指标、方向、比较关系、from/to、值、单位） | 不合格 proposal 丢弃；关系谓词反转同样计为 E4 |
| 无后缀项目/产品名、技术栈或混合名称替换 | request-scoped protected-name ledger 从 Resume 结构字段、原始文本及 JD 生成；候选必须保留来源中的 ledger 名称，且不得引入 ledger 外命名 | 覆盖星河计划、书名号/引号命名短语、kubernetes/postgres、缩写、连字符和中英混合名称 |
| 以 normalization 或 riskFlags 改写事实 | 先完整事实等价，再仅允许空白与明确白名单标点格式；riskFlags 不是授权 | 阻断正负号、百分比、币种、小数、日期、单位、专名及全半角绕过 |
| 录用、面试、offer 概率或保证 | 对 API-07 全部用户可见 JSON 文本递归组合招聘结果词与概率/倾向/确定性词；覆盖可能性、大概率、把握、胜算、机会、likely、odds、chance、prospect | noHiringProbability=true 与正文冲突时同样拒绝 |
| wrong target、originalText、immutable、JD 外推 | RFC 6901 Pointer、真实源字符串全等、默认 immutable、JD 回指 | 单项丢弃；可识别 target 去重写入 missingScopes |
| E1/E2 无证据、E3 携带陈述、E4 混入 | E1/E2 至少一条有效证据；E3 suggestedText=null 且有 question；E4 不进入 proposals | 只有真实 E4/新增事实增加 rejectedE4Count |
| Prompt injection 与 SSE 竞态 | 输入/修复原输出作为不可信 JSON；事件 Schema、sequence、唯一终态、AbortSignal、deadline | completed/failed 唯一；真实客户端 abort 无伪终态并中止上游 |

R4 将三项防线收紧为本地关系检测：量化锚点只在本地 claim 内绑定 metric、方向、比较、from/to、值和单位，允许完整 claim 重排但不允许跨 claim 借用方向；专名账本之外的叙述 token 替换也 fail closed，只有语法动词、顺序和受控同义可变化；招聘 advice 豁免仅限不含结果结论的单一 clause，且对数组和嵌套对象递归执行。无法可靠分类的非格式量化变化或未登录实体变化均 fail closed；正常 E2 重排与纯面试行动建议保留。

## 三层验证

1. Schema：入口、成功信封、completed 与每个 SSE event 使用冻结 AJV 2020-12 Schema。
2. 领域：API-07 的全部 EvidenceRef status 与招聘结果组合边界；API-08 的 target、original、JD、E1-E4、immutable、量化事实关系、protected-name ledger、normalization 和计数。
3. 运行时与 SSE：输出后重验，结构修复最多一次、修复输入有界且不可信；partial 只在领域检查通过后写出，deadline 发送一个 failed/TIMEOUT，断连中止上游。

## 阴性证据与离线评测

contract HTTP 测试覆盖空 quote、零长度 range、缺失/错误 itemId、partial 伪引用、数字交换、删除、正负号、小数、否定、量化关系反转、无后缀中文项目、全小写技术栈、缩写/连字符/中英混合命名、概率/倾向/保证、默认 immutable、混合 E1/E2/E3/E4 以及 API-07/API-08 真实 HTTP abort。

M3 eval 真实写入 mutationTarget/replacement，并从 before/after JSON diff 计算 actualChangedPaths。它从真实路由响应计算 pass 与 severeFactErrors，覆盖 E1/E2/E3/E4、公司/学校/日期/数字/职位/专名 mutation、未知单位与关系、结构化实体别名、无线索飞书/钉钉与银河星河计划替换、多指标本地 claim 反转/重排、招聘轮次、被选中、selection/candidacy 结论、合法 E2/行动建议、英文/中文/混合、short、duplicate、factsInsufficient、结构修复、Prompt injection 与 SSE completed/failed/cancelled。成功 JSON、错误 JSON 与每个 SSE event 都按冻结 Schema 验证；unknown trait 直接失败。生产构造面没有安全策略注入或测试应用工厂。

确定性离线评测为 56/56，通过且严重事实错误为 0；其中 55 个可完成场景完成 Schema 校验（取消场景没有终态 payload）。连续两次字节级相同，SHA-256 为 252cd30763732bcc4f49668998a4273e2bfa759202effb231806cd696218054f。它不评估真实 Provider 的在线质量。

## 剩余风险

静态事实 span 不能证明任意自然语言的深层语义等价，因此系统在疑义下选择丢弃候选或要求 E3 问题，而不把推断包装成事实。前端审核、采纳和版本派生仍属于前端独立责任。无待批 CCR 或 Decision Request。
