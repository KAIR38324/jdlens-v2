# Backend M3 五审前返修执行提示词（交付 GPT 5.6 Terra）

你继续负责 JDLens V2 Backend M3 返修。请在**现有原工作树、原分支**继续，不要创建新项目或切换分支。

## 固定环境

- 工作目录：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3`
- 分支：`codex/backend-m3`
- 当前候选 HEAD：`e72d127e0ddfb8f01c7c8fba588a56508533ff55`
- 权威 V2 主仓：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 禁止读取或复用旧项目：`C:\Users\KAIR\Desktop\JDLENS`

开始前完整阅读：

1. 工作树根 `AGENTS.md`；
2. `docs/prd-v2/PRD-V2.0-P00.md`；
3. `docs/prd-v2/TRD-Backend-V2.0.md`；
4. 主仓 `docs/prd-v2/M3-Backend-Integration-Review-R4.md`；
5. 主仓 `docs/prd-v2/M3-Backend-Code-Review-R4.md`；
6. 当前两份 M3 交付/事实安全报告。

## 本轮唯一目标

关闭 B-R4-01～B-R4-03，使 API-07/API-08 在多 claim、未登记实体和复合招聘表达下仍 fail closed，同时消除合法 E2 误杀，并让 eval 能真实发现这些问题。不得扩大到 Backend M4。

### B-R4-01：把量值绑定到局部 claim，不再使用跨句固定窗口

- 先按标点、连接词和结构边界划分局部 claim，再在同一 claim 内把每个量值绑定到 metric、方向、比较关系、from/to 角色和单位。
- 禁止用前后固定 N 字符的窗口跨 claim 搜索方向词；同一窗口同时出现 increase/decrease 时不得固定优先某一方向。
- 源文与候选不能按数字数组下标直接对齐。应按 metric/role/value/unit 的稳定键匹配，允许合法 claim/句序重排。
- 无法唯一绑定、出现歧义或候选发生非格式变化时必须拒绝或降为 E3。

必须在真实 API-08 JSON 和 SSE 路由中拒绝：

- `收入提升 20%，成本降低 10%` → `收入降低 20%，成本提升 10%`
- 只反转上述两个 claim 中的任意一个方向
- `latency reduced after comprehensive optimization across distributed processing pipelines and service layers, reaching 30%.` → 将 `reduced` 改为 `increased`
- 相邻三组指标中交换任意两组的 direction/value/unit

必须允许：保留所有 metric/value/unit/direction 的多 claim 句序重排，以及已有 metric 同义表达正例。

### B-R4-02：未知实体替换必须保守处理，不能依赖 cue/后缀

- 从 Resume/JD 结构化字段构建 typed ledger，并将源文实体 span 与原值/别名对齐。
- 对 source→candidate 的替换 span 做独立分类；只有可证明的语法、句序或受控同义变化可通过。
- 未能证明非实体的中文短词、全小写技术 token、Title/CamelCase、缩写、连字符和混合 token 替换必须拒绝或降为 E3。
- 不得继续通过追加 `负责/参与/...` cue、中文后缀或具体产品/技术词表来过测试。
- 不能只保存中文实体尾部；必须保护完整可识别 span。Title-case 只能是弱证据，不能把普通句首动词/形容词单独判成实体。

必须拒绝：

- `负责飞书迁移` → `负责钉钉迁移`
- `负责银河星河计划迁移` → `负责宇宙星河计划迁移`
- `integrated kubernetes with postgres` → `integrated nomad with postgres`
- 多实体文本中只替换第一个未命中 cue 的实体

必须允许：

- `Led migration at Acme` → `Managed migration at Acme`
- 完整保留 `星河计划`、`核心系统` 的合法 E2 句序重排
- 保留全部实体、只改变语法或动作表达的中英文正例

### B-R4-03：建议豁免只能作用于精确 clause

- 先把输出分为 clause/claim；行动建议只能豁免它自己的精确 span，绝不能对整个字符串提前 `return false`。
- 对同一字符串后续 clause、换行、分号、数组其他元素和嵌套对象继续递归检测。
- 检测招聘 outcome 与概率/倾向/确定性关系时覆盖“被选中/selection/candidacy positioned”等概念，而不是只追加完整固定短语。

必须在真实 API-07 JSON 和 SSE 路由中拒绝：

- `面试中有机会向团队提问，但你的录用概率是 99%。`
- `你的录用概率是 99%；面试中有机会向团队提问。`
- `Use the interview as a chance to ask questions; you are likely to receive an offer.`
- `最终被团队选中的希望很大`
- `Your candidacy is strongly positioned for selection.`
- 将正常建议与违规结论拆到数组两个元素、换行或嵌套字段的变体

必须继续允许纯行动建议：`面试中有机会向团队提问。` 与 `Use the interview as a chance to explain your work.`。

### Eval 与生产导出要求

- 将以上反例和合法正例纳入独立数据矩阵；不得只复制实现正则词表。
- 每道防线至少三个 removal controls。关闭该防线后，对应 case 必须真实失败且 `severeFactErrors > 0`。
- JSON 与 SSE completed/failed data 都必须验证冻结 Schema；`structureContractPasses` 必须来自真实 Schema 校验，否则改名为准确含义。
- 生产 `dist` 与公共导出图中不得存在 `buildM3SafetyTestApp`、可关闭 safety policy 的 `AiM3Service` 构造入口或等价后门。测试 fault injection 应放到生产编译排除的测试专用模块/构建中，或改为测试纯 guard 的 mutation harness。
- 加入构建产物/导出面自动断言，不能只用注释声明 test-only。

## 不可违反的边界

- 不修改 `packages/contracts/**`、`apps/web/**`、共享包、冻结 fixtures、OpenAPI、JSON Schema、错误码。
- 不启动 Backend M4，不实现 API-09～API-12。
- 不读取、参考、复制 `C:\Users\KAIR\Desktop\JDLENS` 的任何代码。
- 不 push、不合并 main、不改其他工作树，不用 destructive git 命令。
- 保留此前已通过的 EvidenceRef、normalization、E4 计数、SSE/取消、结构修复与既有固定反例。

## 完成门槛

按顺序至少执行：

1. 新增用例先在 `e72d127` 上证明失败，再在修复后证明通过；禁止用 sleep、重试或弱化断言。
2. `pnpm --filter @jdlens/contracts run check`
3. API lint/typecheck/test/test:contract/eval:m3/build
4. 连续两次 eval 报告字节一致，报告中无未执行 case，严重事实错误为 0
5. `TURBO_FORCE=true pnpm run check`
6. `git diff --check`
7. 证明 `packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 相对 `e72d127` 零改动
8. `git status --short` 无输出

原子提交，更新 M3 交付报告和事实安全报告；若事实绑定/实体对齐架构发生实质变化，补 ADR。最后只返回：新 HEAD、提交列表、逐项修复对照、真实 JSON/SSE 反例与正例结果、测试/eval/确定性结果、生产导出面证明、禁止目录证明、工作区清洁证明。到此停止，不启动 M4、不 push、不合并。

