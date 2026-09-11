# M5 前端交付报告（F08 浏览器扩展 + F14 离线降级 + 真实 API 切换 + 发布材料）

- 结论：**候选（待主持人本地独立复审）**，本报告不构成 PASS 结论；最终裁决归项目主持人。
- 日期：2026-09-11
- contractVersion：`2.0.0`（frozen，零漂移）
- 分支：`codex/frontend-m5`
- 起始提交：`0bf67f9`（M4 复审后基线）；R1 返修前候选：`428008d`；代码交付 HEAD：`ad1ffbb`（R3 返修；其后仅报告 docs 更新，提交后 HEAD 即本报告提交）
- **R1 返修**：首审（`M5-Frontend-Integration-Review.md`，CHANGES_REQUIRED）登记的 M5-FE-A01～A05 已全部关闭，证据见 `M5-Frontend-Hardening-Report.md` §5 与本报告 §4 门禁表（返修后复跑计数已更新）
- **R2 返修**：R2 复审（`M5-Frontend-Integration-Review-R2.md`）登记的唯一阻塞 M5-FE-A02-E1 已关闭，证据见 `M5-Frontend-Hardening-Report.md` §6 与本报告 §4 门禁表 R2 口径
- **R3 返修**：R3 复审（`M5-Frontend-Integration-Review-R3.md`）登记的 A02-E1 结果分类白名单分支已关闭，证据见 `M5-Frontend-Hardening-Report.md` §7 与本报告 §4 门禁表 R3 口径
- 阶段范围：F08 浏览器扩展（四站适配器 + 通用兜底 + 交接协议 + popup/options）、F14 离线降级、真实 API 切换路径、§8.3 前端 hardening 收口（详见 `M5-Frontend-Hardening-Report.md`）、发布与开源材料。
- **FEATURE-COMPLETE ≠ RELEASE-READY**：Docker 冒烟、外部真实 Provider、Safari/Edge 实机、NVDA/VoiceOver、真实打印机走查未在本宿主执行，如实列为发布前门槛（§8），未伪造。

## 1. 最终结论

- F08：WXT Manifest V3 扩展（`apps/extension`）落地四站适配器（BOSS 直聘/猎聘/拉勾/LinkedIn，多策略 selector + 合成 DOM fixture 测试）与通用兜底（划词 → reader-mode → 手工）；ADR §4 交接协议（challenge 绑定、单次消费 nonce、10 分钟 TTL、tombstone、origin 三重校验）在 background SW / CSW / Web 接收页三端实现，第二次确认页 fail-closed，确认前不落任何数据。
- F14：`navigator.onLine` 仅作提示，三态网络状态机（online/offline/unreachable）由真实传输结果驱动；SW 运行时缓存支撑离线冷/热启动；AI/抓取/服务端解析入口离线前置 fail-closed，不排队、不自动重放、不假装成功。
- 真实 API 切换：API base 生效顺序 = 设置页本机覆盖（校验：仅 https 或回环 http，HTTPS 页面拒绝 http）> 构建期 `NEXT_PUBLIC_JDLENS_API_BASE` > 同源反代；生产默认不再是 4010 mock。`X-Mock-Scenario` 仅 dev/E2E 构建注入；跨栈 smoke（真实 `apps/api` + 本地确定性测试上游）10 项检查全过，并负向证明真实 API 全程未收到该 header。
- §8.3 前端 hardening backlog 逐项收口（FIXED / ACCEPTED_RISK / DECISION_REQUEST 表见 hardening 报告）。
- 发布材料：LICENSE(MIT)/CONTRIBUTING/CODE_OF_CONDUCT/SECURITY/CHANGELOG/README、部署/扩展/离线矩阵/浏览器矩阵文档、隐私页第三方接收方列。

## 2. 提交清单

分支 `codex/frontend-m5`，`0bf67f9..HEAD`，共 25 个原子提交（Conventional Commits），未 push。M5 首轮交付 16 个（下表 §A），R1 定向返修 4 个（§B），R2 定向返修 1 个（§C），R3 定向返修 1 个（§D；另有各轮报告 docs 提交）：

**§A 首轮交付（`0bf67f9..428008d`）**

