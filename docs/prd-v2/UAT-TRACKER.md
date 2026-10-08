# JDLens V2 用户验收测试（UAT）问题跟踪

> 开始日期：2026-09-11  
> 维护者：JDLens V2 项目主持人 / 集成总负责人  
> 当前阶段：FEATURE-COMPLETE 后的首次用户上手验收

## 状态说明

- `OPEN / A`：阻塞核心流程，必须返修并独立复审后才能继续完整 UAT。
- `OPEN / B`：不阻塞核心流程，进入集中返修。
- `ENVIRONMENT`：宿主环境或外部服务问题，不通过削弱产品安全边界绕过。
- 用户截图、交付摘要和测试数字都是证据输入；只有复现、修复、复审均完成后才关闭。

## UAT-A01：跨域 SSE 响应缺少 CORS 头

- 状态：`CLOSED / PASS / REVIEWED / MERGED`（2026-10-08；原修复 `9533ebc` 合入 `88f4011`，E1 返修 `56da57f` 合入 `b76d8cc`；真实 JD 页面、双 Origin 浏览器反例、主线无缓存门禁和 real API smoke 均通过；见 `UAT-A01-Backend-Integration-Review.md`）
- 返修工作树：`C:\Users\KAIR\.codex\worktrees\uat-a01-sse-cors\JDLENS-V2`，分支 `codex/uat-a01-sse-cors`，起点 `38070b2`；执行提示词 `UAT-A01-Backend-SSE-CORS-Rework-Prompt.md`，GPT-6 Sol 专用对话 `01a0efe4-664a-7a42-bd7a-09d34550b894`。
- 首次发现：2026-09-11，JD 详情页运行 API-06 分析。
- 用户可见现象：先在 Mock 启动模式出现 `STREAM_INCOMPLETE`；切换真实本地 API 后显示 `NETWORK / Failed to fetch`。
- 复现环境：Web `http://127.0.0.1:3000`，API `http://127.0.0.1:3001`，显式允许 origin。
- 独立证据：OPTIONS 预检返回 204 且允许 origin；真实 API 收到 API-06 请求并输出 3 个 SSE 事件，但浏览器仍以 fetch 失败结束。
- 根因：`apps/api/src/app.ts` 的 SSE 分支调用 `reply.hijack()` 后直接 `reply.raw.writeHead(...)`，只写冻结契约与 SSE 头，没有把 `onRequest` 已设置在 Fastify reply 上的 CORS 头带入原始响应。
- 影响面：API-02、API-04、API-06、API-07、API-08、API-09～12 的跨域 SSE 路径；同源反代不受该浏览器 CORS 限制。
- 分级依据：文档明确支持跨域部署，但真实 AI 核心 happy path 在该受支持形态下整体不可用，且服务端结构化错误被错误呈现为网络失败。
- 关闭标准：所有 SSE 路径在允许 origin 时携带精确 CORS 头；非允许 origin 仍 fail closed；API-06 的真实失败终局在页面显示原结构化错误而非 `NETWORK`；JSON、健康检查、冻结 SSE 契约和无缓存根门禁无回归。
- E1 直接残留：合成 Provider 的真实浏览器 `fetch` 能在允许 Origin 读取 API-06 的 `failed/PROVIDER_UNAVAILABLE`，禁止 Origin 被浏览器拦截；但真实 JD 页面使用冻结客户端读取 `X-Contract-Version` 时得到 null，界面报 `CONTRACT_VERSION_MISMATCH`。网络原始头是 `2.0.0`，因此需在允许来源的 SSE/JSON 响应暴露该头并保持拒绝来源无许可；重放 JD 页面后才能关闭。九路径 HTTP 正反例、主线冻结契约、零缓存根门禁和 real API smoke 均已通过，但不替代页面反例。
- 2026-10-08 关闭复核：E1 的暴露头修复在 `56da57f`，真实 JD 页面重放已显示 `PROVIDER_UNAVAILABLE`，浏览器 JS 可读契约版本；拒绝来源仍被拦截。`b76d8cc` 合并后主线契约、无缓存根门禁与 real API smoke 通过。上条为历史发现记录，不再是开放阻塞。

## UAT-E01：DeepSeek 域名被本机代理 DNS 映射为保留地址

- 状态：`ENVIRONMENT / OPEN`
- 证据：Node 系统解析 `api.deepseek.com` 得到 `100.64.0.1`；API 审计记录 API-06 返回 `403 SECURITY_ENDPOINT_BLOCKED`，providerId=`deepseek`。
- 判断：`100.64.0.0/10` 是保留/共享地址范围，后端 SSRF 防线拒绝它属于预期安全行为，不是通过放宽地址策略修复的产品 Bug。
- 对比：同机解析 `api.moonshot.cn`、`dashscope.aliyuncs.com`、`open.bigmodel.cn` 得到公开地址。
- 处理方向：在代理软件中让 `api.deepseek.com` 使用真实 DNS（例如 fake-IP 排除/改用 redir-host），或在 UAT 中暂时使用能解析为公网地址且用户持有合法 Key 的其他 Provider。不得把保留地址加入产品白名单。

## QA1-A01：未保存编辑离开时没有提示，可静默丢失末次输入

- 状态：`OPEN / A / FIX NEEDED`（2026-09-30；Luna QA-1 发现，主持人独立重跑 Chromium 反例确认）
- 复现：在简历编辑器“个人总结”输入合成内容，尚未看到“已保存”时关页；`page.close({ runBeforeUnload: true })` 没有离开确认，重开后末次输入不存在。主持人独立重跑三项定向：未保存关页反例失败、已显示“已保存”后重开通过、beforeunload 对照失败。
- 权威边界：PRD §7.5 要求离开未保存表单前提示；F05-AC02 只承诺刷新后恢复最近**成功保存**的内容，本反例不据此声称已确认保存数据丢失。NFR-02 对刷新/崩溃的可靠性仍需关注。即使浏览器被强制关闭，也不能把未确认保存输入必然恢复作为本轮产品验收断言。
- 关闭标准：正常用户关页/离开未保存编辑时出现浏览器可见的离开确认；取消离开后编辑值仍在，完成保存后关页重开仍保持；不能靠延长测试 sleep、虚报已保存或静默丢弃来转绿。专项修复需独立工作树、定向反例、直接回归和主线门禁；用户真实试用前关闭。
