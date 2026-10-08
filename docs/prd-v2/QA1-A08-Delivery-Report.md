# QA1-A08 扩展过期正文清理修复候选

- 状态：CANDIDATE，等待主持人独立复审、主线回归与合并裁决；不是 PASS / REVIEWED。
- 工作树：`C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a08`；分支 `codex/qa1-a08-extension-expiry`。
- 基线：`53422ead684a208e10ea03fbe6bbbb700644476d`，分派时 clean。
- 生产修复提交：`140801c`；补充测试提交：`0db52073c218eb4ceb9791ef6072bb2bb5e47460`。
- 作者是独立生产修复作者，不是主持人真实安装/过期正文红测脚本作者；原架构工作树写入权已结束。本线不改原红测，也不自行裁决其修复通过。

## 问题与最小修复

缺少必需 `alarms` 权限时，实际 MV3 中 `chrome.alarms` 不存在；启动维护在 `alarms.get/create` 阶段失败，无法到达 `sweepExpired`。本线先构建旧产物并执行主持人原探针，实际浏览器重启后冻结 schema 合法的过期 handoff 正文仍在 `chrome.storage.local`，5秒断言失败、exit1。这复现隐私损害，不是静态权限推断。

依据主持人在 `FULL-QA-EXTENSION-RUNTIME-EVIDENCE.md` / `INTEGRATION-STATE.md` 的明确批准，仅把 Manifest 与构建审计的必要权限集合改为 `activeTab/scripting/storage/alarms`，同步扩展 README 与 F08 ADR §5解释。`alarms` 只为原 §4.8 短 TTL 物理清理提供能力；没有增加 tabs/history/静态 host/content_scripts，没有后台采集、外部发送或 Key 存储变化。原 background 启动、onInstalled/onStartup、单 alarm 维护与串行生命周期代码不需修改，已有实现获得缺失能力即可执行。

冻结 HTTP、CapturePayload、ExtensionHandoff、共享代码、Web/API、root测试脚本及主线状态文件均零改动；包依赖和锁文件零改动，无需 CCR。

## 实际验证

| 命令 / 检查 | 结果 |
|---|---|
| 修复前 `pnpm --filter @jdlens/extension run build` | exit0：旧三权限产物/audit全绿，不能证明真实过期清理 |
| 修复前 `pnpm --filter @jdlens/api exec tsx ../../apps/web/scripts/full-qa-extension-smoke.mts` | exit1：真实runtime alarmsAvailable=false，合法过期正文重启后残留 |
| 修复前自有 `vitest run test/qa1-a08-permission-audit.test.ts` | 5项3绿2红：旧审计拒绝必要四权限，却允许缺 alarms 的产物；保留成功/拒绝预期，无 skip/expected-fail |
| 修复后 extension `lint` / `typecheck` | 分别exit0；加入补充probe后最终再次执行均exit0 |
| 修复后 `pnpm --filter @jdlens/extension run test` | 7文件77项全部通过，0skip/expected-fail（原72项+新5项） |
| 修复后 `pnpm --filter @jdlens/extension run build` | exit0：真实WXT chrome-mv3/edge-mv3两产物、预编译校验器、权限/CSP/产物audit均通过 |
| 修复后主持人原 `full-qa-extension-smoke.mts`（命令同上，文件不改） | exit0：运行时四权限与产物一致；alarmsAvailable=true、sweep alarm一分钟周期；相同真实profile重启后过期正文最终清空 |
| `pnpm --filter @jdlens/api exec tsx ../../apps/extension/scripts/qa1-a08-runtime-check.mjs` | exit0：真实Chromium，显式清掉已有 alarm 后重启；冷启动重建恰1个一分钟alarm，过期正文及reservation物理清除，expired墓碑无正文，未过期合法record及nonce逐字不变；只读取轮询，不发送list/resolve/sweep消息 |
| `git diff --check`；原红测/API/contracts/lock/state diff | exit0 / 零diff；任务profile删除前核验绝对路径在OS tmpdir且有专用前缀，不触碰用户profile |

补充权限测试实际执行生产 `audit-build.mjs`，用独立临时目录的有限 manifest 变异验证：必要四权限接受；缺 alarms 拒绝；加入 tabs/history 或静态 host 权限拒绝。不依赖真实 `.output` 存在，不修改构建产物。补充runtime probe复用Web已声明Playwright dev dependency，无扩展运行依赖/锁文件变更，无3100/4010服务。

原边界直接回归包含 `handoff-service.test.ts` 23项（可信origin、错误nonce拒绝、过期物理删除、consume/cancel墓碑、并发owner预留、重放拒绝及终局幂等）、`csw-handler.test.ts` 9项（来源/窗口/challenge/未知字段/ack）、`envelopes.test.ts` 13项、`sweep-maintenance.test.ts` 5项及capture/适配器测试。增加清理权限没有放宽这些验证。

## 工具排错与未跑范围

新补充probe最初用相对Playwright `.mjs` 类型入口导致本线typecheck失败，改为普通Node `.mjs` 工具并复用已声明依赖；直接Node运行无法解析工作区TS中的`.js`导入，改用本仓已安装tsx loader后最终绿。两者均是自有探针工具错误，不计产品失败，也不以排除文件或放宽业务断言转绿。

本线只交局部候选：按主持人分派，旧基线含尚未接收的A06已知API事实红，未改API、未声称根 `pnpm run check` 全绿；最终无缓存全仓门禁由主持人在主线依赖修复后独立执行。没有跑Chrome/Edge稳定版人工安装/权限弹窗、四外站真实抓取、Web完整双确认链或真实长时间周期等待；Chromium实装和两种打包不能替代完整T23/NFR03/最终试用门槛。本线不merge/push/deploy。
