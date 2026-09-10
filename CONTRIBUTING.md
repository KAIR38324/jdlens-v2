# 贡献指南（CONTRIBUTING）

感谢你愿意为 JDLens V2 贡献。本项目是本地优先的 AI 求职工作台，隐私与契约稳定性是最高优先级约束；请在动手前读完本文件。

## 权威顺序

`PRD > 已批准决策日志 > 冻结共享契约 > TRD > 实现`

产品与技术的权威文档位于 `docs/prd-v2/`（先读 `PRD-V2.0-P00.md`、相关 TRD 与 `M0-Contract-Freeze-Report.md`）。实现与文档冲突时，以上述顺序裁决，不要"按代码现状"反推需求。

JDLens V2 是全新实现：禁止读取、复制、包装或迁移旧版 JDLens 仓库的任何代码作为实现参考。若需求无法从 V2 文档与冻结契约实现，请提交 Decision Request，而不是参考旧代码。

## 开发环境

- Node.js ≥ 20，pnpm 10.5.2（由根 `package.json` 的 `packageManager` 锁定）。
- 安装依赖：`pnpm install --frozen-lockfile`。
- 本地开发：`pnpm run mock`（Mock Server，127.0.0.1:4010）+ `pnpm run dev`。
- 扩展构建：`pnpm --filter @jdlens/extension run build`。

## 分支与提交约定

- 一个贡献者（或 agent）在同一时间只拥有一个分支 / 一个工作树；不要在他人工作树中写入。
- 提交信息使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：如 `feat(web): ...`、`fix(api): ...`、`docs: ...`、`test(extension): ...`。
- 冻结契约改动、前端改动、后端改动、集成修复必须分成独立提交，不要混在一起。
- 不要提交 `.env*`、密钥、缓存、本地评审目录或构建产物。
- 未经授权不要执行 `git push`、`git reset --hard`、`git clean` 或跨工作树的 stash。

## 质量门禁

仓库级主门禁（提交 PR 前必须通过）：

```bash
pnpm run check    # lint → typecheck → test → test:contract → build
```

若仓库存在与你改动无关的既有阻塞导致门禁失败：仍需对每个你改动过的 workspace 运行包级 `lint` / `typecheck` / `test` / `test:contract` / `build`，并在 PR 中**显式说明**哪些失败与本改动无关。不得把未执行的检查写成已通过。

## 契约冻结规则

- 共享契约 `2.0.0` 已冻结（12 APIs / 107 Schemas / 118 fixtures），位于 `packages/contracts/`。
- **未经批准的 CCR（Contract Change Request）不得修改 `packages/contracts/`。**
- 共享 DTO 必须由冻结契约生成（`packages/contract-client/`），禁止手写语义重复的 DTO。
- 后端保持无状态：不得持久化用户业务数据或 API Key。

## 测试要求

- 新增或修改行为必须附带相应测试（vitest / Playwright / 契约测试，按所在包的既有惯例）。
- 涉及隐私、密钥处理、数据删除、备份边界的高风险行为，需要包含负向或变异测试，而不仅是"正常路径"测试。
- 不得为了通过门禁而删除、跳过或弱化既有测试；确需调整时在 PR 中说明理由。

## Pull Request 清单

提交 PR 前请逐项自查（PR 模板中也包含此清单）：

- [ ] `pnpm run check` 通过，或已逐项说明无关的既有阻塞并附包级验证结果
- [ ] 未触碰 `packages/contracts/`（或附已批准的 CCR 编号）
- [ ] 无密钥、`.env*`、个人数据或构建产物进入提交
- [ ] 提交信息符合 Conventional Commits，且改动按域拆分
- [ ] 新增/修改行为有对应测试；高风险行为有负向测试
- [ ] 涉及隐私数据的改动已同步核对 `/privacy` 页数据矩阵与 [SECURITY.md](SECURITY.md)
- [ ] 用户可见文案遵循既有页面样式与组件惯例（中文为主）
- [ ] 未执行的验证（Docker、实机浏览器、读屏器等）已如实标注为"未执行"

## 提问与讨论

- Bug 与功能请求请使用 Issue 模板（`.github/ISSUE_TEMPLATE/`）。
- 安全漏洞**不要**开公开 Issue，请按 [SECURITY.md](SECURITY.md) 的渠道私下报告。
