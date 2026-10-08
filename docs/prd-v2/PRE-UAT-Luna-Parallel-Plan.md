# 试用前 Luna 三线并行执行计划

> 2026-10-08；主持人编排。本文分配 `PRE-UAT-TEST-CASES.md` 的 T01–T32；用例预期和权限仍以 PRD、冻结契约和 `AGENTS.md` 为准。本文不是测试结果。

## 固定基线与独占工作树

| 线 | Luna 所有者的唯一目录、分支、起点 | 独占用例 | 新增测试与报告前缀 |
|---|---|---|---|
| A 本地简历 | `C:\Users\KAIR\.codex\worktrees\pre-uat-luna-suite\JDLENS-V2`；`codex/pre-uat-luna-suite`；`0fd41014959e7ffaa3c7379f096031519f3f15b7` | T01–T12 | `pre-uat-local-*`、`PRE-UAT-Luna-Local-Report.md` |
| B API 与数据安全 | `C:\Users\KAIR\.codex\worktrees\pre-uat-luna-api\JDLENS-V2`；`codex/pre-uat-luna-api`；`a81a53a1d5f2e696219a52cd0fa80992d909e1bf` | T13–T17、T24–T29、T32 | `pre-uat-api-*`、`PRE-UAT-Luna-API-Report.md` |
| C 投递与交接 | `C:\Users\KAIR\.codex\worktrees\pre-uat-luna-workflow\JDLENS-V2`；`codex/pre-uat-luna-workflow`；`a81a53a1d5f2e696219a52cd0fa80992d909e1bf` | T18–T23、T30–T31 | `pre-uat-workflow-*`、`PRE-UAT-Luna-Workflow-Report.md` |

所有 Luna 先核对 HEAD、branch、status；任何不符停止写入。三线只在自己的树新增自有测试、合成夹具和报告，不能改生产代码、现有测试、冻结契约、配置、锁文件、主持人文件、`main` 或彼此工作树。旧 `codex/pre-uat-qa` 有中断的未提交工作，仅保留历史证据，三线都不写入。每名 Luna 都需知道其他人正在同仓并行，不得还原或覆盖别人的改动。

## 测试顺序与共享资源

1. 三线可同时盘点现有覆盖、编写自身用例和运行不会占用 Playwright 固定端口的单元/API/契约测试。优先用已有夹具与辅助函数；跨线共享 helper 的需求只在报告里提出，由主持人集成，不跨树共写。
2. `apps/web/playwright.config.ts` 把 Web 和 Mock Server 固定在 `127.0.0.1:3100` / `:4010`，并可能复用已有服务。**同一时刻只允许一条线运行 `build:e2e`、`test:e2e` 或自己的浏览器服务。**顺序为 A → B → C；B/C 写好测试后先向主持人报告待浏览器复核，收到“浏览器时段”通知再运行。每线结束时确认由自己启动的进程已停止。
3. A 跑一次现有完整 Chromium 基线和自身定向测试；B 跑真实 Web + 真实 Fastify API 的跨域浏览器正反例、`smoke:real-api` 与自身定向测试；C 跑投递、面试、扩展交接和键盘/a11y 定向测试。测试依赖缺失可标 `NOT RUN`，不以 Mock Server 冒充真实 API。
4. 根门禁和最终全量 Chromium 在三线候选通过主持人独立复审、合入新主线后由主持人统一重跑一次；Luna 各自运行受影响包的 lint、typecheck、test、contract test、build 及必要的定向场景。避免三棵树同时运行重型根门禁。已知 T07/QA1-A01 预期红测仍需真实复现并记录，不能改断言使其假绿。

## 报告、缺陷与停点

各线报告只覆盖自己分配的 ID，逐项给 PRD 追溯、现有/新增测试、精确 HEAD、命令与退出码、可复核证据、`PASS / FAIL / BLOCKED / NOT RUN`、最小缺陷复现。红项至少再现一次，不能在第一个失败就停止其余独立用例。所有输入为合成数据与假 Key；真实 Provider、真实用户资料、外网发布和部署不在授权内。

完成自有测试后使用 Conventional Commit 提交自有文件，证明 `git diff --check`、工作区清洁与禁区零改动，并停在候选等待主持人。主持人独立复审、裁决 A/B、安排单独修复树、合并测试、在真实主线重跑 32 项矩阵和直接回归。任何一个分支的自报 PASS 都不等于用户试用放行。
