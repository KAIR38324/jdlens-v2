# JDLens V2.0 M0 契约冻结报告

- 冻结结论：**PASS / APPROVED / FROZEN**
- contractVersion：`2.0.0`
- 冻结日期：`2026-08-14`
- 集成负责人：GPT 5.6
- 业务 API 实现状态：**not started**
- 后续放行：前端可启动 M0 B 组；前后端可依据冻结契约进入 M1

## 1. 冻结范围

本次仅冻结 JDLens V2.0 的共享机器契约与配套技术文档，不包含 API-01 至 API-12 的业务实现。冻结范围包括：

- OpenAPI 3.1：12 个业务 API，以及契约化的辅助端点；
- JSON Schema 2020-12：107 个 Schema；
- Mock fixtures：118 个清单条目，包括 HTTP、SSE、扩展 handoff 与阴性对照；
- 错误码：31 项；
- Warning 码：10 项；
- 生成链、严格校验、SSE 不变量、领域校验、哈希清单和 breaking-change 门禁；
- 前后端 TRD 的统一 `contractVersion: 2.0.0`。

P0 的 F01-F14、NFR-01 至 NFR-12 与 PRD 第 15 章责任边界均未削减或转移。本次工作没有读取、复用或迁移旧项目代码。

## 2. 审核与裁决链

1. 前端首次契约审核识别 G-01 至 G-12，并形成 CCR-01 至 CCR-10。
2. 后端生成首版机器契约候选；前端对实际 OpenAPI、Schema、fixtures 与生成链复核后给出 `CHANGES_REQUIRED`，形成 CCR-11a 至 CCR-11h。
3. 后端完成 CCR-11 全量修订，并补齐 API-08 evidence 引用语义和 ExtensionHandoff 运行时 nonce/origin/TTL/replay 校验。
4. Kimi K3 完成 delta 复审，最终结论为 `PASS —— 建议冻结`；CCR-11 八项及两项 pre-delta correction 全部通过。
5. 集成负责人独立复跑契约包与仓库根级门禁，确认版本、状态、数量、基线和 breaking check 一致后批准冻结。

对应记录：

- `M0-Frontend-Contract-Review.md`
- `M0-Frontend-Contract-Candidate-Review.md`
- `M0-Backend-Contract-Revision-CCR11.md`
- `M0-Frontend-Contract-Delta-Review.md`
- `M0-Contract-Decision-Log.md`

## 3. 冻结产物

| 产物 | 冻结状态 |
|---|---|
| `packages/contracts/openapi/jdlens-api.v2.yaml` | `info.version: 2.0.0`，`x-contract-status: frozen` |
| `packages/contracts/schemas/v2/` | 107/107 的 `x-jdlens-contract-version` 均为 `2.0.0` |
| `packages/contracts/fixtures/v2/manifest.json` | `contractVersion: 2.0.0`，`status: contract-frozen`，118 fixtures |
| `packages/contracts/review/contract-candidate.json` | 历史文件名保留；内容为 `contract-frozen`、`frozen: true` |
| `packages/contracts/baselines/jdlens-api.2.0.0.json` | 经集成审批生成的正式 breaking baseline |
| `packages/contracts/baselines/jdlens-api.2.0.0-draft.1.json` | 仅作为历史 legacy baseline 保留，不作为当前裁决依据 |

## 4. 验证结果

在 `packages/contracts` 执行：

```text
npm run lint
contract lint passed: 12 APIs, 107 schemas

npm run validate
schema validation passed: 107 schemas, 118 fixtures

npm run freeze:baseline -- --approve
baseline frozen: packages/contracts/baselines/jdlens-api.2.0.0.json

npm run check
breaking-change check passed against packages/contracts/baselines/jdlens-api.2.0.0.json
```

最终 `npm run check` 没有跳过 breaking 检查，实际使用正式 `2.0.0` 基线完成比较。

在项目根目录执行 `npm run check`：

- ESLint：0 errors；`.m0-review` 中有 3 条既存 unused-variable warnings；
- Next.js route type generation 与 TypeScript：通过；
- 18 个 smoke test 文件：全部通过；
- Next.js 16.2.4 production build：通过。

## 5. 非阻塞观察项与责任归属

| 观察项 | 冻结裁决 | 后续责任 |
|---|---|---|
| `ExperienceYearsRange` 尚未以通用 JSON Schema 表达 `min <= max` | 非阻塞；由领域校验保证，不放宽事实语义 | 后端实现时增加领域校验与阴性测试 |
| 部分纯本地流程 Schema 尚无专用 fixture | 非阻塞；不影响 HTTP/SSE 契约冻结 | 前端 M0 B 在本地持久化与恢复测试中补齐 |
| breaking checker 对部分复杂 Schema 演化仍存在工具盲区 | 非阻塞；自动门禁之外仍需人工契约复审 | 集成负责人维护人工复审门禁，后续增强检查器 |
| `AiTaskState` 不提供 `unknown` 生命周期值 | 接受为有意的严格状态机，不得静默兼容未知状态 | 前后端遇到未知状态时显式失败并走版本升级流程 |

## 6. 冻结后变更规则

- 前后端只能从冻结的 OpenAPI/JSON Schema 生成共享类型，不得手写或复制同名业务 DTO。
- Mock Server、组件测试与 E2E 必须消费相同的 fixtures 和错误/Warning 码表。
- 非破坏性澄清也必须更新生成源、重生成产物并通过完整检查链。
- 任何破坏性变更、P0 范围变化或第 15 章责任边界变化，必须先形成变更记录，并取得产品负责人和集成负责人明确批准；不得由单一实现方自行修改。

据此，JDLens V2.0 M0 共享契约正式冻结为 `2.0.0`。
