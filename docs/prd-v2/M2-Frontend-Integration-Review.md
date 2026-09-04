# JDLens V2 Frontend M2 集成复审

> 日期：2026-09-04（Asia/Shanghai）
> 候选：`codex/frontend-m2@802765c7ff21b74c4d0e796c2d2a6ca636cd211f`
> 起点：`7d181fb`
> 裁决：**CHANGES_REQUIRED**

## 1. 结论

Frontend M2 的功能覆盖、视觉证据、自动化门禁和责任边界已达到正式候选标准，但独立复审在 F03、F07 和 F12 的真实执行路径中复现 4 个 A 类问题。当前候选不能合并，也不能记录为 `PASS / FEATURE-COMPLETE`，Frontend M3 继续禁止启动。

本轮已经完成一次完整深审。返修范围固定为 M2-FE-A01 至 M2-FE-A04；下一轮只验证这四项及直接回归，不重新打开无限视觉、a11y、性能、同义词或开放式攻击审查。

`JdAnalysisResult` 未覆盖 location、employmentType、seniority、department、salaryRange 是冻结 API-06 的既有能力边界，不要求 Kimi 自行改契约，也不作为 M2 当前阻塞。若未来需要 AI 填充这些字段，应由主持人另行裁决 Decision Request。

## 2. 候选身份与责任边界

