# RS3 十五套生产模板独立集成复审 R2

> 2026-09-30；固定候选 `codex/resume-studio-rs3@341dac080d2168ba86b542904827719c5a9ae87c`。独立技术裁决：**PASS / REVIEWED / FEATURE-COMPLETE CANDIDATE**；文末记录用户视觉批准及真实主线合并后的最终状态 **PASS / MERGED**。

## 复审边界

本轮只复核 R1 登记的 `RS3-A01`、`RS3-B01`、`RS3-B02` 和 RS1/RS2/RS3/视觉无障碍直接回归，不重开十五模板深审。候选相对 R1 `65151de34b4adffee1f6b6830ad175360f9bef12` 有代码提交 `c489b0d`、报告提交 `341dac0`；功能树在交付与复审后均干净。隔离复审树固定于候选 HEAD，只留一份未提交的主持人 PDF 阴性探针，未修改功能树。

相对 RS3 精确起点 `0a022e75ebe19c4781f789f8fc8570ef9fda8839`，冻结契约、后端、扩展、共享包、根清单与锁文件零改动。两份旧 M4 证据文件也与起点逐字节一致；`git diff --check` 通过。

## 登记项关闭结果

| 项 | R1 问题 | R2 独立复核 |
| --- | --- | --- |
| `RS3-A01` | 同一简历切换“同衡”与“作品辑”后，应用内 PDF 被统一单栏化；独立 `layoutPdf(...).pages` 差异探针 1/1 失败 | PDF 布局按解析后的模板 ID 分派。原探针在 R2 **1/1 通过**；候选新增同衡中英双栏、作品辑并排项目卡、技档清单侧栏的布局与真实下载 PDF 几何断言。主持人抽看两页双语、项目卡及侧栏 PDF 栅格图，关键构图存在；文本仍可提取，A4/Letter 与页数回归通过。**关闭。** |
| `RS3-B01` | 无关的旧 M4 `perf.json`、`view-table.png` 被改写 | 两文件相对 RS3 起点零 diff。**关闭。** |
| `RS3-B02` | 从业年限取最长单段，与声明的最早开始到最新结束口径不符 | 实现改为整体时间跨度；不连续任职的 2010→2021 回归期望 11 年。**关闭。** |

PDF 与 CSS 屏幕排版保留关键栏目结构和层级，未声称像素级相同。原 R1 阻断要求的是所选模板在应用内 PDF 中可识别，而非复制所有装饰；本轮实证达到该要求。

## 独立门禁

- 冻结契约：12 API、107 Schema、118 fixture 和 breaking check 通过。
- 隔离树定向单测：独立 PDF 阴性探针、PDF 导出及模板单测共 **117/117** 通过；同一探针在 R1 候选已先证实失败。
- `TURBO_FORCE=true pnpm run check`：lint、typecheck、test、test:contract、build 五阶段退出 0，任务全部零缓存；`pnpm --filter @jdlens/web run build:e2e` 通过。
- 清除本机代理环境变量后，在隔离树独立运行 RS1 纸张、RS2 编辑器、RS3 模板与视觉无障碍 Chromium **35/35** 通过，其中 RS3 **8/8**。真实导出用例校验尺寸、文本、同衡双栏/作品卡坐标、多页首尾事实与预览页数。
- 另外用同一长文压力夹具跑一次十五模板 A4/Letter 条目守恒、无裁切用例 **1/1**，仅为正式生产视觉验收采集十五张 A4 首屏；临时采集测试已移除，评审树仅保留原 PDF 探针。

## 视觉交接与停止点

十五套生产模板的长文 A4 联系表位于 `C:\Users\KAIR\.codex\visualizations\2026\09\29\01a0eb2b-f344-73c3-8076-417090a476ad\rs3-15-templates-long-a4.png`。代表性的真实导出 PDF 栅格样本位于 RS3 功能树忽略目录 `apps/web/test-results/rs3-artifacts/pdf-bilingual-page1.png`、`pdf-bilingual-page2.png`、`pdf-portfolio-page1.png`、`pdf-stack-letter.png`。截图和 PDF 样本是本地检查材料，不在 Git 提交中；可执行断言在 Web 单测和 E2E 中。

当前技术结论允许进入用户视觉验收。用户确认十五套**生产实现**及代表 PDF 的视觉效果后，主持人再本地合并候选，并在真实 `main` 复跑冻结契约、强制无缓存根门禁与关键浏览器流程。合并前不启动 RS4，不 push、部署或发布。物理打印、人工屏幕阅读器及跨设备体验仍属于后续发布验收，不冒充本次通过项；独立后端阻塞 `UAT-A01` 未受 RS3 裁决影响。

## 用户视觉批准与真实主线集成

用户于 2026-09-30 查看十五套正式生产模板联系表及代表 PDF 后明确回复“可以合并”。主持人重新核对干净的 `main@e889d27`、干净的功能分支 `codex/resume-studio-rs3@341dac0` 与所有登记工作树，随后无冲突 `--no-ff` 本地合并为 `6d61d43106d8df103e64ecd96394f5d496292374`。first-parent diff 只包含 `apps/web/**` 与 RS3 自有交付报告；冻结契约、后端、扩展、共享包、根清单和锁文件零改动。

在真实合并后 `main` 上，冻结契约 12 API / 107 Schema / 118 fixture 与 breaking check 通过；`TURBO_FORCE=true pnpm run check` 的 lint、typecheck、test、test:contract、build 五阶段全部退出 0 且零缓存（API 单测 91/91、API 契约测试 49/49）；`build:e2e` 通过。清除本机代理后，RS1/RS2/RS3/视觉无障碍 Chromium **35/35** 通过，其中 RS3 8/8，含真实 PDF 导出与双栏/卡片几何断言。`git diff --check` 和主工作区清洁通过。

RS3 正式提升为 **PASS / REVIEWED / USER VISUAL APPROVED / MERGED / FEATURE-COMPLETE**。本次仅本地合并；未 push、部署、发布或启动 RS4。`UAT-A01` 与发布前人工/容器验收仍独立待办。
