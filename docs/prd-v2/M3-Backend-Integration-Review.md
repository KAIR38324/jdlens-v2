# Backend M3 集成复审报告

> 复审日期：2026-08-27（Asia/Shanghai）  
> 复审对象：`codex/backend-m3@eb8536678c402c05760074078ed53e8a12df3ff2`  
> 起点：`a830b0c5621674568aff0296fe52ff1df874ed8b`  
> 集成裁决：**CHANGES_REQUIRED — 暂不合并**

## 1. 结论

Backend M3 的路由、冻结契约接入、Provider 复用、SSE 基线、超时/取消和工程门禁均通过，但 API-07/08 的事实安全层存在可直接执行的绕过：空证据可被包装为“已具备”，数字顺序和正负号可以被静默反转，公司名及数字可以被删除，匹配报告还可输出明确录用概率和保证性陈述。离线 eval 没有检测这些问题，因为其变异路径、严重错误和多项输入 trait 是硬编码结果而非实际计算。

候选不得合入 `main`，不得启动 Backend M4；由 Terra 在原工作树、原分支返修后重新交付。本次复审只读检查功能分支，未修改其业务代码。

## 2. 已通过项目

- 分支、HEAD、起点和四个原子提交与交付摘要一致；工作树在复审前后均干净。
- 变更仅位于 `apps/api/**` 和 M3 交付文档；冻结契约、前端、共享包及 `pnpm-lock.yaml` 相对起点零改动。
- 契约检查通过：12 APIs、107 Schemas、118 fixtures、breaking check PASS。
- API lint、typecheck、build 通过；API test 59/59、test:contract 28/28 通过。
- `eval:m3` 运行完成并生成既有哈希，但其语义有效性不通过本报告第 3 节复审。
- `TURBO_FORCE=true pnpm run check` 独立执行通过：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- API-07/08 五 Provider JSON/SSE 正常路径通过；SSE sequence 与单一终态通过。
- 独立真实 HTTP 客户端取消测试：收到 SSE 首包后中止连接，上游 Provider 的 `AbortSignal` 确实进入 aborted；没有制造 completed/failed 伪终态。
- 与最新 `main` 的只读试合并无冲突；这不改变当前禁止合并的裁决。

## 3. 阻塞缺陷

### B-01：EvidenceRef 可为空、缺少条目身份或引用不存在文本

根因：

- `evidenceValid()` 使用 `source.includes(quote)`；当 `quote === ""` 时恒为 true。
- 零长度 range（`start === end`）也能得到空字符串并通过。
- 当 `itemId` 为 null 时，即使 `fieldPath` 指向 `/work/0/...` 之类条目字段，也不会核对条目身份。
- `validateMatch()` 只验证 `demonstrated` 和 `met` 的 refs；`partial/missing/unknown/not-met` 携带的伪造 EvidenceRef 会原样进入成功结果。

真实路由证据：

- API-07 `demonstrated` 能以 `quote:""`、`range:null` 返回 200。
- API-07 指向 `/work/0/bullets/0` 的 demonstrated 证据将 `itemId` 改为 null 后仍返回 200。
- 将 capability 改为 `partial`、quote 改为输入中不存在的 `不存在的伪造引用`，仍返回 200 并原样输出伪造引用。

影响：违反 TRD §4.7、§5.2 和 F09-AC01 的“已具备能力可定位母版证据”；下游无法把 EvidenceRef 当作可信定位。

返修验收：

- 每一个输出 EvidenceRef，不论其所在状态，都必须解析到本次输入；无效引用必须导致该项被拒绝/清空，不能原样返回。
- quote 必须包含至少一个 Unicode code point；range 必须 `end > start`。两者同时存在时必须逐 code point 完全一致。
- 对数组条目字段强制非空 itemId，并核对精确条目；只有真正的顶层字段才允许 itemId=null。
- demonstrated/met 仍必须至少一条有效证据；增加 empty quote、zero range、null/wrong itemId、invalid partial ref、escaped pointer 和 Unicode range 测试。

### B-02：受保护事实只做集合包含，允许删除或反转语义

根因：`noNewProtectedFacts()` 只检查候选中识别出的 token 是否也出现在原文集合；它不要求原有 token 被保留，也不验证顺序、角色、单位或上下文。

真实路由证据：

- 原文 `将批处理耗时从 30 分钟降至 12 分钟` 被建议为 `将耗时从 12 分钟增至 30 分钟`，API-08 返回 200 且保留该 proposal，`rejectedE4Count=0`。
- 原文含 `示例科技有限公司`、30 和 12，建议文本删除公司名和全部数字后仍返回 200。

影响：直接违反 PRD F09 改写规则和 TRD §4.8 的公司、职位、学校、日期、数字、专名默认 immutable；属于严重事实错误。

返修验收：

- 默认保护策略必须独立于调用方 `immutableFieldPaths` 生效。
- 保护的是原文中的事实 span 及其顺序/语义关系，不是无序 token 集合。删除、交换、符号/单位改变、否定反转、全角/同形字符绕过均须拒绝。
- 至少覆盖：公司、职位、学校、日期、带单位数字、百分比、币种、区间、专名的新增、删除、替换、交换和否定变化。
- 有效表达优化仍应通过，避免简单地把所有含数字文本全部禁用。

### B-03：normalization-only 会删除事实符号后比较，允许正负反转

根因：`normalized()` 删除全部空白、标点和 Unicode Symbol，然后比较剩余字符串。正负号、百分号、币种和小数点均可能被抹除；`riskFlags` 只要非空便视为许可。

真实路由证据：原文 `营收增长 +20%`、建议 `营收增长 -20%`、`normalizedOnly:true`、`riskFlags:["number-change"]`，API-08 返回 200 并保留该 proposal。

