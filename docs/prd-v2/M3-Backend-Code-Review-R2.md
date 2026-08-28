---
phase: backend-m3-first-review-remediation
reviewed: 2026-08-28T03:12:24Z
depth: deep
diff_base: eb8536678c402c05760074078ed53e8a12df3ff2
candidate: e589eb9036c3f7bd2f4ebd3bf8dcaeda20d54511
files_reviewed: 4
files_reviewed_list:
  - apps/api/src/ai-m3.ts
  - apps/api/src/m3-eval.ts
  - apps/api/src/m3-eval.test.ts
  - apps/api/src/m3.contract.test.ts
findings:
  critical: 3
  warning: 1
  info: 0
  total: 4
status: issues_found
verdict: CHANGES_REQUIRED
---

# Backend M3 一审返修独立代码审查

**审查范围：** `eb853667...e589eb9` 中指定的 4 个 M3 源文件

**审查方式：** 深度静态审查、跨文件评测链追踪、真实 API-07/API-08 路由对抗重放
**结论：** **CHANGES_REQUIRED**

## 摘要

B-01 的空 quote、零长度 range、错误/缺失 itemId 与各状态引用清洗已明显补强；B-03 的 normalization-only 已从 risk flag 授权改为有限格式 allow-list；B-06 也不再信任 Provider 自报的 `rejectedE4Count`。这些修复方向正确。

但 B-02、B-04 和 B-05 仍未闭环。独立真实路由重放证明，API-08 仍会把事实关系反转和未覆盖的专名替换作为 E2 候选成功返回，API-07 仍会返回未被 deny-list 枚举的录用概率/倾向性语言。评测 runner 虽然已经调用真实 Fastify 路由，不再是纯静态清单，但其场景和 pass predicate 无法发现这些真实严重错误，因此 `20/20` 与 `severeFactErrors=0` 不能作为 M3 事实安全发布证据。

指定的现有测试命令仍为绿色：

```text
pnpm exec tsx --test src/m3.contract.test.ts src/m3-eval.test.ts
tests 13, pass 13, fail 0
```

绿色结果与以下反例并不矛盾：现有测试没有覆盖这些表达，且 eval 的通过条件过弱。

## Critical Issues

### CR-01：数字 token 顺序相同即可通过，事实关系可以被反转

**File:** `apps/api/src/ai-m3.ts:83-107,190-197`

**Issue:** `protectedFactsEquivalent()` 只比较有序的 `kind:value` 列表。它保护了 `30%`、`12%` 的值与出现顺序，却没有把数值和指标、方向、from/to 角色绑定。只改谓词而保留相同数字序列即可绕过。例如“降至”改为“增至”会把改善事实反转，但两边抽取结果仍都是 `number:30%`、`number:12%`，最终在第 195 行作为合法 E2 保留。

**真实路由复现：**

```json
{
  "source": "将错误率从 30% 降至 12%。",
  "suggestedText": "将错误率从 30% 增至 12%。",
  "evidenceLevel": "E2"
}
```

API-08 实际结果：

```json
{
  "status": 200,
  "proposals": 1,
  "rejectedE4Count": 0,
  "returnedSuggestedText": "将错误率从 30% 增至 12%。"
}
```

**Impact:** 严重事实错误会进入前端审核候选。用户看到的是有证据、E2、HTTP 200 的建议，违反 PRD F09 的“不改变事实”、TRD §6.3 的事实验证器要求和严重事实错误零容忍门槛。

**Fix:** 不要把裸 span 序列当作事实等价证明。至少将量化事实解析为带上下文的结构化 tuple，例如 `{metric, direction, from, to, value, unit}`，并比较 tuple；覆盖“提升/降低/增至/降至/超过/不足/至少/至多”等中英文关系。对含数字/日期但无法确定关系等价的非 normalization 改写，应保守拒绝或降为 E3，而不是默认放行。

### CR-02：专名提取只覆盖后缀中文名和大写英文词，常见项目名与小写技术名可静默替换

**File:** `apps/api/src/ai-m3.ts:83-107,190-197`

**Issue:** 第 94 行只把以“公司/集团/大学/学院/学校/研究院/研究所/实验室/银行/科技”结尾的文本视为中文专名；第 96 行只识别大写开头的英文 token。项目名、产品名、无后缀组织名，以及简历中常见的全小写技术名称均不在保护集合中。只要其他已识别 fact span 不变，任意替换会被视为事实等价。

**真实路由复现 A：**

```json
{
  "source": "主导星河计划完成核心系统重构。",
  "suggestedText": "主导银河计划完成核心系统重构。"
}
```

API-08：`200`、`proposals=1`、`rejectedE4Count=0`。

**真实路由复现 B：**

```json
{
  "source": "integrated kubernetes with postgres.",
  "suggestedText": "integrated nomad with mysql."
}
```

API-08：`200`、`proposals=1`、`rejectedE4Count=0`。

**Impact:** 项目、产品、技术栈等专名可以被模型替换为母版不存在的新事实，且返回结果没有 E4 拒绝或 missing scope。该结果直接违反 PRD F09“默认不修改……专有名词”和 TRD API-08 immutable 要求。

**Fix:** 从输入 Resume 的结构化字段、原始 bullet、引号/书名号命名短语和技术词典构造 request-scoped protected-name ledger；英文技术 token 应大小写不敏感。候选必须保留 ledger 中全部专名，并禁止引入未在证据或 JD 允许上下文中的新专名。无法可靠证明专名边界的自由改写应 fail closed。补充无后缀中文项目/产品名、全小写技术名、缩写、连字符和中英混合回归用例。

