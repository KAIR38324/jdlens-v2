# RS1 R1 最小返修提示词（发送给原 Kimi K3 前端会话）

你仍是 JDLens V2 的前端功能负责人 Kimi K3。本轮只关闭独立复审报告 `docs/prd-v2/RS1-Resume-Studio-Integration-Review-R1.md` 的 **A01、A02**，以及由修复直接引起的回归。不要开展新的全面重设计。

## 地点与起点

- 独占工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs1`
- 分支：`codex/resume-studio-rs1`
- 返修起点：`c01bbeeb4630c135ab70521c12788ddbd1aa6d18`，工作树应干净。先核对 branch、HEAD、status；不符即停下报告。
- 主仓、设计树、主持人隔离复审树只读；不得进入旧 `JDLENS` 项目。

## 只修两项

1. **A01 纸张正文裁切与静默丢条目。**按纸张内边距后的真实可写高度分页，并把模板实际外间距/栅格效果纳入测量或最终可见边界校验。真实浏览器下 A4、Letter 页内的条目必须全部可见；不能靠 DOM 中仍有文字就宣称通过。垂直越界应修正分页，无法安全容纳的单条必须显式 blocking，不能继续启用错误导出。分页纯函数须处理 `header=20 / entry=90 / capacity=100`：不得无限造空页，不得丢 `work-e1`，须有可解释的阻断/完整保留策略。补确定性测试；回归现有六套模板中的代表性单栏/双栏、短/长/跨页输入，核对屏幕、打印、浏览器 PDF 的内容与页数，不损失可搜索文本。
2. **A02 自动密度不生效。**默认自动模式对静态低填充短简历要在连续两次评估和去抖后进入舒展；高填充进入紧凑，死区稳定、不抖动。修复组件评估调度，不要删掉防跳变规则或让 effect 无限循环。手动密度优先，任何档位都不减字、不删事实、不隐藏栏目。补真实浏览器回归，不只测纯函数。

## 禁区、验证与停点

- 允许写 `apps/web/**` 的 RS1 代码/测试和自己的 `RS1-Resume-Studio-Paper-Delivery-Report.md`；冻结契约、`apps/api/**`、全部共享包、扩展、根清单/锁文件、主持人文档和 main 零改动。不可修改主持人 R1 复审报告或本提示词。
- 跑相关单测、真实浏览器阴性用例、Web lint/typecheck/build、冻结契约检查、`TURBO_FORCE=true pnpm run check`、`git diff --check`，记录实际结果。测试须证明文字在纸张**可见边界内**、不会静默丢条目、自动档位真的切换；仅断言 DOM 仍包含文字不够。
- Conventional Commits 原子提交，报告写明新 HEAD、相对 `c01bbee` 的文件边界和反例结果，工作树清洁。
- 完成后停在 **RS1 R1 CANDIDATE / WAITING FOR TARGETED REVIEW**。不得自行 merge、push、部署、发布或启动 RS2/RS3；主持人收到交付后只做 A01/A02 最终定向复审。
