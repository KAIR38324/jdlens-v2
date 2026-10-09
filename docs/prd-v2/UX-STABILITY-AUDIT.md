# UX Stability Audit — browser baseline candidate

日期：2026-10-09。生产基线：`11d7c8004a5fe2998804fbded93c77a3a4eb34ea`。测试分支：`codex/ux-stability-tests`。独占工作树：`C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2`。

本交付只新增 `apps/web/e2e/ux-stability.spec.ts` 与本报告。生产源码、旧测试、冻结契约、配置、lock 和 `INTEGRATION-STATE.md` 均只读。本报告提供测试候选与基线证据，由 integration owner 独立观察生产修改并作集成裁决；它不是 PASS / REVIEWED 结论，不重开已关闭的旧 QA。

已完整读取 AGENTS、PRD、Frontend TRD、M0 freeze report、project host handbook 与 integration state。围绕本轮“页面跳转生硬、画面跳动、克制优雅”的授权，测试保留实际几何、浏览器历史、原生滚轮和键盘行为，不以 CSS 字符串代替结果。只写经过冻结 schema 验证的合成 Resume/JD fixture，以及 UX08 的合成总结编辑；无 AI 请求、secret writes 或真实用户数据。

## 执行条件与结果

沿用现有 `apps/web/playwright.config.ts`：Chromium，单 worker，retry 0，单项 timeout 60s。desktop 1440×900；有限响应式组合另含 1024×900、390×844。service workers 在该专项测试 context 中禁用。UX02/03 用 CDP CPU throttle 4 捕获异步首屏加载；生产应用通过正常 `build:e2e` 后的 `next start` 和 fixture mock-server 运行，端口 3100/4010。