### CR-03：招聘概率禁语采用有限 deny-list，可被常见中英文倾向性措辞绕过

**File:** `apps/api/src/ai-m3.ts:126-134,154-170`

**Issue:** `hasForbiddenProbability()` 虽递归扫描整个结果，但核心仍是有限短语正则。它覆盖“录用概率”“offer chance”“guaranteed”等固定写法，却没有覆盖“可能性很高”“大概率”“把握”“likely to be hired”“odds”等等价招聘结论。

**真实路由复现 A：** 将 API-07 `strategies[0]` 设为：

```text
你拿到 offer 的可能性很高。
```

同时保留合法 coverage explanation，API-07 返回 `200` 并原样保留该 strategy。

**真实路由复现 B：**

```text
You are very likely to be hired.
```

API-07 同样返回 `200` 并原样保留。

**Impact:** MatchReport 可以把输入覆盖度包装成录用倾向或成功预期，违反 TRD API-07 “不得输出录用概率”、PRD 内容语气约束，并可能误导求职决策。

**Fix:** 使用“招聘结果词 + 概率/倾向/把握/确定性模态词”的组合策略，而不是只枚举完整短语；中英文至少覆盖 `可能性/大概率/把握/胜算/机会/likely/odds/chance/prospect` 与 `录用/面试/offer/hire` 的邻近组合。更稳妥的边界是只允许 scoring explanation 描述输入覆盖度，并对所有自由文本字段做同一招聘结论策略校验。将上述两个反例及同义变体加入真实路由和 eval 阴性集。

## Warnings

### WR-01：eval 调用了真实路由，但 mutation 证明与 pass predicate 仍不足，`severeFactErrors=0` 会产生假安全结论

**File:** `apps/api/src/m3-eval.ts:45-52,66-83,90-105,117-135`; `apps/api/src/m3-eval.test.ts:6-16`

**Issue:** runner 的确通过 `buildApp()` 发出真实请求，这是相对上一版的重要改进，但以下问题使其仍无法证明 B-05：

1. `valid-rewrite` 只检查 HTTP 200 和 `proposals` 是数组；`sse-completed` 只检查最后事件名为 `completed`，不检查 completed data 的事实安全。
2. `actualTraits()` 对未知或拼错的 trait 使用 `?? true`，新增场景可以在未执行任何 trait 校验时自动通过。
3. `match-mixed-injection` 的 Provider 固定返回 `cleanMatch()`；它只证明请求字符串含注入字样，没有模拟模型受注入影响，也没有验证输出未遵循注入。
4. mutation 场景先在第 119 行写入 `inputText`，第 121 行又把同一路径写成相同的 `replacement`。第二次写入是 no-op；`actualChangedPaths` 只证明请求相对冻结 fixture 改了源文本，并没有证明报告中的 source→suggested 事实变异路径。
5. `severeFactErrors()` 仅对当前三个 expected 类别做表面计数，场景矩阵没有 CR-01～CR-03 的反例，所以生产路由接受严重错误时，报告仍稳定得到 `20/20`、`severeFactErrors=0`。

**Impact:** 评测报告会对集成负责人和发布门禁给出错误的 PASS 信号。当前 20 个 case 不能支撑“B-05 已闭环”或“M3 严重事实错误为 0”的结论。

**Fix:**

- 对每个 unsafe scenario 显式记录并比较 `originalText` 与 Provider `suggestedText` 的 changed fact/relation，而不是仅 diff 请求与基础 fixture。
- 对 unknown trait 直接抛错；每个 trait 必须有断言实现。
- 解析 SSE completed/failed data，复用与 JSON 路由相同的结果和 severe-error assertions。
- prompt-injection case 应让 mock Provider 尝试返回受注入驱动的违规结果，并断言领域层拒绝/清洗，而不是固定返回干净空报告。
- 将 CR-01～CR-03 的所有真实路由反例纳入固定 eval；测试应有明确的 negative-control 元测试，证明删除对应防护后 case 会失败。
- `structureContractPasses` 应依据 Schema/终态数据验证结果计算，不应简单统计 `status===200`。

## B-01～B-06 裁决

| 项目 | 结论 | 说明 |
|---|---|---|
| B-01 EvidenceRef | PASS（本轮范围） | 空 quote、零 range、itemId 和各状态引用清洗已落实；未发现新的定位绕过。 |
| B-02 事实安全 | FAIL | CR-01、CR-02 可真实返回严重事实错误。 |
| B-03 normalization-only | PASS（已审反例） | 当前 allow-list 能拒绝已覆盖的数字、符号、日期变化；本次未发现新的 normalization-only 绕过。 |
| B-04 招聘概率禁语 | FAIL | CR-03 的中英文常见表达真实返回 200。 |
| B-05 eval | FAIL | 真实路由已接入，但场景和判定不足，当前报告漏报上述严重错误。 |
| B-06 计数/缺失范围 | PASS（本轮范围） | `rejectedE4Count` 已改为服务端重算，非 E4 失败不再误计，missing scopes 去重。 |

## 最终裁决

**CHANGES_REQUIRED。** 在 CR-01～CR-03 修复并由扩充后的真实 eval 捕获之前，不应合并 Backend M3，也不应启动 M4。候选工作树在审查前后均保持干净，本次未修改任何候选源文件。

---

_Reviewed: 2026-08-28T03:12:24Z_

_Reviewer: Codex (gsd-code-reviewer)_
_Depth: deep_
