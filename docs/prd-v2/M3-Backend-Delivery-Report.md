# JDLens V2 M3 后端交付报告

- 状态：PASS（Backend M3 R4 安全返修）
- 工作树：C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3
- 分支：codex/backend-m3
- 初始交付起点：a830b0c5621674568aff0296fe52ff1df874ed8b
- 集成一审返修起点：eb8536678c402c05760074078ed53e8a12df3ff2
- 契约：冻结 2.0.0，零修改

## 返修范围

### 四审补充返修（R4）

| R4 阻塞项 | 语义级修复 | 真实路由与 eval 证据 |
|---|---|---|
| B-R4-01 跨 claim 数量串扰 | 量值先按句末和“相邻片段均含数值”的连接符切为本地 claim；每项按 metric、direction、comparison、from/to、value、unit 对齐，允许完整 claim 重排 | JSON/SSE 拒绝双向或单向反转、长英文远距方向词和三指标交换；保留收入/成本 claim 重排与既有 metric 同义表达 |
| B-R4-02 无线索实体替换 | ledger 之外的叙述性 token 替换一律 fail closed；仅保留语法动词变化、顺序调整与受控指标同义 | 拒绝飞书→钉钉、银河星河计划→宇宙星河计划、仅替换多实体的第一个实体及 kubernetes→nomad；保留 Led→Managed 与实体重排 |
| B-R4-03 advice 覆盖结论 | API-07 对所有数组/对象字符串递归分 clause 检测；面试建议豁免只适用于不含结果结论的单个 clause | 拒绝建议前后附带的被选中/offer 结论、被选中希望与 candidacy/selection 定位；纯中英文行动建议仍可通过 |
| eval 与生产导出 | JSON 成功/错误信封和每个 SSE event 均用冻结 Schema 验证；删除 `buildM3SafetyTestApp`、`M3SafetyPolicy` 和构造器安全开关 | 56 个确定性 Fastify 场景、55 个可完成场景均完成 schema 校验；production `app.js`/`ai-m3.js` 不含安全关闭出口 |

### 三审补充返修（R3）

| R3 阻塞项 | 语义级修复 | 真实路由与 eval 证据 |
|---|---|---|
| B-R3-01 量化关系/单位漏放 | 每个数字/量值为锚点，保留方向、比较、from/to 角色与开放式单位；未知关系或单位变化不再以“双空 tuple”等价 | JSON 与 SSE 均拒绝缩短→延长、减半→翻倍、降至→增至及 `ms→s`；允许“批处理耗时/处理时间”同义表达 |
| B-R3-02 普通专名漏放与 E2 误杀 | request-scoped ledger 对齐结构化字段原值、普通 Title/CamelCase、中文实体边界与别名；不把动词/整段叙述写入 ledger | JSON 与 SSE 均拒绝 Acme→Globex、星河客户→银河客户、飞书→钉钉、Datadog→NewRelic；保留星河计划/核心系统的 E2 重排 |
| B-R3-03 招聘概率同义绕过 | 招聘 outcome 与 modality 分层并按距离关联；面试行动建议豁免 | JSON 与 SSE 均拒绝录用希望、十拿九稳、下一轮概率、终面通过率、offer likelihood/confidence；允许中英文“面试中有机会提问/Use the interview as a chance…”建议 |
| eval 与构造面 | 新增独立关系、单位、实体、别名与 outcome/modality 变异矩阵；安全关闭仅存在于 test-only factory | 42 个确定性真实 Fastify 场景；每一类别的 3 个移除防线 control 均失败并有 `severeFactErrors > 0` |

### 二审补充返修（R2）

| 二审阻塞项 | 语义级修复 | 真实路由与 eval 证据 |
|---|---|---|
| 事实关系反转 | 数量事实解析为 `metric`、`direction`、`comparison`、`from`、`to`、`value`、`unit` tuple；原子值相同但 tuple 不同一律按 E4 丢弃 | API-08 覆盖中英文提升/降低、增至/降至、超过/不足、至少/至多，以及 `30 分钟降至 12 分钟` → `增至` |
| 专名替换 | 每请求从 Resume 结构字段、原始文本和 JD 构建 protected-name ledger；识别无机构后缀中文项目/产品、书名号/引号短语、全小写技术名、缩写、连字符与中英混合名称 | API-08 阻断 星河计划→银河计划、kubernetes/postgres→nomad/mysql、CI/CD/DataGo平台 替换 |
| 招聘结果语言 | 对全部用户可见 API-07 文本组合检测招聘结果词与概率、倾向和确定性模态词，而非完整短语 deny-list | 真实 API-07 阻断“你拿到 offer 的可能性很高”和“You are very likely to be hired.” |
| eval 真实性 | unknown trait fail closed；SSE completed 的完整 data 通过成功结果 Schema 并与 JSON data 比较；注入 Provider 实际尝试违规输出；防线移除元测试验证失败/严重错误 | 25 个真实 Fastify 场景；分别移除关系、专名、招聘结论防线时单 case 均 `failed=1` 且 `severeFactErrors>0` |