- 分支：`codex/frontend-m2`
- 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m2`
- 起点：`7d181fb`
- 候选 HEAD：`802765c7ff21b74c4d0e796c2d2a6ca636cd211f`
- 共 15 个提交，变更 106 个文件，集中在 `apps/web/**`、`packages/domain/**`、`packages/local-data/**`、`packages/ui/**` 和 M2 报告/证据。
- `packages/contracts/**`、`apps/api/**`、根 manifest、`turbo.json` 与 `pnpm-lock.yaml` 相对起点零改动。
- 候选在复审门禁结束后工作区干净，`git diff --check` 通过。

## 3. 独立通过的工程与浏览器门禁

- 冻结契约：12 APIs、107 Schemas、118 fixtures，lint/validate/breaking check 全部通过。
- `packages/domain`：lint、typecheck、120/120 tests 通过。
- `packages/local-data`：lint、typecheck、122/122 tests 通过。
- `apps/web`：lint、typecheck、228/228 tests、production build 通过。
- Playwright：M1 + M2 共 58/58，通过三视口、键盘、自动 a11y 和视觉证据流程。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`。
- 抽查导入、JD 详情、设置和国际化模板的已跟踪截图，没有发现 A 类视觉故障。

这些绿色门禁没有覆盖“先点击决策、后最终提交”的组合状态、Key 的按路由最小披露、数组/对象字段的真实 API-06 重分析，以及多实体删除中途失败，因此不能替代以下行为复现。

## 4. A 类阻塞清单

### M2-FE-A01：导入片段在选择时已写入草稿，最终提交又重放一次；改为排除也不会撤销已写内容

代码位置：

- `apps/web/app/app/resumes/import/_components/ImportClient.tsx:452` 的 `onDecide()` 在用户选择“包含”或映射字段时立即调用 `applyFragmentDecision()` 修改 `reviewDraft`。
- 同文件约 `:507` 的 `commit()` 又调用 `finalizeImportReview(current.reviewDraft, fragments, decisions)`。
- `packages/domain/src/import-review.ts:400` 的 `finalizeImportReview()` 会再次应用全部非 pending 决策。

独立直接执行单片段流程得到：

```json
{"afterClick":["唯一片段"],"afterCommit":["唯一片段","唯一片段"]}
```

同一状态模型还允许用户先“包含/映射”、再改为“排除”：第二次操作只更新 decision 记录，先前合入 `reviewDraft` 的内容不会撤销，最终 Resume 仍保留用户明确排除的片段。

这会在 F03 核心建档路径中静默重复或错误保留用户内容，属于 **A 类（用户数据静默损坏 + 核心 happy path 失败）**。

### M2-FE-A02：全局客户端把 BYO Key 发送给 API-03、API-05 和 health 等非 AI 请求

代码位置：

- `apps/web/app/app/_lib/runtime.ts:87` 创建单一全局 contract client，并把 `resolveRequestApiKey` 作为统一 `getAuthToken`。
- `packages/contract-client/src/client.ts:250` 的 `buildHeaders()` 对所有请求取 token。
- API-03、API-05 和 health 也复用同一 header 构造路径。

独立使用合成 Key 捕获请求头，得到：

```json
[
  {"url":"http://127.0.0.1:4010/api/v2/web/jds:fetch","authorization":"Bearer SYNTHETIC_KEY"},
  {"url":"http://127.0.0.1:4010/health/live","authorization":"Bearer SYNTHETIC_KEY"}
]
```

因此用户激活 Provider 后，文件解析、JD URL 抓取和健康检查等不需要 Provider Key 的路由也会收到原始 Key。后端忽略某个路由的 Authorization 并不能消除前端已经发生的过度披露。

这违反 Key 最小披露和责任边界，属于 **A 类（隐私/Key 泄漏与可利用攻击面）**。

### M2-FE-A03：用户编辑技能、职责或经验年限后，API-06 重新分析会稳定返回 502

代码位置：

- `packages/domain/src/jd.ts:574` 的 `buildConfirmedFields()` 为适配冻结的 primitive map，把数组和对象字段 `JSON.stringify()` 成字符串。
- 已合入后端的 API-06 事实保护按真实结果类型比较；结果数组/对象与上述字符串不可能相等。
- `apps/web/app/app/jds/[id]/_components/JdDetailClient.tsx` 允许编辑 hardSkills、softSkills、responsibilities 和 experienceYears，并把这些字段纳入重新分析。

独立真实 API-06 路由复现：请求把 `confirmedFields.hardSkills` 设为字符串 `"[\"TypeScript\"]"`，Provider 返回契约合法数组 `["TypeScript"]`，结果为：

```json
{"status":502,"code":"PARSE_AI_OUTPUT_INVALID","confirmed":"[\"TypeScript\"]","candidate":["TypeScript"]}
```

现有 E2E 只覆盖标量 title，未覆盖列表或对象编辑。该问题使 F07 的正常“人工修正后重新分析”核心路径失败，属于 **A 类（核心 happy path 实质失败）**。

返修必须保持冻结契约不变。一个可接受的最小方向是只把契约可表达的 primitive 字段发送为 `confirmedFields`，对数组/对象继续用前端本地 source=`user` 保护和差异审核；也可采用其他契约兼容且有真实路由证明的有界方案。

### M2-FE-A04：带关联实体的 JD 删除/解绑不是原子操作，中途失败会留下无撤销的半完成数据

代码位置：

- `apps/web/app/app/jds/_components/JdsClient.tsx:128` 起的关联删除流程逐个更新或删除 dependent，最后才处理 JD。
- detach 模式中，若后一个 dependent 出现 revision 冲突，函数直接返回；前面已经解绑的实体不会回滚，也没有生成 undo。
- delete-with-children 模式逐个永久删除子实体，再删除 JD；任一步抛错都会留下部分实体已删、部分仍在的状态。
- `packages/local-data/src/gateways/business.ts` 的单实体 `update/remove` 事务只覆盖各自实体和 search document，不构成图级事务。

当前 undo payload 只在整个循环成功后建立，故部分失败既会静默改变/删除用户数据，又没有可恢复入口。现有测试只覆盖全部成功的一条 dependent 和无 dependent 的 undo，没有覆盖第二个实体冲突或删除中途失败。

这属于 **A 类（用户数据静默部分覆盖/删除，且不可恢复）**。

## 5. 非阻塞观察项

- 冻结 API-06 暂不生成 location、employmentType、seniority、department、salaryRange；保留为后续 Decision Request 候选，不得由 Kimi 自行改契约。
- 旧数据若缺失 `sourceUrlHash` 的回填完整性、真实 PDF 跨浏览器人工打印、NVDA/VoiceOver 人工验证及非阻断视觉细节进入后续 Hardening/UAT，不阻止本轮功能返修收口。
- 测试中的 jsdom navigation “Not implemented” stderr 是既有测试环境噪声；测试本身通过，本轮不列为 A 类。

## 6. 下一次定向复审

Kimi 只需在原工作树修复 M2-FE-A01 至 M2-FE-A04，并补充能在修复前失败、修复后通过的回归证据。下一次复审只验证：

1. 片段选择、改选、排除与最终 commit 只有一个权威归并点；没有重复、幽灵保留或丢失。
2. 原始 BYO Key 只发送给确实需要 Provider 鉴权的 AI API；API-03、API-05、health 及其他非 AI 路由均无 Authorization。
3. 编辑标量、数组和 experienceYears 后的真实 API-06 重分析均能成功，同时保留用户字段不可被 AI 静默覆盖的保护。
4. 多 dependent 的 detach/delete 在任一 CAS 冲突或异常时全有或全无；失败不留下部分变更，成功后的 undo 仍完整。
5. F03/F06/F07/F12、M1 回归、冻结契约、前端包级门禁、58 项 Playwright 和强制无缓存根门禁无回归。
6. `packages/contracts/**`、`apps/api/**` 和锁文件零改动，候选工作树干净。

四项关闭后停止扩大审核范围，再裁决 Frontend M2 是否达到 `PASS / FEATURE-COMPLETE`。