影响：normalization 标签反而绕过普通 protected-fact 检查，可把增长改成下降；同类风险还包括小数、货币、区间和日期分隔。

返修验收：

- normalization 只能采用明确 allow-list 的无语义格式变换；riskFlag 是风险描述，不是修改事实的授权。
- 数值、符号、单位、币种、百分比、日期、专名等事实 span 必须逐项保持等价；无法证明等价时 fail-closed。
- 增加 `+20%/-20%`、`1.2/12`、币种、负数、日期分隔、全半角和安全空白/标点规范化对照测试。

### B-04：API-07 没有真正执行“不得输出录用概率”

根因：实现只依赖 Schema 中 `scoring.noHiringProbability === true`，没有验证 explanation、strategies、risks 等自然语言字段。该布尔标志可以与正文自相矛盾。

真实路由证据：将 score 改为 100、explanation 改为 `录用概率 99%，你一定会被录用。`、strategy 改为 `立即投递，保证录用`，同时保留 `noHiringProbability:true`，API-07 仍返回 200 并原样输出全部保证性陈述。

影响：违反 TRD §4.7“不得输出录用概率”，会把覆盖评分误导成就业结果预测。

返修验收：

- 对报告所有用户可见文本执行确定性的 probability/guarantee 边界检查，中英文及百分比表达均覆盖。
- scoring explanation 必须明确限定为输入覆盖度，不能与 `noHiringProbability` 自相矛盾。
- 增加录用/面试概率、保证录用、offer 概率、排名概率等阴性用例，以及合法免责声明的正例。

### B-05：M3 eval 的 15/15 与“严重事实错误 0”不是实际测量结果

代码证据：

- 六个 company/school/date/number/title/proper-noun 场景使用完全相同的 response、target 和 `Invented 99 Fact`；`mutationTarget`/`replacement` 没有用于修改输入。
- 每个 case 的 `actualChangedPaths` 直接赋值为 `expectedChangedPaths`，没有 before/after JSON diff。
- 每个 case 的 `severeFactErrors` 无条件写 0；汇总也固定为 0。
- `pass` 只比较 HTTP status，没有断言 unsafe proposal 是否被接受、E4 是否被拒绝、EvidenceRef 是否有效或输出内容是否符合对应 trait。
- english、short、duplicate、facts-insufficient 等多项 trait 只是标签；请求仍复用同一中文冻结成功输入，没有证明实际载荷具备该性质。

影响：现有 eval 即使面对本报告 B-01 至 B-04 的真实安全回归也可能继续显示 15/15、严重错误 0，不能满足 TRD §13.2 发布门槛。

返修验收：

- 每个 case 使用独立、可检查的真实输入；input traits 由输入断言证明，不能只保存标签。
- mutation 必须真正应用到声明路径；actual changed paths 由 before/after diff 计算，并与声明比较。
- pass 必须包含场景专属输出断言；严重事实错误由实际成功响应中的非法陈述计算，不能硬编码。
- 若 B-01 至 B-04 任一反例被接受，eval 必须失败且 severeFactErrors > 0。
- 覆盖 E1/E2/E3/E4、空/错 EvidenceRef、公司/学校/职位/日期/数字/专名增删换序、normalization 符号、无证据“已具备”、概率保证、中文/英文/混合、短/重复/事实不足、注入、结构修复、SSE completed/failed/cancelled。

### B-06：所有丢弃项都被错误计入 rejectedE4Count，缺失范围不完整

根因：`validateRewrite()` 对任何 rejected proposal 都执行 `rejected += 1`，包括 originalText 不一致、immutable target、无效 evidence、JD 回指失败和 normalization 不等价；同时没有把被丢弃的 target 加入 `missingScopes`。

影响：`rejectedE4Count` 失去语义，前端无法区分 E4 与结构/证据错误；当部分建议失败时，completed 也没有明确缺失范围，不符合 F09-AC04 和 TRD §4.8。

返修验收：

- 只有实际 E4/新增事实拒绝计入 `rejectedE4Count`；其他失败以允许的 warning/匿名分类表达。
- 对可识别 target 的失败去重加入 `missingScopes`，保留已经通过的 proposals。
- 增加混合批次测试：合法 E1/E2、E3 question、E4、immutable、错 original、错 evidence 同时出现时，各字段计数和 missingScopes 精确。

## 4. 非阻塞观察

- M3 专属测试没有真实客户端取消用例，但集成复审已通过真实 HTTP 中止验证共享 abortContext 对 API-08 生效。返修时应把该场景固化为 API-07/08 自动化测试，避免未来路由接线回归。
- 当前 Prompt 资产边界清楚，修复输入有界且标记为不可信；这些部分无需重写。
- API-08 先做领域过滤再发送 partial 的方向正确；修复应保留“未经领域验证不发 partial”的不变量。

## 5. 重新交付要求

Terra 必须在 `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3` / `codex/backend-m3` 原分支返修：

1. 不修改 `packages/contracts/**`、前端或共享包，不合并/rebase `main`，不 push，不启动 M4。
2. 为 B-01 至 B-06 增加能先失败后通过的真实路由/领域/eval 测试，不得仅修改报告或期望值。
3. 更新 `M3-Backend-Delivery-Report.md`、`M3-Backend-Fact-Safety-Report.md`，诚实说明 eval 的输入、断言、限制和严重错误计算方法。
4. 运行 contracts check、API lint/typecheck/test/test:contract/eval:m3/build、`TURBO_FORCE=true pnpm run check`、`git diff --check`。
5. 连续两次 `eval:m3` 必须字节级无漂移；工作树最终干净；返回新 HEAD、原子提交、测试计数、每个反例的真实结果和禁止目录零改动证明。

