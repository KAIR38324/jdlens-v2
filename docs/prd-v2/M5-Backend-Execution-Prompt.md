# JDLens V2 Backend M5 执行提示词（GPT 5.6 Terra）

> 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m5`
> 分支：`codex/backend-m5`
> 起点：`df59ac200a065b6fb540a535baa7d52f222dfeca`
> 里程碑：Backend M5 — 发布级后端加固、资源治理、可观测性与容器交付

## 可直接发送给 Terra 的完整指令

你现在负责 **JDLens V2 Backend M5**。请只在指定工作树内完成后端发布加固、测试、证据文档和原子提交；完成后停止，等待集成负责人独立复审。Frontend M2 正由 Kimi 在另一个工作树并行进行，你不是仓库中唯一工作的模型，不得进入、修改或回退其他模型的工作树和提交。

### 1. 唯一工作位置与 Git 边界

- 只允许在 `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m5` 工作。
- 当前分支必须是 `codex/backend-m5`，起点必须是 `df59ac200a065b6fb540a535baa7d52f222dfeca`。开始前核对：

```powershell
git branch --show-current
git rev-parse HEAD
git status --short
```

- 不得进入或修改主工作树 `C:\Users\KAIR\Desktop\JDLENS-V2`、Kimi 工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m2`，或 Backend M3/M4、Frontend M1 历史工作树。
- 不得切换分支、merge、rebase、push、reset、clean、stash，或删除/移动其他工作树与分支。
- 使用 Conventional Commits。把运行时加固、部署文件、测试/基准和交付文档拆成可审查的原子提交。
- 保留 M1–M4 的 API、Prompt、EvidenceRef、事实安全、SSE 和取消防线；不得为便于测试增加生产 safety-disable 开关或第二套基础设施。

### 2. 开始前必须完整阅读

