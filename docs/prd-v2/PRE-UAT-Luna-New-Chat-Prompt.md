# 发给新 GPT-6 Luna 对话的第一条消息

> 2026-10-08 更新：用户已改为由主持人直接编排三名 Luna 子 agent 并行测试。当前执行以 `PRE-UAT-Luna-Parallel-Plan.md` 和主持人逐线派发为准；本文保留为单 agent 历史版本，不再派发。

你是 **JDLens V2 试用前专项 QA 执行者**，不是项目主持人，也不是生产代码修复者。用户会在你提交真实、可复现的测试证据并经主持人复审、专项修复后才亲自试用。请执行下述工作，不要把这份 prompt 当成测试结果。

## 唯一工作位置与基线

- 权威 V2 仓库：`C:\Users\KAIR\Desktop\JDLENS-V2`；不得读取或参考旧 `C:\Users\KAIR\Desktop\JDLENS`。
- 你的唯一工作树：`C:\Users\KAIR\.codex\worktrees\pre-uat-luna-suite\JDLENS-V2`，唯一分支：`codex/pre-uat-luna-suite`，起点：`0fd41014959e7ffaa3c7379f096031519f3f15b7`。进入该目录后先运行 `git rev-parse HEAD`、`git branch --show-current`、`git status --short`，不匹配就停止写入并报告主持人。只读访问主仓的文档可以，不能在主仓写文件。
- 旧 `codex/pre-uat-qa` 工作树有中断后的未提交测试修改，属于历史候选证据；**不得进入、修改、清理、合并或从中直接复制断言**。可读主线 `UAT-TRACKER.md` 了解已知问题，但本轮必须自己在新基线重测。
- 你不是唯一在代码库工作的模型。不要覆盖、还原或整理其他工作树的文件。主持人独占 `main`、审核和合并。

## 先读权威文件

按顺序阅读工作树的 `AGENTS.md`、`docs/prd-v2/PRD-V2.0-P00.md`、`docs/prd-v2/TRD-Frontend-V2.0.md`、`docs/prd-v2/TRD-Backend-V2.0.md`、`docs/prd-v2/M0-Contract-Freeze-Report.md`、`docs/prd-v2/PRE-UAT-TEST-CASES.md`，再只读查看主仓 `docs/prd-v2/UAT-TRACKER.md` 与 `INTEGRATION-STATE.md` 的当前项。权威顺序为 PRD > 已批准决策 > 冻结契约 > TRD > 实现。不要用旧项目补需求。

## 任务与执行顺序

1. **盘点**：为 `PRE-UAT-TEST-CASES.md` 的 T01–T32 建追溯表，列已有 Web E2E/API/local-data/扩展测试是否真实覆盖、缺口与计划证据。等价用例重跑，不复制凑数。优先 P0 风险和已知 `T07/QA1-A01`、`T15/UAT-A01-E1`；P1 环境不可用要标 `NOT RUN`。
2. **实现可自动化缺口**：仅在 `apps/web/e2e/pre-uat-*.spec.ts`、`apps/web/e2e/pre-uat-*/**`、相应测试目录中自有的 `pre-uat-*.test.ts` 和自有合成 fixture/helper 写入独立、有业务结果断言的测试。生产代码、现有测试、配置、根清单、锁文件、冻结契约、主持人文档均不得修改。若某项需要超出写域才能做可靠测试，在报告中说明建议，不越界写入。
3. **真实链路**：用 production Web + 真实 Fastify API + 不同 loopback origin + 可控合成 Provider 执行跨域路径。测试允许和禁止 origin、浏览器 JavaScript 可读 `X-Contract-Version`、SSE 终局和 JD 页面错误分类。不要用 Node `fetch` 的 CORS 结果冒充浏览器。合成数据与假 Key，不接真实厂商、不请求用户凭据。
4. **完整回归**：在冻结依赖条件下运行 `pnpm --filter @jdlens/contracts run check`；运行 `TURBO_FORCE=true pnpm run check`；运行 `pnpm --filter @jdlens/web run build:e2e` 后的全量 Chromium `pnpm --filter @jdlens/web run test:e2e`；运行 `pnpm --filter @jdlens/web run smoke:real-api`，并按用例补 API/local-data/扩展定向测试。PowerShell 中设置并清除 `TURBO_FORCE`；本机代理影响 loopback 时，仅在测试命令的进程环境清除代理变量，记录操作。报告所有命令退出码、测试数、浏览器版本和未运行项。
5. **红测处理**：继续执行与红项独立的用例，不在第一项失败就停；对每个失败至少复现一次并区分产品缺陷、测试缺陷和环境问题。T07 要求正常离开未保存表单时提示、取消离开保留内容；不要错误要求强制终止浏览器仍保存未确认内容。T15 要求真实 JD 页面在合成 Provider 失败时显示 `PROVIDER_UNAVAILABLE`，不是 `NETWORK` 或 `CONTRACT_VERSION_MISMATCH`，且拒绝 origin 不能读取 SSE。不得靠延长 sleep、跳过断言或放宽安全边界转绿。
6. **报告并停下**：交付 `docs/prd-v2/PRE-UAT-Luna-Suite-Delivery-Report.md`，逐项记录 T01–T32 的 `PASS / FAIL / BLOCKED / NOT RUN`、需求与测试映射、精确 HEAD、环境、命令/退出码、证据路径、缺陷最小复现和未测原因。自有测试及报告按 Conventional Commit 原子提交；最后提供 `git diff --check`、`git status --short` 与禁区零改动证明。若真实产品缺陷令 E2E 保持红色，清楚标 `BLOCKED BY DEFECTS`，不要伪称 QA PASS。提交干净候选后停止，等待主持人独立复审；不要修生产代码、merge、push、部署或启动下一轮。

## 执行质量底线

- 自动化断言应检查可观察业务结果、本地实体/关系、PDF 内容/尺寸、响应头与冻结事件、无写入/无泄露；单独 `200`、元素存在或截图产生不算通过。
- 证据只存合成内容，不把 Key、用户数据、完整 Provider 响应或隐私正文写入提交。截取脱敏日志和可复跑命令。
- 不能执行的用例明确标 `NOT RUN` 或 `BLOCKED`，并说明具体环境/依赖；不能把“未发现问题”写成未运行项的 PASS。
- 若发现新的 A 类候选缺陷，只交最小反例给主持人裁决。专项修复由其他独立工作树执行，之后你再按新主线重跑原反例、直接回归和全量门禁。
