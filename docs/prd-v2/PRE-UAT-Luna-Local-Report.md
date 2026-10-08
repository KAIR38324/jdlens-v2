# Luna QA-A 本地简历用例报告（T01–T12）

日期：2026-10-08
工作树：`C:\Users\KAIR\.codex\worktrees\pre-uat-luna-suite\JDLENS-V2`
分支：`codex/pre-uat-luna-suite`
基线 HEAD：`0fd41014959e7ffaa3c7379f096031519f3f15b7`

## 执行摘要

- `pnpm --filter @jdlens/web run build:e2e`：退出码 0。
- `pnpm --filter @jdlens/web run test:e2e`：Chromium 130 passed、0 failed，退出码 0，用时 6.2 分钟。
- 五项新增用例的有效最终结果：T07 full-document、SPA 两条均 FAIL；T08 双标签 CAS 与写失败重试两条 PASS；T11 PASS。最初整文件运行 2 passed、3 failed、退出码 1（当时 T08 文案断言与 T11 注入夹具尚未修正）。T11 最终隔离复跑 1 passed、退出码 0，严格核验 metrics 请求状态 `[503, 200]`。T07 P0 缺陷候选编号为 `QA1-A01`。
- Web 包门禁：`pnpm --filter @jdlens/web run lint`、`typecheck`、`test`、`build` 均退出码 0；unit test 为 38 files / 484 passed。最终新增五项 Playwright 用例静态发现成功；各自实际结果见下表与执行记录。
- 定向第一次运行由测试夹具的 label locator 歧义导致失败：`getByLabel("个人总结")` 同时匹配输入框和预览 region。已将定位器改为 textbox role 后重跑；第一次失败不计为产品缺陷。
- 完整基线和定向测试均由 Playwright 管理进程；结束时 3100/4010 无监听进程。基线生成的已跟踪截图/perf 文件已恢复到 HEAD。
- 本轮只跑 Mock Server E2E，没有执行真实 Fastify API 导入/解析链路；自动化不代表人工读屏或真实 AI 厂商验证。

## 用例追溯矩阵

