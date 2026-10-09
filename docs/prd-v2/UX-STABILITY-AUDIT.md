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
