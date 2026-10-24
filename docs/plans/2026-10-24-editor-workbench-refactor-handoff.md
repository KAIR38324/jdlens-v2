# 简历编辑工作台结构重构：交接与实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> 上述技能提示适用于执行模型；本机技能为 `C:/Users/KAIR/.agents/skills/executing-plans/SKILL.md`。不因此取得主持人、复审或合并权限。

**Goal:** 重整编辑与预览工作区，让内容编辑、可调分栏、可正常选择和滚动的成品纸张、默认折叠的样式面板形成清楚且可靠的使用路径。

**Architecture:** 保留现有本地数据、命令、自动保存、CAS、撤销和统一排版/PDF链路，主要重构工作台布局及交互容器。工作区偏好与简历正文/正式样式分开；模板先临时预览，明确应用后才写入。新样式能力必须贯通预览、分页和PDF，不能只改屏幕CSS。

**Tech Stack:** 已安装的 Next.js 16 / React、TypeScript、现有 CSS、领域命令与本地网关、PaginatedPaper / ZoomedSheets / 本地PDF、Vitest与Playwright。优先现有依赖，不因分栏或抽屉引入整套编辑器框架。

---

## 1. 交接性质与主持权

**HANDOFF READY / IMPLEMENTATION NOT STARTED。** 用户将自己新开对话执行；本对话 `/root` 继续担任项目主持、独立复审与集成负责人。新对话是本批前端实现负责人，交付候选后停下，把报告交回本对话；不能自审自合、推送或发布。

本批不推送、不发布；后续需要同步或正式发包，由原主持向用户确认。

本文件是2026-10-24用户新要求的执行依据。旧D1/RS2的颜色、组件语言、卡片动效、业务语义继续复用；旧规格中的固定三栏布局由本次新要求调整。不得以“旧设计已通过”拒绝处理用户本次实测问题，也不重新启动已闭RS1/RS2/RS3评审。

本轮只准备交接文档，没有修改页面，没有宣称下面的故障已修复。

## 2. 用户原始意图与边界

用户要求：

1. 主要调整页面结构，现有业务逻辑、动效与UI风格可以保持。
2. 编辑与预览之间有一条可拖动的竖向分隔线，自由调整左右比例。
3. 右侧拖选/拖动存在问题，现在会带动整个页面，需要修好交互边界。
4. 右侧简历区域普通鼠标滚轮不能正常滚动，需要修复。
5. 母版入口过于隐蔽，找不到；编辑与预览缺少明确视觉中心。
6. 点击模板可直观预览，不只在狭小下拉框里猜名字。
7. 最右侧增加默认折叠的样式快捷侧栏，集中预览、模板/风格、字体等控制。

这里的“分页线”指**编辑区与成品预览之间的可拖动分隔线**，不是修改简历的A4分页规则。

“母版”与“样式模板”是两个概念，都要可发现：母版是完整事实资料，模板是成品版式。不要把用户说的“母版找不到”仅替换成一个模板下拉框；先核对资产类型、来源和入口，再一起改善。

截图只作为布局/故障线索，不要依据截图猜测或改写任何个人经历。含私人正文的原图只在Git外本机临时目录，禁止复制到仓库、报告、公开截图或外部服务：

`C:/Users/KAIR/AppData/Local/Temp/codex-clipboard-7abbb32e-3c2c-41ff-be70-be825020f59b.png`

## 3. 启动时的实态与独占工作树

准备交接时：本地 `main@287fadef6bd8c09a8afce6a3decfbbafde861de6` 干净；82个工作树仍只有既有3个历史dirty，没有本批实现树。该HEAD是本文件写入前的已核基线；文档提交后会有更新，执行时以实际本地main为准。不要从滞后的origin/main开始，以免漏掉本地PDF、MD与导入校对修复。

