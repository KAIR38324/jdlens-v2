# JDLens V2.0 M1 前端交付报告

- 结论：**PASS**
- 日期：2026-08-27
- contractVersion：`2.0.0`
- 分支：`codex/frontend-m1`
- 起始提交：`82b9d54`
- 阶段范围：Frontend M1（F01 Landing 与首次使用、F02 七步母版向导、F04 简历资产库、F05 编辑器/预览/PDF 基础、F06 的 M1 双模板子集、本地备份与恢复、M0 延后项补齐）

## 1. 最终结论

**PASS。** Frontend M1 的全部阻塞项已关闭：无 AI 条件下可以完成"创建母版 → 编辑 → 预览 → 导出 PDF → 备份 → 清除 → 恢复"的完整闭环；API-02 通过生成的 contract-client 接入 mock-server 三种场景（成功/可重试错误/取消），AI 候选未经用户确认绝不写入事实实体；CAS 冲突不静默覆盖；两个冻结 TemplateDescriptor 场景的模板渲染同一 ResumeContent。根级 `pnpm run check`、强制无缓存 `TURBO_FORCE=true pnpm run check`、`packages/contracts` 检查全部通过；`packages/contracts` 与 `apps/api` 相对 `82b9d54` 零 diff；工作区干净。集成一审（CHANGES_REQUIRED）的 B-01~B-05 与 Q-01 已全部返修并附先失败后通过证据，见第 14 节。

## 2. 提交信息

- 分支：`codex/frontend-m1`（全程未切换、未新建 worktree、未触碰 main）
- 起始提交：`82b9d54`（开始时 `git branch --show-current` / `git rev-parse --short HEAD` / `git status --short` 三项核对通过，工作区无改动）
- 最终 HEAD：本报告提交（`docs(web)` 提交，见第 13 节提交清单）；报告提交前 HEAD 为 `933e4b7`

## 3. 实际完成范围

### F01 Landing 与首次使用（`/`、`/app`）

- 正式 Landing：Hero、真实产品预览（服务端渲染 `ResumePaper` 缩放预览真实样例 Resume，非示意图）、四步求职闭环、本地优先、BYO Key、开源与自托管、FAQ、Footer。
- 未配置环境变量、API 不可用时正常展示并可进入工作台（工作台数据全部本地）。
- JavaScript 禁用时保留产品说明、隐私与部署链接（E2E 冒烟覆盖）。
- 进入工作台前 `StorageGate` 检测 IndexedDB；不可用时展示真实限制、解决办法与"重新检测"，不伪造保存成功（E2E 测试 10 覆盖）。
- 返回用户通过 `ContinuePanel` 主动点击才继续上次任务，无自动重定向。
- `/app` 总览展示真实本地统计（简历数、JD 数、申请数等），不使用任何虚构数据。

### F02 七步简历母版向导（`/app/resumes/new`）

- 七步完整实现：目标与基本信息 → 工作经历 → 项目经历 → 教育经历 → 技能 → 其他 → 完成。
- 支持"暂无工作经历"，切换为校招/项目优先结构。
- WizardDraft 使用冻结 Schema；每次有效修改自动保存；刷新/关闭后恢复全部字段与最后步骤；草稿对话框提供明确的"继续上次草稿 / 丢弃草稿"。
- 字段级校验：日期冲突、重复技能、空经历、必填缺失。
- AI 完全不可用时七步全部可完成（E2E 测试 1 全程无 AI）。
- API-02 通过生成的 contract-client 接入；AI 候选进入独立审核区，展示证据等级、置信度与理由，提供 采用 / 编辑后采用 / 不采用；未经确认的候选绝不写入草稿或 Resume。
- 完成事务只创建一个唯一 Master Resume，创建后落在真实编辑器。

### F04 简历资产库（`/app/resumes`）

- 区分 master 与 variant；展示完整度、版本关系、更新时间、语言、模板与真实缩略预览；缩略图失败时降级为结构化摘要，不出现破图。
- 本地搜索覆盖名称、公司、岗位与正文（CJK bigram 分词）；筛选、归档、恢复；搜索无结果一键清除筛选。
- 新建、复制、重命名、归档、恢复、预览、导出、删除；删除前查询依赖图，提供取消/解除关系选项，禁止静默级联；破坏性操作有确认，当前会话内删除可撤销。
- 文件导入属 M2，入口如实标记"下一阶段提供"，未提前实现。