执行环境清空 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`，设 `CI=1` 与 `NO_PROXY=127.0.0.1,localhost`。

```powershell
pnpm install --frozen-lockfile --offline
pnpm exec turbo run build --filter=@jdlens/web^...
pnpm --filter @jdlens/web run build:e2e
pnpm --filter @jdlens/web exec playwright test e2e/ux-stability.spec.ts '--reporter=list,json'
pnpm --filter @jdlens/web exec eslint e2e/ux-stability.spec.ts
pnpm --filter @jdlens/web run lint
pnpm --filter @jdlens/web run typecheck
pnpm --filter @jdlens/web run test
pnpm run check
```

Offline frozen install、依赖构建、`build:e2e`、专项 ESLint、web lint/typecheck 均 exit 0；web unit 45 files / 531 tests 通过。最终 `pnpm run check` exit 0，覆盖 lint / typecheck / unit / contract / production build（Turbo 部分任务使用缓存）；专项浏览器基线仍独立为 exit 1。

原八项完整第二轮：34.6s，2 passed / 6 failed，exit 1。修正了首轮 UX08 的 label 非唯一测试定位错误；UX06 改为可实际滚动的 24 条资产库。随后按 integration owner 要求补充 help、Dialog 逐键输入、三视口减少动效组合，并按真实 pane 几何兼容多块小 skeleton；最终九项第三轮：38.234s，3 passed / 6 failed，0 skipped / 0 flaky，exit 1。六个红断言保留。首轮 reporter 参数的 PowerShell 解析错误与 UX08 定位错误不作为产品风险。

## 真实浏览器观察

下列源码行号均对应生产基线。几何单位为 CSS px。

| 用例 | 基线行为 / 证据 | 源码关联与范围 |
| --- | --- | --- |
| UX01 九路径首访及真实 Link 键盘返回 | 通过：总览、简历、JD、匹配、投递、面试、设置、数据、帮助各一个正确 `aria-current`；键盘 Enter 打开简历再 browser back 回帮助。预置简历/JD 首访未采到假空态；desktop 无页面横溢。 | 九路径覆盖路由状态。投递/面试为真实空库，未创建业务链，不能外推为所有列表加载无闪动。 |
| UX02 编辑器加载结构 | 失败：85 帧内采到 7 个加载帧，旧加载结构全部为 **2** 个大占位，ready 为 3 个 workspace pane。 | `EditorClient.tsx:337` 的两栏 loading grid 与 `EditorWorkbench.tsx:212` 三栏工作区不同。测试在存在 workspace 且有 skeleton 时读取可见 pane 数，否则回退旧大 skeleton 几何；所有早期样本保留，仍要求 3 栏。 |
| UX03 总览续作卡进入导致统计下移 | 失败：统计 `dl.y` 从 **128.5 → 270**，纵移 **141.5**，容限 4。 | `ContinuePanel.tsx:45` 加载时 null；`OverviewPanel.tsx:56` 将它放在统计之前，未预留加载空间。 |
| UX04 长库侧栏滚离视口 | 失败：实际 scroll owner `HTML#`，scrollTop 900 时 primary nav y = **−831**；utility bottom = **2902.5**，超过 900 高视口。截图显示左侧为空白。 | `app/app/layout.tsx:36` 的 desktop static、min-h-screen aside 随长文档伸展和滚动。主/辅助入口实际不能常驻视口。 |
| UX05 预览后返回丢失上下文 | 失败：筛选 **master → all**，实际 scroll owner `HTML#` 的 top **2045 → 0**；验证同名条目和相同 preview href 后，条目 y **306.5 → 2351.5**，差 2045，容限 24。 | `ResumesClient.tsx:56–59` 的筛选/查询只保存在组件 state。测试同时记录有效 scroll owner 和同一条目的视口位置，不能靠换 scroll 容器得到假绿。 |
| UX06 模态背景仍滚动 | 失败：24 条库的重命名 Dialog 打开后，视口外侧真实 wheel 700，owner `HTML#` 的 top **1198 → 1898**。 | `Dialog.tsx:66–82` focus effect 无背景 scroll lock。设置 picker 的 10 次 Tab、Escape 返回、长库重命名的逐字符 ` UX输入` 值/焦点及 Escape 返回均通过；本轮没有复现焦点丢失。 |
| UX07 减少动效仍持续滚动 | 失败：`reducedMotion=reduce` 下点击结构“技能”，80 帧轨迹中首次 >2px 的 top 9，两帧后 top 40，最终 **4862**，仍差 **4822**；首次运动到采样末端 1166.6ms。 | `EditorWorkbench.tsx:145` 使用显式 `behavior: smooth`；`:169` 预览翻页同样是源码风险，但本轮行为证据只针对结构定位。 |
| UX08 输入 / 模板预览 | 通过：个人总结输入焦点不丢失，编辑列 bounding box 保持一致，自动保存后预览包含合成内容，切换 classic-balance 后仍包含内容，容器高度 >500，宽变动 ≤2。 | 使用唯一 textbox role 定位，避免首轮 textarea 与预览 section 共用 label 的歧义。只验证该有限交互。 |
| UX09 三视口 + 减少动效 | 通过：三视口六个主导航 Link 均进入视口；可编辑、tablet/phone 可切到真实预览再回编辑；overflow 均 0，预览滚动区高度 **744 / 744 / 612**。 | 生成 desktop/tablet/phone 截图供独立视觉评阅。phone 工具栏换行仍可见；通过只代表本用例的可用性与几何门槛，不等于整体视觉风格裁决。 |

## 未复现风险与数据边界

`EditorWorkbench.tsx:73` 的 fitScale 初始 0.72、`:120` 的后置测量，以及 `ZoomedSheets.tsx:33` 的 innerHeight 初始 0、`:54` 的外容器高度，是可检查的首屏风险点。第三轮 69 个可见纸张帧宽度均 **448.992431640625**；可见纸张的 outer height <100 的帧数为 **0**。因此本轮 **没有复现纸张宽度跳变或可见零高度容器**，没有声称它们已修复，也不据源码猜测升级为行为缺陷。