| SHA | 提交 |
|---|---|
| `bb9ef61` | feat(extension): scaffold WXT Manifest V3 workspace for F08 |
| `860f6c4` | feat(web): add network status monitor core and F08 handoff protocol ADR |
| `eddf3a4` | docs: add release and open-source governance materials (M5 scope E) |
| `f30c595` | fix(web): close hardening hygiene items M3-C1/C2/C6, M4-C6 and backup UX gaps |
| `2871f33` | fix(match): close hardening items M3-FE-B1/B4, M3-C3/C4/C5 |
| `906416f` | feat(web): F14 offline degradation - service worker and network states |
| `cf880bf` | feat(web): F08 handoff receiver page with second confirmation |
| `cae9a6f` | feat(extension): F08 capture, handoff protocol and popup/options UI |
| `710c50e` | feat(local-data): M4 hardening storage primitives with full test coverage |
| `34cc2c4` | fix(web): close M4 hardening items M4-FE-B1, M4-C2/C3/C4/C5 and F14 offline pre-checks |
| `e56ff9b` | test(web): F08 handoff receiver E2E - simulated CSW postMessage lifecycle |
| `a7431a0` | feat(web): real API switch path - validated base override, mock-scenario gate, cross-stack smoke |
| `d84adb9` | fix(web): gate regressions - empty status landmark collision and Chromium download throttle |
| `172d9f7` | test(web): align network-indicator tests with aria-live container (no role=status) |
| `3b6990b` | test(e2e): refresh M4 evidence artifacts from final full Playwright run |
| `428008d` | docs(m5): M5 frontend delivery and hardening reports（docs-only） |

**§B R1 定向返修（`428008d..c6ff6df`，关闭 M5-FE-A01～A05）**

| SHA | 提交 |
|---|---|
| `2f504d6` | fix(m5-rework): A03 backfill rw-transaction re-read and A04 probe reconfigure without monitor swap |
| `393741a` | fix(m5-rework): A01 atomic handoff reservation with idempotent final ack, A02 real TTL purge |
| `4afec1f` | feat(m5-rework): A05 reproducible web Dockerfile with standalone output and static compose tests |
| `c6ff6df` | test(e2e): refresh M4 evidence from post-rework full Playwright run |

**§C R2 定向返修（关闭 M5-FE-A02-E1）**

| SHA | 提交 |
|---|---|
| `bda1628` | fix(m5-rework): A02-E1 expired cancel still reaches BG and only trusted ack confirms clearance |

**§D R3 定向返修（关闭 A02-E1 结果分类白名单分支）**

| SHA | 提交 |
|---|---|
| `ad1ffbb` | fix(m5-rework): A02-E1 whitelist classification for cancel clearance ack with button mutex |

变更范围（`git diff --stat 0bf67f9..d84adb9`）：apps/extension 44 文件 +3037；apps/web 57 文件 +4907/-186；packages 10 文件 +992/-35；docs/README/治理 14 文件 +769/-30；根配置 eslint.config.mjs +2、turbo.json ±1；pnpm-lock.yaml +856（仅新 extension workspace 依赖；`pnpm-workspace.yaml` 既有 `apps/*` glob 覆盖新 workspace，根 package.json 未改）。

## 3. AC 映射

### F08（扩展与交接）

| AC | 证据 |
|---|---|
| F08-AC01 四站适配器可维护测试夹具 | `apps/extension/test/adapters.test.ts`（15 例）+ `test/fixtures/` 四站合成/去标识化 DOM；多策略 selector 逐级回退断言 |
| F08-AC02 未知站点正文选择导入 | generic 兜底链 selected-text → reader-mode → manual（`config-capture.test.ts` 7 例）；Web 端 E2E `m5-handoff.spec.ts` 全通道验证 |
| F08-AC03 无用户确认不发送正文 | CapturePayload `userConfirmed: true` 契约常量 + popup 预览/编辑/确认流；未确认不创建 handoff 记录（`handoff-service.test.ts`） |
| F08-AC04 最小权限 | `scripts/audit-build.mjs` 断言：permissions 恰为 `activeTab`/`scripting`/`storage`，无静态 content_scripts（动态注册，confirm 时才 `permissions.request` 站点权限），CSP 无 unsafe-eval；chrome+edge 双构建审计通过 |
| F08-AC05 失败/取消/过期不建 JD | E2E `m5-handoff.spec.ts`：取消/重放(consumed)/过期 deliver/非法 handoffId 四条用例均断言 IndexedDB 零写入；CSW/页面双侧单测阴性矩阵 |
| F08-AC06 自托管 HTTPS 地址配置 | options 页 webOrigin 校验（仅 https 或回环）+ no-cors 可达性检查 + 权限请求；`config-capture.test.ts` |

