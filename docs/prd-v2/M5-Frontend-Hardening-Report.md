# M5 前端 Hardening 报告（§8.3 Backlog 收口）

- 结论：**候选（待主持人本地独立复审）**，本报告不构成 PASS 结论；最终裁决归项目主持人。
- 日期：2026-09-11
- contractVersion：`2.0.0`（frozen，零漂移，`packages/contracts` 零改动）
- 分支：`codex/frontend-m5`
- 配套报告：`M5-Frontend-Delivery-Report.md`（范围、AC 映射、门禁证据）

## 1. §8.3 逐项处置表

处置口径：`FIXED + 证据` / `ACCEPTED_RISK + 理由` / `DECISION_REQUEST + 最小问题`。无静默遗漏。

### 1.1 M4 遗留

| 事项 | 处置 | 证据 |
|---|---|---|
| M4-FE-B1：JD/Resume 删除对话框接通「保留投递 + 快照兜底」入口 | **FIXED** | local-data `deleteEntityGraph` 新增 `snapshot` 模式：解绑 `applications←jds` / `applications←resumeVariants` 边前把被删资产关键快照写入 `Application.linkedAssetSnapshots`（按 assetId 去重，cap 2 保留最新，`packages/local-data/src/gateways/business.ts`）；JD 库与简历库删除对话框均提供第三选项（解除关联并保留快照）。单测 `graph-delete.test.ts` snapshot 套件 6 条（含快照内容、去重、cap 淘汰最旧、冲突回滚），组件测试 `jd-delete`/`resumes-library` 全量通过；提交 `710c50e`、`34cc2c4` |
| M4-C2：failed 面试任务刷新后仍能进入 partial 草稿打捞 | **FIXED** | `ResumableTaskBanner` 过滤集加入 `failed`，failed 任务的 partial 候选可恢复入库；组件测试覆盖；提交 `34cc2c4` |
| M4-C3：API-09 候选批量入库具备原子/幂等语义 | **FIXED** | local-data 新增 `createEntitiesAndCommitTask`（多实体 + 任务行单事务 CAS，任一实体校验失败整体回滚零写入）；interview 题库提交从逐条 create 迁移到该原子通道，「部分失败」语义被原子回滚取代（不再产生半批候选行）。local-data 套件 7 条（含幂等重放、CAS 冲突、回滚），interview-run 测试同步改写；提交 `710c50e`、`34cc2c4` |
| M4-C4：API-11/12 outputLanguage 不再硬编码 `zh-CN` | **FIXED** | `interview-mock.ts` 的 nextTurn/report 请求改用调用方 `outputLanguage ?? jdOutputLanguage(jd.rawText)`（与 JD 分析同一语言推断）；提交 `34cc2c4` |
| M4-C5：看板「移动到」菜单支持 Escape/方向键 | **FIXED** | 新 `CardMoveMenu` 组件：方向键循环、Home/End、Esc 关闭并回焦触发按钮、外点关闭、打开自动聚焦首项；提交 `34cc2c4` |
| M4-C6：稳定 `data-backup` 与 local-data 并发加载测试 | **FIXED** | data-backup 测试改为确定性 worker 握手，去除 callIndex 时序依赖（`f30c595`）；local-data 全量 152/152 在本分支多次串行执行均绿（含 build/E2E 重写生成物后的复跑） |

### 1.2 M3 遗留

