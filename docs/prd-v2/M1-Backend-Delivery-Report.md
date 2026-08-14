# JDLens V2.0 M1 后端交付报告

- 结论：**PARTIAL**
- 日期：2026-08-15
- contractVersion：`2.0.0`
- 阶段范围：Backend M1（API-02 Provider/Prompt 基座、无状态与隐私基线）

## 1. 最终结论

集成复核提出的六项 M1 后端阻塞问题已修复，并通过新增回归测试。由于仓库级 `pnpm run check` 在其他既有 V2 工作区的 ESLint 配置处失败，无法满足“仓库检查全部通过”的全局门槛，因此本报告继续保持 `PARTIAL`，而不是 `PASS`。该失败不在 API-02/M1 后端实现范围内，且未修改任何无关包来掩盖问题。

## 2. 实际完成的 M1 工作

- 新建独立 Fastify 服务 `apps/api`，没有向旧的 `src/app/api` 写入任何 V2 后端实现。
- 实现 `POST /api/v2/ai/resume-fields:assist`：请求、成功响应、错误响应和每个 SSE 事件均直接用冻结 JSON Schema 2020-12/Ajv 校验。
- 实现统一信封、`X-Contract-Version: 2.0.0`、回显或生成 UUID v4 `requestId`，以及冻结错误目录驱动的 HTTP 状态和 retryable 语义。
- 实现 API-02 的请求级 Provider port、OpenAI-compatible 调用、单次结构修复、版本化 prompt、输出 Schema 验证和 EvidenceRef 事实校验。候选结果在客户端采纳前只作为候选返回。
- 实现 SSE `started → progress → partial → completed`，并验证 sequence 单调、终态唯一；客户端取消会中止下游 Provider，且不发送 `completed` 或 `failed`。
- 实现无状态与隐私基线：Key 仅从 `Authorization: Bearer` 取得并限于调用栈；默认审计接口只接受白名单元数据；不记录正文、Key、URL query、prompt 或 Provider 原始错误。
- 实现 Provider endpoint 防护：仅 HTTPS、拒绝 credentials/fragment、DNS 全量检查受限地址，并通过受控 lookup 将连接固定到已验证地址，拒绝重定向。
- 实现冻结的 `/health/live`、`/health/ready` 响应 Schema 与必需响应头；健康检查不访问 AI Provider。
- 加强确定性事实验证：E1/E2 候选除 EvidenceRef 指向校验外，还必须使文本中的数字、日期数字、英文专名、公司/学校标识及职位标识全部能从 `currentValue` 或 `factualContext` 来源文本获得支持；不合格候选被删除并返回冻结 `FACT_ITEM_DROPPED` Warning。
- 区分 SSE 客户端取消和服务端 deadline：前者不发送终态，后者向仍连接的客户端发送唯一 `failed`/`TIMEOUT` 终态并关闭流。
- Prompt registry 现在是最小只读 registry：省略时选定稳定 `2.0.0-prompt.1`，已支持版本真实加载，未知版本以 `VALIDATION_SCHEMA` 显式拒绝。
- Provider 参数采用 allowlist，拒绝覆盖 `model`、`messages`、`response_format`、`stream`、`tools`、`tool_choice` 等可信控制字段；服务端固定字段最后写入请求。
- Provider adapter 在完整消费或丢弃上游响应体后才关闭 dispatcher，并将 401/402/403/404/429/5xx 分别映射至冻结错误目录中的确定错误码。
- `apps/api` lint 已改为 package-local ESLint（不修改根级配置），与 TypeScript typecheck 为独立门禁。

## 3. 新增或修改的文件

| 路径 | 作用 |
|---|---|
| `apps/api/package.json` | M1 API 服务依赖和脚本 |
| `apps/api/eslint.config.mjs` | API 包独立 ESLint 文件范围与规则 |
| `apps/api/tsconfig.json` | 严格 TypeScript 编译配置 |
| `apps/api/src/contracts.ts` | 冻结 Schema 注册、Ajv 2020-12 校验器 |
| `apps/api/src/errors.ts` | 冻结错误目录驱动的错误信封 |
| `apps/api/src/provider.ts` | Provider port、受控 OpenAI-compatible adapter 和 endpoint 防护 |
| `apps/api/src/prompts.ts` | API-02 版本化 prompt 构造 |
| `apps/api/src/api02.ts` | API-02 编排、输出与事实校验、SSE 事件构造 |
| `apps/api/src/observability.ts` | 白名单审计接口 |
| `apps/api/src/app.ts` | Fastify 路由、超时、取消与响应头 |
| `apps/api/src/server.ts` | 服务启动入口 |
| `apps/api/src/api02.contract.test.ts` | API-02 fixture、SSE、取消、错误和隐私测试 |
| `apps/api/src/provider.test.ts` | endpoint 安全测试 |
| `pnpm-lock.yaml` | 新 API 服务的锁定依赖 |
| `docs/prd-v2/M1-Backend-Delivery-Report.md` | 本报告 |

## 4. API / Schema / fixture 覆盖矩阵

