# JDLens V2 Backend M5 集成复审 R2（定向收口）

> 日期：2026-09-04（Asia/Shanghai）  
> 候选：`codex/backend-m5@f658f809b693aa9194c9c940ab6d036c3bf57302`  
> 返修提交：`c781660 fix(api): close M5 hardening review findings`、`f658f80 docs(api): record M5 R1 closure evidence`  
> 首审报告：`M5-Backend-Integration-Review.md`（登记 M5-A01～A04）  
> 复审者：临时集成负责人 Kimi（本会话），工程门禁与行为探针由主持人委派的执行助手并行复核，结论由主持人独立核对  
> 裁决：**PASS / FEATURE-COMPLETE / REVIEWED**

## 1. 复审范围

按首审锁定边界，本轮只验证 M5-A01～A04 及其直接回归面，不重新打开 M1–M4 事实安全审查，不扩展新的开放式攻击面。Docker 在本机不可用，容器 smoke 继续作为明确未执行项保留在发布门槛。

## 2. 候选身份与边界

- 分支 `codex/backend-m5`，起点 `df59ac2`，候选 HEAD `f658f80`；复审前后工作树干净，`git diff --check` 通过。
- 相对首审候选 `361a5df`，变更仅涉及 `apps/api/src/{admission,app,m5-hardening.test,observability,runtime,server}.ts`、`deploy/nginx/jdlens.conf`、`docker-compose.yml` 和两份 M5 报告。
- `packages/contracts/**`、`apps/web/**`、全部共享包、`pnpm-lock.yaml` 相对起点零改动。

## 3. 工程门禁（独立复跑，全部通过）

- 冻结契约：12 APIs、107 Schemas、118 fixtures，breaking check PASS。
- API lint / typecheck / build：PASS。
- API test：**91/91**（首审 87 + 返修新增 4 项防线测试）；test:contract：**49/49**。
- `eval:m2` 33/33（SHA-256 `54b87e8e…5ccf17`）、`eval:m3` 56/56（`252cd307…218054f`）、`eval:m4` 21/21（`9c6cd99c…d9deb514`），severeFactErrors 全 0，哈希与 M2/M3/M4 收口时一致，无回归。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- eval `--write` 重写报告与 HEAD 字节一致，结束后已跟踪文件零改动。

## 4. M5-A01～A04 定向复核（主持人独立探针，非交付方测试复述）

### M5-A01：CLOSED

- 审计事件类型已删除 `model` 字段；`safeAudit()` 只放行 providerId 白名单（kimi/deepseek/qwen/glm/custom）与 promptVersion 白名单（`2.0.0-prompt.1`），其余字段均为数值或服务端生成值。
- 独立探针：同一合成陷阱值同时放入 Authorization、`provider.model` 和正文文本，走 JSON 成功（200）、Provider 失败（500）、SSE（200）与对抗 providerId/promptVersion（400 被入口校验拒绝）四条路径；捕获实际 `JsonAuditSink` 输出与 `InMemoryMetrics` 快照，陷阱值及其小写、前后 16 字符、SHA-256、Base64 派生物均零出现，审计键集合恰为 `{requestId, capability, status, durationMs, providerId, promptVersion}`。
- `server.ts` 生产入口已接通 `JsonAuditSink` + `InMemoryMetrics` 并传入 `buildApp`，可观测性交付形成真实部署链。

### M5-A02：CLOSED

- `API_TRUST_PROXY=compose` 精确映射为只信任 Nginx 固定地址 `172.30.0.10`，其他取值拒绝；Compose 为该代理分配固定 `ipv4_address`，api 服务不再向宿主机暴露 3001 端口。
- 独立探针：同一代理对端后两个不同 XFF 客户端各自独立计数（200/200），同客户端超限 429 + `RATE_LIMITED` + `Retry-After`；伪造前缀链 `1.2.3.4, <真实>` 仍按最右不可信跳计数（429），不能换桶；非信任来源（`172.30.0.99`）与默认 `trustProxy=false` 部署均忽略 XFF，按直连对端限流。
- Nginx 两侧 location 均以 `$remote_addr` 覆盖转发身份，不再继承客户端提供的 `X-Forwarded-For`/`Forwarded`/`X-Real-IP`。

### M5-A03：CLOSED

- `RequestAdmission` 新增 `maxTrackedClients`（默认 20,000，构造校验为正整数）；新客户端进入前先做插入序过期回收，达到上限直接抛 `RATE_LIMITED` 并给出有界 `Retry-After`，不逐出既有 bucket，攻击者无法重置他人计数。
- 独立探针重放首审原始反例：同一未过期窗口注入 25,050 个唯一地址，实测 `admitted=20000`、`limited=5050`、`trackedAtCap=20000`（首审为 25,050 全保留）；窗口推进后过期状态回收，新客户端正常进入。

### M5-A04：CLOSED

- Nginx server 级保持 `client_max_body_size 2m`；新增 `location = /api/v2/files/resumes:parse` 精确匹配块，代理上限 11m，容纳 10 MiB 合法文件加 multipart 边界开销，其余 `/api/` 路由仍为 2 MiB。
- 静态核验确认 `MAX_FILE_BYTES` 仍为 10,485,760（10 MiB），Fastify multipart `fileSize` 上限保持 `MAX_FILE_BYTES + 1`；代理放宽未抬高 API 自身业务上限，也不存在静默截断。

## 5. 回归与诚实声明

- AI 并发准入的成功/失败/取消/超时释放路径、CORS 精确白名单、live/ready、优雅停机、API-01 至 API-12 行为均由 91/91 + 49/49 + 三组 eval 与根门禁覆盖，无回归。
- M3 合法英文 E2 误杀、M4 API-09 语义蕴含两项 `ACCEPTED_RISK` 维持记录在 M5 Hardening Backlog，本轮未发现其重新构成 A 类。
- 交付与加固报告均如实标注：Docker/Compose 镜像构建、非 root、只读 rootfs、tmpfs、SSE 与 SIGTERM 容器 smoke **未执行**（本机无 Docker）。该项转入发布验收门槛，`RELEASE-READY` 前必须在有 Docker 的环境执行 `docker compose build api`、`docker compose up --wait` 及健康/限流/关停探针。

## 6. 裁决

Backend M5 裁决为 **PASS / FEATURE-COMPLETE / REVIEWED**。候选人 `f658f80` 可以合入 `main`。Backend M5 合并后，后端路线全部功能阶段完成；`RELEASE-READY` 仍以前端 M2～M5、跨栈联调、Docker 实机 smoke 与 UAT 为前置。