| 事项 | 处置 | 证据 |
|---|---|---|
| M3-FE-B1：`skippedIds` 必须向用户如实展示 | **FIXED** | domain `buildVariantContent` 返回逐条跳过原因；提交 toast 列出被阻止的提案与原因，不再是无条件成功提示；提交 `2871f33` |
| M3-FE-B3：en/mixed 视觉证据必须使用真实对应语料 | **FIXED（披露口径）** | 冻结 fixture 无英文整页语料，无法在不改契约的前提下产出真实英文正文；已将视觉 MANIFEST 的 en/mixed 条目改为如实披露语料构成与限制（不再把中文正文称作英文证据），并补充逐文件 sha256；提交 `f30c595` |
| M3-FE-B4：100/250ms 预算形成可信硬断言与足够样本量 | **FIXED** | `m3-perf.spec.ts` 硬断言：DOM 预览 P95 ≤100ms（20 样本）、warm PDF P95 ≤250ms（12 迭代去首次，warm 样本 11）。本机实测 DOM P95=2.9ms、warm PDF P95=68.0ms。迭代过程中发现 Chromium 对同页约 10 次连续自动下载后静默抑制 download 事件（非应用缺陷），spec 改为首次迭代断言真实 download、后续以对话框关闭为生成完成信号（语义等价，见 `d84adb9` 提交说明与 spec 注释） |
| M3-C1：`filename.ts` 字面 NUL 改为 `\x00` 语义 | **FIXED** | `f30c595`；pdf-export 单测同步 |
| M3-C2：PDF writer 子集标签惯例 | **FIXED** | subset tag `JDLens+` → `JDLENS+`（六位大写惯例）；`f30c595` |
| M3-C3：过期 match task 清理 | **FIXED** | match 首页标记并清理过期任务行；`2871f33` |
| M3-C4：`runMatchRewrite` 库层守卫 | **FIXED** | 无报告时拒绝 failed/cancelled 重试，与报告分支同契约；`2871f33` |
| M3-C5：CAS toast 与 payload 校验 | **FIXED** | CAS 冲突 toast 引导刷新而非泄露原始消息；MatchTask payload 经冻结 schema 校验，损坏如实展示；`2871f33` |
| M3-C6：MANIFEST 逐文件条目 | **FIXED** | 视觉 MANIFEST.json 增加逐文件 sha256 条目；`f30c595` |

### 1.3 Frontend M2/M1 遗留

| 事项 | 处置 | 证据 |
|---|---|---|
| 旧数据 `sourceUrlHash` 回填 | **FIXED** | `backfillJdSourceUrlHash`：jds 读路径对遗留行惰性计算 FNV-1a 并持久化（不动 revision、不触发校验/广播）；种子遗留行直写测试 4 条；`710c50e` |
| Worker 错误呈现 | **FIXED** | BackupPanel 如实区分 worker Operational/Task 错误类别，非法包不再显示「0 冲突可恢复」而是显式告警；`f30c595` |
| 非攻击性 ZIP 额外条目 | **FIXED** | 备份 ZIP 封闭集检查放行良性 OS 条目（`__MACOSX`、`.DS_Store`、`Thumbs.db`）并如实披露；其余未知条目仍 fail closed；local-data backup 测试 +37 行；`f30c595` |
| 相关视觉/a11y/真实 PDF 兼容项 | **FIXED（自动化可验证范围）/ ACCEPTED_RISK（人工设备部分）** | 自动化：axe 核心页扫描、键盘等价、reduced-motion、真实浏览器 PDF 生成/下载链路均在全量 Playwright 中通过（100/100，见交付报告 §门禁）。真实打印机走查、NVDA/VoiceOver 读屏、Safari/Edge 实机不可在本宿主自动验证，列入发布前人工 UAT 矩阵（交付报告 §未执行矩阵），未伪造 |

### 1.4 主持人限定事项（遵口径，未越界）

| 事项 | 处置 |
|---|---|
| ApplicationStatus 维持 8 枚举 + `archivedAt`（「10+6」系旧提示词笔误） | 遵口径：未发 CCR，前端状态机与文案保持冻结契约 8 枚举 |
| API-11 作弊/代答警告继续使用冻结 `warnings[]` | 遵口径：未新增专用字段 |
| API-06 的 location/employmentType/seniority/department/salaryRange 分析产出缺口 | **DECISION_REQUEST（候选，与 DR-M3-01 合并去重）**：JD 实体 Schema 已有五字段，但 API-06 分析产出不填充；建议最小 CCR 让 API-06 prompt/产出 schema 覆盖五字段（契约主体不变、仅分析产出映射补齐）。本分支未复制 DTO、未改 `packages/contracts`、未扩写 API；前端仅在人工补录/编辑路径保留五字段能力 |
| API-12 非流式 fixture/客户端消费缺口 | **DECISION_REQUEST（候选）**：冻结契约只允许流式消费路径，fixture 缺口涉及契约面，按口径提交最小 DR 后停止该项；客户端维持流式实现 |
| Backend M3/M4 语义误杀/纵深验证 | 遵口径：仅登记处置意见——建议由后端 owner 或发布风险裁决处理；本分支 `apps/api/**` 零改动（`git diff` 证明见交付报告） |

## 2. 门禁期回归处置记录

门禁全量 Playwright 首跑暴露 2 个回归，均已修复并复跑全绿（详情见交付报告 §门禁）：

