# UAT-A01 跨域 SSE CORS 集成复审

> 日期：2026-09-30；主持人裁决：**CHANGES_REQUIRED / UAT-A01-E1**。候选 `9533ebc` 已本地合入以保留通过的 raw SSE 写头修复，但真实 JD 页面复核发现同一跨域路径的响应头可见性仍阻断核心流程。UAT-A01 保持 A 类开放；不代表 QA-1/QA-2 或用户试用通过。

## 候选与边界

- Sol 的干净候选：`codex/uat-a01-sse-cors@9533ebc52e84100b15cfbdb973a5e212f02e4723`，起点 `38070b24d1fd459cd760e5cbd196b7fe165348c3`。
- 相对起点只改 `apps/api/src/app.ts`、新增 `apps/api/src/uat-a01-cors.test.ts` 及自有交付报告。冻结契约、Web、共享包、扩展、清单和锁文件零改动；`git diff --check` 与功能工作树清洁。
- 四处 raw SSE 写头族使用与 Fastify JSON/OPTIONS 相同的精确 Origin allowlist。无 Origin 或未允许 Origin 不返回 CORS 许可；不复制任意请求头、不开放通配符或 credentials。

## 独立行为复核

主持人在固定候选 `9533ebc` 的独立评审工作树运行原 2 项真实 HTTP 测试，覆盖 API-02、04、06、07、08、09～12 九条 SSE 路径的允许/禁止/无 Origin，冻结事件 Schema、失败终局、成功终局、JSON、OPTIONS 与健康检查，结果 **2/2 通过**。冻结契约检查通过：12 API、107 Schema、118 fixture，breaking baseline 无变化。

另以主持人自写的临时 Chromium 探针启动两个不同本地页面 Origin 和一个实际 `buildApp()` HTTP 服务，使用合成 API-06 请求与合成 Provider 失败，不使用真实 Key 或用户数据：

- 允许 Origin 的浏览器 `fetch` 完成预检、读取 HTTP 200 的 SSE 正文，并看到 `failed.error.code=PROVIDER_UNAVAILABLE`；原先的 CORS 遮蔽现象不再出现。
- 不允许 Origin 的同一浏览器请求被 CORS 阻断，`fetch` 报 `Failed to fetch`；没有向攻击方页面开放 SSE 正文。

继续使用真实 Web production build（API base 指向本地 `39061`）、真实 JD 粘贴创建与设置库中的合成 Kimi 配置，在 JD 详情页点击「开始分析」。该请求获得 HTTP 200 SSE，浏览器可读 `failed` 事件，但页面显示 `分析失败（CONTRACT_VERSION_MISMATCH）expected X-Contract-Version 2.0.0, got (missing)`。独立探针同时记录：网络原始响应的 `X-Contract-Version=2.0.0`，页面 JavaScript 的 `response.headers.get('x-contract-version')=null`，SSE 正文可读。这证明 allowlist 响应缺少 `Access-Control-Expose-Headers`，冻结客户端在浏览器中仍无法完成版本校验。

两条探针保留在隔离评审树 `apps/web/scripts/uat-a01-{host,jd-page}-probe.mts`，未进入功能候选或主线。真实外部 Provider 仍未调用。

## 集成与主线门禁

- 从干净 `main@5e6b147` 本地 `--no-ff` 合并，merge commit `88f4011503d1918b8d6004c027f1dbbaccca582d`；first-parent diff 仅上述三文件，无禁区漂移。
- 合并后真实主线 `pnpm --filter @jdlens/contracts run check` 通过；`TURBO_FORCE=true pnpm run check` 的 lint、typecheck、test、test:contract、build 五阶段全部成功且零缓存。
- `pnpm --filter @jdlens/web run smoke:real-api` PASS，覆盖健康、API-03、05、01、06 SSE、取消、401、429、CORS allowlist 等本地真实 API 路径。
- 合并后 `git diff --check` 和主工作区清洁；未 push、部署或发布。

上述门禁只能证明已提交代码本身没有破坏根构建和 HTTP 回归，不能覆盖真实浏览器对非简单响应头的读取。UAT-A01-E1 是原 A 类阻塞的直接残留，须补精确允许来源的 `Access-Control-Expose-Headers`，保持拒绝来源 fail closed，并重放同一 JD 页面反例。后续只复核 E1 和直接回归，不扩大到无关范围。用户真实试用继续延期。