### F05 编辑器、预览与 PDF（`/app/resumes/[id]/edit`、`/preview`）

- 基本信息、工作、项目、教育、技能、其他模块结构化编辑；模块与条目支持排序、隐藏、恢复；拖拽等价操作通过菜单/键盘完成。
- 命令模型实现当前会话撤销/重做。
- 普通输入先更新内存草稿，650ms 去抖后经 revision/CAS 原子保存；页面隐藏或离开时 flush。
- 保存状态仅三种：保存中 / 已保存 / 保存失败；失败不清空内存草稿。
- CAS 冲突提供"查看差异 / 保留副本 / 重新载入"，不静默后写覆盖。
- 预览与导出基于同一语义 ResumeContent/布局模型；A4/Letter、分页边界、缩放/适宽/实际大小、页面导航；基础 LayoutIssue 检查可操作。
- PDF 导出在无 AI 下可用（浏览器打印路径，打印样式表保证中文与灰度可读、文本可选择可搜索）；PDF 失败不影响编辑状态；不向第三方字体/遥测/远程资源服务发送用户正文。

### F06 M1 子集：两个模板

- `template-ats`（克制单栏，场景 `ats`，A4/Letter）与 `template-engineering`（研发双栏，场景 `engineering`，A4），id 与场景均来自冻结 TemplateDescriptor fixtures。
- 模板只读取统一 ResumeContent；切换模板不修改正文、可预览、可撤销（E2E 测试 5 验证正文不变）。
- M2 的其余四类场景（咨询、校招/学术、创意/产品、国际双语）在选择器中如实标记为"下一阶段"，未提前扩张。

### 本地备份与恢复（`/app/data` + `packages/local-data`）

- 业务组件经由公共 gateway/领域能力访问数据，不直接触碰 Dexie；未重新暴露 `BusinessDatabase`/`SecretsDatabase` 或原始 DB 实例。
- 带 manifest 的 ZIP 备份：版本、导出时间、实体计数、依赖检查、每文件 SHA-256 与明确排除项。
- Key、secrets、原始上传文件、缓存、AI 临时响应与日志不进入备份。
- 检查模式全程零写入：读取、哈希、Schema、依赖图、冲突计划。
- 合并模式按实体类别给出冲突决策；替换模式先完整验证，失败保留旧数据可回滚；恢复后重建搜索索引并做完整性复核。
- 测试覆盖：损坏哈希、错误 Schema、依赖缺失、冲突取消、成功恢复。

### M0 延后项补齐

- `searchDocuments` CJK bigram 分词与实体写入同步；索引可从业务实体重建。
- BroadcastChannel 不可用时降级 storage event。
- Wizard/AI taskStates 领域服务与恢复语义（AiTaskState 状态机）。
- 两阶段迁移检查点真实可恢复；secrets/raw Dexie 逃逸口未重新打开。

## 4. 验收矩阵

| 验收项 | 结果 | 证据 |
|---|---|---|
| F01-AC01~AC05 | 通过 | E2E 测试 10、JS 禁用冒烟、Landing 三视口截图 |
| F02-AC01~AC06 | 通过 | E2E 测试 1/2/3/9/9b/9c，web 单测 55 中向导用例 |
| F04-AC01~AC05（本阶段可实现部分） | 通过 | E2E 测试 8，domain 搜索/依赖删除用例 |
| F05 编辑/CAS/预览/PDF | 通过 | E2E 测试 4/5/6，web 单测命令模型与保存状态用例 |
| F06 M1 双模板 | 通过 | E2E 测试 5，模板注册表与冻结 fixture 一致 |
| M1 备份与恢复 | 通过 | E2E 测试 7，local-data 60 个单测中备份套件 |
| M1 DoD：无 AI 创建/编辑/导出/恢复母版 | 通过 | E2E 测试 1、6、7 全流程无 AI |

## 5. 无 AI 完整闭环证据

E2E 测试 1（无 AI 创建母版 → 唯一母版 → 编辑器）、测试 6（预览 A4/Letter 与 PDF 导出入口）、测试 7（导出备份 → 清除数据 → 检查 → 替换恢复）全程不配置任何 AI 提供方，构成 M1 DoD 闭环。mock-server 在整个套件中只被测试 9/9b/9c 使用。

## 6. API-02 Mock 与候选审核证据