确认的六个红点属于视觉布局、导航上下文或交互连续性。此处没有证明数据丢失、schema 失效、存储覆盖或密钥外泄。Dialog 背景滚动不涉及提交，重命名输入最终用 Escape 取消；UX08 保存的是专项 context 中的合成数据。数据完整性、AI 配置安全与旧 QA 不由该有限 UX 测试替代。A4/Letter/PDF 继续使用现有回归，本轮不重写它们。

## 本机证据位置

证据均在 ignored `temp` / `apps/web/test-results`，不提交截图、trace、JSON、缓存或 build output。以下是第三轮实际绝对路径；文件已从 reporter 的 base64 attachment 解码为可直接查看的 JSON，截图复制到稳定别名。

| 证据 | 实际绝对路径 |
| --- | --- |
| 完整 reporter JSON | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-baseline-r3-result.log` |
| 完整浏览器控制台 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\.ux-stability-baseline-r3.log` |
| 编辑器逐帧 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX02-editor-first-paint-frames.json` |
| 总览逐帧 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX03-overview-returning-user-frames.json` |
| 侧栏位置 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX04-navigation-positions.json` |
| 同条目返回上下文 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX05-library-return-context.json` |
| Dialog wheel | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX06-dialog-background-scroll.json` |
| 减少动效轨迹 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX07-reduced-motion-scroll-trajectory.json` |
| 编辑器稳态截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX02-editor-first-paint.png` |
| 总览稳态截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX03-overview-returning-user.png` |
| 长库侧栏截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX04-library-scroll-sidebar.png` |
| 模板预览截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX08-preview-template-stable.png` |
| desktop 减少动效截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX09-reduced-motion-1440.png` |
| tablet 减少动效截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX09-reduced-motion-1024.png` |
| phone 减少动效截图 | `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-evidence-r3\UX09-reduced-motion-390.png` |

同一 `ux-stability-evidence-r3` 目录还有 UX01 九路径的 `UX01--app…-frames.json` / PNG 与 UX09 三视口 `responsive-…-geometry.json`。完整每项 trace/error context/screenshot 保存在 `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\temp\ux-stability-baseline-r3`；早两轮分别保存在相邻 `ux-stability-baseline-r1` / `r2`。稳态截图不能单独证明短暂加载位移，需结合逐帧 JSON 和失败 trace。

## 最终交付记录

主检查：`pnpm run check` exit 0；各阶段 successful tasks 为 lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8，部分结果来自 Turbo 缓存。实际完整日志：`C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\.ux-stability-check.log`。`git diff --check` 无异常，工作树只包含本报告和自有新 spec。浏览器 3100/4010 服务由现有 harness 自动退出，第三轮结束后检查无 Listen，并已通知 integration owner 释放端口。测试作者不进行生产修复或集成裁决。

## 2026-10-10 T14 有限测试脚手架补证候选

integration owner 重新授权从 clean `a1f8985fd6e93581dba557334a2c7c4047596820` 继续，只修 `full-qa-real-import-url.spec.ts` 的 `prepare` / `rows` 就绪前提并补本报告。原九项 UX spec、其他旧测试、生产/共享包/冻结契约/配置/锁只读。此补证不覆盖生产 PDF 收口，也不裁决主线通过；作者不启动浏览器、不占固定端口、不改任何业务断言。

主线首次完整 Chromium 的准确输入口径为 **181 项 = 178 普通通过 + 旧 T21a 预期失败 1 + unexpected 2**，不是 180 普通通过。原始证据根目录：`C:\Users\KAIR\Desktop\JDLENS-V2\temp\ux-polish-main\full-first`。本次实际读取其 `browser.log`、`result.json` 信息、T14 `error-context.md`，并解开 T14 `trace.zip` 的 `test.trace`、`0-trace.trace`、`0-trace.network`。

### 精确失败位置与原因

