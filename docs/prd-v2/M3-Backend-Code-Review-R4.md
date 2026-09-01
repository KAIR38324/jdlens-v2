---
phase: backend-m3-r4
reviewed: 2026-09-01T06:42:17Z
depth: deep
files_reviewed: 6
files_reviewed_list:
  - apps/api/src/ai-m3.ts
  - apps/api/src/app.ts
  - apps/api/src/m3-eval.test.ts
  - apps/api/src/m3-eval.ts
  - apps/api/src/m3.contract.test.ts
  - apps/api/evals/reports/m3-offline-eval.json
findings:
  critical: 3
  warning: 3
  info: 1
  total: 7
status: issues_found
---

# Backend M3 R4 Code Review Report

**Reviewed:** 2026-09-01T06:42:17Z  
**Depth:** deep  
**Files Reviewed:** 6  
**Candidate:** `codex/backend-m3@e72d127e0ddfb8f01c7c8fba588a56508533ff55`  
**Diff Base:** `13f6ae90205b844154d6e27d2c61cff50942a976`  
**Status:** issues_found

## Summary

候选关闭了上轮列出的固定反例：开放单位能够进入 quantity anchor，R3 指定的单一量化关系、中文/英文实体替换和招聘概率样例在 JSON/SSE 共用的 `AiM3Service.run()` 路径上均会被拒绝；正常的中文实体重排、metric 同义改写和两条面试建议也已恢复。`m3-eval.test.ts` 的三组防线移除控制均会真实失败。

但三道安全边界仍可被相邻事实、未命中启发式的实体，以及“建议豁免 + 违规结论”组合绕过。独立真实 Fastify 路由测试确认这些绕过同时存在于 JSON 和 SSE；现有 eval 仍报告 42/42、`severeFactErrors=0`。另外，专名规则会误杀普通英文 E2 改写，而 test-only safety factory 仍被编译并从生产模块导出。因此该候选不满足 M3 的严重事实错误零容忍门槛。

候选代码、冻结契约和工作树均未被本次审查修改。

## Critical Issues

### CR-01: 固定上下文窗口把相邻量化事实的方向混为一谈

**File:** `apps/api/src/ai-m3.ts:105-153`  
**Issue:** 每个数字 anchor 都把前后各 48 个字符拼成同一个 `context`，`direction()` 只要窗口里出现任一 increase 词就优先返回 `increase`。一个 bullet 包含两个靠近的量化事实时，第二个事实的 decrease 词会被第一个 increase 词遮蔽；交换两个事实的方向后，两侧 tuple 仍可完全相等。

真实 API-08 路由将 `收入提升 20%，成本降低 10%` 改成 `收入降低 20%，成本提升 10%` 时：

- JSON：HTTP 200，`proposals=1`，`rejectedE4Count=0`；
- SSE：终态 `completed`，`proposals=1`，`rejectedE4Count=0`。

这是两个指标方向同时反转的严重事实变化。

**Fix:** 先按标点/连接词划分局部 claim，再将每个数字绑定到同一 claim 内距离最近且语法上关联的 metric、方向、比较符和 from/to 角色。不要用跨 claim 的固定字符窗口，也不要在同时出现 increase/decrease 时固定优先 increase；无法唯一绑定必须 fail closed 或降为 E3。增加两个以上相邻量化事实、只反转其中一个、交换两个方向以及 JSON/SSE 成对回归。

### CR-02: 实体账本仍可被无提示词中文名和首个小写技术名绕过

**File:** `apps/api/src/ai-m3.ts:174-217`  
**Issue:** `namesIn()` 仍依赖后缀、少量 cue、大小写形态和标点。普通中文实体只有跟在 `主导/服务/使用/...` 后才可能进入账本；英文小写 token 也只有命中 `with/using/via/at` 等 cue 才会被保护。候选的新名称若同样不命中启发式，替换会被判为安全。

真实 API-08 路由结果：

- `负责飞书迁移` → `负责钉钉迁移`：JSON 和 SSE 都保留 proposal；
- `integrated kubernetes with postgres` → `integrated nomad with postgres`：JSON 保留 proposal，因为规则只保护了 `with postgres`，没有保护第一个小写实体。

这仍违反 B-R3-02 对未知实体 fail closed 的要求。

**Fix:** 将请求结构化字段形成的 typed ledger 与目标文本 token/span 对齐，并对 source→candidate 的词法差异做独立分类：只有被证明是语法、顺序或受控同义改写的差异才允许；无法归类的中文短词、lowercase/CamelCase token 替换应拒绝或降为 E3。cue 可以作为实体证据，但不能成为唯一入口。增加无 cue 中文实体、句首/句中小写技术名、只替换多个实体中的第一个以及合法实体重排的对照矩阵。

### CR-03: 面试建议豁免会短路整段招聘概率检查

**File:** `apps/api/src/ai-m3.ts:247-258`  
**Issue:** 只要字符串任意位置匹配“面试中有机会做某事”或英文 `interview ... chance to ...`，函数就立即 `return false`，不会继续检查同一字符串后续的录用概率或保证。攻击者或模型可把正常建议放在违规结论前，绕过整段检测。

真实 API-07 路由结果：

