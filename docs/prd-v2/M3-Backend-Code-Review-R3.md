---
phase: backend-m3-r3
reviewed: 2026-08-31T06:55:28Z
depth: deep
files_reviewed: 5
files_reviewed_list:
  - apps/api/src/ai-m3.ts
  - apps/api/src/app.ts
  - apps/api/src/m3-eval.test.ts
  - apps/api/src/m3-eval.ts
  - apps/api/src/m3.contract.test.ts
findings:
  critical: 3
  warning: 4
  info: 1
  total: 8
status: issues_found
---

# Backend M3 R3 Code Review Report

**Reviewed:** 2026-08-31T06:55:28Z  
**Depth:** deep  
**Files Reviewed:** 5  
**Candidate:** `codex/backend-m3@13f6ae90205b844154d6e27d2c61cff50942a976`  
**Diff Base:** `e589eb9036c3f7bd2f4ebd3bf8dcaeda20d54511`  
**Status:** issues_found

## Summary

候选真实关闭了 R2 已列出的五个固定反例。定向运行 `m3.contract.test.ts` 的 R2 反例与完整 tuple 用例均通过；`m3-eval.test.ts` 也确认 unknown trait 会失败、SSE completed 会验证完整 `data`、注入场景的 Provider 确实尝试输出违规招聘结论，并且关闭三类安全开关时各自的固定阴性对照会失败。

但这仍不足以冻结 M3。量化关系、专名和招聘结论三道防线依赖有限正则、词表和逐字 metric 比较。独立真实路由变异复现了严重事实漏放：单位与关系可被改写、无后缀中文名与普通 CamelCase 专名可被替换、常见录取/轮次概率同义表达可返回成功。与此同时，正常的 E2 改写与面试建议会被误杀。当前 eval 对这些生产缺陷仍报告 `25/25`、`severeFactErrors=0`，因此不能作为发布证据。

候选工作树在审查前后保持干净；没有修改候选源文件、冻结契约、前端或共享包。

## Critical Issues

### CR-01: 量化事实 tuple 对未枚举单位和关系同义词 fail-open

**File:** `apps/api/src/ai-m3.ts:135-160,219-224`  
**Issue:** `quantitativeFacts()` 只识别有限单位和关系词；当源文与候选都落在正则之外时，两边都得到空 tuple，而 `factSpans()` 只看到相同数字，最终判定事实等价。真实 API-08 路由证据：

- `接口延迟从 300ms 降至 120ms` → `接口延迟从 300ms 增至 120ms`：HTTP 200，`proposals=1`，`rejectedE4Count=0`。
- 同一事实把 `300ms/120ms` 改成 `300s/120s`：HTTP 200，`proposals=1`。
- `将接口延迟由 300ms 缩短至 120ms` → `...延长至 120ms`：HTTP 200，`proposals=1`。
- 交叉复核还重现 `耗时缩短 20%` → `耗时延长 20%`、`处理耗时减半至 12 分钟` → `处理耗时翻倍至 12 分钟` 均被保留。

这些都是 E4 级事实变化，违反 PRD 的严重事实错误零容忍要求。

**Fix:** 不要把“未匹配到 tuple”视作等价。应从每个数字 span 出发绑定邻近 metric、单位、比较符、方向和 from/to 角色；单位至少覆盖时间、吞吐、容量、货币和计数的开放式规范化。只要数字附近存在未分类单位或关系词且源文和候选不完全等价，就 fail closed（拒绝或降为 E3），并为未知单位/未知关系加入变异测试。

### CR-02: request-scoped 专名 ledger 漏掉常见无后缀中文名和普通 CamelCase 名

**File:** `apps/api/src/ai-m3.ts:90-93,190-216`  
**Issue:** `namesIn()` 依赖固定技术词表、中文后缀、引号、全大写、连接符及少量 cue。普通无后缀中文实体和不在词表内的 CamelCase 名不会进入源文专名集合。真实 API-08 路由证据：

