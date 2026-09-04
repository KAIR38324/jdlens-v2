# JDLens V2 Frontend M2 集成复审 R2（定向收口）

> 日期：2026-09-04（Asia/Shanghai）  
> 候选：`codex/frontend-m2@af522e2be82ad7d3c71e82fc2bf1bbbaf325fa38`  
> 返修提交：`6ae495b fix(domain,contract-client,local-data,mock-server,web): close M2 R1 review items A01-A04`、`af522e2 docs(prd-v2): add M2 R1 rework closure evidence to frontend delivery report`  
> 首审报告：`M2-Frontend-Integration-Review.md`（登记 M2-FE-A01～A04）  
> 复审者：临时集成负责人 Kimi（本会话，经用户 2026-09-04 指定为独立复审者；功能所有者为原 Kimi K3 作者会话，两会话角色分离）  
> 工程门禁与行为探针由主持人委派的执行助手并行复核，探针方案由主持人按首审反例设计，结论由主持人独立核对  
> 裁决：**PASS / FEATURE-COMPLETE / REVIEWED**

## 1. 复审范围

按首审锁定边界，本轮只验证 M2-FE-A01～A04 及其直接回归面，不重新打开无限视觉、a11y、性能或开放式攻击审查。

## 2. 候选身份与边界

- 分支 `codex/frontend-m2`，起点 `7d181fb`，候选 HEAD `af522e2`；复审前后工作树干净，`git diff --check` 通过。
- 相对首审候选 `802765c`，变更仅涉及 `apps/web/**`、`packages/domain/**`、`packages/contract-client/**`、`packages/local-data/**`、`packages/mock-server/**` 和 M2 交付报告，均属本阶段允许写域。
- `packages/contracts/**`、`apps/api/**`、根 manifest、`pnpm-lock.yaml`、`turbo.json`、`tsconfig.base.json`、`eslint.config.mjs` 零改动，无新增依赖。

## 3. 工程门禁（独立复跑，全部通过）

- 冻结契约：12 APIs、107 Schemas、118 fixtures，breaking check PASS。
- 包级：domain 127/127、contract-client 28/28、local-data 127/127、mock-server 58/58、web 229/229；五包 lint/typecheck 全部 PASS；web production build PASS。
- Playwright E2E：**59/59**（58 回归 + A03 新增 test 7）。运行环境备注：本机 shell 默认 `HTTP_PROXY=127.0.0.1:7897` 会劫持 loopback 就绪探测（playwright.config.ts 已有注释预见），清空代理环境变量后全绿；非交付缺陷。
- `TURBO_FORCE=true pnpm run check`：typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached；lint 首轮 8/8 中唯一失败项全部位于并行复审探针的未跟踪临时目录（`.review-probes/`），探针清除后复跑 lint **8/8、0 cached** 通过。已跟踪文件全程零改动。

## 4. M2-FE-A01～A04 定向复核（主持人设计的独立探针，非交付方测试复述）

### M2-FE-A01：CLOSED

决策改为纯意图：`recordFragmentDecision()` 只更新 decision 记录，`finalizeImportReview()` 是唯一归并点。独立探针在 domain 层用真实状态机构造 review 状态验证：decide(include) 后 reviewDraft 零改动；include→commit 片段恰出现一次（首审双份 bug 不复现）；include→exclude→commit 零残留；remap A→B 只落最终字段；include→exclude→include 往返后仍恰一次；pending 片段默认 included 进附加信息（F03-AC04 不丢内容）。

### M2-FE-A02：CLOSED

`buildHeaders(auth, extra)` 仅在 `auth: true` 时解析 Key 通道。独立探针用抓头桩 + 冻结夹具响应逐一调用 API-01、streaming AI 操作、API-03、API-05、health/live、health/ready：AI 路由携带 `Bearer`，非 AI 路由的 headers 中 `Authorization` **键不存在**，且 `getAuthToken` 对非 AI 路由调用计数为 0；异步（Promise）Key 通道结论一致。

### M2-FE-A03：CLOSED

`buildConfirmedFields()` 只发送契约可表达的标量字段，数组/对象不再 JSON 字符串化。双层独立验证：

- domain 层：全字段 source=user 的 JD 只产出 company/location/title 三个标量确认。
- 真实后端路由（本工作树冻结未动的 apps/api + 桩 Provider）：标量确认 happy path 返回 200 且数组字段以真数组返回；对抗重放首审反例（字符串化数组 vs 真数组）仍稳定 502 `PARSE_AI_OUTPUT_INVALID`——证明修复是前端少发，后端事实防线完好。
- 本地保护保留：7 个 source=user 字段在 `diffJdAnalysis` 全部 `protectedUserEdit=true`，显式采纳也不覆盖用户值。

### M2-FE-A04：CLOSED

`BusinessGateway.deleteEntityGraph()` 单事务全有或全无：写入前在事务内重读全部实体做存在性/revision CAS/FK 指向校验，任一不符整体 abort。独立探针（fake-indexeddb 真实执行）验证：第二个 dependent revision 冲突时零变更、零广播、无伪 undo（首审部分写入不复现）；成功路径 undo 覆盖全部 dependent + JD；`beforeCommit` 注入故障时含 transitive dependent 的整图与搜索索引原样回滚；FK 已不指向目标的 dependent 触发 abort 而非静默跳过；广播只在成功提交后发出。

## 5. 回归与遗留

- F03/F06/F07/F12、M1 回归、冻结契约、包级门禁、59 项 Playwright 和根门禁均无回归。
- 首审 §5 非阻塞观察项（API-06 未覆盖五字段的 Decision Request 候选、`sourceUrlHash` 回填、跨浏览器人工打印、屏幕阅读器人工验证）维持原处置，进入 M5 Hardening Backlog / 后续裁决，不阻塞本轮收口。

## 6. 裁决

Frontend M2 裁决为 **PASS / FEATURE-COMPLETE / REVIEWED**。候选 `af522e2` 达到可合并标准；是否本地合并由用户授权后执行，合并前不得启动 Frontend M3。
