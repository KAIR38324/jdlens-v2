# JDLens V2 M3 后端交付报告

- 状态：PASS（Backend M3 集成一审返修）
- 工作树：C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3
- 分支：codex/backend-m3
- 初始交付起点：a830b0c5621674568aff0296fe52ff1df874ed8b
- 集成一审返修起点：eb8536678c402c05760074078ed53e8a12df3ff2
- 契约：冻结 2.0.0，零修改

## 返修范围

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
- API-07：中文/英文概率或保证文本返回 502 / PARSE_AI_OUTPUT_INVALID；正常输入覆盖度说明返回 200。
- API-08：数字交换、删除、-20%、1.2%、否定及公司/学校/日期/数字/职位/专名 mutation 均返回 200、proposals 为空，且真实新增/改写事实的 rejectedE4Count 为 1。
- API-08：全角 +20% 与空白格式化在事实等价时返回 200 并保留 proposal；混合批次只保留合法 E2/E3，rejectedE4Count 为 1，missingScopes 去重。
- API-07/API-08：真实 HTTP 客户端 abort 均传播到 provider，未合成 SSE terminal。

## 评测与门禁

- contract HTTP 测试：33/33 通过。
- API 全量测试：64/64 通过。
- 离线评测：20/20 通过，severeFactErrors=0。
- 两次 eval:m3 输出字节级相同；SHA-256：3474320ffe66adb65a8ee7ce8b338f7a1aa4e0e6f730b36d6c8a1100ecac587f。
- 离线 mock 仅测确定性合同与领域安全；不代表真实 Provider 的在线质量，也不宣称任何线上百分比。

最终交付前执行 contracts check、API lint/typecheck/test/test:contract/eval:m3/build、TURBO_FORCE=true 根 check、git diff --check，并确认禁止目录相对返修起点零改动与工作区清洁。M4 未启动；未 merge、rebase 或 push。
