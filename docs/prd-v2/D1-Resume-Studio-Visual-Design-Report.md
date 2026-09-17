# D1 简历工作台视觉设计报告

> 状态：**DESIGN CANDIDATE / WAITING FOR USER APPROVAL**
> 分支 `codex/resume-studio-design` · 设计负责人 Kimi K3 · 2026-09-14
> 交付物只含设计材料：未修改 `apps/**`、`packages/**`、冻结契约、工程清单与任何生产代码（禁区 diff 无输出，见 §6）。

## 1. 本次交付

| 交付物 | 位置 | 说明 |
|---|---|---|
| 可浏览总览联系表 | `docs/design/resume-studio/resume-studio-contact-sheet.html` | 浏览器打开即可连续查看 43 张证据图，均链接到可交互原型 |
| 编辑器关键状态 16 图 | `evidence/editor/e01–e16.png` | 桌面三栏展开/折叠/拖拽/键盘菜单/隐藏恢复/问题定位/保存三态/预览失败/预览控件/平板/手机 |
| 十五套模板目录图 | `evidence/templates/t01–t15.png` | 同一匿名标准内容生成，版式可直接比较 |
| 压力场景 12 图 | `evidence/stress/s01–s09.png` | 内容不足一页/两页/英文/混排/长名称长链接/空字段/密度三档/灰度×2/Letter |
| 设计 Token | `DESIGN-TOKENS.md` + `prototype/assets/tokens.css` | 屏幕+纸张+打印色+焦点环+密度三档安全范围 |
| 编辑器 UX 规范 | `EDITOR-UX-SPEC.md` | 三栏 IA、三态语义、自适应排版算法、响应式、状态清单 |
| 模板目录 | `TEMPLATE-CATALOG.md` | 15 套版式理由/适用岗位/栏数/密度/纸张/ATS 风险 + 质量闸门自查 |
| 竞品基线 | `COMPETITIVE-BASELINE.md` | Reactive Resume 体验基线 8 项对照 + 6 项超越落点 |
| 可复现原型 | `prototype/` | 15 模板 + 16 编辑器状态 + 7 数据集；截图脚本与完整性校验脚本 |

## 2. 关键设计决策（对应已批准方向）

1. **纸张恒定**：`.r-sheet` 固定 297mm/279.4mm，内容不足不收缩（`s01`）；分页按「整块 → 栏目标题+条目 → 跨页（续）」粒度搬运，条目 break-inside avoid，栏目标题不孤行。
2. **折叠/隐藏/删除三态分离**：编辑卡片折叠（箭头）、简历中隐藏（eye + 恢复条）、删除（菜单内确认）。
3. **密度“自动 + 手动覆盖”**：填充率 92%/72% 双阈值 + 20% 滞回死区 + 连续 2 次评估切换；只调表现不动事实；紧凑仍溢出立即分页（`s07` 三联图）。
4. **15 套真版式**：单栏 9、双栏 6（含双语镜像）；每套独立网格/标题系统/构图，禁止换色凑数；3 套双语重点（03/13/14）。
5. **版式检查六类问题**（契约 LayoutIssue 枚举）：孤行、条目跨页、联系方式缺失、链接过长、低对比度、疑似溢出；warning 琥珀 / blocking 红色双通道，blocking 阻断导出。
6. **渲染同源**：编辑器预览、模板效果图、打印样式共用同一 render-core 与 Token，落实“屏幕=打印=PDF”。

## 3. 验证结果

- **完整性**：`tools/check-integrity.mjs` —— 15 模板 × standard/long/stress/empty 四数据集，全部条目零缺失（修复过程中发现并解决了 rail/main 栅格行高、header 块只放一块、拆分条目丢失 3 个分页器缺陷）。
- **分页**：long 数据全部模板 2 页（t05 曾 3 页，收紧后 2 页）；条目跨页带「（续）」栏题。
- **压力**：长公司名/长链接优雅换行（s05）；空字段不破坏版式（s06）；灰度层级可辨（s08）；Letter 纸张（s09）。
- **证据可复现**：`node prototype/tools/shoot.mjs` 一键重出全部 43 图。
- 已批准方向 8 条全部落地（对照 plan §2）。

## 4. 与契约/TRD 的对齐声明

- 模板只读统一 ResumeContent 语义（8 内容区 + customSections，条目形状与 PartialDate 一致）；`columns` 仅 1/2；`scenarios` 全部映射契约 6 枚举（映射表见 TEMPLATE-CATALOG）。
- 编辑器命令模型、撤销/重做、保存 revision 语义、PDF 浏览器端生成、预览 100/250ms 预算：按 TRD §6.5 设计，本阶段不实现。
- 未修改 `packages/contracts`；未发现需要 Decision Request 的契约缺口（customSections 足以承载“开源与社区/分享与演讲”类扩展内容）。

## 5. 需要用户决定的问题（批准前请逐项过目）

1. **品牌主色**：编辑器与多模板默认 accent 为靛青 `#2f5fd0`；销售模板用铜红、校招用青绿、作品辑用紫。是否认可“编辑器一个主色 + 模板级主题色”两层模型？
2. **模板命名**：15 个中文名（墨线 ATS/衡仪经典/雅正文韵/技档清单/架构图谱/领御/析策/产品案/增长看板/业绩罗盘/启程/学术志/寰文/同衡/作品辑）。是否全部保留或调整个别？
3. **同衡（双语镜像）在标准内容下为 2 页**：每栏信息密度约为单栏一半，这是双栏镜像的物理结果（左栏第 2 页留白）。接受 2 页，还是希望“双语内容默认精简到一页”的产品策略（由内容侧控制）？
4. **密度阈值**：舒展 <72%、紧凑 >92%、滞回 20%。是否按此进入实现，或希望更激进/保守？
5. **字体方案**：Noto Sans SC / Noto Serif SC 本地子集（OFL 可再分发）+ 系统回退。是否接受为生产字体策略（涉及打包体积与中文字体子集化方案）？
6. **ATS 风险声明**：14 同衡、15 作品辑为「中」风险（双栏/视觉化），设计意图明确并已在目录声明。是否接受这两套进入首发？
7. **编辑器默认视图**：右栏默认适宽 82% 缩放；版式检查徽标常驻顶栏。是否认可？
8. **手机端范围**：内容编辑 + 快速预览 + 桌面建议（不做精细排版）。与 PRD §6.3 一致，确认即可。

## 6. 交付边界自检

- `git diff 3393939 -- apps packages pnpm-lock.yaml package.json` → 无输出（禁区零改动）。
- 工作树干净前将逐条核对；提交为 5 个原子 Conventional Commit（见分支历史）。
- 不 merge、不 push、不进入生产实现；等待用户批准 Design Gate。

## 7. 产物索引

```text
docs/design/resume-studio/
  COMPETITIVE-BASELINE.md  EDITOR-UX-SPEC.md  TEMPLATE-CATALOG.md  DESIGN-TOKENS.md
  resume-studio-contact-sheet.html
  evidence/{editor,templates,stress}/*.png   (43)
  prototype/{assets,templates,editor,tools}  (render-core 分页器 / 7 数据集 / shoot / check-integrity)
```
