# QA1-B02 JD 离线分析交互修复候选

日期：2026-10-09。独占工作树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-b02`，分支 `codex/qa1-b02-offline-jd`，基线 `0aab2860f5747dc900b4e5be77f6caa423d65d4e`，生产与有限测试提交 `c0b33e2ddb27297c886b6e959fdd2f6fdf894a88`。原 E2E 测试与缺陷裁决由主持人独立负责，本作者仅交生产候选及自有有限回归；不能自行记录 PASS/REVIEWED。

## 问题与最小修复

PRD F14 与 Frontend TRD 6.14 要求 AI 离线禁用、提示联网要求且本地编辑/原有结果仍可使用。原 T29 中底层分析守卫已能阻止 API 与任务写入，但 JD 详情的开始/重新分析和失败重试按钮缺少禁用状态。

唯一生产改动是 `apps/web/app/app/jds/[id]/_components/JdDetailClient.tsx`：订阅现有真实网络 singleton 的 `useNetworkStatus`，在 offline/unreachable 时禁用三个入口并解释联网要求；在共用 `startAnalysis` 事件回调内用 `getNetworkStatus` 再次判断最新状态，且判断发生于激活 AI 配置、取消对象创建和分析运行前。联网只恢复按钮，必须用户显式点击才重试。

离线入口守卫不清空 `analysis`、JD、原文、编辑器或旧结果，不构建任务、不排队；本地字段编辑与已有差异审核/采纳路径继续使用原实现。没有新协议、业务状态或全局网络机制。

完整作者边界仅该组件、新 `apps/web/app/__tests__/qa1-b02-jd-detail-offline.test.tsx`、本报告。原 `full-qa-offline-restore.spec.ts`、旧测试与 graph helper、API/shared/contracts、路由/配置/lock、主持记录与其他树均无作者改动。

## 有限红绿诊断

新测试使用冻结 `jd-complete.json`，实际网络 singleton 与原 `runJdAnalysis`，仅注入合成客户端与最小本地存储适配器；事件竞态用受控滞后视图模拟客户端快照仍 online、真实 monitor 已 offline。

`pnpm --filter @jdlens/web exec vitest run app/__tests__/qa1-b02-jd-detail-offline.test.tsx`：基线 4 红（exit1），修正后 4/4 绿（exit0）。四项覆盖：

1. offline/raw：开始分析禁用、零请求/任务；本地公司编辑成功，原文和技能保留；联网无自动请求，显式点击能进入真实分析执行。
2. unreachable/analyzed：重新分析禁用、零请求/任务；同样验证本地编辑、已有字段保留与显式恢复。
3. 在线真实分析执行产生可重试合成失败后，offline 禁用重试，失败内容与任务写次数不变；联网只恢复入口，显式重试才第二次发起。
4. 视图仍 online 的点击竞态：live monitor offline 时零配置激活、零请求/任务，JD 完整深相等。

## 门禁与实际浏览器

`$env:TURBO_FORCE='true'; pnpm run check` 全五阶段真实 exit0，源码与 `c0b33e2` 内容相同；分别成功任务 lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8，所有阶段 0 cached。全仓测试 Web 531、API 112、extension 77、domain 196、local-data 156、mock-server 58、ui 43、contract-client 28 全通过，API 契约 67/67。Chrome/Edge extension 构建与权限审计、Next production webpack 与 API tsc 构建均通过。Windows Turbo standalone picocolors 链接名过长 IO warning 没有使命令失败，未改 Next 配置处理既有提示。

只读契约 `pnpm --filter @jdlens/contracts run validate`（107 schemas/118 fixtures）、`run check:breaking` 与 `pnpm --filter @jdlens/contract-client run check:drift`（108 sources）均 exit0。实施前记录 337 个冻结文件逐项 SHA-256，完整门禁与构建后复核 byte-identical。

根 production build 退出后，串行 `pnpm --filter @jdlens/web run build:e2e` exit0，19 个静态页/全部路由构建通过，没有并发 Next 构建。

授权原三文件 `playwright --list` exit0：offline restore 2、data offline 3、m2-jd 实际 7，共 12（原口头估计为 10）。保持原测试完整断言、默认 timeout/retry0。使用 `CI=true`、`NO_PROXY=127.0.0.1,localhost`，清 HTTP_PROXY/HTTPS_PROXY/ALL_PROXY，以 `pnpm --filter @jdlens/web exec playwright test full-qa-offline-restore.spec.ts m2-jd.spec.ts full-qa-data-offline.spec.ts` 运行于 `c0b33e2`：**真实 exit0，12/12 passed（37.3s）**，无 skip/xfail，未重试或调大超时。

原 T29 real SW 的 disabled 红断言现为绿，离线搜索/筛选/四视图/本地事件、AI/URL 零尝试、刷新及联网 13 store 全深相等断言均完成。原 T27 missing-dependency zero-write、late native-event quota 完整替换回滚及末尾附件强断言通过。数据离线三项与现有 JD 七项均绿，包括真实 mock 流式分析/差异审核/用户采纳、重新分析保留 user 字段，以及 confirmedFields 标量回归。

Playwright 自行停止服务器后 `Get-NetTCPConnection -State Listen` 核对 3100/4010：**Listen count 0**，时段已释放，无遗留服务器。最终 frozen/旧 tests/helper/lock/API/shared 差异为零；仅三个授权文件交付。日志仅保存本机 TEMP，不提交缓存或产物。

本作者没有使用真实 Key/付费 Provider，不合并、推送、部署或发布。后续由主持人独立复审候选及主线直接回归。