| ID | 依据与风险 | 本轮现有覆盖/实际结果 | 缺口与新增用例 |
|---|---|---|---|
| T01 | F01 首次进入及 API 故障隔离 | `visual-a11y.spec.ts` Landing 多视口、axe、JS 禁用冒烟；完整基线通过。 | 首次 CTA 到工作台、断 API 后 Landing 状态的完整链路未单独断言；部分覆盖，真实 API 故障未测。 |
| T02 | F02 向导恢复、空工作经历、校验 | `m1-flow.spec.ts` 2、2b、2f-1 至 2f-4 覆盖恢复步骤/字段、即时刷新和半填草稿；基线通过。 | “暂无工作经历”与冲突日期逐字段纠错组合没有独立 E2E 判据；部分覆盖。 |
| T03 | F02 AI 辅助的拒绝/采纳边界 | `m1-flow.spec.ts` 9、9a、9b、9c、9d 覆盖 Mock 候选审核、失败、取消和无证据安全；基线通过。 | 真实 API/Provider 链路未测；拒绝、手工修改再采纳的每种路径未全部独立覆盖。 |
| T04 | F03 PDF/DOCX 导入证据及校对 | `m2-import.spec.ts` 合法 PDF Mock 导入、结构化失败保留原文、人工归类、确认建档；基线通过。 | 本套 E2E 合法文件路径仅 PDF；真实 API 的 DOCX 端到端校验未执行。 |
| T05 | F03 损坏/加密/无文本/超限及取消不写入 | `m2-import.spec.ts` 加密、扫描无文本、伪装签名、超 10MB 拒绝、取消零实体、校对阶段刷新恢复；基线通过。 | 未逐一覆盖全部损坏/文件大小边界组合；本地自动化现有异常覆盖较强，真实 API 日志正文检查不在本线运行。 |
| T06 | F05 两字段保存与刷新一致性 | `m1-flow.spec.ts` 4 覆盖个人总结自动保存后刷新；RS2 覆盖排序持久化；基线通过。 | 单个测试没有明确断言两个字段同时保存且无部分回滚；部分覆盖。 |
| **T07** | **PRD §7.5，未保存离开不得静默丢输入（A 类）** | 新增 `pre-uat-local-t07.spec.ts` 两条：full-document navigation 以及编辑器侧栏 Next Link SPA navigation；两条各复跑过两次。 | **FAIL / QA1-A01。** Full-document 路径没有 `beforeunload` dialog（期望 1，实际 0）；SPA 路径没有浏览器或应用内确认，Link 导航可离开编辑器。取消后的保留/继续保存断言因无提示而无法到达。没有断言强制杀进程后恢复未保存数据。 |
| T08 | F05 双标签冲突不得覆盖；写失败保留草稿 | `m1-flow.spec.ts` 2e、2g 验证向导草稿 CAS；`m4-applications.spec.ts` 验证应用 CAS 冲突；编辑器 Vitest `editor.test.tsx` 直接验证保存失败内存保留/重试及 CAS 冲突；相关基线通过。 | 新增两条浏览器用例均通过：同一 IndexedDB 的两编辑器标签页旧 revision 冲突且库内仍为 A 的最新摘要；注入一次 `IDBObjectStore.put` 配额错误后，内存值保留、库内值仍旧，重试并刷新后新值存在。 |
| T09 | F05 隐藏/排序/撤销重做与模板不改正文 | `rs2-editor.spec.ts` 覆盖折叠、栏目/条目排序、键盘替代、撤销/重做、保存刷新；`m2-templates.spec.ts` 覆盖十五模板切换与撤销；基线通过。 | 所有动作合并在一条长文档中的完整组合未单独执行；现有核心状态不变量有覆盖。 |
| T10 | F05/F06 预览、纸张、PDF 内容质量 | `rs1-paper.spec.ts`、`m3-export.spec.ts`、`rs3-templates.spec.ts` 覆盖中英/长文、A4/Letter、跨页与 PDF 文本/页数一致；基线通过。 | 无本地场景缺口；Poppler 独立提取仅在宿主工具可用时执行（该套件会如实跳过）。 |
| T11 | F05 导出失败保留编辑内容并允许重试 | `m3-export.spec.ts` 覆盖导出门禁、版式警告、真实 PDF 成功路径；基线通过。 | **PASS，最终隔离用例**：仅在 T11 `test.describe` 设 `serviceWorkers: "block"`；第一次 metrics 请求合成 503，确认失败可见且预览摘要仍在；第二次实际请求 200 并下载 PDF。断言 HTTP 状态序列为 `[503, 200]`。之前绕过 SW 的两次失败作为测试夹具调试，不计产品结果。 |
| T12 | F04 资产依赖、删除确认、撤销关系恢复 | `m1-flow.spec.ts` 8 覆盖资产搜索、归档/恢复、删除与会话撤销；`m2-jd.spec.ts` 覆盖关联依赖提示与撤销；基线通过。 | 简历母版—定向版本—投递三者完整关系图的删除/解除关系组合未单独覆盖；已有资产删除路径通过。 |

## QA1-A01 缺陷复现

- 前置：全新 Playwright Chromium profile；通过真实七步向导创建合成母版，字段摘要初始值为“已保存的初始摘要。”；UI 显示编辑器保存状态“已保存”。
- 操作：把“个人总结”改成 `QA-A01 合成未保存末次输入`，观察 UI 进入“保存中”后，立即由浏览器执行 full-document 导航到 `/app/resumes`。
- SPA 操作：另建合成母版，填写 `QA-A01 合成 SPA 未保存末次输入`，确认“保存中”后点击“← 资产库”。该路径独立核验原生确认事件或应用内对话框。
- 预期：浏览器展示离开确认；取消后仍停留编辑器、末次输入仍在且可保存；保存后刷新仍存在。
- 实际：full-document 两次运行均在 5 秒内未触发 `beforeunload` dialog（计数 0）。SPA 两次运行均未发现浏览器确认或应用内对话框，Next Link 导航离开编辑器。两条取消后保留断言都因确认缺失而不可达；保存后的正向重开由既有 `m1-flow.spec.ts` 4 覆盖并在全量基线通过。
- 复跑：`pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-local-t07.spec.ts`（T07 两路径共运行两轮）。
- 证据：本机忽略的 Playwright `test-results` 保留两条 T07 trace（不入库）；full-document trace 为 `pre-uat-local-t07-T07-canc-85316-or-keeps-the-draft-editable-chromium/trace.zip`，SPA trace 为 `pre-uat-local-t07-T07-canc-883a5-on-keeps-the-draft-editable-chromium/trace.zip`。首次 locator 歧义上下文属于夹具错误，未作为产品缺陷证据。
- 影响：PRD 明确要求离开未保存表单时提示；普通浏览器离开可以静默离开，可能丢失尚未持久化的最新输入。建议主持人作为 A 类候选独立复核。

