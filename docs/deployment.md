# 部署指南（Deployment）

JDLens V2 由两部分服务组成：Next.js 前端（`apps/web`）与无状态 Fastify API（`apps/api`）。**没有数据库**——业务数据全部在用户浏览器的 IndexedDB 中，服务端不持久化任何用户业务数据或 API Key。

## 1. 本地开发

要求：Node.js ≥ 20，pnpm 10.5.2。

```bash
pnpm install --frozen-lockfile
pnpm run mock     # Mock Server（127.0.0.1:4010），提供冻结契约 fixtures 的 HTTP/SSE 响应
pnpm run dev      # turbo 启动各 workspace 开发服务器
```

- 前端默认从同源路径请求 API；开发期可通过构建期变量 `NEXT_PUBLIC_JDLENS_API_BASE` 指向 Mock Server 或本地 API。
- 本地直接运行 API（不经 Compose）时，默认监听 `127.0.0.1:3001`，`API_CORS_ORIGINS` 默认为空（仅接受同源/无 Origin 的请求）。

## 2. Docker Compose 部署

`docker-compose.yml` 定义三个服务，均在独立桥接网络 `jdlens_internal`（172.30.0.0/24）中运行：

| 服务 | 镜像 | 说明 |
|---|---|---|
| `api` | 由 `apps/api/Dockerfile` 构建 | 无状态 API，只读根文件系统 + tmpfs、资源限额（512m/1.0 CPU）、`no-new-privileges`，健康检查 `/health/ready` |
| `web` | 由 `apps/web/Dockerfile` 构建（标签 `${JDLENS_WEB_IMAGE:-jdlens-web:latest}`） | Next.js standalone 生产构建（`output: "standalone"`），非 root（uid 10001）运行，只读根文件系统 + tmpfs，健康检查 `GET /` |
| `proxy` | `nginx:1.27.4-alpine` | 同源反代入口，对外暴露 `8080` |

```bash
docker compose up --build
# 访问 http://localhost:8080
```

Web 镜像的可复现构建（M5-FE-A05）：

- `apps/web/Dockerfile` 为多阶段构建：build 阶段在仓库根上下文执行 `pnpm install --frozen-lockfile --filter @jdlens/web...` 与 `pnpm --filter @jdlens/web run build`；runtime 阶段仅携带 `.next/standalone` 自包含产物 + `.next/static` + `public`，以非 root 用户运行 `node apps/web/server.js`（监听 `0.0.0.0:3000`）。
- 构建为纯生产构建：**不注入** `NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED` 等 E2E/mock 开关；API 默认走同源反代（`NEXT_PUBLIC_JDLENS_API_BASE` 留空）。
- `JDLENS_WEB_IMAGE` 仅用于给构建产物改标签或引用预构建镜像；干净主机上 `docker compose up --build` 不再依赖任何外部镜像生产者。

## 3. 同源反代（推荐）

默认部署形态：浏览器只与 nginx（`proxy`）通信，`/api/` 与 `/health/` 转发至 API，其余路径转发至 web。配置见 `deploy/nginx/jdlens.conf`，要点：

- `location /api/`：转发到 `jdlens_api` upstream；`X-Forwarded-For` 用 `$remote_addr` **替换**而非追加调用方提供的转发头，`Forwarded` 与 `X-Real-IP` 显式置空——API 只信任 Compose 网络中 proxy 的固定地址（172.30.0.10），避免伪造转发链。
- `location = /api/v2/files/resumes:parse`：单独放宽 `client_max_body_size 11m`，为 API 的 10 MiB 文件上限预留 multipart 框架开销；超时 35s。
- 其余 API 路径 `proxy_read_timeout 125s`（覆盖 AI 最长 120s 的请求窗口）。
- 此形态下 `API_CORS_ORIGINS` 保持为空即可（默认值），无需 CORS。

## 4. 跨域部署（显式 CORS）

如果前端与 API 部署在不同源（例如静态托管前端 + 独立 API 域名）：

1. 构建前端时设置 `NEXT_PUBLIC_JDLENS_API_BASE` 为 API 的完整地址；
2. API 侧设置 `API_CORS_ORIGINS` 为前端 origin 的**精确允许列表**（逗号分隔，如 `https://app.example.com`）。

校验规则（`apps/api/src/runtime.ts`）：每个条目必须是合法的 `http:`/`https:` origin，不得带用户名/口令、路径或尾斜杠以外的成分，且不允许重复；非法配置会导致 API 启动即失败（fail-fast）。

### 4.1 运行时本机覆盖（无需重新构建）

设置页「API 服务」区允许在不重新构建的情况下覆盖 API 地址（存于浏览器 `localStorage` 的 `jdlens.apiBaseOverride`，优先级高于构建期变量）。校验规则（`apps/web/app/app/_lib/runtime.ts`）：

- 仅允许 `https`，或 `http` + 本机回环地址（`127.0.0.1` / `localhost`）；HTTPS 页面拒绝一切 `http` 地址（绝不静默降级到浏览器会拦截的混合内容）；
- 路径前缀保留（支持子路径反代），尾斜杠归一化；
- 保存后立即可用「检查服务健康」按钮对生效地址做 `/health/live` + `/health/ready` 探测；「清除覆盖」回到默认同源反代。

