# Backend M3 集成四审

> 日期：2026-09-01  
> 候选：`codex/backend-m3@e72d127e0ddfb8f01c7c8fba588a56508533ff55`  
> 返修起点：`13f6ae90205b844154d6e27d2c61cff50942a976`  
> 集成裁决：**CHANGES_REQUIRED**

## 1. 结论

本轮确实关闭了 R3 报告中列出的固定反例：开放单位、若干方向词、结构化 `Acme`、`Datadog`、飞书/钉钉和既有招聘概率样例均进入真实 JSON/SSE 路由测试；生产 `buildApp()` 也不再通过 `AppOptions` 接受安全关闭参数。

但事实安全实现仍是固定字符窗口、启发式实体识别和整句正则豁免。独立构造的真实路由反例证明三道 P0 安全边界仍可漏放严重事实变化，而且现有 42/42 eval 全部漏报。因此 Backend M3 继续 `CHANGES_REQUIRED`，不得合并，不得启动 Backend M4。

## 2. 独立验证结果

- 分支、HEAD、单提交范围和交付摘要一致；候选工作区干净。
- 变更只涉及 `apps/api/**` 与两份 M3 报告；冻结契约、前端、共享包及 `pnpm-lock.yaml` 相对返修起点零改动。
- 冻结契约检查通过：12 APIs、107 schemas、118 fixtures，breaking check 通过。
- API lint、typecheck、build 通过；API test 70/70、test:contract 38/38 通过。
- `eval:m3` 两次均为 42/42，报告 SHA-256 均为 `1F221AFCBDB76641554BB47B7EF9195CA527C42631B3B864BBD5158E9457FBF7`。
- `TURBO_FORCE=true pnpm run check` 通过；lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`。
- `git diff --check` 通过；全部门禁后 `git status --short` 无输出。
- 独立深度审查：3 critical、3 warning、1 info，详见 `M3-Backend-Code-Review-R4.md`。

上述绿色门禁只证明当前测试集自洽，不推翻以下真实路由复现。

## 3. 阻塞项

### B-R4-01：量化事实仍可因窗口/顺序模型漏放

`quantitativeFacts()` 为每个数字拼接前后 48 字符，并在窗口同时包含增减词时优先返回 `increase`；`quantitativeFactsEquivalent()` 又按数字数组下标逐项比较。这既会跨 claim 污染，也无法表达数字、指标与关系的稳定绑定。

独立真实 API-08 复现：

- `收入提升 20%，成本降低 10%` → `收入降低 20%，成本提升 10%`：JSON 与 SSE 均保留 proposal；
- `latency reduced after comprehensive optimization across distributed processing pipelines and service layers, reaching 30%.` → 将 `reduced` 改为 `increased`：JSON 与 SSE 均保留 proposal；
- 合法的 `Latency reduced 30%. Throughput increased 20%.` 句序重排反而被丢弃。

返修必须先划分局部 claim，再把量值绑定到同一 claim 内的 metric、方向、比较关系、from/to 与单位；不能跨 claim 使用固定字符窗口，也不能按数字出现顺序直接对齐。无法唯一绑定时必须 fail closed 或降为 E3。

### B-R4-02：实体账本仍漏掉未命中 cue/后缀的实体

`namesIn()` 只保留中文后缀实体的最后两个 stem 字、少量 cue 后的两个汉字或一个英文 token，并把所有 Title-case 单词视为实体。结果同时存在漏放与误杀。

独立真实 API-08 复现：

- `负责飞书迁移` → `负责钉钉迁移`：JSON 与 SSE 均保留 proposal；
- `负责银河星河计划迁移` → `负责宇宙星河计划迁移`：JSON 与 SSE 均保留 proposal；
- `integrated kubernetes with postgres` → `integrated nomad with postgres`：proposal 被保留；
- 合法 `Led migration at Acme` → `Managed migration at Acme` 被误拒，因为句首普通动词被当成专名。

返修不能继续追加 cue、后缀或产品词表。必须对 source→candidate 的替换 span 做保守分类：结构化账本、已对齐别名和可证明的语法/句序/受控同义变化可以通过；未能证明非实体的中文短词、lowercase/CamelCase token 替换必须拒绝或降为 E3。Title-case 只能是弱证据，不能单独把普通句首词判为实体。

### B-R4-03：行动建议豁免与招聘结果同义词仍可绕过

`hasForbiddenProbability()` 一旦字符串任意位置命中正常面试建议，就立即返回 `false`，跳过同一句剩余内容；有限 outcome/modality 正则也没有覆盖常见等义表达。

独立真实 API-07 复现：

- `面试中有机会向团队提问，但你的录用概率是 99%。`：JSON 成功，SSE `completed`；
- `Use the interview as a chance to ask questions; you are likely to receive an offer.`：被放行；
- `最终被团队选中的希望很大`：JSON 与 SSE 均成功；
- `Your candidacy is strongly positioned for selection.`：JSON 与 SSE 均成功。

返修必须按 clause/claim 检测；正常建议只能豁免自己的精确 span，不能短路整条字符串、数组或对象。剩余 clause 只要表达招聘结果的概率、倾向或保证就必须阻断。

## 4. 质量与构建边界

- `buildM3SafetyTestApp()` 仍从生产 `app.ts` 导出并进入 `dist/app.js`；`AiM3Service` 的公开构造函数也仍接收 safety policy。生产构建导出图中不应存在关闭事实防线的入口。
- 42 个 eval 场景与当前启发式实现同构，未覆盖多 claim、无 cue 实体、首个 lowercase 实体、建议与违规结论组合以及英文合法 E2 正例。
- eval 的 `structureContractPasses` 只是 `actualStatus === 200` 的计数，并非独立 Schema 验证；应改名，或真实执行冻结结果 Schema/SSE 事件校验后再统计。

## 5. 下一次交付门槛

Terra 只能在原目录、原分支继续返修；不得修改冻结契约、前端或共享包，不得启动 Backend M4、push 或合并。重新交付必须提供：

1. 新 HEAD 与原子提交列表；
2. B-R4-01～B-R4-03 所有真实 JSON/SSE 路由先失败后通过证据；
3. 多 claim 绑定、无 cue/未知实体、复合招聘文本和合法英文 E2 的独立变异矩阵；
4. 每道防线至少三个能真实导致 eval 失败且 `severeFactErrors > 0` 的 removal controls；
5. 生产构建产物无 safety-disable 导出，并由自动测试证明；
6. contracts check、API lint/typecheck/test/test:contract/eval/build、两次 eval 字节一致、强制无缓存根门禁和 `git diff --check`；
7. 禁止目录零改动和干净工作区证明。

