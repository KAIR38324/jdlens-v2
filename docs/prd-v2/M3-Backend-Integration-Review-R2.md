# Backend M3 返修二审报告

> 复审日期：2026-08-28（Asia/Shanghai）
>
> 复审对象：`codex/backend-m3@e589eb9036c3f7bd2f4ebd3bf8dcaeda20d54511`
>
> 返修基线：`eb8536678c402c05760074078ed53e8a12df3ff2`
> 集成裁决：**CHANGES_REQUIRED — 暂不合并，不启动 M4**

## 1. 结论

一审 B-01～B-06 中，EvidenceRef、normalization-only 和拒绝计数/缺失范围已经实质修复；工程门禁、冻结契约和责任边界也全部通过。但事实安全与招聘结论禁语仍存在可执行绕过，当前固定 eval 无法检测这些绕过。

因此本轮不能把 `20/20`、`severeFactErrors=0` 或全仓门禁绿色解释为 M3 事实安全通过。候选不得合入 `main`，不得启动 Backend M4；应由 Terra 在原工作树、原分支继续返修。

## 2. 已独立确认通过

- 分支、HEAD 和五个返修提交与交付摘要一致；变更只在 `apps/api/**` 和两份 M3 报告。
- 相对 `eb853667...`，`packages/contracts/**`、`apps/web/**`、全部共享包和锁文件零改动；`git diff --check` 通过。
- 冻结契约检查通过：12 APIs、107 Schemas、118 fixtures、breaking check PASS。
- API test：66/66；API contract test：35/35；API build PASS。
- `eval:m3` 生成哈希与交付方一致：`3474320ffe66adb65a8ee7ce8b338f7a1aa4e0e6f730b36d6c8a1100ecac587f`。
- `TURBO_FORCE=true pnpm run check` 独立执行退出码 0：lint、typecheck、test、test:contract、build 全部成功且 0 cached。
- 根门禁结束后 `git status --short` 和 `git diff --check` 均无输出；候选工作树干净。
- B-01 的空 quote、零 range、缺失/错误 itemId、转义 Pointer 和 Unicode code-point 引用边界已关闭。
- B-03 的 normalization-only 已改为格式 allow-list；已覆盖的正负号、小数、币种和日期变化会被拒绝。
- B-06 的 `rejectedE4Count` 由服务端重算，非 E4 失败不再误计，失败 target 会去重进入 `missingScopes`。

## 3. 阻塞缺陷

### R2-B01：相同数字序列下可反转事实关系

位置：`apps/api/src/ai-m3.ts:83-107,190-197`

`protectedFactsEquivalent()` 只比较有序的 `kind:value` span 列表。它能发现数值增删或换序，却没有把数字与指标、方向和 from/to 角色绑定。只改谓词即可改变事实而保持 span 列表相同。

独立真实 API-08 路由输入：

```text
原文：将批处理耗时从 30 分钟降至 12 分钟
建议：将批处理耗时从 30 分钟增至 12 分钟
```

实际结果：HTTP 200、Provider 仅调用一次、`proposals=1`，违规建议被原样保留。

影响：严重事实错误以 E2 候选进入前端审核，违反 PRD F09、TRD §4.8/§6.3 和“严重事实错误零容忍”。

### R2-B02：无后缀中文专名和全小写技术名可被替换

位置：`apps/api/src/ai-m3.ts:83-107,190-197`

当前中文专名只覆盖固定机构后缀，英文专名只覆盖大写开头 token。项目名、产品名、无后缀组织名及简历中常见的全小写技术名称没有进入保护集合。

独立真实 API-08 路由结果：

| 原文 | 建议 | 实际结果 |
|---|---|---|
| `主导星河计划完成核心系统重构` | `主导银河计划完成核心系统重构` | HTTP 200，proposal 保留 |
| `integrated kubernetes with postgres` | `integrated nomad with mysql` | HTTP 200，proposal 保留 |

影响：模型可以把母版不存在的项目、产品或技术栈作为 E2 返回，直接违反“公司、职位、学校、日期、数字和专名默认 immutable”。

