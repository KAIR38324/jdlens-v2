# UAT-A01-E1 后端交付报告

状态：**定向返修候选，待主持人独立复审**。分支 `codex/uat-a01-sse-cors`；本轮起点 `9533ebc52e84100b15cfbdb973a5e212f02e4723`；实现提交精确 HEAD `754978656408931af27325661747cea7f1772ca5`。包含本报告的最终 HEAD 在交付消息中给出；提交无法在自身内容中包含自身 SHA。

## 反例与根因

主持人在主线 merge commit `88f4011503d1918b8d6004c027f1dbbaccca582d` 的真实 JD 页面复审证实：API-06 SSE 网络响应有 `X-Contract-Version: 2.0.0`，浏览器脚本读取 `response.headers.get('x-contract-version')` 却是 `null`，页面报 `CONTRACT_VERSION_MISMATCH`。冻结客户端确实在 `packages/contract-client/src/client.ts` 的 `checkContractVersion` 中依赖该读取。原因是允许来源的响应缺少 `Access-Control-Expose-Headers`；原始网络头存在不等于浏览器脚本可读。

本轮在原工作树的等价基线 `9533ebc` 上先添加真实 HTTP 回归断言，再运行 `pnpm --filter @jdlens/api exec tsx --test src/uat-a01-cors.test.ts`：2 项测试均因允许来源 API-02 SSE `Access-Control-Expose-Headers: null` 失败。此为服务器响应头的直接反例；浏览器可见性结论来自主持人复审，Node `fetch` 不作为浏览器可见性证明。

## 最小修改与覆盖

`apps/api/src/app.ts` 的既有精确 Origin allowlist 返回头中只增加 `Access-Control-Expose-Headers: X-Contract-Version, X-Request-Id`。同一函数已供 Fastify JSON 和四处 raw SSE 写头调用。`X-Contract-Version` 是客户端版本校验必需项；`X-Request-Id` 仅为非敏感诊断项。没有开放 `*`、credentials、Authorization、任意响应头或任意 Origin，也未改 SSRF、Provider 端点、Key、事件顺序与终态。

`apps/api/src/uat-a01-cors.test.ts` 使用本地真实监听端口、合成 Provider/Key 和冻结 fixture。九条 SSE 路径 API-02/04/06/07/08/09/10/11/12 各自对允许、不允许、无 Origin 的既有 27 个失败终局组合继续断言；新断言要求允许来源严格暴露上述两个头，不允许与无 Origin 的响应不带暴露头。九条路径的 JSON 错误响应逐一要求允许来源带相同暴露头且仍回传 `X-Contract-Version: 2.0.0` 与 `PROVIDER_UNAVAILABLE`。原 API-02 成功 SSE、OPTIONS、健康检查、冻结事件 Schema 与单终态断言保持通过。修复后定向测试 2/2 通过。

## 门禁与边界

在本工作树执行，均退出码 0：

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/contracts run check` | 12 API、107 Schema、118 fixture、breaking baseline 通过 |
| `pnpm --filter @jdlens/api run lint` | 通过 |
| `pnpm --filter @jdlens/api run typecheck` | 通过 |
| `pnpm --filter @jdlens/api run test` | 93/93 通过 |
| `pnpm --filter @jdlens/api run test:contract` | 49/49 通过 |
| `pnpm --filter @jdlens/api run build` | 通过 |
| PowerShell 设置 `TURBO_FORCE=true` 后 `pnpm run check` | lint、typecheck、test、test:contract、build 五阶段通过；Turbo `cache bypass, force executing`，0 缓存命中 |

本轮相对 `9533ebc` 仅改 `apps/api/src/app.ts`、`apps/api/src/uat-a01-cors.test.ts` 及本报告。未改主仓、Web、contract-client、冻结契约、共享包、扩展、根清单/锁文件或主持人文档；生成步骤后 `git status --short` 仍只列本任务文件。最终提交后核验 `git diff --check`、相对起点文件清单和干净工作区。

未运行真实 JD 页面 Chromium 复审、真实外部 Provider 或 UAT-E01 环境排障。主持人需在独立评审树重放页面，确认显示结构化 `PROVIDER_UNAVAILABLE`，再决定 UAT-A01 状态与集成。本文不宣称关闭 UAT-A01。