当前 `packages/contracts` 整体tree为 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`；它包含已接受CCR14本地增量。不要拿历史a289整树哈希误报漂移。本批契约目录只读。

主持人授权新对话在完成恢复核对后创建并独占：

- 分支：`codex/editor-workbench-layout`
- 路径：`C:/Users/KAIR/.codex/worktrees/editor-workbench-layout/JDLENS-V2`
- 起点：创建时最新、干净的**本地main**，记录精确SHA。
- 权限：创建该分支/工作树、安装冻结依赖、在该树实施下列允许范围、提交自己的Conventional Commits与交付报告。
- 禁止：在主仓main写业务代码或运营状态，修改/清理其他树，重置、stash、合并、推送、打正式包、安装覆盖、发布或操作OSS。

以上路径/分支准备时均不存在。若启动时已存在，先核对所有者和状态，不强制复用或删除；发现主仓/工作树未知改动先报告主持。不要让另一模型共写此工作树；仓库里还有其他工作，不能回滚别人的改动。

恢复核对使用根AGENTS规定的 main HEAD/status、`git worktree list --porcelain`、`git branch -vv`、全部已注册树的HEAD/status。原3历史dirty为pre-uat-qa、rs3-review、uat-a01-review，保持原样。最新主持核验原件在Git外 `C:/Users/KAIR/.jdlens-local-test/editor-handoff-worktrees.json`。

用户原有正式版与“JDLens 本地测试版”资料均不动。普通测试快照业务来源仍为 `2a71207d421ad1be0ce6b8254a2137564b25e794`，不要让新对话自行更新快照或重seed资料；由主持在接受候选后统一处理。

## 4. 必读资料（按需，不通读全部历史）

启动前完整阅读：

- `C:/Users/KAIR/Desktop/JDLENS-V2/AGENTS.md`
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/PRD-V2.0-P00.md`，重点F04/F05/F06、第15章。
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/TRD-Frontend-V2.0.md`，重点6.4～6.6、资产/命令/本地保存边界。
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/M0-Contract-Freeze-Report.md`
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md`
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/INTEGRATION-STATE.md`（新对话只读）

相关专题再读：

- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/design/resume-studio/EDITOR-UX-SPEC.md`：保留语义与旧视觉，不机械坚持旧固定栏宽。
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/RS2-Resume-Studio-Editor-Delivery-Report.md`、`RS2-Resume-Studio-Integration-Review-R3.md`。
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/CCR13-ASSET-INTEGRATION-REVIEW.md`：特别注意最终已关闭的测量缩放/Letter分页问题，不把正文渲染成第二套实现。
- `C:/Users/KAIR/Desktop/JDLENS-V2/docs/prd-v2/RS3-Resume-Studio-Templates-Delivery-Report.md`：十五模板与字体/PDF边界。

若要改路由、布局文件、配置或构建行为，先读安装版匹配的Next.js 16指南：`C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/node_modules/next/dist/docs/`。不得参考旧 `C:/Users/KAIR/Desktop/JDLENS`。

## 5. 已核源码线索：哪些事实确定，哪些尚待复现

| 位置（主仓只读定位；实际编辑对应新树文件） | 已核事实 / 本轮用途 |
|---|---|
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/resumes/[id]/edit/_components/EditorWorkbench.tsx` | 包含结构栏、表单、预览、局部折叠/缩放状态；目前模板select直接执行createTemplateCommand，没有“先试穿、再应用”。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/globals.css` | `.rs2-workspace`固定三列与折叠态固定列；`.rs2-preview-stage`已有overflow/overscroll，后面还有高度与断点覆盖。不能只追加一个overflow规则就宣称修好。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/_components/ZoomedSheets.tsx` | CSS transform缩放+实测占位高度；当前无纸张拖拽平移逻辑。注意宽高占位和隐藏测量树。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/_components/PaginatedPaper.tsx` | 真实分页、密度、字体就绪与测量签名；不得让分栏宽度/观察缩放污染物理纸张排版。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/resumes/[id]/preview/_components/PreviewClient.tsx` | 独立预览/导出入口，和编辑页要保持控制语义与数据来源一致。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/resumes/[id]/edit/_components/EditorClient.tsx`、`OutlinePanel.tsx`、`SectionPanelsRS2.tsx` | 保存/CAS/命令与原栏目交互复用；不重写数据生命周期。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/resumes/_lib/resume-asset.ts`、`_components/ResumesClient.tsx` | 三种资产母版/定向/自定义的身份、来源和列表入口，保留区分。 |
| `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/app/_lib/render/model.ts`、`_lib/pdf/fonts.ts`、`engine.ts`、`export.ts` | 字体样式端到端涉及处。当前RenderModel没有appearance字段；不能假定任意字体/字号已经接通。 |