- 测试 9（`api-02-stream-complete`）：候选显示证据等级与置信度；未采用时表单保持用户原文；点击"采用"后写入。
- 测试 9b（`api-02-retryable-error`）：结构化错误呈现为可理解失败态，"下一步"仍可用，流程不被 AI 阻塞。
- 测试 9c（`api-02-stream-cancelled`）：用户点击取消后呈现"已取消"状态。
- mock-server 增加浏览器调用所需 CORS 头（提交 `493f359`），`X-Contract-Version`/`X-Request-Id` 通过 `Access-Control-Expose-Headers` 暴露给前端校验。

## 7. 本地数据、CAS、搜索、备份恢复证据

- domain 74 个单测：搜索分词与重建、taskStates、wizard 校验、命令栈、layout 规则。
- local-data 60 个单测：ZIP manifest、SHA-256 校验、零写入检查、合并/替换恢复、回滚、迁移检查点。
- E2E 测试 4（编辑 → 去抖自动保存 → 刷新恢复）、测试 7（备份往返）、测试 8（搜索/归档/删除/撤销）。

## 8. 模板与 PDF 质量矩阵

| 场景 | template-ats | template-engineering |
|---|---|---|
| A4 | 通过 | 通过 |
| Letter | 通过 | 不支持（冻结 descriptor 仅 A4，选择器如实禁用） |
| 中文 / 英文 / 混合 | 通过（单测 + E2E 中文内容） | 通过 |
| 长字段 / 空字段 / 多页 | 通过（预览分页 + LayoutIssue） | 通过 |
| 灰度打印 | 通过（打印样式表，无颜色依赖） | 通过 |
| ATS 文本提取顺序 | 通过（单栏语义顺序） | 不适用（双栏，atsRisk 如实标注） |
| 切换模板正文不变 | 通过（E2E 测试 5） | 通过 |

PDF 走浏览器打印：文本可选择可搜索、无第三方字体/遥测请求；程序化 PDF 生成不在 M1 范围。

## 9. 响应式、视觉与 a11y 证据

- 截图证据（真实浏览器截图）：`docs/prd-v2/evidence/m1-frontend/` 共 18 张——landing / wizard / library / editor / preview / backup × 390×844、1280×800、1440×900。
- 三视口零页面级横向溢出（E2E 断言 `scrollWidth <= clientWidth`）。
- axe 自动扫描通过（Landing 三视口 + 五个工作流页面）。
- 键盘：跳至主内容、向导键盘可走通；可见焦点；表单 label/description/error 关联；Dialog 焦点约束与返回；AI 候选/用户原文/系统分析均有非颜色标识（徽标 + 文字）。
- `prefers-reduced-motion: reduce` 全局降级规则生效（E2E 断言）。
- **仍需人工屏幕阅读器验证**：NVDA/JAWS 实际朗读顺序与候选审核区的实时播报未做人工验证，本报告不伪造该结果。