1. **空 `role="status"` 地标冲突**（`m3-export` 阻断禁用导出用例）：F14 侧栏 NetworkIndicator 常驻空 `role="status"` 容器与页面真实 status 消息产生 `getByRole("status")` 严格模式冲突。修复：常驻容器保留 `aria-live="polite`（播报行为等价）但去掉 landmark role（`d84adb9`）。
2. **Chromium 连续自动下载抑制**（`m3-perf` PDF 12 迭代）：第 11 次迭代 download 事件不派发，而应用侧生成与 Blob 触发均已完成（trace 证实对话框按成功路径关闭）。判定为浏览器节流而非应用缺陷；spec 改为首次迭代断言真实 download、后续迭代以对话框关闭为完成信号，注释记录机制（`d84adb9`）。

## 3. 偏差登记（实现层，非契约变更）

- **ajv date-time 格式校验**：扩展构建的 standalone 校验器（`apps/extension/scripts/build-validators.mjs`）手动注册 uuid/date-time/uri 三个格式正则（不依赖 ajv-formats 运行时可移植性），其中 date-time 不含闰年秒（`:60`）比较——与 ajv-formats 完整实现存在已知小偏差；仅影响扩展本地信封校验，不影响冻结契约校验路径（Web/API 侧仍用完整 ajv-formats）。
- **视觉 en/mixed 证据**：见 §1.2 M3-FE-B3——冻结 fixture 限制下改为如实披露，不伪造语料。

## 4. 发布前门槛（未执行项，不阻塞候选交付）

| 项 | 状态 | 说明 |
|---|---|---|
| 外部真实 Provider smoke | **RELEASE-READY pending** | 需要用户主动提供一次性测试 Key；未提供，未执行，不声称已验证 |
| Docker Compose 冒烟 | 未执行（构建工件已交付） | 本宿主未验证 Docker；`apps/web/Dockerfile` + Compose build producer 已交付并经静态测试与本机 standalone 启动实测（§5 A05），`docker compose up --build` 容器冒烟留发布前门槛 |
| Safari / Firefox / Edge 实机 | 未执行 | 自动化仅 Chromium；扩展 Edge 为打包审计通过，实机安装待 UAT |
| NVDA / VoiceOver 读屏走查 | 未执行 | 自动化 axe 通过；人工读屏列 UAT |
| 真实打印机 PDF 走查 | 未执行 | 浏览器端真实 PDF 生成/文本可选已自动验证 |

## 5. R1 返修收口（M5-FE-A01～A05，2026-09-11）

依据主仓 `M5-Frontend-Integration-Review.md`（CHANGES_REQUIRED）做一次性定向返修，五项 A 类阻塞全部关闭。提交：`2f504d6`（A03+A04）、`393741a`（A01+A02）、`4afec1f`（A05）、`c6ff6df`（E2E 证据刷新）。

