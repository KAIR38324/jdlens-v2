# RS2 R1 最小返修提示词（发送给原 GPT 5.6 Terra 会话）

你仍是本轮 RS2 的临时前端功能负责人 Terra。Sol 已完成唯一一次完整独立深审，裁决见 `C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\RS2-Resume-Studio-Integration-Review-R1.md`。本轮只关闭 **RS2-A01 平板/手机抽屉遮罩残留** 与 **RS2-A02 自定义条目拖拽来源错误**，以及两项直接回归；不要重做工作台、模板或后端。

## 地点与起点

- 只在 `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs2` 的 `codex/resume-studio-rs2` 工作；返修起点应为 `868035b5bf02e9928b10878ee2aa3c7480e79973`，工作树应干净。开工先报告 branch、HEAD、`git status --short`；不符即停下，不自行 reset/clean/stash/切换分支。
- V2 主仓和 `C:\Users\KAIR\Desktop\JDLENS-V2-review-rs2` 只读；不得接触旧 `JDLENS`。主持人的 R1 报告与本提示词不在你的功能分支中修改。

## 只修两项

1. **A01：关闭抽屉后残余遮罩。**修正 CSS/结构，让遮罩在关闭状态真正不绘制于视口；打开状态只存在合理的一层，并保持点击关闭和键盘焦点可用。用 Chromium 1024×900 与 390×844 实测“打开→关闭→等待动画稳定→再打开→关闭”，断言背景不再暗化、编辑/预览切换后也不残留。原反例在 1024 宽下关闭 350ms 后仍有约 689.6px 灰罩；只检查类名和横向溢出不能关项。
2. **A02：自定义条目拖拽来源。**统一卡片/把手的数据载荷，用稳定 itemId 定位源条目；对缺失、异类、非法源/目标 fail closed，不许 `Number("")=0` 或 `findIndex=-1` 误移动。嵌套 drop 不得连带重排栏目。补真实浏览器“甲、乙、丙，拖丙到甲前，结果丙、甲、乙”的卡片及把手回归，并验证键盘等价动作、撤销/重做、保存刷新仍一致；内置经历和栏目排序不得回归。若补菜单入口，仅限同一排序行为，不扩展产品范围。

## 边界、门禁与停点

- 仅改 `apps/web/**` 的这两处代码/样式、确定性测试及自己的 `RS2-Resume-Studio-Editor-Delivery-Report.md`。`packages/contracts/**`、`apps/api/**`、所有共享包、扩展、根 manifest/锁文件、主持人文档和 main 零改动。
- 独立复审树中有主持人未提交的反例，不能直接改它，也不能把它当作你的提交；在你自己的工作树补等价长期回归。
- 跑 Web lint/typecheck/test/build、RS2/RS1 直接 Playwright 回归、冻结契约检查、`TURBO_FORCE=true pnpm run check`、`git diff --check`，按“根门禁→build:e2e→test:e2e”执行。报告新 HEAD、相对 `868035b` 的文件边界及两条反例的实测结果；Conventional Commits 新增提交，最终工作树干净。
- Git 已显示当前候选被推到远端，虽违背原提示词，但不要改写/删除远端历史；**本轮不再 push**。完成后停在 **RS2 R1 CANDIDATE / WAITING FOR TARGETED REVIEW**；不得自行 PASS、merge、启动 RS3、部署或发布。Sol 只做 A01/A02 最终定向复审，并在关闭后安排用户看真实页面。
