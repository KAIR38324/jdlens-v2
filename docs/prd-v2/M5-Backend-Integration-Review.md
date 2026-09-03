# JDLens V2 Backend M5 集成复审

> 日期：2026-09-03（Asia/Shanghai）  
> 候选：`codex/backend-m5@361a5dfd40817d70836009577e3d321b8d47b7a0`  
> 起点：`df59ac200a065b6fb540a535baa7d52f222dfeca`  
> 裁决：**CHANGES_REQUIRED**

## 1. 结论

Backend M5 的主体实现、工程门禁和责任边界均达到可复审候选标准，但新增的日志、限流和部署路径存在 4 个可执行 A 类问题。当前候选不能合并，也不能记录为 `PASS / FEATURE-COMPLETE`。

本轮已完成一次完整深审。返修范围固定为 M5-A01 至 M5-A04；下一轮只验证这四项及其直接回归，不重新打开 M1–M4 事实安全或无限加固审查。

Docker 在本机不可用，因此镜像、Compose、只读 rootfs、tmpfs 和 SIGTERM 容器 smoke 仍是明确未验证项。该环境缺失本身不作为新增代码缺陷，但 Terra 和主持人均不得声称容器实测已通过。

## 2. 候选身份与边界

- 分支：`codex/backend-m5`
- 起点：`df59ac200a065b6fb540a535baa7d52f222dfeca`
- 候选 HEAD：`361a5dfd40817d70836009577e3d321b8d47b7a0`
- 提交：
  - `a253e11 feat(api): harden runtime admission and observability`
  - `5e33846 test(api): add deterministic M5 capacity evidence`
  - `ae068f5 chore(api): add hardened container deployment`
  - `361a5df docs(api): record M5 backend delivery evidence`
- 候选工作树在复审前后均干净，`git diff --check` 通过。
- 相对起点，`packages/contracts/**`、`apps/web/**`、`packages/contract-client/**`、`packages/domain/**`、`packages/local-data/**`、`packages/mock-server/**`、`packages/ui/**` 零改动。
- 变更集中在 `apps/api/**`、Docker/Compose/Nginx 材料和两份 M5 报告，表面责任边界正确。

## 3. 独立通过的工程门禁

- 冻结契约：12 APIs、107 Schemas、118 fixtures，lint/validate/breaking check 全部通过。
- API lint、typecheck、build：通过。
- API tests：87/87 通过。
- API contract tests：49/49 通过。
- `eval:m2`：33/33，`severeFactErrors=0`。
- `eval:m3`：56/56，SHA-256 `252cd30763732bcc4f49668998a4273e2bfa759202effb231806cd696218054f`。
- `eval:m4`：21/21，SHA-256 `9c6cd99c7f1ff16b283a349b855b9b7a08750c4d947f2930628572c8d9deb514`。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`。
- 独立 `pnpm audit --prod --registry=https://registry.npmjs.org` 本轮等待超过 90 秒未返回，被有界终止；Terra 报告中的无漏洞结果因此仅作为候选证据，本次没有独立重复确认，也没有据此新增阻塞。

这些绿色门禁未覆盖下述部署拓扑、唯一地址洪泛和跨字段秘密陷阱，因此不能替代 A 类行为复现。

## 4. A 类阻塞清单

### M5-A01：可选审计链会记录请求中伪装为 model 的完整 Key，生产入口同时未接入所交付的日志/指标适配器

代码位置：

- `apps/api/src/app.ts:53` 的 `safeAudit()` 仅做字符替换和长度截断，随后保留用户请求的 `model`。
- `apps/api/src/observability.ts:25` 的 `JsonAuditSink` 原样序列化该值。
- `apps/api/src/server.ts:4` 只执行 `buildApp({ runtime })`，没有接入 `JsonAuditSink` 或 `InMemoryMetrics`。

独立真实路由反例：把同一合成陷阱值同时放入 `Authorization: Bearer ...` 和冻结请求允许的 `provider.model`，API-02 返回 200，捕获到的审计事件包含完整陷阱值：

```json
{"status":200,"keyAppearsInAudit":true,"model":"SYNTHETIC_API_KEY_MUST_NOT_LOG"}
```

这违反 Key 及其完整值不得进入日志的硬边界。字符白名单不能区分合法模型名与误贴的 Key/英文正文；另一方面，当前容器默认入口根本没有启用所交付的结构化日志和指标，M5 可观测性交付并未形成真实部署链。

