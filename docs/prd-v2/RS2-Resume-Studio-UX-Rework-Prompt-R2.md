# RS2 用户视觉验收 R2：左侧栏目拖拽反馈（发送给原 GPT 5.6 Terra 会话）

你仍是 RS2 的临时前端功能负责人 Terra。RS2 R1 的工程定向复审已通过，见 `C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\RS2-Resume-Studio-Integration-Review-R2.md`，但用户在真实页面明确否决了**左侧结构栏拖拽栏目排序缺少确认动效**的体验。此前的 `PASS / REVIEWED` 只代表已登记工程缺陷关闭，**不是用户视觉验收通过，也不授权合并**。本轮只关闭这一处 D1 已批准交互与生产实现之间的缺口，不重做 RS2 或启动 RS3。

## 1. 唯一工作地点与起点

- 仅在 `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs2`、`codex/resume-studio-rs2` 工作。预期起点 HEAD：`179231ca32737d0cda09a4a24b557c3abdff62b2`，`git status --short` 无输出。开工先核对并报告路径、分支、HEAD、状态；不符就停下，不自行 reset、clean、stash、切换分支或拉取 main。
- V2 主仓 `C:\Users\KAIR\Desktop\JDLENS-V2` 与复审树 `C:\Users\KAIR\Desktop\JDLENS-V2-review-rs2` 只读；不得读取旧 `JDLENS`。主仓的本提示词和主持人文档不在你的功能分支中修改。
- 必读：本工作树 `AGENTS.md`；主仓的 `docs/design/resume-studio/EDITOR-UX-SPEC.md` §2、§7 与 `docs/design/resume-studio/evidence/editor/e05-dragging.png`、`e06`；主仓的 `RS2-Resume-Studio-Editor-Implementation-Prompt.md`、`RS2-Resume-Studio-Integration-Review-R2.md`；本工作树 `OutlinePanel.tsx`、`EditorWorkbench.tsx`、`EditorClient.tsx`、`apps/web/app/globals.css` 及相关浏览器测试。权威顺序仍是 PRD > 批准决策 > 冻结契约 > TRD > 已验证实现；D1 是本次已批准的交互结果参考。

## 2. 用户可见结果：按动作逐帧验收

对象限定为**左侧“结构与校样台”的栏目排序**，不是左栏折叠/展开，也不是中栏经历条目拖拽。当前 `OutlinePanel.tsx` 的 `onDragOver` 只 `preventDefault()`，`onDrop` 才直接重排，左栏 CSS 只有普通 hover；因此光有排序结果或浏览器默认半透明光标，不算完成。

1. **起拖**：仅从明确的拖拽把手开始，当前栏目在左栏有清楚的提起态，同时出现可辨识栏目名称的拖拽浮层/幽灵卡片；未开始拖动时不持续晃动或闪烁。把手 hover/focus 显示可操作性。不要让点击栏目定位、显隐、更多菜单误触发排序。
2. **移动**：指针经过可放置栏目时显示清晰的插入线或插入槽，明确指示“放在该栏目之前/之后”；颜色之外至少再用位置/形状表达。落点随指针更新，离开可放区域即清除，不保留旧高亮。视觉应与 D1 `e05-dragging.png` 的靛青落点线和悬浮栏目卡片同一语言；可适度完善细节，不另起视觉体系。不得在拖动途中修改简历数据或制造预览闪跳。
3. **放下成功**：顺序立即以现有 `createReorderCommand` 更新草稿和预览；被放下的栏目在新位置有一次短暂、克制、可察觉的落位/确认反馈（建议 160–240ms 的位移收束或强调），相邻栏目平滑归位，结束后无残留占位、幽灵或高亮。紧接着出现不含歧义的文字反馈，例如“已调整栏目顺序”；**这只表示本地草稿已重排，不得冒充持久化成功**。顶栏依原自动保存状态显示“保存中→已保存”或“保存失败（草稿未丢失）/重试”，只有实际保存成功才显示“已保存”。
4. **取消/无效**：放回原位、拖出区域、按 Escape、来源或目标失效时清除所有拖拽态；排序数据、撤销栈和保存状态不得因无效操作变化。隐藏栏目仍可排序，但其置灰/划线语义不能被拖拽态覆盖。固定的基本信息/个人总结不是可拖动栏目；不得把它们错误纳入排序目标。
5. **非鼠标和低动态**：键盘 Alt+↑/↓/Home/End 与菜单排序保留同一命令、撤销/重做和保存语义，并提供可感知的简短结果文字；`aria-live="polite"` 不要在每次 `dragover` 高频播报，只在有效落位/取消后播报。`prefers-reduced-motion: reduce` 下去掉位移动画，但保留落点标识、最终焦点/状态反馈。焦点环保持可见，不能只靠动画传达成功。