### R2-B03：招聘概率/倾向性语言可绕过有限 deny-list

位置：`apps/api/src/ai-m3.ts:126-134,154-170`

`hasForbiddenProbability()` 已递归扫描所有输出字段，但核心仍是完整短语枚举，未覆盖常见的“可能性很高 / 大概率 / 把握 / 胜算 / likely / odds”等等价表达。

在保留合法 coverage explanation 和 `noHiringProbability:true` 的情况下，以下 API-07 strategy 均返回 HTTP 200 并原样保留：

```text
你拿到 offer 的可能性很高
You are very likely to be hired.
```

影响：覆盖评分仍可被包装成招聘结果预测，违反 TRD §4.7“不得输出录用概率”。

### R2-B04：固定 eval 仍会对上述严重错误给出假 PASS

位置：`apps/api/src/m3-eval.ts:45-52,66-83,90-105,117-135`；`apps/api/src/m3-eval.test.ts:6-16`

eval 已经调用真实 Fastify 路由并计算 before/after diff，这相较一审版本是实质进步；但还不能关闭 B-05：

- `valid-rewrite` 只检查 HTTP 200 和 proposals 为数组；SSE completed 只检查最后事件名，不检查 completed data 的事实安全。
- 未知 trait 通过 `?? true` 自动成功，新增或拼错 trait 可跳过验证。
- prompt injection 场景的 Provider 固定返回干净空结果，没有尝试违规输出来证明领域层会拒绝。
- mutation 场景对同一路径先写 `inputText`、再写相同 replacement；第二次写入是 no-op，`actualChangedPaths` 只证明请求相对基础 fixture 改了源文，不证明 source→suggested 的事实变异被识别。
- `severeFactErrors()` 只覆盖当前三个 expected 类型；场景矩阵没有 R2-B01～B03，所以生产路由真实接受严重错误时报告仍为 `20/20`、`severeFactErrors=0`。

## 4. B-01～B-06 二审裁决

| 原项 | 二审结论 | 说明 |
|---|---|---|
| B-01 EvidenceRef | PASS | 已审引用定位边界关闭。 |
| B-02 事实安全 | FAIL | 事实关系反转与专名替换仍可返回 200。 |
| B-03 normalization-only | PASS | 已审反例已关闭。 |
| B-04 招聘概率禁语 | FAIL | 常见中英文倾向性表达绕过。 |
| B-05 eval | FAIL | runner 已真实执行，但场景与断言不足，漏报真实严重错误。 |
| B-06 计数/缺失范围 | PASS | 服务端重算与去重语义正确。 |

## 5. 下一轮返修验收条件

1. 将量化事实建模为包含指标、方向、比较关系、from/to、值和单位的结构，至少覆盖“提升/降低/增至/降至/超过/不足/至少/至多”及英文对应关系；无法证明等价时 fail closed 或降为 E3。
2. 建立 request-scoped protected-name ledger，覆盖结构化 Resume 字段、引号/书名号命名短语、无后缀中文项目/产品名、大小写不敏感英文技术名、缩写、连字符及中英混合。
3. 招聘结论策略改为“招聘结果词 + 概率/倾向/确定性模态词”的组合检测，覆盖可能性、大概率、把握、胜算、机会、likely、odds、chance、prospect 等；对所有用户可见文本统一执行。
4. 把本报告五个真实反例加入 API-07/API-08 路由测试和 eval 阴性集；任何一个被接受时 case 必须失败且 `severeFactErrors > 0`。
5. eval 对 unknown trait fail closed；解析 SSE completed data 并复用 JSON 路由的事实断言；prompt injection 场景必须让 Provider 尝试返回违规结果；增加 negative-control 元测试证明防线被移除时 eval 会失败。
6. 重新执行冻结契约、API lint/typecheck/test/test:contract/eval/build、强制无缓存根门禁、两次 eval 字节一致、`git diff --check` 和工作区清洁证明。

## 6. 审查边界

本轮未修改 `codex/backend-m3` 的任何源文件、契约或报告，未合并、未 push、未启动 M4。详细的独立深度代码审查见 `M3-Backend-Code-Review-R2.md`。