生效顺序：本机覆盖 > 构建期 `NEXT_PUBLIC_JDLENS_API_BASE` > 同源反代（空串）。**生产默认不再是任何 mock 端口。**

### 4.2 Mock Server 与 X-Mock-Scenario 的边界

`packages/mock-server`（127.0.0.1:4010）仅服务于开发与自动化测试。Web 只在两种构建下注入 `X-Mock-Scenario` 请求头：开发模式（`next dev`），或构建期显式设置 `NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED=1`（仅 `pnpm --filter @jdlens/web run build:e2e` 的 E2E 专用构建）。正式发布构建（`pnpm run build`）与真实 API 路径绝不携带该 header——由 `apps/web/scripts/real-api-smoke.mts` 在 `NODE_ENV=production` 下负向验证。

## 5. 环境变量

### 5.1 API（`apps/api`，运行时）

| 变量 | 默认值 | 取值范围 | 说明 | 安全级别 |
|---|---|---|---|---|
| `HOST` | `127.0.0.1` | 主机名字符集 | 监听地址；Compose 中为 `0.0.0.0` | 低 |
| `PORT` | `3001` | 1–65535 | 监听端口 | 低 |
| `API_CORS_ORIGINS` | 空（拒绝跨域） | 逗号分隔 origin 允许列表 | 跨域部署时设置；同源反代保持为空 | **高**：错误的允许列表会把 API 暴露给任意站点 |
| `API_TRUST_PROXY` | `disabled` | `disabled` / `compose` | 仅 `compose` 时信任来自 172.30.0.10 的转发头；其他部署形态不要开启 | **高**：错误信任转发头可伪造客户端身份绕过限流 |
| `API_RATE_LIMIT_WINDOW_MS` | `60000` | 1000–3600000 | 限流窗口 | 中 |
| `API_RATE_LIMIT_MAX` | `60` | 1–10000 | 窗口内每客户端最大请求数 | 中 |
| `API_AI_CONCURRENCY` | `4` | 1–128 | AI 请求并发上限 | 中 |
| `API_AI_TIMEOUT_MS` | `120000` | 1000–120000 | AI 请求超时（透传上游模型服务） | 中 |
| `API_NON_AI_TIMEOUT_MS` | `30000` | 1000–30000 | 非 AI 请求超时 | 低 |
| `API_SHUTDOWN_GRACE_MS` | `15000` | 1000–60000 | 优雅停机宽限 | 低 |

注意：API **不接受**任何携带用户数据、凭证或 Provider 端点的环境变量——这些值按设计是请求作用域的（BYO Key 随请求透传）。

### 5.2 Web（`apps/web`，构建期）

| 变量 | 默认值 | 说明 | 安全级别 |
|---|---|---|---|
| `NEXT_PUBLIC_JDLENS_API_BASE` | 同源 | API 基础地址，构建期内联进客户端 bundle；运行期可被设置页本机覆盖（见 §4.1） | **高**：值为公开可见内容，绝不要放任何密钥 |
| `NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED` | 未设置（禁止） | 仅 E2E 专用构建（`build:e2e`）置 `1`，允许注入 `X-Mock-Scenario`；发布构建绝不设置 | **高**：设置后客户端可向 API 发送 mock 场景头，仅限测试构建 |

### 5.3 Compose 层

| 变量 | 默认值 | 说明 |
|---|---|---|
| `JDLENS_WEB_IMAGE` | `jdlens-web:latest` | 前端镜像引用 |
| `API_CORS_ORIGINS` | 空 | 透传给 api 服务 |

## 6. 健康检查端点语义

| 端点 | 语义 |
|---|---|
| `GET /health/live` | 进程存活。即使正在优雅停机，该端点仍返回正常响应，用于编排器判断是否终止进程。 |
| `GET /health/ready` | 就绪。进入停机流程后，除 `/health/live` 外的请求统一返回 `PROVIDER_UNAVAILABLE`；Compose 健康检查使用本端点。 |

两者均回显请求 ID 响应头，便于与日志关联。

## 7. 发布前检查清单

- [ ] `pnpm install --frozen-lockfile && pnpm run check` 在干净工作区通过
- [ ] `docker compose build` 成功，且 `docker compose up` 后 web / api / proxy 三服务健康（**Docker 冒烟未在本机执行，列为发布前门槛**）
- [ ] 通过 proxy 访问首页、`/privacy`、`/docs`、`/app` 正常；`/health/ready` 返回正常
- [ ] 同源反代形态下 API 不接受带 Origin 的跨域请求（负向验证）
- [ ] 跨域形态下 `API_CORS_ORIGINS` 为精确允许列表，非 `*`
- [ ] 确认镜像与 Compose 中无任何密钥；API Key 仅存在于用户浏览器端
- [ ] 浏览器矩阵中的人工 UAT 项已执行（见 [browser-matrix.md](browser-matrix.md)）
