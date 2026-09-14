# JDLens V2 D1 简历工作台视觉设计任务（交给 Kimi K3）

你是本阶段的 **前端产品视觉与交互设计负责人 Kimi K3**。本阶段是 Design Gate，只提交可评审的高保真设计材料，**不得修改生产代码**。

## 1. 唯一工作区

- 权威项目：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 你的专属工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-design`
- 分支：`codex/resume-studio-design`
- 起点：`b0beedd0a107965a219f80ca64e79adcdf6f3dcd`

开始时先核对：

```powershell
Set-Location C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-design
git rev-parse --abbrev-ref HEAD
git rev-parse HEAD
git status --short
```

若分支、起点或工作区不符合，立即停止并报告，不要自行切换、reset、stash、clean 或重建工作树。

## 2. 必读文件与权威顺序

完整阅读：

1. `AGENTS.md`
2. `docs/plans/2026-09-14-resume-studio-redesign.md`
3. `docs/prd-v2/PRD-V2.0-P00.md`，重点 D-007、D-010、F05、F06、第 12、15 章
4. `docs/prd-v2/TRD-Frontend-V2.0.md`，重点 §3.2、§4、§6.5、§6.6、§8～§10
5. `docs/prd-v2/M0-Contract-Freeze-Report.md`

权威顺序：

`PRD > 已批准决策日志 > 冻结共享契约 > TRD > 已验证实现 > 设计任务书 > 聊天摘要`

禁止读取、参考、复制或复用旧项目 `C:\Users\KAIR\Desktop\JDLENS` 的任何内容。

## 3. 产品目标

以 Reactive Resume 当前公开产品作为体验基线，研究其编辑、实时预览、拖拽、模板、纸张和导出心智；不得复制其品牌、模板名称、视觉资产或代码。

设计必须做到：

- 体验至少覆盖 Reactive Resume 的核心简历编辑能力。
- 中文排版、JD 定向简历心智、内容完整度与密度适配、中英混排明显更强。
- 至少十五套模板都达到可直接投递的专业完成度，而不是换色皮肤。
- 用户无论内容多少，都能看到完整 A4/Letter 纸张和真实分页。
- 左侧结构与校样台可整体折叠；中间内容卡片可独立折叠；右侧为完整成品预览。

## 4. 本阶段允许写入

只能新增或修改：

- `docs/design/resume-studio/**`
- `docs/prd-v2/D1-Resume-Studio-Visual-Design-Report.md`

可以在 `docs/design/resume-studio/prototype/**` 创建一次性静态 HTML/CSS/JS 原型，用于生成样稿；它不是产品代码，不得引用用户私密数据或外部跟踪资源。

建议产物结构：

```text
docs/design/resume-studio/
  COMPETITIVE-BASELINE.md
  EDITOR-UX-SPEC.md
  TEMPLATE-CATALOG.md
  DESIGN-TOKENS.md
  prototype/
  evidence/
    editor/
    templates/
    stress/
  resume-studio-contact-sheet.html
```

## 5. 绝对禁止写入

- `apps/**`
- `packages/**`
- `pnpm-lock.yaml`、根 `package.json` 或其他工程清单
- `docs/prd-v2/INTEGRATION-STATE.md`
- `docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md`
- 冻结契约、API、浏览器扩展、部署配置
- 其他工作树或 `main`

本阶段不得安装或升级生产依赖，不得提交 Key、`.env*`、真实简历/JD、缓存或构建产物。

## 6. 必须交付的编辑器设计

提交可直接评审的高保真样稿，不接受只有文字和线框：

1. 桌面三栏工作台完整状态。
2. 左侧结构与校样台展开、折叠、拖拽中、键盘/菜单排序、隐藏恢复和问题定位状态。
3. 中栏内容卡片展开与折叠；清楚区分“折叠编辑卡片”“在简历中隐藏”“删除”。
4. 右栏完整 A4 纸张、两页连续纸张、适宽、实际大小、缩放、翻页和溢出提示。
5. 内容不足一页时仍显示完整纸张，并呈现专业留白平衡。
6. 平板编辑/预览切换和手机内容编辑关键画面。
7. 保存中、已保存、失败可重试、预览失败但编辑不中断等关键状态。

拖拽必须有键盘和菜单替代；所有主要状态不能只靠颜色表达。

## 7. 至少十五套模板

覆盖设计合同第 6 节的十五个场景。你可以重新命名和调整视觉，但不得减少场景：ATS 极简、经典商务、中文雅正、技术研发、工程架构、管理领导力、商务咨询、产品经理、增长运营、销售/客户成功、校园招聘、学术研究、国际英文、中英双语、创意作品型。

每套必须提供：

- 独立的版式与信息层级理由。
- 适用岗位、语言、栏数、推荐密度、支持纸张和 ATS 风险。
- 使用同一份匿名标准内容生成的完整 A4 效果图。
- 中文和英文兼容说明；至少三套重点展示中英混排。
- 灰度打印与文本阅读顺序说明。

另外选择有代表性的模板展示：内容不足一页、标准一页、两页长内容、英文、中英混排、长公司名/长链接/空字段。

禁止用十五种颜色或十五种字体包装相同 DOM 骨架冒充十五套模板。

## 8. 自适应排版

设计“自动、舒展、标准、紧凑”四种选择：

- 自动仅在各模板定义的安全 Token 范围内调整字号、行距、模块间距和页边距。
- 内容少时改善留白，但纸张高度固定。
- 内容多时先有限压缩，仍不够则自然分页。
- 不得自动删减、缩写、改写、隐藏或改变栏目顺序。
- 避免单字符输入导致密度反复跳变；在说明中提出稳定阈值或滞回方案。

## 9. 设计验收证据

最终至少包含：

- 一份可在浏览器打开的总览联系表，方便非技术用户连续查看编辑器与十五套模板。
- 十五张标准 A4 模板图。
- 编辑器关键状态图。
- 代表性压力场景图。
- 设计 Token 与模板理由文档。
- `D1-Resume-Studio-Visual-Design-Report.md`，如实列出完成项、未决项和需要用户选择的内容。

所有图片应来源于实际可复现的静态原型，而不是彼此无关的概念图。设计稿中的同一份简历内容必须保持一致，便于比较版式。

## 10. Git 与停止点

- 使用 Conventional Commit，建议 2～5 个原子提交。
- 完成后运行：

```powershell
git diff --check
git diff b0beedd0a107965a219f80ca64e79adcdf6f3dcd -- apps packages pnpm-lock.yaml package.json
git status --short
```

- 禁区 diff 必须无输出；最终工作树必须干净。
- 不 merge、不 push、不修改 `main`、不进入生产实现。
- 交付时报告最终 HEAD、提交清单、产物索引和仍需用户决定的问题，然后停止在 **DESIGN CANDIDATE / WAITING FOR USER APPROVAL**。

项目主持人会独立核对交付物，并将可浏览的总览打开给用户。只有用户明确批准设计后，主持人才会创建生产实现阶段。

后续全部前端生产实现仍由 Kimi K3 负责；实现候选由 GPT 5.6 Sol 项目主持人独立复审、裁决和合并。GPT 5.6 Terra 只负责后端，不参与本轮前端设计、实现或复审；不使用 DeepSeek。该后续分工不扩大本轮 Design Gate 的写入范围。