## 新增用例执行记录

- T08 双标签 stale revision：PASS。共享 IndexedDB 下 A 先保存、B 用旧 revision 保存；B 弹冲突，内存保留 B 文本，直接读取 IndexedDB 仍为 A 的最新摘要。
- T08 写失败/重试：PASS。对 `resumes` object store 的首次 `put` 注入 `QuotaExceededError`；UI 报“保存失败（草稿未丢失）”，内存值为新文本、IndexedDB 为旧文本；点击重试后保存状态成功，刷新仍为新文本。首轮失败仅是断言未包含 UI 实际的“（草稿未丢失）”后缀，修正后通过。
- T11：PASS，最终命令 `pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-local-t07.spec.ts --grep "T11 PDF"`，1 passed、0 failed、退出码 0（12.4s Playwright 总耗时，测试 4.4s）。首请求 503 后 UI 错误可见且预览正文保留；重试请求实收 200，浏览器触发 PDF 下载。仅 T11 测试 describe 阻止 Service Worker，以保证 page route 注入可观察；T07/T08 沿用默认浏览器设置。
- T11 注入诊断 trace 位于本机忽略产物 `apps/web/test-results/pre-uat-local-t07-T11-a-tr-3a70e-d-a-retry-downloads-the-PDF-chromium/trace.zip`；其中的 200 响应对应最终 PASS 前两次尚未阻止 Service Worker 的测试夹具试跑，不当作最终成功请求证据。最终 PASS 由状态序列断言给出。

## 修改与工作区边界

新增文件仅有 `apps/web/e2e/pre-uat-local-t07.spec.ts` 和本报告。未改生产代码、现有测试、配置、锁文件、冻结契约、主持人文档或其他工作树。测试使用的输入均为合成内容，没有使用真实简历、真实 Key 或真实 Provider。

交付状态：**BLOCKED BY DEFECTS**（QA1-A01 待主持人复核）；本分支不是用户试用放行结论。

## 第二轮补充：T04 DOCX 真实 API 链路与 T06 双字段持久化