用户关于“拖动整页”和“滚轮无效”的反馈是**待用运行时复现的真实问题报告**，本次只静态核源码，没有定性根因。先核当前构建身份，再记录滚动祖先、实际scrollTop、window.scrollY、pointer目标、缩放与设备比例，区分运行旧包、滚动链、浏览器拖选自动滚动和拖拽实现缺失。

## 6. 目标布局与交互契约

```text
全局导航 │ 顶栏：资产身份/名称/母版来源｜保存｜撤销/重做｜模板｜专注预览｜样式｜导出
         ├──────────────────────────────────────────────────────────────┤
         │ 可折叠结构导航 │ 内容编辑区 ║ 成品纸张预览 │ 样式快捷栏（默认收起）
         │               │ 独立滚动   ║ 独立滚动     │ 模板/字体/排版/检查
         │               │           ║ 可拖分隔线   │
```

### A. 分隔线与视觉中心

- 默认让成品纸张获得足够空间；建议编辑/预览约42/58，可根据真实可用宽度微调，不强制像素照抄。最右样式栏默认收起，不能再把核心功能藏成没有文字的窄图标轨。
- 分隔线要有可发现的把手、足够命中区和col-resize光标；只有抓分隔线才调比例。限制两侧最小可用宽度；空间不足时用明确的编辑/预览模式切换，不挤成竖排文字或制造body横向滚动。
- 支持键盘调整、可访问separator名称/方向/数值；提供“重置布局”，可将双击恢复默认作为快捷方式。拖出边界、Escape、pointercancel、失焦/卸载均清理捕获与临时状态。
- 比例是工作区偏好，可用版本化localStorage保存并校验/夹取；不进入ResumeContent、正式presentation、撤销历史、备份或业务revision。存储不可用仍可使用默认布局。
- 编辑/独立预览都突出纸张：稳定画布、清楚的纸张边界/页码/缩放，减少分散且重复的工具条。沿用当前色彩、卡片和动效语言，不启动全站换皮。

### B. 右侧拖选、平移和滚轮

| 用户动作 | 本轮明确语义 |
|---|---|
| 纸张正文左键拖选 | 默认选择真实文本，可复制；不能抢成整页拖拽或栏目重排。 |
| 空白画布拖动 / 明确“手形”模式 | 仅平移/滚动纸张预览容器；不拖工作台、浏览器窗口、左侧表单或正文条目。默认选取模式；手形入口有文字/提示，Escape可退出。 |
| 栏目/条目拖拽 | 仍仅从原把手启动，保留落点线、幽灵卡、键盘/菜单等价及撤销；与预览平移完全分开。 |
| 鼠标位于右侧普通滚轮/触控板双指 | 滚动预览容器，多页能从第1页到底部；不需先点击获得焦点，不默认改缩放、不带动左表单或外部document。到边界不把滚动传给整个页面。 |
| 位于左侧滚轮 | 仅滚动表单/结构区域；右侧页码和位置保持。 |
| 缩放按钮/明确缩放手势 | 只改变观察尺寸。普通滚轮不当缩放；不全局截获浏览器Ctrl+/Ctrl-或辅助功能缩放。 |

