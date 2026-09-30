# UAT-A01-E1 最小返修：允许跨域页面读取冻结契约响应头

> 2026-09-30；同一 UAT-A01 A 类缺陷的直接残留。原 raw SSE CORS 修复 `9533ebc` 已以 `88f4011` 合入 main，真实 JD 页面尚未通过。执行者：原 Sol 后端所有者；唯一工作树 `C:\Users\KAIR\.codex\worktrees\uat-a01-sse-cors\JDLENS-V2`，分支 `codex/uat-a01-sse-cors`，返修起点 `9533ebc52e84100b15cfbdb973a5e212f02e4723`。

## 必读与边界

读 `AGENTS.md`、PRD、后端 TRD、M0 冻结报告、`UAT-TRACKER.md`、`UAT-A01-Backend-Integration-Review.md`、本提示词和 `packages/contract-client/src/client.ts` 版本校验段。主线已包含原修复，Sol 继续在自己干净的原工作树与原分支做同一问题的 E1 定向返修，不切分支、不 reset/rebase/stash；只修改 `apps/api/**` 与本轮自有交付报告。不碰 Web、contract-client、冻结契约、共享包、根清单/锁文件、主持人文档和其他模型工作树。你不是独自占有仓库，Luna 正在另一棵树测试；不要撤销别人改动。

## 固定反例与目标

现有 `corsHeaders(request)` 精确 Origin allowlist 已让 raw SSE 正文在浏览器中可读，但没有 `Access-Control-Expose-Headers`。真实 Web production build + 本地真实 API 的 JD 详情页点击「开始分析」后，网络响应 `X-Contract-Version=2.0.0`，页面 JS `response.headers.get('x-contract-version')=null`，于是界面报 `CONTRACT_VERSION_MISMATCH`，而不是保留 Provider 的结构化 `PROVIDER_UNAVAILABLE`。这是同一个已登记 UAT-A01 核心路径阻塞，不是新增功能。

最小修复：在**允许 Origin** 的 CORS 响应里明确暴露冻结客户端需要读取的 `X-Contract-Version`（可一并暴露非敏感诊断 `X-Request-Id`），覆盖 raw SSE 与普通 JSON；拒绝/无 Origin 不获得任何 CORS 许可。保持精确 allowlist、`Vary: Origin`、OPTIONS、契约头、事件顺序/终态、Key/隐私与 SSRF 不变量。不要开放 `*`、credentials 或秘密/任意响应头。

## 交付门禁

1. 扩展 `apps/api/src/uat-a01-cors.test.ts`：先证明主线 `88f4011` 的允许来源响应缺少 expose 头，再断言 API-02/04/06/07/08/09～12 的 SSE、JSON 允许来源暴露 `X-Contract-Version`；拒绝/无 Origin 仍无许可。保持原 27 个路由/Origin 组合与成功/失败终局通过。
2. 主持人会在独立评审树重放同一真实 JD 页面 Chromium 反例，要求页面显示结构化 `PROVIDER_UNAVAILABLE`，不再是 `CONTRACT_VERSION_MISMATCH` 或 `NETWORK`；执行者不得以 Node fetch 的原始响应头替代浏览器结论。
3. 执行冻结契约、API lint/typecheck/test/test:contract/build 和 `TURBO_FORCE=true pnpm run check`，记录退出码、测试数、零缓存、`git diff --check`、精确 HEAD 与工作区清洁。只用合成数据/Key，不触真实 Provider。
4. Conventional Commit 原子提交最小实现、测试和 `docs/prd-v2/UAT-A01-E1-Backend-Delivery-Report.md` 后停止；不 merge、不 push、不部署、不启动 QA-2，不自称 UAT-A01 已关闭。主持人独立复审和主线集成。
