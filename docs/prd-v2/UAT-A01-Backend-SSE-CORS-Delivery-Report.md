# UAT-A01 后端 SSE 跨域定向返修交付报告

状态：**候选，待主持人独立复审**。工作树 `C:\Users\KAIR\.codex\worktrees\uat-a01-sse-cors\JDLENS-V2`，分支 `codex/uat-a01-sse-cors`，起点 `38070b24d1fd459cd760e5cbd196b7fe165348c3`。实现提交的精确 HEAD 为 `66d4833eab62165a792bd41ec8332eacdff84a5f`；包含本报告的最终交付 HEAD 由交付消息中的 `git rev-parse HEAD` 给出（提交不能在自身内容中写入自身 SHA）。

## 根因与修改

`apps/api/src/app.ts` 的四处 SSE 路由族调用 `reply.hijack()` 后直接 `reply.raw.writeHead()`。Fastify `onRequest` 已在 reply 上设置 allowlist CORS 头，但原始响应只写了契约和 SSE 头，浏览器拿不到允许的 Origin，因而把 API-06 的结构化 `failed` 终局表现为网络失败。

将原有精确 allowlist 判断整理为同一个 `corsHeaders(request)`：仅当请求 Origin 与运行时配置中的某一项**完全相等**时返回 `Access-Control-Allow-Origin`、`Vary: Origin`、既有允许方法/头与预检缓存配置。Fastify JSON/OPTIONS/健康检查响应和四处 raw SSE 写头均使用该函数。无 Origin 或未允许 Origin 返回空头集合；没有通配符、credentials、任意 Origin 反射或不受控请求头复制。契约头、SSE 内容类型、事件顺序、终态、取消及错误映射均未改。

## 真实 HTTP 证据

`apps/api/src/uat-a01-cors.test.ts` 使用 `app.listen({ port: 0, host: "127.0.0.1" })` 和 `fetch`，受控合成 Provider、冻结请求 fixture、合成 Bearer 值，无真实 Provider、Key 或简历。修复前运行该测试，允许 Origin 的 API-02 SSE 返回 HTTP 200、`text/event-stream`，但 `Access-Control-Allow-Origin: null`；成功 SSE 测试同样因缺头失败。修复后同一真实 HTTP 测试 2/2 通过。

| 响应 | 基线 | 修复后 |
|---|---|---|
| 允许 Origin 的真实 SSE `Access-Control-Allow-Origin` | 缺失（Fetch `headers.get` 为 `null`） | `https://app.example.test` |
| 允许 Origin 的真实 SSE `Vary` | 缺失 | `origin` |
| 允许 Origin 的真实 SSE 方法/头 | 缺失 | `GET, POST, OPTIONS`；`Accept, Authorization, Content-Type, X-Contract-Version, X-Request-Id` |
| 禁止或无 Origin 的真实 SSE CORS 许可 | 缺失 | 缺失 |
| 允许 Origin 的 OPTIONS | 204，精确 Origin | 204，精确 Origin |
| 禁止 Origin 的 OPTIONS | 403 | 403 |

回归逐一请求 API-02、04、06、07、08、09、10、11、12 的实际 SSE 路径，每条均检查允许、禁止、无 Origin 三种情况，共 27 个失败终局响应。所有响应保持 HTTP 200、冻结契约版本及 requestId、`text/event-stream`，事件为 `started → progress → failed` 且 `failed.error.code = PROVIDER_UNAVAILABLE`；每个事件用对应冻结 `APIxxStreamEvent` Schema 校验。API-06 因而在可读的 SSE 响应中保留结构化错误，不会在浏览器 CORS 层被遮蔽。另有 API-02 成功流的 `started → progress → partial → completed` 正例；JSON 允许/禁止/无 Origin、健康检查与 OPTIONS 对照也通过。既有 API 契约测试覆盖成功、超时、取消和单终态。

## 门禁

在本工作树仓库根执行，均退出码 0：

- `pnpm --filter @jdlens/api exec tsx --test src/uat-a01-cors.test.ts`：基线修复前 2 失败（缺允许 Origin 头）；修复后 2/2 通过。
- `pnpm --filter @jdlens/contracts run check`：107 Schema、118 fixture、breaking baseline 通过。
- `pnpm --filter @jdlens/api run lint`、`typecheck`、`build`：通过。
- `pnpm --filter @jdlens/api run test`：93/93 通过。
- `pnpm --filter @jdlens/api run test:contract`：49/49 通过。
- PowerShell 设置 `TURBO_FORCE=true` 后执行 `pnpm run check`：退出码 0；lint、typecheck、test、test:contract、build 全阶段通过，Turbo 输出 `cache bypass, force executing`。

未执行 Web 页面手动浏览器验收、真实外部 Provider 或 UAT-E01 环境排障；主持人需独立复现浏览器 API-06 路径并复审 allowlist 后再决定集成状态。

## 文件与边界

相对起点仅有三项交付文件：`apps/api/src/app.ts`、`apps/api/src/uat-a01-cors.test.ts`、本报告。根门禁生成后 `git status --short` 仍只列出本任务代码/报告；最终提交后再次核对 `git diff --check`、`git status --short` 以及 `git diff --name-only 38070b24d1fd459cd760e5cbd196b7fe165348c3..HEAD`。冻结契约、Web、扩展、共享包、根清单/锁文件、主持人文档均无提交差异。未改 SSRF 或 Provider 端点防线，未触及 UAT-E01。
