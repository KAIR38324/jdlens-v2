# RS3 十五套生产模板独立集成复审 R1

> 2026-09-29；裁决：**CHANGES_REQUIRED**。本报告只评审固定候选 `codex/resume-studio-rs3@65151de34b4adffee1f6b6830ad175360f9bef12`，不代表后续返修状态。

## 范围与门禁

- 在独立工作树 `C:\Users\KAIR\.codex\worktrees\rs3-review\JDLENS-V2` 检查候选，相对 RS3 起点 `0a022e75ebe19c4781f789f8fc8570ef9fda8839` 为两次提交、48 个文件。代码改动位于 `apps/web/**`，另有 RS3 交付报告；冻结契约、后端、共享包、根清单与锁文件零改动。候选交付时工作树干净；评审树保留一份未提交阴性探针，不写功能树。
- 冻结契约检查通过：12 API、107 schema、118 fixture 和 breaking check。`TURBO_FORCE=true pnpm run check` 退出 0，五阶段全部零缓存；Web 单测 481/481 通过。`pnpm --filter @jdlens/web run build:e2e` 通过；清除 shell 代理后，独立运行 RS3 Chromium 8/8 通过，覆盖十五模板 A4/Letter、多页、双语、作品集、文本守恒与既有 PDF 页数/文本断言。
- 抽看候选的真实 A4 纸张、打印媒体、双语续页和作品卡续页截图。页面确实有不同的版式，双语与项目卡两列在屏幕/打印证据中存在；最终审美仍待用户查看正式生产页面。

## RS3-A01：PDF 导出没有所选模板的版式

**阻断。** 只读预览的 `ResumePaper` 按 `model.templateId` 选择十五套模板；导出入口只向 `generateResumePdf` 传 `model` 与 `accentColor`。PDF 引擎明确采用统一单栏排版，布局阶段完全不读取 `model.templateId`。因此切换“同衡”或“作品辑”后，屏幕和打印中的双栏结构不会进入应用内导出的 PDF。

独立阴性探针位于评审工作树的 `apps/web/app/__tests__/rs3-review-pdf-parity.test.ts`：从同一冻结简历 fixture 构造 `bilingual-twin` 与 `portfolio-folio` 两个模型，比较 `layoutPdf(...).pages`；两者完全相等，要求模板布局不同的断言 **1/1 失败**。原 RS3 E2E 只核对 PDF 页数、纸张尺寸和首尾文字，因而无法发现版式被统一单栏替代。

依据：`RS3-Resume-Studio-Templates-Implementation-Prompt.md` 第 3、7 条要求十五套模板进入打印/PDF 路径，预览、打印、PDF 使用同一语义内容与模板 Token；PRD F06 质量闸门要求三者可接受一致；Frontend TRD §6.5 要求共享模板 Token 并以结构和视觉夹具对齐。M3 交付报告曾记录统一单栏 PDF 的旧实现口径，但它不是获批的 RS3 例外，不能覆盖本轮明确要求。

关闭条件：应用内真实导出的 PDF 保留所选模板可识别的关键栏目构图与层级，至少以同衡双语、作品辑项目卡和一个低风险 ATS 模板做独立结构/视觉负例；继续保证 A4/Letter 尺寸、文本可选择/搜索、事实集合与阅读顺序。若现有矢量 PDF 架构无法满足，应提交 Decision Request，由用户裁决，不可自行降低验收条件。

## 附带清理

- **RS3-B01：跨阶段证据漂移。** 候选提交了 `apps/web/e2e/evidence/m4-frontend/perf.json` 和 `view-table.png` 的旧 M4 测试证据更新，与 RS3 实现无关。返修候选应从 RS3 起点恢复这两份文件，保留本轮 RS3 自有证据。
- **RS3-B02：从业年限口径不符。** `render/model.ts` 的注释与字段说明宣称“最早开始 → 最新结束”，实现却取最长单段经历。对不连续履历会生成与声明口径不同的数值；应修正计算或同时调整来源说明与展示文案，并用跨段经历验证。

## 下一步

已把 A01、B01、B02 的定向返修要求发送给原 GPT-6 Sol 功能会话。它继续独占 RS3 功能工作树；主持人在后续干净候选上仅复核这些问题和直接回归。当前不合并、不启动 RS4、不 push、部署或发布；技术复审通过后再请用户验收十五套正式生产模板的视觉结果。
