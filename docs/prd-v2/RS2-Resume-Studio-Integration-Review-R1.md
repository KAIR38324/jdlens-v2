# RS2 简历编辑工作台独立复审 R1

> 2026-09-18 · 主持人 GPT 5.6 Sol · 候选 `codex/resume-studio-rs2@868035b5bf02e9928b10878ee2aa3c7480e79973`
> 裁决：**CHANGES_REQUIRED / 不可合并**。下一轮只复核本文 A01、A02 及直接回归，不重新开启完整深审。

## 范围与已过门禁

- 候选从 `659f09d` 到 `868035b` 为一个提交；原功能工作树干净。差异仅在 `apps/web/**` 与 RS2 自有交付报告；冻结契约、后端、共享包、扩展、根清单及锁文件零改动。主持人未修改 Terra 的工作树，阴性测试只写入隔离工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-review-rs2`。
- 独立执行 `pnpm --filter @jdlens/contracts run check`：12 APIs、107 schemas、118 fixtures，breaking check 通过。
- 独立执行 `TURBO_FORCE=true pnpm run check`：退出码 0，lint/typecheck/test/test:contract/build 全部成功，所有阶段 0 cached。`git diff 659f09d..868035b --check` 无输出。
- 按“根门禁 → `build:e2e` → Playwright”顺序，独立正向回归 RS1/RS2 **17/17** 通过。另有两条针对交付用例漏掉的真实 Chromium 阴性反例 **2/2 复现失败**，不计入正向通过数。第一次尝试使用交付文件的可选直接 IndexedDB 种子时发生导航竞争，未作为缺陷证据；上述结果来自正常向导建档路径。

## A01｜平板抽屉关闭后遮罩仍盖住大半个工作台

**级别：A，RS2 平板核心编辑/预览 happy path 实质失败。**

在 Chromium 1024×900 视口创建匿名简历，打开结构抽屉、点击关闭，等待 350ms（超过 CSS 200ms 动画）后，灰色遮罩仍在视口内占据 **689.6px** 宽；计算样式为 `opacity: 1`、`visibility: visible`、`rgba(25,28,33,0.32)`。交付方的平板、手机截图亦可见这块灰色带，但本次以稳定等待后的测量为裁决证据。`apps/web/app/globals.css:153` 将全视口 `position: fixed` 遮罩放入被 `transform: translateX(-110%)` 移出画面的抽屉父层；父层宽仅 304px，遮罩却宽 100vw，所以抽屉关闭仍有大块留在屏幕上。`pointer-events: none` 只取消点击拦截，不取消绘制。

**关闭条件：**平板和手机的抽屉打开时只显示一层符合设计的遮罩，关闭且动画稳定后遮罩可见面积为零（或真正不可见），编辑与纸张预览不被持续变暗；切换编辑/预览、再次开关抽屉无回归。浏览器测试必须等待动画结束后断言，不仅断言类名变化或“没有横向溢出”。

## A02｜自定义条目拖拽读取错误来源，所拖条目不移动

**级别：A，RS2 核心排序 happy path 失败。**

在匿名简历添加一个自定义小节和“甲、乙、丙”三条，拖动第三张可拖拽条目卡片到第一张，首位仍是“甲”，并非“丙”。`apps/web/app/app/resumes/[id]/edit/_components/SectionPanelsRS2.tsx:154-155` 中，卡片 `dragstart` 写入 `application/x-jdlens-custom-entry` 的 itemId，卡片 `drop` 却只读取 `application/x-jdlens-custom-index`；后者仅拖动内层把手时才写入。缺失值被 `Number("")` 误当作 0，导致本例静默无效；在其他目标位置还可能移动错误条目。交付正向用例只覆盖内置经历的排序，未覆盖自定义条目卡片。

**关闭条件：**卡片与把手两条真实拖拽路径都按稳定 itemId 找到来源并移动正确条目；缺失、异类或无效载荷必须不改草稿，不能把它当索引 0 或 -1；避免嵌套 drop 连带触发栏目排序。用三条自定义项的浏览器反例证明“丙→首位”，并回归键盘、菜单（若提供）、撤销/重做、自动保存后刷新及内置条目排序。不得靠只移除卡片 `draggable` 来掩盖已向用户暴露的拖拽能力。

## 流程与后续边界

- Git 实况显示该功能分支已与 `origin/codex/resume-studio-rs2` 同步，违反阶段提示词“不 push”；这不是功能 A 类，不据此扩大代码返修。主持人不擅自撤销远端分支，后续禁止再次 push。单个提交 `Introduce RS2 resume editor workbench` 也未遵守 Conventional Commit；不要求改写已推送历史，后续返修提交按规范新增即可。
- D1 设计获用户批准，不等于这次生产页已获用户视觉验收。A01/A02 关闭后主持人仍需定向复审并给用户看真实成品；RS3 十五套模板仍待 RS2 合并后由 Kimi K3 接手。独立的后端 `UAT-A01` 不与 RS2 返修混写。
- 当前禁止合并、部署、发布或启动 RS3。RS2 返修只限 A01/A02 和直接回归；其他视觉/呈现与纵深防御问题进入后续质量队列，不在本轮无限扩审。