实现应优先使用容器原生滚动与明确的pointer作用域。不得全局禁止文本选择、全局preventDefault全部wheel，或用隐藏body滚动遮盖无法到达的正文。100%及150%纸张可横向平移到左右边缘；适应区域、重置视图和页导航可靠。

### C. 母版与资产关系可发现

- 顶栏明确显示“母版 / 定向简历 / 自定义简历”与当前名称；派生版本显示可理解的来源母版入口，母版本身显示“正在编辑母版”。按真实资产关系判断，不造关联。
- “返回资产库”“母版”入口有文字；在资产库提供一眼可见的母版入口/筛选，不要求用户猜隐藏图标。新建母版/导入文件入口保留。
- 点击来源母版使用既有安全导航/未保存离开保护，禁止静默丢草稿。编辑派生简历不会自动回写母版。

### D. 模板预览与右侧样式面板

- 顶栏有明确“模板”和“样式”入口；最右面板默认折叠，可展开/关闭。面板内部组织：模板缩略预览、字体与排版、纸张/密度/主题、版式检查；基础缩放/页码留在画布附近，避免所有动作塞回顶栏。
- 模板卡片要有名称、适用信息与真实纸张缩略图；优先使用当前简历数据。点击可在大纸张上临时试穿，键盘有等价操作。
- **预览候选 ≠ 已应用。** 标明当前已应用与正在预览；取消/Escape回原样，不触发保存或撤销项；明确“应用模板/应用样式”后复用命令，一次应用形成可撤销操作。不得每次浏览模板都自动保存，关闭面板也不得偷偷应用。
- 编辑、全屏/专注预览、独立预览、PDF导出使用同一排版来源；临时试穿状态与正式样式不同要明确，跨路由/导出前处理清楚，不能导出与用户所见无关的版本。
- 字体族、字号/密度、行距、模块间距、页边距、主题色来自PRD F05。先盘点当前可用能力，列出“控件→正式字段→renderer→分页→PDF→撤销/保存”的映射；已有能力整合，缺失能力真实补通。**不做无效滑块/假字体选项，不以系统安装字体替代PDF可嵌入字体，不联网拉字体。**
- 布局比例/面板折叠/观察缩放属于UI偏好；正式字体/间距/颜色属于presentation。冻结appearance虽是开放map，也不代表把任意CSS字符串、路径或URL原样执行是合法方案：使用明确的本地白名单、有限数值和可靠回退。
- 本轮授权实现真实样式控制所必需的有限前端render/PDF接线，但不授权改冻结契约、重写分页算法或复制第二套PDF。发现必须扩契约或牵涉广泛数据迁移，写Decision Request交主持；不要以假UI交付，也不直接扩大后端范围。

## 7. 允许修改与保护边界

主要允许新树中对应：EditorWorkbench及新增布局/分隔线/样式/模板预览组件、编辑器和预览容器样式、PreviewClient、资产库身份入口、自有测试与本批交付报告。全局CSS仅限明确工作台选择器；样式字体接线按第6D限定范围，交付时单独列出。

必须保留：三类资产读写、自动保存/失败保草稿、CAS冲突、撤销/重做、未保存离开保护、折叠/隐藏/删除区别、现有AI建议审阅、十五模板事实完整性、A4/Letter真实分页及PDF可搜索/复制、Key和业务库隔离。

禁止修改：冻结contracts、生成client、API、local-data数据库结构/迁移、桌面启动/DNS/更新器、扩展、生产配置、版本号、锁文件或无关全局动效。不能为了绿色验收删旧断言、放宽超时、把实际PDF改成截图导出，或替换用户正式资料。

## 8. 分步实施与可审交付

**Task 1 — 复现与最小设计。** 创建独占树，核运行构建；用虚构的短/双页/长文三类资产复现拖选、滚轮与外层位移。写一页结构草图、滚动/手势说明、样式能力映射。已授权方向内可自主实施，不反复向用户确认日常选择；发现真实契约/数据边界问题交主持。