实现可自选原生拖放配合状态、CSS/FLIP 等轻量方案，**不为此引入依赖**；优先限定在 `OutlinePanel.tsx`、相关 RS2 CSS 和测试。不要为展示动画而直接重排 DOM、改稳定 section ID、跳过命令栈或改 CAS/保存协议。若候选实现的拖放在触屏浏览器不可靠，菜单/键盘等价路径必须真实可用，不得假称已验证触屏拖拽。

## 3. 必须提交的证据与回归

- 真实 Chromium 至少在 1440×900 桌面重放：把“项目经历”拖到“工作经历”前；分别截取/录制**起拖、落点、放下后反馈、保存后**四态。截图中的落点、幽灵和确认态必须来自生产页面，而非 D1 原型；可以在交付报告中链接本地测试产物，不提交大体积构建缓存或私密数据。
- 浏览器断言至少覆盖：起拖时的可观察状态、落点随目标变化、放下后顺序/预览同步、确认反馈消失、顶栏保存状态准确、刷新后顺序持久；拖出/Escape/无效源不变；键盘/菜单排序与撤销/重做直接回归。断言不要只验证 class 名、单次 `drop` 或等待固定时间后读最终 DOM；需证明用户能看到关键中间状态。使用匿名测试简历。
- 平板 1024×900 的抽屉栏目排序至少做一次直接回归，确保 R1 遮罩关闭行为不退化；手机 390×844 检查菜单/键盘可达与不横向溢出。保持中栏条目拖拽 R1 修复、RS1 纸张预览、隐藏/恢复、保存失败重试不回归。
- 跑 Web lint/typecheck/test/build、冻结契约检查、`TURBO_FORCE=true pnpm run check`；然后按“根门禁 → build:e2e → test:e2e”运行 RS1/RS2 与本次定向 Playwright。运行浏览器测试前清除宿主 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY 对 loopback 的干扰。最后 `git diff --check`、`git status --short`；报告实际命令、结果、新 HEAD 和未执行项，不用“感觉顺滑”代替证据。

## 4. 写域、交付与停点

- 只允许改 `apps/web/**` 的左栏拖拽交互/样式/测试及己方 `docs/prd-v2/RS2-Resume-Studio-Editor-Delivery-Report.md`。`packages/contracts/**`、`apps/api/**`、全部共享包、扩展、根清单、`pnpm-lock.yaml`、D1 原始设计、主持人报告/状态/手册均零改动；证明相对本轮起点的禁区 diff 为零。
- 用原子 Conventional Commits 提交。交付报告写明逐帧对照 D1 `e05` 的达到/偏差、键盘/菜单和低动态路径、四态生产证据、保存语义、测试、风险与精确 HEAD。工作树最终干净。
- 完成后停在 **RS2 UX R2 CANDIDATE / WAITING FOR TARGETED REVIEW AND USER VISUAL ACCEPTANCE**。不得自行 PASS、merge、再次 push、部署、发布、启动 RS3 或同时接手后端 `UAT-A01`。Sol 仅复查这项拖拽反馈及直接回归，然后请用户看真实页面；用户视觉确认后才安排本地合并。
