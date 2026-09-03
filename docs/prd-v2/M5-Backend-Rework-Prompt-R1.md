# JDLens V2 Backend M5 一次性定向返修提示词 R1（GPT 5.6 Terra）

> 原工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m5`  
> 原分支：`codex/backend-m5`  
> 当前候选：`361a5dfd40817d70836009577e3d321b8d47b7a0`  
> 复审报告：`C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M5-Backend-Integration-Review.md`

## 可直接发送给 Terra 的完整指令

你现在只对 Backend M5 首审登记的 M5-A01 至 M5-A04 做一次定向返修。继续使用原工作树和原分支；不要重做 M1–M4，不扩大到开放式安全审查，不启动前端或下一阶段。

### 1. 开始前核对

```powershell
Set-Location C:\Users\KAIR\Desktop\JDLENS-V2-backend-m5
git branch --show-current
git rev-parse HEAD
git status --short
```

预期分支为 `codex/backend-m5`，起始 HEAD 为 `361a5dfd40817d70836009577e3d321b8d47b7a0`，工作区干净。

完整阅读：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`
3. `docs/prd-v2/TRD-Backend-V2.0.md` 的 §9 至 §13、§16、§17
4. `docs/prd-v2/M5-Backend-Execution-Prompt.md`
5. `docs/prd-v2/M5-Backend-Delivery-Report.md`
6. `docs/prd-v2/M5-Backend-Hardening-Report.md`
7. 主仓只读报告 `C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M5-Backend-Integration-Review.md`

不得读取旧仓库 `C:\Users\KAIR\Desktop\JDLENS`。

### 2. M5-A01：接通真实部署可观测性并封死跨字段 Key/正文日志

- 当前 `safeAudit()` 对 `provider.model` 只做字符/长度处理。若用户误把同一 Key 或英文正文填入 model，完整内容仍会进入审计事件。
- 当前 `server.ts` 只传入 runtime，交付的 `JsonAuditSink` 和 `InMemoryMetrics` 没有进入实际部署入口。
- 采用有界且可解释的安全策略。最小安全方案可以不记录用户请求提供的原始 model；TRD 的日志字段是允许白名单，不要求为了完整性冒险记录任意用户字符串。若保留 model，只能输出无法携带任意用户文本/Key 的 closed-set 低基数值，并必须证明 Authorization Key 与任意请求字段重合时不会外泄。禁止 hash、前后缀、长度或其他 Key 派生物。
- 在真实 `server.ts` 部署构造链接入结构化审计和匿名低基数 metrics。不要增加外部 telemetry SDK，不要新增未冻结的公开业务 API，也不要记录 body/header/IP/URL/Prompt/provider 原始错误。
- 新增真实路由测试：同一合成陷阱值同时放入 Authorization、model 和英文正文，走成功及 Provider 失败路径，捕获实际 `JsonAuditSink` 输出和 metrics，断言陷阱值及派生物均不存在。

### 3. M5-A02：让 Compose 代理后的每 IP 限流身份正确且不可伪造

- `API_TRUST_PROXY=loopback` 不信任来自另一个 Docker 容器的 bridge 地址，导致所有外部用户都按 Nginx 容器 IP 限流。
- 建立与 Compose 拓扑一致的最小信任模型，例如精确的一跳代理语义或受约束的内部代理来源；不得信任任意转发链，也不得让直接访问 API 的客户端伪造 IP。
- 同步修正 Nginx 的转发头策略，避免继承任意恶意客户端提供的可信身份。
- 自动化测试至少证明：
  1. 同一 bridge proxy 后两个不同真实客户端拥有独立限流桶；
  2. 同一客户端达到上限仍返回冻结 `RATE_LIMITED`/429 和正确 `Retry-After`；
  3. 伪造额外 `X-Forwarded-For` 链不能绕过；
  4. 默认非代理部署仍不信任任意转发头。

### 4. M5-A03：给客户端 bucket 一个真实硬上限

- 当前超过 20,000 时只删除已过期条目，同一窗口 25,050 个地址仍保留 25,050 项。
- 为当前窗口唯一客户端状态建立真实内存硬上限。达到上限时必须 fail closed、使用有界溢出策略或等价安全设计；不能继续插入，也不能通过逐出受害者 bucket 让攻击者重置/绕过限流。
- 时间推进后应能回收过期状态并允许合法新客户端进入。
- 添加确定性单元/路由测试，至少覆盖 `cap`、`cap+1`、过期回收、同一客户端计数、AI permit 完成/失败/取消后的释放。测试不得分配到足以拖垮 CI 的巨大对象。

### 5. M5-A04：代理层分别保持 2 MiB JSON 与 10 MiB 文件边界

- `client_max_body_size 2m` 不能在 server 或整个 `/api/` 层误伤 API-03。
- 对 `POST /api/v2/files/resumes:parse` 提供可容纳完整 10 MiB 文件和 multipart 边界开销的专用代理上限；其他 JSON API 保持 2 MiB。
- 不得提高 Fastify/API-03 自身的 10 MiB 文件业务上限，也不得静默截断。
- 增加可自动检查的 Nginx 配置断言；Docker 可用时执行代理后 2 MiB/10 MiB 边界 smoke。当前主机无 Docker时继续明确标为未执行，不得伪造容器证据。

### 6. 固定回归范围

不得借返修重写 Provider、Prompt、EvidenceRef 或 M1–M4 事实安全。保留：

- AI 并发拒绝与所有成功/失败/取消/超时释放路径；
- CORS exact allowlist、live/ready 和 shutdown；
- API-01 至 API-12 的 JSON/SSE/错误行为；
- `eval:m2` 33、`eval:m3` 56、`eval:m4` 21 的现有真实场景与严重错误为 0；
- M3/M4 两项 `ACCEPTED_RISK`，不追加无限词表或模型 judge；
- 冻结契约和所有前端/共享包零改动。

### 7. 完成门禁

运行：

```powershell
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/api run lint
pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run test
pnpm --filter @jdlens/api run test:contract
pnpm --filter @jdlens/api run eval:m2
pnpm --filter @jdlens/api run eval:m3
pnpm --filter @jdlens/api run eval:m4
pnpm --filter @jdlens/api run build
$env:TURBO_FORCE='true'
pnpm run check
$exitCode=$LASTEXITCODE
Remove-Item Env:TURBO_FORCE
if ($exitCode -ne 0) { exit $exitCode }
git diff --check
git status --short
```

另附四项定向反例的实际输出，并证明相对 `361a5df` 只修改 `apps/api/**`、后端部署材料和 M5 报告。禁止修改：

```text
packages/contracts
apps/web
packages/contract-client
packages/domain
packages/local-data
packages/mock-server
packages/ui
pnpm-lock.yaml（本轮不需要新增依赖）
```

### 8. 提交、报告与停止

- 更新 `M5-Backend-Delivery-Report.md` 和 `M5-Backend-Hardening-Report.md`，加入四项关闭证据；不要修改 `INTEGRATION-STATE.md` 或主持人复审报告。
- 使用 1–2 个 Conventional Commits 提交返修和证据，保持 `git status --short` 无输出。
- 完成后停止：不得 merge、push、部署、启动其他阶段或进入任何前端工作树。

最终回复只需列出：新 HEAD、提交、M5-A01～A04 各自证据、API/contract/eval/强制无缓存根门禁、Docker 是否真实执行、禁区零改动和工作区清洁状态。