交接协议阴性测试矩阵：nonce 猜测（错误 nonce 一律拒绝且记录保留）、错误 origin、错误 sender（非本窗口来源）、重放（consumed 墓碑）、过期（resolve/finalize 双侧拒绝 + sweep 墓碑）、取消（cancelled 墓碑）、权限拒绝、超限正文与未知字段（信封键集合精确匹配 + 冻结 CapturePayload 校验 fail-closed）——覆盖于 `envelopes.test.ts`（13）、`handoff-service.test.ts`（11）、`csw-handler.test.ts`（9）、Web 侧 `handoff-client.test.ts`（20）与 E2E（5）。

### F14（离线降级）

| AC | 证据 |
|---|---|
| F14-AC01 键盘完成核心流程 | `visual-a11y.spec.ts` 键盘/焦点用例；M4-C5 看板移动到菜单方向键/Esc/Home/End/回焦 |
| F14-AC02 自动化 a11y + 读屏走查 | axe 核心页扫描全量通过（visual-a11y.spec.ts，含三视口）；**读屏人工走查未执行，列 UAT** |
| F14-AC03 断网本地编辑不丢、联网状态明确可恢复 | `m5-offline.spec.ts`：预热 → setOffline → reload 后 shell/侧栏指示/已 seed 数据可用 → 恢复在线探测后指示消失、抓取按钮恢复；network-status 三态机单测 + `reportingFetch` 传输结果驱动（runtime-api-base.test.ts 11 例）；AI/JD 分析/面试生成入口离线前置 fail-closed |
| F14-AC04 中英文混排导出无乱码/断词/缺字段 | `m3-export.spec.ts` + `pdf-export.test.ts` 全量通过；真实浏览器 PDF 生成/下载链路在 m3-perf 首迭代断言 |
| F14-AC05 图表等价文字摘要 | 统计视图 aria 摘要 + sr-only 数据表（M4 既有，本阶段无退化，全量 E2E 回归通过） |

### 真实 API 切换（M5-C）

| 要求 | 证据 |
|---|---|
| 生产不默认 4010、不向真实 API 发 X-Mock-Scenario | `runtime.ts` 生效顺序覆盖 > env > 同源；注入门 = dev 或 `NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED=1`（仅 `build:e2e`）；smoke 在 NODE_ENV=production + 投毒 localStorage 下断言 extraHeaders 为空，且 API 侧 onRequest hook 全程未见该 header |
| 受验证的 base 配置 + HTTPS 不静默降级 | `validateApiBaseOverride`（https 或回环 http；https 页面拒 http；路径前缀保留）11 例单测；设置页「API 服务」区保存/清除/健康检查；docs/deployment.md §4.1/4.2/5.2 |
| 仅经生成 contract-client/冻结错误码/SSE adapter | smoke 客户端即 `createContractClient`（生成代码），401/429 均映射为冻结 ContractError code |
| 跨栈 smoke（真实 apps/api + 测试上游） | `apps/web/scripts/real-api-smoke.mts` PASS：health live/ready、API-03 文件解析、API-05 URL 抓取、API-01 JSON AI、API-06 SSE AI、SSE 取消（abort→reject）、401 AI_KEY_MISSING、429 RATE_LIMITED（rateLimitMax=1）、CORS 白名单外 403/内 204、BYO Key 原样到达上游（6 次调用）、无 X-Mock-Scenario。**该 smoke 验证「真实 JDLens API + 本地确定性测试上游」，不是外部真实 Provider** |
| Mock 与真实 API 两套配置互不污染 | mock 路径仅存在于 `build:e2e` 产物与 E2E 进程（4010）；真实 smoke 独立端口、独立 buildApp 实例、生产构建开关关闭；发布构建 `pnpm run build` 不含任何 mock 开关 |
| 外部真实 Provider | **未执行（RELEASE-READY pending）**：需用户主动提供一次性 Key；未提供，不阻塞候选，不声称已验证 |