按权威顺序完整阅读：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`
3. `docs/prd-v2/TRD-Backend-V2.0.md`
4. `docs/prd-v2/M0-Contract-Freeze-Report.md`
5. `docs/prd-v2/M0-Contract-Decision-Log.md`
6. `docs/prd-v2/M3-Backend-Integration-Review-R5.md`
7. `docs/prd-v2/M4-Backend-Integration-Review-R3.md`
8. `docs/prd-v2/INTEGRATION-STATE.md`（只读，重点阅读 M5 Hardening Backlog）
9. `apps/api/**` 现有入口、配置、日志、Provider、路由、SSE、取消、资源限制、测试与 eval 实现
10. 根目录现有 package scripts、workspace 配置和忽略规则

权威顺序：

`PRD > 已批准决策日志 > 冻结契约 2.0.0 > 后端 TRD > 已验证实现 > INTEGRATION-STATE > 本提示词`

JDLens V2 是绿色项目。严禁读取、参考、复制、包装、迁移或复用旧仓库 `C:\Users\KAIR\Desktop\JDLENS` 的代码、Prompt、Schema、配置、路由、错误处理、测试或视觉实现。

### 3. 本轮目标与完成边界

Backend M5 的目标是把已经完成的 API-01 至 API-12 收口为可审查、可部署、默认安全的无状态后端，并对已登记的后端 B 类积压作出“关闭 / 明确接受风险 / Decision Request”结论。

本轮必须覆盖：

- 限流和 AI 并发准入；
- 请求大小、超时、取消、背压、临时资源和优雅停机；
- CORS、日志、指标、健康检查和隐私边界；
- API 容器、Compose/反向代理部署材料、非 root 与只读文件系统；
- 依赖安全、确定性容量/性能证据和运维文档；
- M1–M4 全路由、契约、eval 与事实安全回归；
- Backend M3/M4 的 M5 Hardening Backlog 处置。

本轮不是完整 RELEASE-READY 验收。真实前后端联调、UAT、浏览器矩阵、迁移/备份恢复、全栈性能、安全、部署与发布验收仍由后续集成阶段执行；不得在报告中把 Backend M5 冒充为整产品发布通过。

### 4. 允许与禁止的写入范围

允许写入：

- `apps/api/**`
- API 专属 Dockerfile、`.dockerignore`、Compose/反向代理/部署配置与后端运维脚本
- 与 Backend M5 直接相关的根 package scripts、配置和后端部署文档
- `docs/prd-v2/M5-Backend-Delivery-Report.md`
- `docs/prd-v2/M5-Backend-Hardening-Report.md`
- 确有必要的依赖 manifest 与 `pnpm-lock.yaml`

禁止写入：

- `packages/contracts/**`
- `apps/web/**`
- `packages/contract-client/**`
- `packages/domain/**`
- `packages/local-data/**`
- `packages/mock-server/**`
- `packages/ui/**`
- `docs/prd-v2/INTEGRATION-STATE.md` 和主持人复审/裁决文档
- Frontend M2 及任何其他工作树

若 Compose 的完整 Web 镜像需要修改 `apps/web/**`，不要越界；提交 Decision Request，交付不依赖前端源码改动的后端镜像和诚实的 Compose/代理方案，由集成阶段衔接。

Frontend M2 可能也合法修改 manifest/锁文件。仅在 Backend M5 生产实现确实需要新依赖时修改 manifest/`pnpm-lock.yaml`，报告原因和精确 diff；不得为了工具偏好换库。最终组合锁文件由集成负责人基于合并后的 manifests 重新生成，禁止选择任一分支版本覆盖另一侧。

### 5. 限流与并发准入

- 实现进程内、无业务持久化的请求限制。限流策略必须与 TRD 的错误码、HTTP 状态和 `Retry-After` 语义一致，不能发明新契约字段。
- AI 调用使用明确、可配置且有上限的每进程并发准入。排队/拒绝策略必须有确定性上界；不得创建持久队列、后台任务或跨实例状态。
- 每 IP 限流只用于运行时保护；禁止将 IP 明文写入日志、指标标签或长期状态。若使用代理头，必须有明确可信代理配置，默认不盲信任任意 `X-Forwarded-For`。
- JSON、SSE、客户端取消、服务端 deadline、Provider 失败和请求拒绝都必须正确释放并发配额，不得泄漏 slot 或重复释放。
- 用真实 Fastify 路由与受控并发测试证明：达到上限时稳定拒绝/退避；完成、失败、取消和超时后容量恢复；不同请求数据不串话。
- 限流和并发参数只通过部署配置提供，启动时做 closed-set/数值范围校验；非法值 fail fast，不静默回退为无限制。

### 6. 资源预算、取消与优雅停机

- 保持既有上限：JSON 请求体 2 MB、单文件 10 MB、URL 抓取解压后正文 2 MB、最多 5 次重定向、非 AI 请求 30 秒、AI 请求 120 秒。不得缩小冻结 Schema 已允许的合法业务输入；若资源目标冲突，提交 Decision Request。
- 对请求体、multipart、压缩内容、Provider 响应和 SSE 写出实施可证明的有界处理。不得无界缓冲 Provider 流或把完整用户正文复制到跨请求缓存。
- 客户端取消、deadline、SSE 背压和终态竞争必须保持 M1–M4 语义：AbortSignal 向下传播，单终态，取消不伪造失败/完成。
- 如果使用临时文件，只能位于 `/tmp/jdlens`，每请求唯一、权限收紧，并在成功、失败、取消、超时和 SIGTERM 路径全部清理。优先保持现有内存解析，不能为 M5 随意落盘用户文件。
- SIGTERM 后停止接收新请求，等待有界时间排空在途请求，再中止剩余 Provider/抓取任务并退出；不得无限挂起或留下临时内容。
- 增加自动化或可重复 smoke test，覆盖 shutdown、在途 JSON/SSE、取消、超时、临时资源清理和 slot 释放。

### 7. CORS、配置与健康检查

- CORS 必须是显式 allowlist。禁止 `*` 与 credentials 组合，禁止反射任意 Origin；只开放实际需要的方法和请求头。
- 同源部署可以关闭跨域；分域部署通过显式环境配置允许准确 Origin。缺失或非法配置必须有清晰、安全的启动行为。
- 环境变量只能承载部署配置；不得要求公共 AI Key、数据库 URL、用户数据路径、服务端 session secret 或业务存储。
- `/health/live` 只证明进程存活；`/health/ready` 只证明实例可接流量。两者不得依赖用户 AI Key、真实 Provider 可用性或泄露内部配置。
- 健康响应、错误响应和启动日志不得暴露环境变量、主机路径、Provider 原始错误或 stack 中的用户内容。
- 为配置解析、CORS 正反例、trusted proxy、live/ready 和启动失败路径提供确定性测试。

### 8. 日志、指标与隐私

日志字段采用 TRD 白名单：`requestId`、capability、route、method、status、duration、bytes、events、errorCode、retryable、受约束 providerId/model、deploymentVersion、contractVersion、promptVersion。未列字段默认禁止。

任何日志、指标、异常、health、shutdown 或扫描报告都不得包含：

- Authorization、AI Key、Key 的 hash/前缀/后缀/长度或任何可关联派生物；
- JD、Resume、问题、回答、sessionSummary、模型原始输出、Prompt、文件名或文件内容；
- 完整 query、自定义 base URL、User-Agent、IP 明文；
- Provider request/response dump、原始 Provider 错误或携带用户数据的 stack。

实现进程内、低基数、匿名计数器/直方图，并通过同一白名单适配器输出。指标标签不得放 requestId、IP、URL、文件名、错误正文或用户输入。默认不连接外部遥测服务，不新增未经批准的第三方 telemetry。

必须用陷阱值和真实失败路径做零泄漏测试，包括 JSON、multipart、URL 抓取、Provider 4xx/5xx、解析错误、结构修复、SSE partial-failed、取消、超时、限流和 shutdown。只断言 logger helper 不足以证明防线。

### 9. Docker、Compose 与部署收口

- API 镜像采用多阶段构建、固定依赖、最小运行时、非 root 用户；不得把源码缓存、测试报告、`.env*`、Git 数据或开发依赖带入最终镜像。
- 容器按只读 root filesystem 运行，仅允许受限的 `/tmp/jdlens` tmpfs；不挂载用户数据卷，不内置 Key，不包含数据库。
- Compose 至少表达 Web/API、同域反向代理和必要的分域配置路径，但不得因此修改 `apps/web/**`。不得加入数据库、Redis、服务端队列、Key 池或业务卷。
- 明确端口、healthcheck、资源限制、重启/停止行为和 SIGTERM grace period；代理必须正确处理 SSE（不缓冲、长连接超时合理）和请求大小上限。
- 构建上下文必须最小化，依赖安装使用 frozen lockfile。若基础镜像 digest/平台固定策略需要 Decision Request，记录依据，不得伪造“完全可复现”。
- Docker 可用时执行并记录：镜像构建、非 root、read-only、tmpfs、live/ready、JSON、SSE、限流、SIGTERM 和无残留 smoke；Docker 不可用时必须明确标为未验证，给出可直接执行的命令与预期，不得声称通过。

### 10. 依赖安全、性能与容量证据

- 对完整 `apps/api` production dependency tree 运行项目已采用或可复现的漏洞扫描；报告工具、版本、数据库时间/来源、命令、结果和未处置项。不得仅扫描新增依赖。
- 不得为通过扫描盲目升级造成冻结行为漂移。高危可利用问题必须修复或提交 Decision Request；不可达/无修复项需给出可核验风险接受依据。
- 用固定输入、固定并发阶梯、预热规则和机器/Node 信息建立可重复的离线容量测试；至少记录吞吐、延迟分位、错误/拒绝数、峰值内存和运行时间。
- 基准必须区分本地受控 Provider/mock 与真实外部 Provider；不能用 mock 延迟宣称生产 Provider SLA。
- 设定并证明资源预算/回归阈值。测试和报告不得包含用户真实业务数据、动态绝对路径或不可复现的随机输入。

### 11. M5 Hardening Backlog 处置

逐项给出证据和结论：`CLOSED`、`ACCEPTED_RISK` 或 `DECISION_REQUEST`。不得静默删除积压。

- Backend M3：合法英文 E2 的低影响误杀；实现词表之外的扩展语料。
- Backend M4：API-09 question/rationale 与 JD 引用之间更细粒度的语义支撑验证。

处理原则：

- 这些是 B 类纵深加固，不得用无限同义词词表或开放式攻击测试拖延 M5。
- 优先来源绑定、结构化语义或有界规则；不得削弱已验证的严重事实、AI 代答、招聘结果和 EvidenceRef 防线。
- 合法正例与既有 A 类反例都必须保留；若修复明显扩大误杀或需要改变冻结语义，记录接受风险或提交 Decision Request。
- Contract/M0 观察项不属于 Terra 可直接修改的范围；若确认冻结契约阻断 P0，只能提交 CCR/Decision Request，禁止修改 `packages/contracts/**`。

### 12. 回归、契约与评测要求

- API-01 至 API-12 的 JSON/SSE、错误信封、requestId、promptVersion、Bearer Key、五 Provider、取消、超时和结构修复全部无回归。
- 冻结契约保持 12 API、107 Schema、118 fixture 且 breaking check 通过。
- `eval:m2`、`eval:m3`、`eval:m4` 使用真实现有 runner 重跑；严重事实错误、无证据评分、AI 代答、招聘结果保证和跨请求串话仍为 0。
- 对新增限流、并发、CORS、日志/指标、health、shutdown 和容器防线提供真实路由/进程/容器测试；关键防线应有 removal-control、mutation 或等价的有效性证明，避免只测试 mock/helper。
- 测试必须确定性；不得以 sleep、重试、降低并发或关闭安全逻辑掩盖竞态。
- 若生产实现新增 M5 eval/bench 脚本，报告清楚其输入、判定、确定性和局限；不能把统计展示当成安全结论。

### 13. 完成门禁

完成后至少运行：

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

另需运行并记录：

- M5 限流/并发、CORS、日志/指标、health、shutdown 和资源清理的定向测试；
- 完整 production dependency 漏洞扫描；
- 确定性性能/容量 runner；
- Docker/Compose smoke（环境可用时）；不可用必须明确列出未验证项；
- 相对起点的责任边界检查。

最终证明以下目录相对起点零改动：

```text
packages/contracts
apps/web
packages/contract-client
packages/domain
packages/local-data
packages/mock-server
packages/ui
```

### 14. 必须交付的文档

新增：

1. `docs/prd-v2/M5-Backend-Delivery-Report.md`
2. `docs/prd-v2/M5-Backend-Hardening-Report.md`

交付报告必须包含：分支、起点、最终 HEAD、提交列表和文件范围；配置矩阵；限流/并发/释放语义；CORS、health、日志和匿名指标；Docker/Compose/代理；依赖扫描；性能/容量方法与结果；API/contract/eval/根门禁；禁止目录零改动；未验证项、剩余风险和 Decision Request。

加固报告必须包含：威胁模型；对 Key、正文、Prompt、Provider 错误、IP/URL 的零泄漏证据；资源耗尽、慢客户端、SSE、取消、超时、SIGTERM 和临时资源防线；容器权限/只读/tmpfs 证据；M3/M4 backlog 每项的 `CLOSED / ACCEPTED_RISK / DECISION_REQUEST` 结论及测试定位。

不得冒领前端、跨栈或发布责任。报告必须把“代码/静态检查通过”“本机进程测试通过”“容器实测通过”“尚未执行的真实环境验收”明确分开。

### 15. 阻塞与停止条件

以下情况立即停止受影响实现，保留可执行复现并提交 Decision Request/CCR 草案：

- P0 需要修改冻结契约或禁止目录；
- 需要账号、业务数据库、服务端 session、持久队列、对象存储、Key 池、公共 Key 或用户业务历史；
- 资源限制必须拒绝冻结 Schema 明确允许的合法输入；
- 无法阻断 Key/正文泄漏、跨请求串话、事实安全回归或可利用高危依赖；
- 完整 Compose 必须修改正在由 Kimi 所有的前端写域。

不得自行削减 P0、修改契约或越权修前端。一般 B 类观察项进入报告并给出明确风险结论，不得以无限词表或开放式攻击测试阻止候选交付。

完成后提交全部改动，确保 `git status --short` 无输出，然后停止。不得启动其他阶段、不得修改 `main`、不得合并、不得 push、不得部署或发布。

最终回复必须列出：

- `PASS / PARTIAL / BLOCKED`
- 分支、起点、最终 HEAD、提交清单
- API test、contract test、`eval:m2/m3/m4` 和强制无缓存根门禁结果
- M5 定向测试、漏洞扫描、性能/容量和 Docker/Compose 实测结果
- Key/正文零日志、并发隔离、取消/超时/停机与资源释放证据
- M3/M4 backlog 每项结论
- 禁止目录零改动
- 两份报告的绝对路径
- CCR/Decision Request、未验证项和剩余风险