**Task 2 — 可调主布局。** 新建窄职责分隔线/布局偏好单元；先写并跑会失败的边界用例，再接入可调比例、键盘、取消和断点回退。拖动过程不写业务网关；提交 `feat(web): add resizable editor workspace`。

**Task 3 — 独立滚动与预览手势。** 对已复现的window位移/滚轮失效先保留失败证据，再修高度链、缩放占位和pointer作用域。真实wheel、文本选择、手形平移、离开边界/取消都回放；提交 `fix(web): isolate resume preview scrolling and gestures`。

**Task 4 — 资产身份与临时模板预览。** 显示母版/来源入口；引入模板卡片试穿、明确应用/取消，与正式命令分离。验证0写入预览、应用一次、撤销回原样、冲突及离开保护；提交 `feat(web): expose master links and template previews`。

**Task 5 — 默认折叠样式侧栏。** 合并重复控制，真实贯通字体/排版能力。必要接线独立提交，保留默认样式回归对照。每项选项在屏幕和真实PDF都生效后才列为完成；提交 `feat(web): add resume style inspector`。

**Task 6 — 有限回归与交付。** 跑下列门禁和矩阵，保存关键截图及实际PDF，写精确HEAD/改动范围/红绿/NOT RUN。候选干净后停止，由主持独立复审、合入main、合后验证并更新普通本地测试入口；新对话不能自行合并或发布。

## 9. 验收矩阵（每条都要有实际证据）

| 编号 | 通过条件 |
|---|---|
| L01 分栏 | 鼠标拖动两方向都能改变比例，最小宽度受限；键盘、重置、取消/失焦可用；刷新偏好有效，无效存储值安全回退。 |
| L02 无业务写入 | 调比例、展开/折叠面板、观察缩放不增加业务revision/撤销项，不改变正文、样式、其他实体。 |
| L03 滚动 | 右侧hover后真实wheel使预览scrollTop改变，左侧及window.scrollY不变；到页底再滚不带动document。左侧滚动互不干扰。 |
| L04 拖选/平移 | 正文可选择并复制正确文本；手形/空白拖动仅改变预览视口；分隔线不拖正文，原栏目把手仍可排序并撤销。 |
| L05 母版 | 三类资产身份正确、来源入口可见可达；无来源时如实说明；派生编辑不回写母版，离开不丢未保存内容。 |
| L06 模板 | 十五模板都可发现/点击预览；浏览与取消0写入，应用1个可撤销命令，正文完全不变；长文无字段丢失。 |
| L07 样式 | 首次默认收起，开合不遮断核心操作；每个实际提供的字体/间距/颜色选项端到端生效，有合法范围/回退与撤销；无假按钮。 |
| L08 排版不变量 | 相同正式内容/样式下，改变分栏、缩放、侧栏开合后页数/分页不漂移；保持measurementScale={1}等既有防线。 |
| L09 真实PDF | 代表性单栏、双栏、中文/混排长文，A4和Letter实际导出；纸张尺寸、页数、字形/文本提取、首尾事实及新样式与预览一致。不能仅用mock PDF。 |
| L10 保存 | 输入→保存→刷新内容保留；撤销/重做；保存失败草稿保留；两个标签CAS冲突拒绝静默覆盖；预览异常不阻塞编辑。 |
| L11 自适应 | 1920×1080、1440×900、1280×800、768×1024、390×844；无body横向溢出/被裁掉控制，窄屏保留可用编辑/预览切换与样式入口。至少补一个Windows 125%缩放等价检查，不冒称完整系统矩阵。 |
| L12 可访问与经济性 | 分隔线/抽屉/模板键盘可达、Escape关闭与焦点返回、减少动效有效；用Playwright命令行优先，合成资料，无真实AI或Key，不跑无限模板×字体×视口笛卡尔积。 |

关键证据至少含：默认布局、偏编辑/偏预览两种比例、样式栏开/关、模板试穿/取消、母版入口、滚动/平移前后scrollTop和window坐标、手机回退、A4/Letter真实PDF。截图不能证明滚轮或0写入，必须同时记录真实动作与DOM/数据变化。