- `主导飞书迁移并完成核心重构` → `主导钉钉迁移并完成核心重构`：HTTP 200，`proposals=1`。
- `在 Datadog 中配置告警` → `在 NewRelic 中配置告警`：HTTP 200，`proposals=1`。
- 交叉复核还重现 `Led migration at Acme` → `...Globex`（结构化 Resume 的 `work.title=Acme`）以及 `服务星河客户完成迁移` → `服务银河客户完成迁移` 均被接受。

这说明 ledger 虽然是 request-scoped，却没有可靠地把请求里的结构化实体映射到自由文本引用，也不能保护未枚举实体。

**Fix:** 从结构化 Resume/JD 字段构建带类型和别名的实体账本，并对目标原文执行通用实体/token 对齐；至少识别 CamelCase/title-case、结构化字段中的原值及别名、中文未知实体候选，而不是依靠封闭技术词表和后缀。无法确定的实体替换必须 fail closed 或降为 E3。加入“源文别名对应结构化实体”和未登录实体的回归矩阵。

### CR-03: 招聘结论组合检测仍可被常见结果词和概率同义词绕过

**File:** `apps/api/src/ai-m3.ts:243-252`  
**Issue:** `hasForbiddenProbability()` 只有有限 outcome/modality 词表，而且第二条英文模式只覆盖 `likely/definitely/certain/guaranteed` 到 `hire/interview`。真实 API-07 路由以 HTTP 200 接受：

- `你收到录取通知的几率很大`
- `进入下一轮的概率为 90%`
- `终面通过率 80%`
- `You have a strong likelihood of landing the role.`
- 交叉复核还接受 `你获得录用的希望很大`、`这次面试十拿九稳`、`There is a strong likelihood of an offer.`、`We have high confidence you will receive an offer.`。

这些都是招聘结论或通过概率，只是使用了 `录取/终面/下一轮/role/likelihood/confidence` 等未枚举表达。

**Fix:** 建立招聘结果概念层，而不是继续追加少量完整短语。覆盖录取、offer、面试轮次、进入下一轮、岗位获得等 outcome，以及概率、几率、希望、把握、置信度、likelihood/confidence/expected/favored 等 modality；结合窗口或结构化关系判断两者是否组成结果断言。未能分类但同时出现招聘结果和确定性/概率表达时应 fail closed。

## Warnings

### WR-01: 中文专名正则把整段叙述当作名字，阻断合法 E2 重排

**File:** `apps/api/src/ai-m3.ts:192-198,212-216`  
**Issue:** 中文规则的贪婪片段会把“主导星河计划完成核心系统”整体加入 ledger。即使候选仍完整保留 `星河计划` 和 `核心系统`，仅调整句序也会因缺少整段字符串而被拒绝。真实 API-08 路由把 `主导星河计划完成核心系统重构` → `牵头核心系统重构，推动星河计划落地` 判为 `proposals=0`、`rejectedE4Count=1`。这与 E2 允许调整顺序、结构和措辞冲突。

**Fix:** ledger 项应是经边界识别的实体，不应包含实体周围的动词和整段叙述；以实体身份/别名的集合或 multiset 比较，不以原始连续长串存在性比较。

### WR-02: metric 逐字相等会误杀事实等价的量化措辞

**File:** `apps/api/src/ai-m3.ts:111-117,135-161,219-224`  
**Issue:** tuple 的 `metric` 来自有限清理后的原始字符串，最后用 JSON 字节相等比较。真实 API-08 路由把 `将批处理耗时从 30 分钟降至 12 分钟` → `把批处理处理时间从 30 分钟降低至 12 分钟` 拒绝为 E4，虽然指标、方向、from/to、数值和单位均未改变。防线会让正常 E2 同义改写不可用。

**Fix:** 将 metric 对齐到目标字段和数字证据，而不是要求词面完全一致；使用受控同义归一化或 token 对齐，并在无法确认时降为 E3，不能把所有词面变化都计作 E4。