- 静态覆盖复核：现有 `m2-import.spec.ts` 注释写明 PDF/DOCX，但唯一合法上传常量和全流程用例实际是 PDF，且 API-03/04 都由 Mock Server 场景响应；真实 Fastify 的 DOCX 解析目前仅由 API 单元/契约测试覆盖，没有真实 Web→Fastify→校对→建档的浏览器闭环。
- T06 既有 `m1-flow.spec.ts` 用例 4 对向导生成数据只编辑个人总结后刷新；RS2 有排序/状态保存后刷新，但没有同一编辑器会话内两字段一起确认保存、revision 前进且刷新和重新打开都一致的明确断言。
- 新增 `apps/web/e2e/pre-uat-local-t04-t06.spec.ts`：T04 使用合成 DOCX，真实 Fastify API-03 解析及 API-04 校验流程，由仅供测试进程启动的合成 Provider 返回与解析原文一致、带有效 block evidence 的结构化结果；测试继续检查原文、字段证据、未归类片段的显式归类、确认后唯一母版。浏览器请求通过局部 route 代理至隔离 Fastify 端口 4011；Mock Server 4010 仅是 E2E runner 必需的占位 webServer，不应收到这些 API 请求。
- 新增 T06 同时改写个人总结和邮箱，等待 UI “已保存”，核对 IndexedDB revision 严格递增且两个值同时落库；刷新当前页并新开标签重开同一母版，核对两个值和最终 revision 快照一致。
- 第二轮运行记录：第一次定向命令是在残留普通构建上运行，trace 显示 parse POST 实际发往 `http://127.0.0.1:3100/api/v2/files/resumes:parse`，没有命中自有 Fastify route；页面报告缺失契约响应头。判定为构建环境夹具失败，不是产品结果。`pnpm --filter @jdlens/web run build:e2e` 随后退出码 0。
- 新构建后定向命令 `pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-local-t04-t06.spec.ts`：1 passed、1 failed、退出码 1。T06 双字段持久化 PASS（4.5s）。T04 确认 route 只转发 `/api/v2/files/resumes:parse` 与 `/api/v2/ai/resumes:structure`，Fastify 两响应均 HTTP 200、`X-Contract-Version: 2.0.0`；但页面收到 `PARSE_AI_OUTPUT_INVALID`，没有到校对/建档。该次 fake Provider 为教育/技能条目提供了 UUID itemId，而源 DOCX 未包含 UUID 数字事实；API `containsOnlySupportedFacts` 会检查整个 `draft` 的事实。现有 API 契约测试 `apps/api/src/m2.contract.test.ts` 的 `safeApi04()` 为避免同类问题，将完整 `JSON.stringify(result.draft)` 纳入源 block 后再验证，佐证这是 Provider 夹具输出与原文不匹配，不是 API/产品缺陷。
- 最后一次浏览器尝试前，夹具已改为完整冻结 schema 形状（显式 `ContractValidator.assert("ResumeStructureResult", value)`），education/skills 留空并改成两条有效来源片段供用户分别映射；按主持人要求暂不复跑。故 T04 浏览器端到端仍标记 **NOT VERIFIED**，不能记 PASS 或产品 FAIL。最近一次 T04 trace 位于忽略目录 `apps/web/test-results/pre-uat-local-t04-t06-T04--cbeff--review-and-resume-creation-chromium/trace.zip`，仅作本机诊断、不入库。
- 静态修正后的 T04 fixture 将 DOCX 原文与 Provider 的学校、专业、技能和摘要字段逐项对应；education/skills 已结构化到 draft，`fieldEvidence.itemId` 保持真实 parse blockId，另留 `待完善项目` 一条非必填片段供用户操作归类，不再依赖归类决定填补必填字段。已增断言检查学校/技能值及片段“并入附加信息”操作后才可建档。
- 无浏览器/端口的直接领域对照 `pnpm --filter @jdlens/api exec tsx ../web/e2e/pre-uat-local/validate-fastify-provider.ts` 退出码 0：正向合成 Provider 经 `AiM2Service.run("API-04", ...)`、冻结 `ContractValidator.assert("ResumeStructureResult", ...)` 与原文 evidence/fact 校验成功；draft 含 1 条 education、1 条 skills，姓名 `林示例`，1 条 evidence 的 `itemId` 与真实源 blockId 一致，1 条有来源块的未归类片段。
- 同脚本 API 层阴性探针仅将 education/skills draft `itemId` 换为普通数字 UUID（分别为 `12345678-1234-4234-8234-123456789012`、`98765432-9876-4876-8876-210987654321`），其余 DOCX 原文、结构化文字、真实 blockId evidence 与片段均不变。变更结果先通过 `ResumeStructureResult` schema 校验，但 `AiM2Service.run("API-04", ...)` 两次生成后稳定返回 `PARSE_AI_OUTPUT_INVALID`，退出码 0（探针断言预期错误码及两次尝试）。这是**产品缺陷候选 / B 类观察**：语义事实验证似乎把实体 UUID 中的数字当作简历事实；可能误拒合法的真实 Provider 输出。该结论来自直接服务调用，不是浏览器/网络夹具差异，需主持人复核严重度与是否安排独立修复树。
- 主持人独立复跑最终自有测试：`pre-uat-local-t04-t06.spec.ts` **2/2 PASS**（T04 4.9s，T06 4.2s）；T04 通过真实 Fastify API-03/04、原文/字段 evidence 校对、结构化学校与技能字段核对、待归类片段操作及母版建档；T06 双字段保存、刷新及新标签重开一致。3100/4010/4011 均已释放。此结果是主持人独立浏览器运行，不是本轮 API 直接脚本的替代。
- T04 正例只证明当前合成 Provider 使用的字母型固定 UUID 可通过，不代表真实 Provider 的普通 UUID 普遍通过。数字 UUID 阴性探针另行登记为 **QA1-A02 产品缺陷**：结构上合法的 UUID 被 API-04 的原文事实验证拒绝，可能影响真实导入；后端独立修复树已派发。此前 `PARSE_AI_OUTPUT_INVALID` 夹具误报由 UUID 不属于原文导致的结论已被此对照试验细化：内容/evidence 相同，仅 itemId 数字性改变即失败，因此不能归为单纯夹具问题。主持人负责裁决等级与跟踪修复。
- 前述“归类必填片段后按钮禁用”属于结构化字段缺失时的夹具设计问题，不登记为产品缺陷；最终 T04 fixture 已在模型输出中结构化必填教育/技能字段，并保留一个非必填片段用于人工操作验证。
- 浏览器命令退出时已确认 3100/4010/4011 均无监听进程。最终自有变更后的 Web lint/typecheck、API typecheck 与 Playwright `--list` 均退出码 0；全量基线仍是上一轮 130/130，本轮未重跑。T04 仍等主持人独立浏览器复核。