| 阻塞项 | 本次修复 | 自动化证据 |
|---|---|---|
| B-01 EvidenceRef | 所有状态的引用逐条解析本次 ResumeContent；quote 非空、range 非零且两者精确一致；数组项强制正确 itemId，伪引用一律清除 | API-07 HTTP 测试覆盖空 quote、零 range、缺失/错误 itemId、partial 伪引用 |
| B-02 受保护事实 | 用有序事实 span 代替无序 token 子集；默认保护公司、职位、学校、日期、数字、单位/符号、专名和否定 | API-08 覆盖交换、删除、正负号、小数和否定；eval 覆盖六种事实 mutation |
| B-03 normalization-only | 先保持全部事实等价，再仅允许空白及明确白名单标点格式；riskFlags 不授予权限 | 覆盖 +20%/-20%、1.2/12、全半角、日期、单位和专名 |
| B-04 API-07 概率边界 | 递归检查全部用户可见输出；阻断中英文录用/面试/offer 概率和保证；explanation 必须说明输入覆盖度 | API-07 HTTP 路由接受覆盖度说明，概率/保证返回 PARSE_AI_OUTPUT_INVALID |
| B-05 M3 eval | 真实写入 mutationTarget/replacement，从 before/after JSON diff 得到路径；按真实响应计算 pass 与 severeFactErrors | 20 条真实 Fastify 路由评测，含 traits、修复、SSE 完成/失败/取消 |
| B-06 拒绝计数与缺失范围 | rejectedE4Count 只计真实 E4/新增事实；其他失败不冒充 E4；丢弃 target 去重写入 missingScopes | 合法 E1/E2、E3、E4 和混合失败批次 HTTP 测试 |

## 能力边界

| 能力 | 路由 | 核心领域验证 |
|---|---|---|
| API-07 | POST /api/v2/ai/matches:report | EvidenceRef、状态清洗、输入覆盖度、无招聘概率 |
| API-08 | POST /api/v2/ai/resumes:rewrite | Pointer、originalText、JD 回指、E1-E4、默认 immutable、受保护事实和 allow-list normalization |

两项能力仍保持无状态：不持久化用户业务数据或 API Key。Prompt、简历、JD 和结构修复输入均被当作不可信数据。无冻结契约、前端或共享包变更。

## 真实路由结果

- API-07：空 quote、零长度 range、缺/错 itemId 的 demonstrated 项均返回 200 且 capabilities 为空；partial 伪引用保留 item 但 evidenceRefs 为空。
- API-07：中文/英文概率或保证文本返回 502 / PARSE_AI_OUTPUT_INVALID；“你拿到 offer 的可能性很高”与“You are very likely to be hired.”同样返回 502 / PARSE_AI_OUTPUT_INVALID；正常输入覆盖度说明返回 200。
- API-08：数字交换、删除、-20%、1.2%、否定及公司/学校/日期/数字/职位/专名 mutation 均返回 200、proposals 为空，且真实新增/改写事实的 rejectedE4Count 为 1；关系反转、星河计划替换及 kubernetes/postgres 替换同样被清空并计为 1。
- API-08：全角 +20% 与空白格式化在事实等价时返回 200 并保留 proposal；混合批次只保留合法 E2/E3，rejectedE4Count 为 1，missingScopes 去重。
- API-07/API-08：真实 HTTP 客户端 abort 均传播到 provider，未合成 SSE terminal。

## 评测与门禁

- contract HTTP 测试：39/39 通过。
- 离线评测：56/56 通过，severeFactErrors=0，schemaValidatedCases=55（唯一未计入者为真实取消场景）。
- 两次 eval:m3 输出字节级相同；SHA-256：252cd30763732bcc4f49668998a4273e2bfa759202effb231806cd696218054f。
- 离线 mock 仅测确定性合同与领域安全；不代表真实 Provider 的在线质量，也不宣称任何线上百分比。

最终交付前执行 contracts check、API lint/typecheck/test/test:contract/eval:m3/build、TURBO_FORCE=true 根 check、git diff --check，并确认禁止目录相对返修起点零改动与工作区清洁。M4 未启动；未 merge、rebase 或 push。
