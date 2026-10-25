# 简历编辑工作台结构重构：前端交付候选

日期：2026-10-25（Asia/Shanghai）。状态：**IMPLEMENTATION CANDIDATE / READY FOR INDEPENDENT REVIEW**。

本报告记录实现与作者验证，不代表主持人 `PASS / REVIEWED`、合并或发布裁决。遵循 [交接计划](../plans/2026-10-24-editor-workbench-refactor-handoff.md)，完成后保留本候选，交回原主持独立复审。

## 精确来源与权限

- 起点：干净本地 main `6ba658d1ff1fc12f1670d2b7085da3c4c5403b26`。
- 分支：`codex/editor-workbench-layout`。
- 独占工作树：`C:/Users/KAIR/.codex/worktrees/editor-workbench-layout/JDLENS-V2`。
- 最终受测代码/测试 HEAD：`90d1e3e652baf590bff2d54f1b9b8b947c9d0614`；本报告提交只增加文档，交付 HEAD 以 `git rev-parse HEAD` 为准。
- main 保持起点 HEAD 且干净；83 个已注册工作树仍仅原 pre-uat-qa、rs3-review、uat-a01-review 三处历史 dirty。逐树 HEAD/status 原件：本树 ignored `temp/editor-workbench-layout/final-worktrees.json`。启动原件在 `C:/Users/KAIR/AppData/Local/Temp/editor-workbench-layout-worktrees.json`。
- 冻结契约目录 tree 保持 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`，含已接受 CCR14 本地增量。contracts、生成 client、API、domain、local-data、桌面、扩展、版本、配置和锁文件零改动。
- 未读取旧 JDLENS；未读取/复制用户私人截图、简历、Key 或正式/本地测试 profile；无真实 AI、推送、合并、安装、OSS、发布或测试入口更新。

## 实现结果

1. 编辑/预览默认 42/58，可通过明显竖向把手、方向键、Home/End、双击或“重置布局”调整。两侧最小宽度限制、pointer capture、Escape/pointercancel/失焦/离开清理齐全。比例使用独立版本化 localStorage 键，非法值回退/夹取，存储异常不阻断编辑。结构导航继续折叠、定位和排序；小屏切换编辑/预览。
2. 修正预览高度链和正向缩放占位，左右编辑区独立原生滚动。正文默认原生选取/复制；空白画布拖动或明确“手形平移”只操作预览滚动容器，Escape 退出手形；100%/150% 可到达纸张两边。无全局 wheel 拦截或全局禁止选取。
3. 顶栏清楚展示母版、定向、自定义身份，真实来源母版可打开；不存在来源时如实提示，沿用原未保存离开保护。资产库增加直接可见的母版/定向/自定义筛选。事实母版与版式模板分开。
4. 顶栏“模板”“样式”展开默认关闭的快捷侧栏。十五张卡片使用当前内容的真实模板缩略图，大纸张临时试穿。浏览/取消/关闭不写业务数据；明确应用一次命令，可撤销、保存和刷新。试穿期间导出入口明确禁用，专注预览沿用同一纸张。应用合并当前 sectionOrder/hiddenSections，避免试穿快照回退同时进行的结构编辑。
5. 字体、字号、行距、模块间距、页边距、密度、主题色进入已有 appearance map，经过本地白名单和有限数值归一化后进入共享 RenderModel、隐藏测量树、真实纸页和既有向量 PDF。独立预览读取已保存样式；单独临时修改预览仍如实标记。字体加载失败可恢复，不清空编辑。带正式样式的纯 model 导出缺少真实纸页来源时明确拒绝，避免静默丢样式。

结构草图、手势说明、完整“控件→字段→预览/分页→PDF→保存/撤销”映射见 [实施记录](../plans/2026-10-25-editor-workbench-implementation.md)。

## 有限渲染接线与回归注意

新增字体源复用仓库已有 Noto Sans SC 常规/粗体压缩资产及 OFL 许可，不拉取远程字体。字体家族只有“模板默认”和显式本地思源黑体；模板默认 PDF 原本也使用该本地家族，界面已说明。没有假宋体、系统字体冒充可嵌入字体或任意 CSS/URL 选项。

`appearance.fontSize` 范围 12–16pt，lineHeight 为 1.3–2，sectionSpacing 为 0.6–1.6em，margin 为 10–24mm，主题色限五种本地深色。未设置的属性保留模板默认；原始业务内容、来源快照与关系不改。

分页分配器 `paginate-core.ts` 未改动。`PaginatedPaper` 的必要适配包含：

- 本地字体就绪后恢复持续存在的纸页 host，加载提示不再导致永久空白。
- 对正式样式，把 section 外部间距计入其测量头部，并保留切片的 section 属性和间距，避免已消费全部条目后出现空续页标题。
- 在送入原分配器前预留 grid 外边距与列内 padding，使 100% 宽预览下的真实容器空间也计入容量；原先被缩放掩盖的双栏越界得到修复。部分双栏输入可能增加页数，内容完整与预览/PDF 同源优先，不承诺旧错误页数。
- 深色侧栏标题保留可读浅色，隐藏栏目与“已填写”标识补足对比度。

## 门禁与原生证据

所有日志、退出码、脚本、截图和 PDF 均在本树 ignored `temp/editor-workbench-layout/`，没有提交图片、字体副本、缓存或构建产物。

| 执行 | 真实结果 / 原件 |
|---|---|
| 冻结依赖离线安装 | `pnpm install --frozen-lockfile --offline` 成功，锁文件未改 |
| 原编辑/资产/缩放基线 | 15 项通过；`baseline-unit.log/.exit` |
| Web lint | 原生 0；`web-lint-final.log/.exit` |
| Web typecheck、全量 test、正常 production build | 最终根门禁实际调用；Web **79 文件 / 733 测试** 全通过，production build 成功 |
| 冻结 contracts check | 原生 0，当前/legacy 验证与 breaking 检查保留；`contracts-check.log/.exit` |
| `pnpm run check` | **原生 0 / 278.331 秒**，起止 HEAD 为 `90d1e3e`；`root-check.log/.exit/.native.json/.head` |
| 最终 E2E 专用构建 | 原生 0；`container-inset-build.log/.exit` |
| 工作区 + RS1 + 打印生命周期 | 最终 **28/28**；`browser-final-e2e.log/.exit`，截图/PDF/坐标在 `output/playwright/final-e2e/` |
| RS2 排序/抽屉回归 | 先前来源 **5/5**；`browser-candidate-e2e.log` 中对应五项。之后 EditorWorkbench/排序实现未变，只补纸张测量适配；不冒称这五项在最终来源重跑 |
| 普通 production 构建补验 | **3/3**：实际两标签 CAS、原生 IDB put 失败/重试、保存样式后的真实 Letter PDF；`browser-ordinary-production.log/.exit` |
| 新样式/字体恢复与原分页/PDF 定向单元 | 26 项通过；`spacing-unit.log/.exit`；字体就绪先红后绿、无纸页来源拒绝导出均有独立原件 |
| diff 与边界 | `git diff --check` 0；24 源码/测试/实施文档路径，追加本报告后 25 路径；禁区零改动 |

根门禁五阶段成功数为 10/18/19/11/9，缓存数为 9/16/18/11/9。Web 测试实际运行 733 项；其余相同输入存在缓存复用，不称“零缓存全仓重测”。

普通 production 补验使用与根门禁相同的正常构建，无 mock 开关注入。保留脚本与配置为 `production-negative.spec.ts`、`production-negative.config.ts`，可从本树根重放：

```powershell
$env:NO_PROXY='127.0.0.1,localhost'
pnpm --filter @jdlens/web exec playwright test --config=../../temp/editor-workbench-layout/production-negative.config.ts
```

## 验收矩阵对应

| 项 | 作者实际证据 |
|---|---|
| L01 | 指针双向与边界、键盘/Home/重置、Escape、pointercancel、blur、导航清理、刷新偏好；损坏/外版本/越界/拒绝存储单元测试 |
| L02 | 调布局、缩放、开合、十五模板浏览/取消后实体逐字段相等、撤销仍禁用；应用只增加一次 revision |
| L03 | hover 后实际 wheel：preview.scrollTop **0→550**，editor/window 均 **0→0**；底部滚轮不传 document，左侧反向独立滚动。原始 JSON 文件保留 |
| L04 | 实际鼠标选取与 Ctrl+C/clipboard 读回一致；手形 preview **0→180**，window/editor 不变；空白拖动、Escape；100%/150% 双向边缘及页数不变 |
| L05 | 真实母版浏览器入口；生成类型的三种身份/来源存在与删除状态单元测试；原派生资产保存/保留副本/来源保护测试继续运行 |
| L06 | 十五卡片逐一点击，取消 0 写入、明确应用一次、撤销/刷新恢复；正文逐字段相等；长文导出 12 经历/60 bullet 标记完整 |
| L07 | 首次关闭、开合/Escape/焦点返回；正式字段经过当前纸页与实际 PDF。代表值为思源黑体/13pt/1.7/1.2em/18mm/靛蓝/standard；普通生产另验 12pt/1.5/0.9em/14mm/松绿/compact |
| L08 | 分栏与观察缩放不进入物理排版；measurementScale=1 保留；100%/150% 同页数，三宽度 A4/Letter 缩放单元、RS1 真尺寸/自动密度/打印生命周期通过 |
| L09 | 实际应用下载墨线 ATS A4 与技档清单双栏 Letter；纸页均 7 页且与预览一致；本地嵌入字体、页面尺寸、全部事实标记、主题色通过；已看首尾原页渲染 |
| L10 | 原保存/失败保草稿/撤销重做/派生 CAS 测试；普通生产两个真实标签 stale CAS 拒绝覆盖并可载入胜者；原生 IDB 写入失败保留草稿，恢复后重试/刷新保留 |
| L11 | 1920×1080、1440×900、1280×800、768×1024、390×844；无 body 横溢；1536×864 + DPR1.25 的 125% 等价检查，非真实系统缩放矩阵 |
| L12 | separator/模板按钮/侧栏键盘、Escape/返回焦点、减少动效；1440 自动 axe 无违规；合成数据、CLI Playwright、无真实 AI/Key |

## 实际 PDF

最终文件在 `output/playwright/final-e2e/editor-workspace-layout-fo-*/`：

- `styled-A4.pdf`：7 页，595.28×841.89pt；SHA256 `9bf0095fb956de270adf9063299357619d682998708ea2b9971e5f908133291f`。
- `styled-Letter.pdf`：7 页，612×792pt；SHA256 `cd66ce27f50439f6ce9b4f3d881075bee3cce31f51412290eba8faff869b6044`。

`pdf-final/inspection.json` 由 pypdf/PyMuPDF 读取实际下载文件，60 个 bullet 标记无缺失、字体 FontFile2 嵌入确认；首尾四张原页 PNG 已视觉检查，修后无空“教育经历”续页标题。普通生产另有 `ordinary-production-styled-letter.pdf`。

## 保留的失败与适配说明

- 初期种子曾遗漏存储展平主键、形状未通过冻结验证，改用既有 schema 校验的 synthetic seed helper；这些运行没有进入目标交互，不算产品复现。
- 有效基线 `browser-baseline-schema-valid.log`：滚轮 scrollTop 仍 0，stage 高 1873px、workspace 807px；分隔线缺失。`baseline-wheel.json` 保留真实祖先高度与坐标。
- `workspace-unit-red.log` 保留缺 separator、无试穿入口、appearance 未接线三项真实失败。
- `font-ready-red.log` → green：加载提示移除 host 导致字体就绪后不能恢复；已补真实状态转换回归。
- Letter 最初溢出阻断、容器 margin 受控探针、空续页标题与最终修复均保留。探针不是生产通过结论；最终正式构建已独立重放同输入。
- 首轮全 Web 包测试 727 绿/2 红：模板选择器语义改变与并发构建压力下原撤销 5 秒超时。更新模板用例为“试穿→明确应用”，保留正文断言；未增时限。最终根门禁 733 全绿。
- 最终纸张回归前一轮 24 绿/4 红：两个检查栏默认关闭选择器、宽画布能 100% 适宽的旧假设，以及默认双栏真实容器间距问题。旧检查断言增加明确展开动作，适宽用实际需缩小的 768px 视口，几何边界/打印/PDF/正文原断言与时限均保留；后续 28 全绿。

## NOT RUN 与交回点

未执行独立主持复审、合并后 main 门禁、普通本地测试入口更新、Electron/安装包、Firefox/Safari/Edge 全矩阵、真实 Windows 系统 125% 切换、读屏/物理打印、付费 AI、用户私人资料或全部模板×字体×数值×视口笛卡尔积。PDF 视觉检查为代表性首尾页，未声称逐页人工阅读全部十四页。字体只提供仓库现有的一套本地可嵌入家族。

候选保持干净，完成即停止。原主持接续独立复审与责任边界核验，通过后才决定合入 main、合后验证及本机测试入口更新；本对话不自行执行这些操作。