| 能力 | 冻结 Schema | fixture / 场景 | 结果 |
|---|---|---|---|
| API-02 成功 | `ResumeFieldAssistRequest`、`API02SuccessResponse` | `success.request.json`、`success.response.json` | 通过 |
| API-02 结构错误 | `ResumeFieldAssistRequest`、`ErrorEnvelope` | `structure-error` 语义 | 通过 |
| API-02 可重试错误 | `ErrorEnvelope` | `retryable-error` 语义 | 通过 |
| API-02 流完成 | `API02StreamEvent`、`API02PartialData` | `stream-complete.ndjson` 语义 | 通过 |
| API-02 partial 后失败 | `API02StreamEvent` | `stream-partial-failed.ndjson` 终态规则 | 通过 |
| API-02 取消 | `API02StreamEvent` | `stream-cancelled.ndjson` 语义 | 通过 |
| API-02 服务端超时 | `API02StreamEvent`、`ErrorObject` | deadline 后 `failed/TIMEOUT` | 通过 |
| API-02 受保护事实阴性 | `ResumeFieldAssistResult`、`Warning` | 999 倍、2028 年、Google、Stanford University、Senior Engineer | 通过（候选删除） |
| Prompt registry | `ResumeFieldAssistRequest`、`API02SuccessResponse`、`ErrorEnvelope` | 默认、指定稳定版本、未知版本 | 通过 |
| Provider 参数保护 | `ProviderInvocation` | `model` / `stream` 覆盖阴性 | 通过 |
| Provider 生命周期/分类 | `ErrorEnvelope` | 延迟 HTTP body、401/402/403/404/429/503 | 通过 |
| Provider endpoint | `ProviderInvocation` | loopback / non-HTTPS 阴性场景 | 通过 |

## 5. 安全实现说明

- 不建立数据库、业务 session、任务候选持久化、内容缓存或共享 Key 池。
- 请求体上限为 2 MiB；AI 请求有 120 秒默认超时，超时和断连均传播 `AbortSignal`。
- 自定义 Provider endpoint 只允许 HTTPS；DNS 所有记录均检查 loopback、private、link-local、CGNAT、multicast、unspecified、reserved、documentation 和 IPv4-mapped private 范围；连接使用已验证地址，阻止 DNS rebinding 与重定向换源。
- 错误只返回冻结错误码与受限 details；不返回 Provider 原始消息、请求正文或 Key。
- 用户文本由 prompt 显式标记为不可信数据；没有工具执行能力。

## 6. SSE 与取消语义验证

测试验证了：`started` 首发；sequence 严格递增；`completed` 或 `failed` 是唯一终态；partial 仅发送完整候选前缀快照。真实 HTTP 测试中取消 SSE 客户端后，Provider 收到同一 `AbortSignal`，服务端不再输出终态事件。独立 deadline 测试则验证连接仍保持时得到 `started → progress → failed(TIMEOUT)`，随后响应结束且无后续事件。

## 7. 生成类型链

共享 HTTP DTO 没有手写副本。实现运行时直接注册并校验 `packages/contracts/schemas/v2/*.schema.json`（Ajv JSON Schema 2020-12），并从冻结 `error-codes.v2.json` 读取错误语义；API 层只在校验后的 `unknown` 数据上编排。

## 8. 执行命令与结果摘要

```text
pnpm --filter @jdlens/contracts run check
  PASS: 12 APIs, 107 schemas, 118 fixtures, frozen 2.0.0 baseline

pnpm --filter @jdlens/api run lint
  PASS: package-local ESLint on src/**/*.ts

pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run build
  PASS

pnpm --filter @jdlens/api run test
  PASS: 13/13 (including protected-fact, client-cancel, server-deadline,
  prompt registry, parameter override, delayed upstream-body and status mapping)

pnpm --filter @jdlens/api run test:contract
  PASS: 10/10

pnpm --filter @jdlens/api run lint
pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run build
  PASS

pnpm run check
  BLOCKED: @jdlens/{contract-client,domain,local-data,mock-server,ui,web}
  的既有 lint 脚本执行 `eslint .`，但这些包没有适用的 ESLint 文件匹配配置。
  @jdlens/api lint 已通过。
```

## 9. 未完成事项

- 仓库级 `pnpm run check` 尚未通过；需要相应工作区的集成/脚手架负责人修复 ESLint 配置或脚本。
- API-01、API-03 至 API-12，以及 M2 及之后的文件、抓取、匹配、改写和面试能力，均未启动，符合阶段边界；禁止自动进入 M2。

## 10. 已知风险

- M1 的 Provider adapter 是 API-02 基座；五类 Provider 的完整兼容性矩阵、连接测试和更广的安全/限流/容器加固属于后续 M2/M5。
- 根检查失败若未由工作区负责人处理，会阻止以 `PASS` 形式进行阶段整体验收。

## 11. 冻结契约

未触碰、删除或变更冻结契约：**否**。契约检查的生成步骤产物与当前冻结内容一致，之后的 diff 检查未发现契约或 PRD V2 内容变化。

## 12. 旧项目代码

未读取、复制、迁移、包装或复用旧项目业务代码、API、prompt、Schema、错误处理或配置：**否**。

## 13. 是否建议进入 M2

当前不建议自动进入 M2。M1 必须保持 `PARTIAL` 并等待集成复核；应先由集成/脚手架负责人修复仓库级 ESLint 配置，使 `pnpm run check` 通过。这不是冻结契约裁决事项。