## 4. 门禁执行记录（§5 门禁 1-12，全部串行）

| # | 命令 | 结果 |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | 通过（2.7s，锁文件无变化） |
| 2 | `pnpm --filter @jdlens/contracts run check` | 通过（generate/lint/validate/breaking-change 全绿，frozen 2.0.0 零漂移） |
| 3 | extension lint / typecheck / test / build | 通过：lint 0 问题、tsc 0 错误、**72/72**（R2 后；R1 后 71/71、首轮 55/55）；chrome+edge 双构建 + `audit-build.mjs` 权限/CSP/产物断言全过 |
| 4 | 共享包 lint/typecheck/test/build | 全绿：contract-client 28、domain 196、local-data 154（R1 后；首轮 152）、mock-server 58、ui 43；build 后生成物零漂移 |
| 5-7 | web lint / typecheck / test | 全绿：**405/405（37 文件）**（R3 后；R2 后 402/36、R1 后 398/35、首轮 378/33） |
| 8 | `pnpm --filter @jdlens/web run build` | 通过（生产构建，不含 mock 开关） |
| 9 | 全量 Playwright（清除全部大小写代理变量） | **101/101 通过（3.0m）**（R1 返修后；首轮为 100/100、2.7m）：94 项 M1-M4 基线 + m5-handoff 6 项（含 accept 拒绝→JD 回滚新用例）+ m5-offline 1 项；含 axe/键盘/reduced-motion/视觉回归、API-03 真实 PDF 链路、m3-perf 硬断言（DOM P95=2.9ms ≤100；warm PDF P95=68.0ms ≤250，12 迭代） |
| 9b | 跨栈真实 API smoke | PASS（见 §3 M5-C 表；10 项检查） |
| 10 | `TURBO_FORCE=true pnpm run check` | **通过**（exit 0，全部任务 `0 cached`；末段 build 8/8）。首轮曾因 `network-indicator.test.tsx` 仍按旧 `role="status"` 查询失败 2 例，测试对齐修复（`172d9f7`）后复跑全绿；**R1 返修后已复跑，同样通过、0 cached** |
| 11 | `git diff --check` | 无输出（通过） |
| 12 | `git status --short` | 最终无输出（见提交后复核） |

**失败/重跑说明（诚实记录）**：全量 Playwright 首跑 98/100，2 个失败——(a) F14 NetworkIndicator 常驻空 `role="status"` 与 `m3-export` 真实 status 消息严格模式冲突；(b) `m3-perf` 12 迭代触发 Chromium 连续自动下载抑制（第 11 次 download 不派发，应用生成已完成）。修复见 `d84adb9` 与 hardening 报告 §2；修复后全量复跑 100/100。

**R1 返修复跑说明**：A01～A05 返修完成后，上表全部门禁在返修后代码（HEAD `c6ff6df`）上串行复跑一轮，计数按返修后口径更新；A05 另新增 Docker 静态测试 9/9（`app/__tests__/docker-static.test.ts`），Docker 运行时冒烟仍未执行（宿主无 Docker CLI，RELEASE-READY pending，见 hardening 报告 §5）。

**R2 返修复跑说明**：A02-E1 返修（HEAD `bda1628`）后复跑：web lint/tsc/402/402（36 文件）与生产 build、extension lint/tsc/72/72 与 chrome/edge 构建审计、`build:e2e` 后定向 Playwright `m5-handoff.spec.ts` 6/6、`git diff --check` 无输出；改动仅 5 个前端文件，禁区零改动。上表 #3/#5-7 计数已按 R2 口径更新，其余行维持 R1 复跑结论。