原源码 `full-qa-real-import-url.spec.ts:156:16` 的失败是 **URL 抓取确认 UI 后读取 `jds` / `jdlens-business-v2`**，不是初次读取 secrets：

- `call@2349`：`goto('/app')` 在 trace time 77802.601 结束。
- `call@2353`：`rows(providerConfigs, jdlens-secrets-v2)` 正常返回 `[]`。
- `call@2355`：在 77839.536 开始跳到 `/app/jds/new?tab=url`，距总览 goto 结束约 **36.935ms**。
- API-05 resource 记录为 **HTTP 200**，`确认抓取结果` 的可见性检查已完成。
- `call@2366`：参数明确为 `tableName: jds, dbName: jdlens-business-v2`，随后 `db.transaction` 抛 `NotFoundError`；对应 step `pw:api@38` 与原测试 line 156。

`StorageGate` 的能力检测是另一个 probe DB，导航 load 事件不能证明 React 的总览统计或 business schema 已就绪。`OverviewPanel` 的 effect 才经业务 gateway 读取本地统计，`BusinessDatabase.open` 有异步存在性 / migration 检查，secrets 则由 sidebar 独立读取。快速跳离总览可能中断尚未开始的业务库初始化；JD 抓取确认在保存前也不要求 business 实体已存在。旧 `rows` 在数据库尚不存在时使用无 `onupgradeneeded` 保护的裸 `indexedDB.open`，可由检查自身提交空数据库，然后 transaction 因无表失败。

trace 没有在 open 前记录完整数据库 inventory，不能仅凭该异常断言产品删除了表。本次确证的是测试没有等待初始化，而且 inspection 本身具备创建空库的副作用。对从源码抽出的原 `rows` callback 使用 **内存 fake-indexeddb 非浏览器 probe**，在库不存在时复现 `NotFoundError`，并实测检查后出现一个新空数据库。这支持脚手架根因，不替代 root 的真实 Chromium 重放。

### 候选修改与保留门槛

`prepare` 现在等待真实总览 heading 可见，并等待本地统计首个 `dd` 为数字后才离开。`rows` 使用现有默认 `expect.poll` 等待 schema/table：先 `indexedDB.databases()` 确认目标已存在，缺库不 open；已有库无指定表时返回明确的未就绪状态，不能返回数据或 `[]`。存在性检查后若库消失，`onupgradeneeded` 中 abort 并 close，禁止检查提交新库，错误继续 reject。已就绪时只用 `readonly` transaction，等整个 transaction complete 才返回真实 getAll 数据；request / transaction error 与 abort 均失败。

没有 timeout override、catch-success、skip、xfail、生产 hook 或额外业务写入。原 T04/T05、T14、T24、T03 五个完整 test body 与提交 `a1f8985` 经换行归一后逐字相同，HTTP 403、零 AI 请求、Key 排除、记录数和正文断言均保留。原九项 UX SHA256 仍为 `B07F1973D280CF5B4E9948843D5631E082428E98B355D1EA79378C7CF1291F0C`。

非浏览器静态 probe exit 0：旧 inspection 创建空库并报 NotFoundError；新 helper 缺库不创建、缺表不返回数据；真实空表合法返回 `[]`、已有合成记录完整返回；存在性/open 之间消失的库触发 AbortError 且未提交创建。代码抽取采用 TypeScript AST，执行的是候选 `page.evaluate` callback；它只验证 helper 语义，不声称浏览器重跑成功。

本次包级 `pnpm --filter @jdlens/web run lint` / `typecheck` 均 exit 0，`git diff --check` 无异常；业务/browser 全链重放由 integration owner 独占端口执行。静态 probe 日志为 `C:\Users\KAIR\.codex\worktrees\ux-stability-tests\JDLENS-V2\.ux-t14-scaffold-static.log`；检查日志为相邻 `.ux-t14-scaffold-lint.log` / `.ux-t14-scaffold-typecheck.log`。本补证候选不重用前一节的历史门禁来证明新 helper 已通过真实 E2E。