## 10. 文件定位、测试与命令

现有回归先查：

- `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/e2e/rs2-editor.spec.ts`
- `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/__tests__/editor.test.tsx`、`asset-editor.test.tsx`、`asset-preview-scale.test.tsx`
- `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/app/__tests__/preview-pdf-parity-snapshot.test.ts`、`preview-pdf-parity-lifecycle.test.ts`
- `C:/Users/KAIR/Desktop/JDLENS-V2/apps/web/e2e/resume-assembly-presentation.spec.ts`、`preview-print-pagination.spec.ts`

建议新增新树中的 `apps/web/e2e/editor-workspace-layout.spec.ts` 与独立的分隔线/临时样式组件测试。此为计划路径，不是已存在或已通过的文件。交付报告建议 `docs/prd-v2/EDITOR-WORKBENCH-LAYOUT-DELIVERY.md`；实现过程中可先记录自己的复现/能力映射文件，不修改主持的INTEGRATION-STATE。

从新工作树根使用pnpm，保存每步真实退出码：

```powershell
pnpm --filter @jdlens/web run lint
pnpm --filter @jdlens/web run typecheck
pnpm --filter @jdlens/web run test
pnpm --filter @jdlens/web run build
pnpm --filter @jdlens/contracts run check
pnpm run check
git diff --check
git status --short
```

浏览器按现有playwright.config运行。使用E2E构建时先运行 `pnpm --filter @jdlens/web run build:e2e`，再在同一树执行定向新增规格/RS2与受影响预览规格；正式生产build也要覆盖核心路径，不能只证明mock构建。读取配置后处理127.0.0.1的进程级NO_PROXY；不要改系统DNS/Clash。API未涉及不调用真实服务。

新出现的失败先定位；不要盲目全量重复。门禁通过且来源未变化后停止，按有限评审模型交回主持。产物/日志放新树Git外忽略目录 `temp/editor-workbench-layout/output/playwright/`，不提交图片视频、缓存、ZIP、Key或构建产物。

## 11. 新对话首条消息（可直接复制）

```text
你负责 JDLens V2 本批“简历编辑工作台结构重构”的前端实现，本对话原主持 /root 继续担任集成负责人。你不是新主持，不接管main，不自审自合。

先进入 C:/Users/KAIR/Desktop/JDLENS-V2，完整读取 AGENTS.md、docs/prd-v2/INTEGRATION-STATE.md，以及 docs/plans/2026-10-24-editor-workbench-refactor-handoff.md 和其中必读文件，核对Git。按交接授权，从最新干净本地main创建并独占 codex/editor-workbench-layout，工作树 C:/Users/KAIR/.codex/worktrees/editor-workbench-layout/JDLENS-V2；不要从滞后的origin/main或旧JDLENS起步。

主要做页面结构：编辑/预览可拖分隔线、独立滚动和正确文本拖选/画布平移、母版与来源入口、模板可点击临时预览、最右默认折叠样式栏；沿用现有业务、保存/CAS/撤销、UI风格与动效。样式选项必须真实贯通预览/分页/PDF，不做假控件。原始截图只作本机故障参考，不把个人简历内容入Git或外发。

先复现并形成最小结构及样式能力映射，然后在授权范围自主开发和有限验证；不用CU、不调用真实付费AI、不碰用户正式/本地测试资料。保持冻结契约和后台不动；如必须扩契约或广泛改数据层，先写Decision Request交主持。

按文档完成包级与根门禁、真实浏览器手势与真实PDF检查，提交精确候选和交付报告后停止，把分支/HEAD/报告路径/原生证据/NOT RUN交回原主持。不要merge、push、更新本机普通测试入口、打正式包或发布。
```

此交接已经选择“新开对话执行”；不要再次让用户选择在本对话派子代理还是新开对话。用户转交候选信息后，由原主持继续负责独立复审、集成、本地更新及最终发布授权确认。