**R3 返修复跑说明**：A02-E1 白名单收尾（HEAD `ad1ffbb`）后复跑：web lint/tsc/**405/405（37 文件）**与生产 build、extension lint/tsc/72/72 与构建审计（扩展代码零改动，纯回归）、`build:e2e` 后定向 Playwright `m5-handoff.spec.ts` 6/6、`git diff --check` 无输出；改动仅 `HandoffClient.tsx` + 2 个 web 测试文件 + ADR/报告 docs，禁区零改动。上表 #5-7 计数已按 R3 口径更新。

**依赖/许可证/构建产物检查**：`pnpm audit --prod` 不可执行——配置的 npmmirror registry 无 audit 端点（`ERR_PNPM_AUDIT_ENDPOINT_NOT_EXISTS`）。替代证据：锁文件 frozen 安装零漂移、新增依赖仅来自 extension workspace（WXT 0.21.4 及其传递依赖）、扩展构建产物经 `audit-build.mjs` 静态断言（权限恰三项 + optional_host_permissions 白名单三项、无静态 content_scripts、CSP 无 unsafe-eval、standalone 校验器无运行时 require）。不声称零漏洞。

## 5. 安全与隐私证据

- **最小权限**：扩展 permissions = activeTab/scripting/storage；站点访问经 optional_host_permissions（三站白名单）confirm 时按需申请；无 `<all_urls>`、无静态 content_scripts。
- **交接协议**：challenge（32hex，每次 ready 轮换）绑定单次广播；nonce 单次消费 + tombstone；TTL 10 分钟 + 1min alarm sweep；PAGE 侧 origin/source/challenge/handoffId/nonce/expiresAt/冻结 CapturePayload 七重校验 fail-closed；重放/过期/取消/越 origin 均有阴性测试。
- **Key 零泄露**：BYO Key 仅请求时经 SecretsGateway → Authorization；smoke 证明 Key 原样到达测试上游且不进入 audit/metrics（api M5-A01 既有断言）；前端状态/DOM/备份/错误详情零 Key（F12 既有测试）。
- **数据边界**：业务数据全在浏览器 IndexedDB；扩展不作第二业务库（交接记录 TTL + tombstone，popup 列表随清理消失）；正文/nonce/Key 不进 telemetry/console/截图文件名/测试报告。

## 6. 变更边界证明

- `git status --short packages/contracts apps/api docs/prd-v2/INTEGRATION-STATE.md docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md`：无输出（零改动）。
- `packages/contracts` check 全绿、breaking-change 对照 frozen baseline 通过。
- 旧仓库 `C:\Users\KAIR\Desktop\JDLENS` 未读取/引用作实现依据。
- 根 manifest/锁文件：根 package.json、pnpm-workspace.yaml 未改；pnpm-lock.yaml 差异仅来自新 extension workspace 依赖（856 行，pnpm 生成，非手拼）。

## 7. 已知限制与偏差

- 扩展 standalone 校验器 date-time 格式不含闰年秒比较（ajv-formats 可移植性偏差的已知子集，仅影响扩展本地信封校验）；详见 hardening 报告 §3。
- 视觉 en/mixed 证据按披露口径处理（冻结 fixture 无英文整页语料）；详见 hardening 报告 §1.2。
- 扩展 `.output` 产物经静态审计但未在真实浏览器加载（实机加载列 UAT）。

## 8. 已执行 / 未执行矩阵

| 项 | 状态 |
|---|---|
| Chromium 全量 E2E（含 axe/键盘/reduced-motion/视觉） | **已执行 100/100** |
| 扩展 Chrome/Edge 打包 + 静态审计 | **已执行**（实机加载未执行，列 UAT） |
| 跨栈真实 API smoke（真实 apps/api + 测试上游） | **已执行 PASS** |
| 真实浏览器 PDF 生成/下载（Chromium） | **已执行**（m3-export/m3-perf，含真实 download 断言） |
| Docker Compose 冒烟 | **未执行**（本宿主未验证 Docker，列发布前门槛） |
| Safari / Firefox 实机 | **未执行**（自动化仅 Chromium） |
| Edge 实机安装扩展 | **未执行**（打包检查通过，人工安装待 UAT） |
| NVDA / VoiceOver 读屏走查 | **未执行**（列 UAT） |
| 真实打印机走查 | **未执行**（列 UAT） |
| 外部真实 Provider smoke | **未执行（RELEASE-READY pending，需一次性 Key）** |