| 复审项 | 处置 | 证据 |
|---|---|---|
| M5-FE-A01：交接非真正单次消费、无原子预留与终局确认 | **FIXED** | BG `HandoffService` 全部生命周期操作（create/resolve/finalize/discard/reopen/sweep）经同一 promise 链串行互斥；首次合法 resolve 在同一串行段内原子写入 `jdlens.reservations`（owner = 发送者 tabId + pageOrigin，record 本体不动、仍严格匹配冻结 ExtensionHandoff Schema），其他 owner 的 resolve/重放一律 `reserved` 拒绝，同一 owner 幂等 deliver；墓碑优先于可疑 payload（同存时先物理清除 record）。终局 ack：CSW 把 BG 终局结果以 `handoff-final-ack` 回传页面；PAGE 保存/取消前重查 TTL 并等待匹配 handoffId+nonce+outcome 的 ack，ack 丢失自动重发（×3）且 BG 凭墓碑 nonce 幂等重确认；确定性拒绝时回滚刚创建的 JD（终局拒绝不得产生 JD），ack 超时不宣称「已清除」并提供安全重试。定向测试：扩展 `handoff-service.test.ts` 新增 9 例（双页面同时 resolve、同 owner 重载幂等、受控延迟 StorageArea 下 finalize×resolve / finalize(A)×create(B) / discard×sweep 交错、墓碑+陈旧 payload fail closed、终局幂等重试、deliver 后过期拒绝+物理清除、预留不留孤儿）；Web `handoff-client.test.ts` 新增 8 例（ack 成功/拒绝/丢失重发/耗尽 ack-timeout/不匹配忽略/TTL 重查/dispose 收敛）；E2E 新增 accept 拒绝→JD 回滚用例（`m5-handoff.spec.ts` 6/6） |
| M5-FE-A02：TTL 清理不可靠、过期正文残留 | **FIXED** | 新 `sweep-maintenance.ts`：SW 启动、onInstalled、onStartup 三处幂等 `ensureSweepAlarm`（缺失才重建，多次初始化不产生第二个 alarm）并立即 `sweepExpired()`；resolve/reopen/finalize 发现过期记录时在同一串行段内物理删除 payload + 预留并写 expired 墓碑后再返回；sweep 顺带清理孤儿预留。测试 `sweep-maintenance.test.ts` 5 例（缺失重建/存在不重建/多次初始化单 alarm/启动即 sweep/三处幂等）+ service 层过期物理清除断言（storage 中正文为零） |
| M5-FE-A03：`sourceUrlHash` 回填静默覆盖并发编辑 | **FIXED** | `backfillJdSourceUrlHash` 改为单一 Dexie `rw` 事务内按 id 重读最新行、按最新 `sourceUrl` 重算 hash、仅 `update` 镜像字段——不再用陈旧整行 `put`，业务字段/revision/updatedAt/搜索索引/广播语义不被回填触碰。受控并发测试 2 例（`jd-hash-backfill.test.ts` 新增 `backfillBarrier` 测试钩子）：旧快照挂起 → 另一 gateway CAS 更新成功 → 放行回填，最终保留新标题/正文/revision/updatedAt 且 hash 正确；sourceUrl 被并发改写时 hash 按最新值计算。既有正向能力（遗留行回填、重复 URL 查重）4 例保持通过 |
| M5-FE-A04：配置 probe 替换 monitor、切断订阅 | **FIXED** | `configureNetworkProbe` 不再替换 monitor 单例：probe 配置保存在模块级引用，monitor 创建时以 `getProbe` 间接读取，既有订阅者永不失联；未配置时保持原「信任浏览器提示」同步行为。组件级测试 `network-config-order.test.tsx` 3 例：真实 React 顺序（先渲染/订阅 NetworkIndicator 与测试订阅者、后 configureNetworkProbe）下，fetch reject/success 与 browser offline/online 均同步驱动文案/按钮/快照变化并可恢复 |
| M5-FE-A05：缺 Web Docker 构建产物 | **FIXED（静态已验证，运行时未执行）** | 新增 `apps/web/Dockerfile` 多阶段构建（冻结锁安装 → 生产 `next build` → standalone runtime，非 root uid 10001，`node apps/web/server.js`，EXPOSE 3000）；`next.config.ts` 启用 `output: "standalone"` + `outputFileTracingRoot` 仓根（已按本工作树安装的 Next 16 文档 output.md/self-hosting/deploying 核对）；`docker-compose.yml` web 服务增加 `build:` producer + 健康检查，`image` 仅作标签/预构建覆盖；proxy 改等 `service_healthy`。本机验证：standalone 构建成功且 `node server.js` 实测启动、`/` 与 `/privacy` 返回 200。静态测试 `docker-static.test.ts` 9 例（build producer/生产命令端口/非 root/无 mock 开关/nginx web:3000 约定/api-proxy 不回归）。本宿主无 Docker CLI，`docker compose up --build` 运行时冒烟仍列 RELEASE-READY 门槛，未声称已执行 |

顺手处理（与 A 项同文件/低风险，单列登记）：**M5-FE-C01** FIXED——`docs/extension.md` 「读取后立即销毁」改为「首次请求即被原子预留……确认保存成功或显式取消后立即清除正文」，与新协议一致（`393741a`）。B01/B02/C02 未触碰，不扩大为本轮阻塞。

**R1 固定回归**：冻结契约 check 零漂移；extension 71/71 + lint/typecheck + chrome/edge 构建与静态权限审计全过；web 398/398、domain 196、local-data 154、contract-client 28、mock-server 58、ui 43；真实 API smoke PASS（10 项）；`build:e2e` 后全量 Playwright **101/101**；`TURBO_FORCE=true pnpm run check` 全绿且全部 0 cached；相对 `428008d` 禁区（contracts/apps/api/主持人文档）与根 manifest/锁文件零改动。

## 6. R2 返修收口（M5-FE-A02-E1）

依据主仓 `M5-Frontend-Integration-Review-R2.md` 与 `M5-Frontend-Rework-Prompt-R2.md` 做最小定向返修，仅关闭 A02-E1，未触碰 A01/A03/A04/A05 与其他事项。提交：`bda1628`（代码+测试）。

