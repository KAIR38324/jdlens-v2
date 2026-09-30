# UAT-A01 后端 SSE 跨域返修：GPT-6 Sol 专用执行提示词

你是本轮**功能返修所有者**，不是 JDLens V2 主持人或集成裁决者。只在下面的专用工作树实施，完成干净候选后停止，等待主持人独立复审。

## 唯一工作树与起点

- V2 仓库：`C:\Users\KAIR\Desktop\JDLENS-V2`；禁止读取或参考旧项目 `C:\Users\KAIR\Desktop\JDLENS`。
- 你的唯一可写工作树：`C:\Users\KAIR\.codex\worktrees\uat-a01-sse-cors\JDLENS-V2`。
- 分支：`codex/uat-a01-sse-cors`；精确起点：`38070b24d1fd459cd760e5cbd196b7fe165348c3`（RS3 已合并、真实主线门禁通过）。已执行 `pnpm install --frozen-lockfile --offline`，起始工作区干净。
- 主持人独占 `main`、集成报告和合并；你不得切换分支、改写其他工作树、stage/commit 非本任务文件、merge、push、部署、发布或启动 RS4 的其他工作。

## 必读与权威

先读本树 `AGENTS.md`、`docs/prd-v2/PRD-V2.0-P00.md` 的第 11/15 章、`docs/prd-v2/TRD-Backend-V2.0.md` 的 HTTP/SSE/CORS 与安全章节、`docs/prd-v2/M0-Contract-Freeze-Report.md`、`docs/prd-v2/UAT-TRACKER.md` 的 UAT-A01，以及当前 `apps/api/src/app.ts`、`runtime.ts`、`m5-hardening.test.ts`。权威顺序为 PRD > 获批决策 > 冻结共享契约 > TRD > 实现。`INTEGRATION-STATE.md` 和 `AI-PROJECT-HOST-HANDBOOK.md` 可读但不得修改。

## 唯一缺陷与允许范围

受支持的跨域配置下，`OPTIONS` 预检正确，但 SSE 实际响应丢失 CORS 头：`app.ts` 在四处流式路由族调用 `reply.hijack()`，随后 `reply.raw.writeHead(...)` 只写契约/SSE 头，绕过了 `onRequest` 写入 Fastify reply 的精确 origin 头。浏览器于是将 API-06 的真实 SSE 终局误报为 `NETWORK / Failed to fetch`。影响 API-02、04、06、07、08、09～12 的跨域流式路径；详见 `UAT-TRACKER.md`。

仅允许修改 `apps/api/**` 与本轮自有交付报告 `docs/prd-v2/UAT-A01-Backend-SSE-CORS-Delivery-Report.md`。冻结契约、Web、扩展、共享包、根清单/锁文件及主持人文档均只读。UAT-E01 的 DeepSeek 代理 DNS 假地址是独立环境问题，不属于本轮；不得放宽 SSRF 或 Provider 端点防线。

## 必须实现与证明

1. 让四个 raw SSE 写头路径与 JSON 路径遵守同一个**精确 origin allowlist**。允许 origin 的实际 SSE 响应应含正确 `Access-Control-Allow-Origin`、`Vary: Origin` 和既有必要的允许方法/头配置；无 origin 或不允许 origin 不得获得可用的 CORS 许可。不得使用 `*`、反射任意 origin、添加 credentials 或复制不受控的原始请求头。保持冻结契约头、`text/event-stream`、事件顺序、单终态、取消和错误语义不变。
2. 写一条**真实 HTTP 响应**阴性/正性回归，而不只使用 `app.inject`：构造受控 Provider 与合成 fixture，用真实监听端口发带 `Origin`、`Accept: text/event-stream` 的请求，至少覆盖四个 raw SSE 路由族、允许/不允许 origin、成功与代表性 `failed` 终态。先证实旧实现至少一个直接反例缺头，再证实新实现关闭；浏览器可见的 API-06 错误须仍是其结构化错误，而非网络失败。测试不能联系真实 Provider 或使用真实 Key/简历。
3. 保持 JSON、OPTIONS、健康检查、无 origin 请求和 frozen SSE 契约直接回归。额外浏览器验证若需要改 Web 测试，只能放在你的本地忽略/临时文件并在交付前移除；不要提交 `apps/web/**`。
4. 跑 `pnpm --filter @jdlens/contracts run check`，API lint、typecheck、test、test:contract、build，以及 `TURBO_FORCE=true pnpm run check`；有必要时运行最小真实 Web/API 浏览器复现。记录实际命令、结果和未执行项，不能把测试自报当主持人的 PASS。
5. 在交付报告写清根因、修改路径、真实 HTTP 响应头对照、所有路由族覆盖、反例与正例、测试结果、精确 HEAD、相对起点的文件清单和禁区零改动证明。使用 Conventional Commit 分开代码/测试与报告，最终 `git diff --check`、`git status --short` 干净。

完成后只交付**候选**：报告路径、分支、精确 HEAD、关键测试与边界证据；停止。不自行宣布集成 PASS，不合并、不 push、不部署，也不把 RS4 或公开发布判为完成。主持人随后独立复现跨域浏览器路径、复审 allowlist，并决定是否本地合并。