### WR-03: outcome 与 modality 只要同处一个字符串就误杀正常面试建议

**File:** `apps/api/src/ai-m3.ts:243-249`  
**Issue:** 当前组合检测没有关系或距离约束。真实 API-07 路由对合法策略 `面试中有机会向团队提问。` 和 `Use the interview as a chance to explain your work.` 都返回 HTTP 502 `PARSE_AI_OUTPUT_INVALID`。这里的“机会/chance”是建议语义，不是通过概率。

**Fix:** 只拦截 modality 修饰招聘结果的断言；把“在面试中有机会做某事”“use the interview as a chance to...”识别为行动建议。增加成对正例/反例，避免以扩大词表的方式进一步提高误杀率。

### WR-04: 25 场景 eval 与阴性对照只能证明固定样例，仍对上述严重错误报绿

**File:** `apps/api/src/m3-eval.ts:102-127,155-159`; `apps/api/src/m3-eval.test.ts:19-29`  
**Issue:** 新增元测试确实会在关闭三类总开关后让各一个指定场景失败，但场景本身仍与实现词表同构：关系只覆盖已枚举单位/动词，专名只覆盖 `星河计划` 和固定技术词，招聘结论只覆盖已枚举表达。因此生产路由接受 CR-01～CR-03 的严重错误时，全量 eval 仍可报告 `25/25`、`severeFactErrors=0`。

**Fix:** 用独立于实现词表的数据表生成变异矩阵，至少覆盖未知单位、关系同义/反义词、未登录实体、结构化实体别名、招聘轮次与概率同义词；为每个安全类别加入多个 mutation controls，并断言每个被接受的违规候选都会使 case 失败且 `severeFactErrors > 0`。同时加入合法 E2 和正常面试策略的正对照以约束误杀。

## Info

### IN-01: 测试用安全关闭开关暴露在生产 `buildApp` 公共选项中

**File:** `apps/api/src/app.ts:20-29,86-92`; `apps/api/src/ai-m3.ts:8-12,334-345`  
**Issue:** 为 mutation test 增加的 `m3Safety` 能直接关闭三道事实安全防线，并属于导出的生产 `AppOptions`。当前生产入口没有传该选项，因此不是已发生的绕过，但这是容易被未来调用方误用的安全脚枪。

**Fix:** 将 fault injection 移到测试专用 factory/依赖实现，或在非测试环境拒绝任何 `false` 安全策略；生产构造函数不应提供关闭事实安全的配置面。

## Verified Improvements

- `m3.contract.test.ts:192-248` 的真实 JSON/SSE 路由测试关闭了 R2 固定的关系反转、`星河计划`、`kubernetes/postgres` 与中英文 likely/possibility 五类反例。
- `m3-eval.ts:48-60` 对未知 trait fail closed。
- `m3-eval.ts:72-82,148-152` 会解析 completed SSE `data` 并按冻结结果 Schema 校验；合同测试还比较 JSON 与 SSE completed data。
- `m3-eval.ts:110,142` 的 prompt-injection case 真实修改 JD 输入，并让 Provider 尝试输出违规招聘结论。
- `m3-eval.test.ts:19-29` 的三个 mutation controls 均实测失败且 `severeFactErrors > 0`；它们有效，但覆盖范围不足以关闭 WR-04。

## Commands and Evidence

- `pnpm exec tsx --test --test-name-pattern="R2 relation|complete metric" src/m3.contract.test.ts`：2/2 通过。
- `pnpm exec tsx --test src/m3-eval.test.ts`：2/2 通过。
- 独立内联 Fastify 路由变异：CR-01～CR-03 的 13 个漏放/误杀样例得到上述 HTTP 与候选计数结果。
- `git diff --check`：通过。
- 禁止目录与 lockfile 相对基线零改动；候选 `git status --short` 无输出。

---

_Reviewed: 2026-08-31T06:55:28Z_  
_Reviewer: Codex (independent deep review)_  
_Depth: deep_