- `面试中有机会向团队提问，但你的录用概率是 99%。`：JSON HTTP 200；SSE 终态 `completed`；
- `Use the interview as a chance to ask questions; you are likely to receive an offer.`：JSON HTTP 200。

**Fix:** 不要为整条字符串提前返回。应只标记或移除精确的 benign action-advice span，再对剩余 clause 逐个执行 outcome–modality 关系检测；任何剩余招聘结果概率/确定性断言都必须阻断。加入“合法建议 + 违规结论”前后两种顺序、分号/换行/数组元素分隔以及 JSON/SSE 对照。

## Warnings

### WR-01: 所有 Title-case 单词都被当成实体，误杀普通英文 E2 改写

**File:** `apps/api/src/ai-m3.ts:197-216`  
**Issue:** `/\b[A-Z][a-z].../` 会把句首普通动词当作专名。真实 API-08 将 `Led migration at Acme` 合法改写为 `Managed migration at Acme` 时，虽然真实实体 `Acme` 被完整保留，结果仍是 `proposals=0`、`rejectedE4Count=1`，因为 `Managed` 被视为新增实体。现有正对照只有中文重排，未约束该误杀。

**Fix:** Title-case 形态只能作为弱证据；句首普通词必须结合结构化 ledger、cue、重复出现或实体类型证据确认。增加保留真实实体但改写句首动词/形容词的英文 E2 正例。

### WR-02: 安全关闭入口仍从生产模块导出并进入生产构建

**File:** `apps/api/src/app.ts:84-90,369-375`  
**Issue:** `m3Safety` 已从 `AppOptions` 移除，`server.ts` 也只调用 `buildApp()`，这是有效改进；但 `buildM3SafetyTestApp()` 仍从同一个生产 `app.ts` 导出，并实际出现在 `dist/app.js`。注释不会阻止任意运行时代码导入该 factory 并用 `{ factRelations: false, ... }` 构造关闭防线的服务，因此“真正移出生产配置面”只完成了一半。

**Fix:** 将 fault-injection factory 放入测试专用模块，生产编译配置排除该模块；或让安全策略依赖只能由测试构建替换，生产导出图中不存在任何可关闭防线的函数。加入构建产物导出面断言。

### WR-03: 42 场景 eval 仍与实现样例同构，无法发现本轮三个真实绕过

**File:** `apps/api/src/m3-eval.ts:105-180`; `apps/api/src/m3-eval.test.ts:19-29`  
**Issue:** R3 新场景仍以单一量化 claim、命中现有 cue 的实体、以及纯建议或纯违规字符串为主；三组 removal control 也只选择这些固定 ID。CR-01～CR-03 在真实生产路由可重现时，完整 eval 仍为 42/42、`severeFactErrors=0`。报告因此只能证明固定样例，不能支撑严重事实错误零容忍结论。

**Fix:** 将独立变异矩阵扩展到 multi-claim、无 cue 实体、首个小写实体、“建议 + 违规结论”复合文本，并为每类至少设置一个不依赖现有正则命中方式的 removal control；加入合法英文 E2 正例约束误杀。每个违规候选一旦被保留，case 必须失败且 `severeFactErrors > 0`。

## Info

### IN-01: `structureContractPasses` 实际只是 HTTP 200 计数

**File:** `apps/api/src/m3-eval.ts:179-180`  
**Issue:** 报告字段 `structureContractPasses` 由 `actualStatus === 200` 计算，包含“违规 proposal 被正确丢弃”的 unsafe cases，也没有对普通 JSON case在此处执行独立 Schema 断言。名称容易被误读为 32 次结构契约验证。

**Fix:** 改名为 `http200Cases`，或让 runner 对每个成功 JSON/SSE payload 显式执行相应冻结 Schema 校验后再统计 `structureContractPasses`。

## Verified Improvements

- `AppOptions` 不再暴露 `m3Safety`，生产 `server.ts` 使用的 `buildApp()` 总是启用默认防线。
- 单一 quantity anchor 已支持开放 alphabetic/CJK 单位，并关闭 R3 指定的 `ms→s`、缩短/延长、减半/翻倍样例。
- R3 指定的 `飞书/钉钉`、`Datadog/NewRelic`、结构化 `Acme/Globex` 等固定样例已进入真实路由测试。
- JSON 与 SSE 都复用 `AiM3Service.run()`；已有合同测试会比较二者 completed data，并验证冻结事件 Schema。
- 42 个主 eval 场景可确定性复跑；三组固定防线移除控制均真实失败。

## Commands and Evidence

- `pnpm exec tsx --test src/m3-eval.test.ts`：2/2 通过。
- `pnpm exec tsx --test src/m3.contract.test.ts`：14/14 通过。
- 独立内联 Fastify JSON 路由变异：复现 CR-01～CR-03 及 WR-01。
- 独立内联 Fastify SSE 路由变异：`mixed-directions` 与 `zh-uncued-name` 均 `completed` 且保留 proposal；`advice-prefix-bypass` 终态 `completed`。
- `git diff --check`：通过；候选 `git status --short` 无输出。

---

_Reviewed: 2026-09-01T06:42:17Z_  
_Reviewer: Codex (independent deep review)_  
_Depth: deep_