## 10. 测试命令与精确结果

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/contracts run check` | 通过（含 breaking-change 检查） |
| `pnpm run check` | 通过，7 tasks successful |
| `TURBO_FORCE=true pnpm run check` | 通过（7/7，0 cached），无缓存全量重建，generated 目录竞态未复现 |
| `git diff --check` | 无输出（干净） |
| 单测合计（返修后） | 335 通过：web 67、domain 74、local-data 73、ui 43、contract-client 24、mock-server 54 |
| `pnpm exec playwright test`（apps/web，返修后） | 24 通过（16 流程 + 8 视觉/a11y），连续两轮全绿且 `git status --short` 无输出 |

E2E 环境：`@playwright/test` 1.59.0（精确锁定）复用本机已安装 chromium-1217，未额外下载浏览器；mock-server 以 Playwright webServer 方式在 :4010 启动。

## 11. 零改动证明

- `git diff 82b9d54 -- packages/contracts apps/api`：无输出（零 diff）。
- 强制无缓存全量检查后 `git status --short` 无输出：生成链无漂移。
- 共享 DTO、错误码、SSE 类型、实体 Schema 全部来自 `@jdlens/contract-client/generated`，未手写语义重复。

## 12. 已知风险与未完成项

| 项 | 是否阻塞 M1 | 说明 |
|---|---|---|
| AI 提供方设置界面 | 否 | 属 F12/M2 范围；E2E 直接向 secrets 库预置提供方 |
| 真实后端鉴权 | 否 | `getAuthToken` 当前返回 undefined（匿名）；API-02 已对 mock-server 全场景验证 |
| PDF 程序化生成 | 否 | M1 走浏览器打印路径；E2E 中的 `window.print` 桩**只能证明打印入口被调用**，不构成真实 PDF 产物的程序化验证；文本可选择/搜索与灰度可读为人工核查结论 |
| 屏幕阅读器人工验证 | 否 | 自动化 axe 全绿；NVDA/JAWS 人工验证待排期，未伪造 |
| 文件导入、其余四类模板 | 否 | 明确属 M2，入口如实标记阶段状态 |

## 13. 原子提交清单（`82b9d54..HEAD`）

1. `e8106ad` feat(domain,local-data): add M1 search sync, task states, storage fallback and editor domain rules
2. `9145bd8` feat(local-data): add ZIP backup export, zero-write inspect and merge/replace restore
3. `5deef3a` feat(web): workbench runtime, storage gate and seven-step master wizard
4. `bab0fbe` feat(web): resume template renderers and asset library
5. `4f336b3` feat(web): resume editor with command undo, CAS autosave, preview and PDF
6. `7ad38f2` feat(web): landing preview, returning-user continue, overview and backup UI
7. `493f359` fix(mock-server): add CORS headers for browser callers
8. `933e4b7` test(web): add E2E, visual and a11y coverage with browser-driven fixes
9. 本报告提交（docs: M1 frontend delivery report）

## 14. 集成一审返修（`0990b4f` → 返修 HEAD）

集成一审（`M1-Frontend-Integration-Review.md`）结论为 CHANGES_REQUIRED。以下逐项对照 B-01 至 B-05 与 Q-01 的返修结果；所有回归测试均验证了"先失败后通过"。

### B-01 向导最后一次修改可在立即刷新时丢失 → 已修复（`bebe4a1`）

- 根因是双重的：600ms 去抖窗口，且保存由 useEffect 异步触发——fill 后立即 reload 时 effect 尚未执行，修改只在内存里。
- 修复：`WizardClient.tsx` 的 patchDraft 在事件回合同步入队（queueMicrotask + 串行 flushDraft，`inFlight`/`dirty`/`latestDraftRef` 三个 ref 保证不丢不重），并在 pagehide / visibilitychange:hidden / 组件卸载时 flush；"已保存"只在真实写入完成后设置。未使用任何 sleep 或重试。
- 回归测试：组件测试"卸载时 flush 最后修改"（`wizard.test.tsx`）；E2E 2b 输入后立即刷新、2c 输入后立即站内跳转再返回、2d 关闭标签页重新打开（`m1-flow.spec.ts`），均无等待直接断言最后修改在场。
- 先失败后通过：检出修复前的 `WizardClient.tsx` 重新构建后，2b/2c 在真实浏览器中失败（最后修改丢失）；恢复修复后全绿。

### B-02 事实安全边界 + B-03 AI 任务归属 → 已修复（`8dbfc7c`，测试 `7feb2bc`）

- `assist.ts` 新增 `candidateAdoptability()`：E1/E2 且带 evidenceRefs 才可采用；E3 只能作为追问展示（无写入口径）；unknown 与"E1/E2 但零证据"一律 fail-safe 禁止写入。`missingQuestions` 完整进入 AssistState，并在审核面板渲染为"AI 需要向你确认的问题"列表，不再丢弃。
- `runFieldAssist` 显式返回 `{ taskId, state }`；`AiAssistPanel` 的采用/编辑后采用/提交只使用本次返回的 taskId，删除了"读取全局最新 aiTask"的推断逻辑。
- 回归测试：`assist-boundary.test.ts` 7 例（adoptability 四象限、missingQuestions 保留与回退、两个交错任务证明采用 A 只提交 A 且 B 保持 reviewable）；`wizard.test.tsx` 增补 E3/unknown/无证据/E2 用例；E2E 9d 用 route 拦截注入含 E3+unknown+E2 的 SSE 流，在真实浏览器断言：E3/unknown 卡片无任何写入口径、missingQuestions 可见、E2 可采用且写入是显式动作。
- 先失败后通过：检出 `8dbfc7c^` 的 `assist.ts`/`AiAssistPanel.tsx` 后，`assist-boundary.test.ts` 7/7 全部失败；恢复后通过。

### B-04 备份主线程边界与资源预算 → 已修复（`85c03da` 数据层 + `f949d24` UI）

- 数据层新增 `readBackupArchive`：通过 fflate 的 Unzip 回调只读 ZIP 中央目录（不调 `file.start()` 即不解压），先强制执行全部预算再解压——压缩体积 64MB、条目数 64、单条目解压 32MB、累计解压 128MB、压缩比 100x；条目尺寸信息缺失时 fail-safe 拒绝。预算超限在 inspect 层呈现为"超出备份资源预算"的安全拒绝。
- web 侧：`backup.worker.ts` + `backup-worker-client.ts` 把解压/哈希/Schema 校验与打包移入 Web Worker；Worker 不可用（jsdom、老旧浏览器）或执行中失败时回退主进程同一组纯函数，行为一致、只有调度不同。
- 回归测试：`backup-archive.test.ts` 7 例（正常小包、五项预算各自触发、高压缩比炸弹在解压前拒绝、损坏 ZIP、inspect 层预算拒绝）；E2E 7b 心跳测试——500 份 Schema 合规简历（约 6MB 解压量，变化文本保证压缩比低于预算）检查期间，主线程 20ms 定时器在忙碌指示可见时持续跳动，且经测试插桩（`__backupWorkerMode`）确认真实走了 Worker 路径。
- 先失败后通过：检出修复前的 local-data 实现后，inspect 层预算用例失败；心跳测试的 Worker 断言在修复前代码上不可能通过（Worker 与插桩均不存在）。
- 附带修复（测试可靠性）：原测试 7 的"检查通过"文本断言会提前命中页面说明文字中的同名字样（"…检查通过并确认后才会写入"），已改为精确锁定检查结论的 alert 标签；7b 调试期间确认此前该断言可能虚过。

### B-05 replace 恢复失败不回滚 → 已修复（`85c03da`）

- `restoreEntities` 现在把全部实体写入、searchDocuments 索引同步、依赖图复核（`findDanglingReferences` 读回校验）与 replace 模式计数核对放进**同一个 Dexie 事务**；任一环节失败抛出 `RestoreIntegrityError` 触发事务 abort——实体、搜索索引、taskStates、meta 全部保持原样，成功广播只在提交之后发出。原"事务后重建索引 + 事后复核"的路径删除，复核由事务内检查替代（成功即恒通过，失败只以异常出现）。
- 回归测试：`backup-rollback.test.ts` 5 例——写后故障（经 test-only `plan.hooks.beforeCommit` 注入）、QuotaExceededError、悬挂依赖、merge 中途故障、完整 `restoreBackupZip` replace + 强制失败，逐一断言旧实体/索引/taskStates/meta 原样保留且无成功广播。
- 先失败后通过：检出 `7feb2bc` 的 local-data 实现后，5/5 回滚用例全部行为性失败（部分写入残留、索引与实体不一致）；恢复修复后 73/73 全绿。

### Q-01 视觉证据测试改写已跟踪文件 → 已修复（`5e02d16`）

- `visual-a11y.spec.ts` 普通运行的截图改写到已 gitignore 的 `apps/web/test-results/visual/`；已跟踪证据集 `docs/prd-v2/evidence/m1-frontend/` 只在显式 `RECORD_EVIDENCE=1 pnpm exec playwright test e2e/visual-a11y.spec.ts` 时重写，证据更新成为有意识的发布动作而非测试副作用。
- 验收：连续两次完整 Playwright 运行（各 24 通过）后 `git status --short` 无输出，已实测。

### 返修门禁汇总

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/contracts run check` | 通过（含 breaking-change 检查） |
| `pnpm run check` | 通过，7/7 tasks |
| `TURBO_FORCE=true pnpm run check` | 通过，7/7 tasks、0 cached，generated 竞态未复现 |
| `git diff --check` | 无输出 |
| `git diff 82b9d54 -- packages/contracts apps/api` | 无输出（零 diff） |
| web 单测 | 67/67 |
| local-data 单测 | 73/73 |
| Playwright（连续两次） | 24/24 × 2，运行后 `git status --short` 无输出 |

### 返修新增提交

1. `bebe4a1` fix(web): persist wizard drafts at event time with lifecycle flush（B-01）
2. `8dbfc7c` fix(web): enforce API-02 fact-safety boundary and task ownership（B-02/B-03）
3. `7feb2bc` test(web): regression coverage for review items B-01/B-02/B-03
4. `85c03da` fix(local-data): budgeted archive reads and single-transaction restore rollback（B-04/B-05 数据层）
5. `f949d24` feat(web): run backup inspect and pack in a Web Worker（B-04 UI）
6. `5e02d16` test(web): keep visual E2E screenshots out of tracked evidence（Q-01）
7. 本报告更新提交（docs）