| 复审项 | 处置 | 证据 |
|---|---|---|
| M5-FE-A02-E1：过期 cancel 被本地 TTL 拦截、页面凭本地结果宣称「扩展侧内容已清除」 | **FIXED** | Web `handoff-client.ts` `sendFinal` 的本地 TTL 拦截仅保留在 accept（fail closed，过期不产生 JD）；cancel 不再本地拦截——deliver 后过期仍向 BG 发送带原 handoffId/nonce 的幂等 handoff-cancel 并等待终局 ack。BG 侧原有行为已满足要求（`finalizeHandoff` 过期分支：同一串行段内物理删除 payload+reservation、写 expired 墓碑后回 `expired`），本轮仅补确定性回归。页面仅凭匹配 handoffId+nonce+outcome 的 BG 终局 ack 显示「扩展侧的内容已清除」；ack-timeout/disposed 仍显示「状态未知/将自动清除」。ADR `M5-F08-Handoff-Protocol-ADR.md` §4.6（第 7 步）已补记 cancel 例外。定向回归：Web 单测 `handoff-client.test.ts` 拆出 accept 过期不发送用例 + 新增 2 例（过期 cancel 确实发出且 BG expired ack 收敛、无 ack 时重试耗尽 ack-timeout）；新组件测试 `handoff-cancel-expired.test.tsx` 2 例（推进真实时钟越过 expiresAt 后取消：cancel 信封确发出、ack 到达前不声称已清除、BG expired ack 后显示已清除、无 ack 显示状态未知、两种路径 JD 库始终为零）；扩展 `handoff-service.test.ts` 新增 1 例（过期后首个终局为 cancel：物理删除 payload/reservation + expired 墓碑 + 回 expired） |

**R2 门禁**：web lint 0 / tsc 0 / **402/402（36 文件）**；extension lint 0 / tsc 0 / **72/72** + chrome/edge 构建与权限审计 OK；web 生产 build 通过；`build:e2e` 后定向 Playwright `m5-handoff.spec.ts` **6/6**；`git diff --check` 无输出；改动仅限 5 个前端文件（4 改 1 增），禁区（contracts/apps/api/共享包/根 manifest/锁文件/主持人文档）零改动。

## 7. R3 返修收口（M5-FE-A02-E1 结果分类白名单）

依据主仓 `M5-Frontend-Integration-Review-R3.md` 与 `M5-Frontend-Rework-Prompt-R3.md` 关闭 A02-E1 最后一个结果分类分支，未触碰 A01/A03/A04/A05 与扩展存储主体。提交：`ad1ffbb`（代码+测试）。

| 复审项 | 处置 | 证据 |
|---|---|---|
| A02-E1 收尾：`cancelHandoff` 黑名单分类（`busy`/`nonce-mismatch` 也被当作已清除） | **FIXED** | `HandoffClient` 引入「扩展侧已清除」白名单 `isClearedAck`：仅 `ok`，或 BG 语义保证无活动 payload 的终局错误 `expired`/`consumed`/`cancelled`/`not-found`（not-found = BG 确认 record 与墓碑均不存在，finalize 仅在此情形返回）才 `ackConfirmed:true`；`busy`/`no-delivery`/`nonce-mismatch`/`ack-timeout`/`disposed`/未知错误一律状态未知。`retryFinalAck` 的 cancel 分支同一白名单（accept 仍仅 ok）。取消互斥：进入 `cancelHandoff` 即 `cancelling` 锁定取消按钮（ready 与 error 视图两处），session 内部 ack 自动重试不受影响。页面级反例（新 `handoff-cancel-classification.test.tsx` 2 例）：(a) 双击取消+首个请求无 ack——按钮锁定、仅单一终局系列（1 发+2 重试）、全过程无「已清除」字样、JD 为零；(b) 匹配信封但 `error=nonce-mismatch`——不声称已清除、显示状态未知、JD 为零。单测补 busy 语义 1 例（`handoff-client.test.ts`：进行中终局使第二个 sendCancel 立即 busy 且不重发）。R2 行为保持：过期 accept 不发送、过期 cancel 发到 BG、BG expired ack 后确认已清除、无 ack 三次重试后状态未知（`handoff-cancel-expired.test.tsx` 2 例全绿） |

**R3 门禁**：web lint 0 / tsc 0 / **405/405（37 文件）** / 生产 build 通过；extension lint 0 / tsc 0 / **72/72** + chrome/edge 构建审计 OK（扩展代码零改动，仅回归）；`build:e2e` 后定向 Playwright `m5-handoff.spec.ts` **6/6**；`git diff --check` 无输出；改动仅 `HandoffClient.tsx` + 2 个 web 测试文件，ADR §4.6 第 7 步同步白名单语义；禁区零改动。