裁决：**A 类（隐私/Key 泄漏 + 当前 M5 核心部署能力未接通）**。

### M5-A02：Compose 的可信代理策略不信任实际 Nginx 容器，所有外部用户共享一个限流身份

代码位置：

- `docker-compose.yml:12` 固定 `API_TRUST_PROXY: loopback`。
- Nginx 与 API 位于不同容器，API 看到的直接对端是 Docker bridge 地址，不是 loopback。
- `apps/api/src/app.ts:144` 使用 `request.ip` 作为每 IP 限流输入。

独立生产构建反例：以 `172.20.0.2` 模拟 Compose 中的代理地址，给两个请求分别提供不同的真实客户端 `X-Forwarded-For`；在 `rateLimitMax=1` 下，首个请求 200，第二个不同客户端仍返回 429 `RATE_LIMITED`。这证明两名用户被折叠成同一个代理 IP 桶。

默认 60/分钟下，整个部署会变成所有用户共享的全局 60 请求额度，正常并发即可互相限流，且无法满足“每 IP 基础限流”。

裁决：**A 类（部署核心路径实质不可用/可利用拒绝服务）**。

### M5-A03：所谓有界的客户端限流表在当前窗口内可无限增长

代码位置：`apps/api/src/admission.ts:28` 只有在条目过 20,000 后删除已过期 bucket；对当前窗口内的新 bucket 没有硬上限、替换或溢出拒绝策略。

独立生产实现反例：在同一未过期窗口调用 25,050 个不同地址后：

```json
{"activeAi":0,"trackedClients":25050}
```

即使超过注释声明的 20,000，所有当前 bucket 仍被保留。窗口最长可配置为 1 小时，持续的唯一地址洪泛可以让 Map 和 hash 分配继续增长，形成公开 API 的内存耗尽面。

裁决：**A 类（可利用资源耗尽攻击面）**。

### M5-A04：Nginx 的全局 2 MiB 上限破坏 API-03 固定 10 MiB 文件输入

代码位置：`deploy/nginx/jdlens.conf:9` 在 server 级设置 `client_max_body_size 2m`，`location /api/` 未对 API-03 multipart 路由覆盖。

TRD §9.2 固定文件上限为 10 MiB，且明确禁止把资源限制降到破坏合法输入。当前同域 Compose 代理会在请求到达 Fastify 的 10 MiB 文件校验前拒绝所有大于约 2 MiB 的合法 PDF/DOCX；multipart 边界还需要少量额外空间。

裁决：**A 类（冻结业务边界/当前 API-03 核心 happy path 失败）**。

## 5. 非阻塞与待验项

- Docker 命令在本机不存在；镜像构建、Compose 启动、非 root、只读 rootfs、tmpfs、SSE、SIGTERM 容器 smoke 未执行。保持为后续可执行环境中的明确门禁，不把“未执行”写成“通过”。
- 现有 `writeSse()` 仍未显式等待 socket drain；当前事件数量和 Schema 输出均有界，本轮没有形成独立 A 类复现，记录为后续真实慢客户端/跨栈压力验证项。
- M3 合法英文 E2 误杀和 M4 API-09 更细粒度语义蕴含被 Terra 明确记为 `ACCEPTED_RISK`；本轮未发现它们重新构成 A 类，因此不要求无限词表或模型 judge 返修。

## 6. 下一次定向复审

Terra 只需在原工作树修复 M5-A01 至 M5-A04，并补充防线有效性测试。下一次复审只验证：

1. 合成 Key/英文正文即使被放入 `provider.model` 也不会进入实际审计输出，且生产入口确实接通隐私安全的日志/指标链。
2. Compose 代理后的不同客户端独立限流，同一客户端不能用伪造转发链绕过。
3. 当前窗口唯一地址数量存在可执行硬上限，溢出 fail closed 且不会把内存继续交给攻击者。
4. 同域代理允许 API-03 的完整 10 MiB 文件预算和 multipart 开销，同时 JSON API 仍保持 2 MiB。
5. 原有 AI 并发释放、CORS、health、shutdown、API-01 至 12、三组 eval、冻结契约和根门禁无回归。
6. 禁止目录零改动、候选工作树干净；Docker 不可用状态继续诚实标注。

关闭以上四项后停止扩大审核范围，再裁决 Backend M5 是否达到 `PASS / FEATURE-COMPLETE` 以及 Docker smoke 应留在哪个发布门槛。

