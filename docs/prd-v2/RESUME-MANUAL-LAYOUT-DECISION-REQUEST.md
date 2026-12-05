# 简历手工分页与栏目分配决策请求

2026-12-03 · 待产品裁决和契约评审。

## 可在工作台完成的操作

建议从「样式」中的「纸面分栏」或续页导航打开排版。每张计划页呈现主栏和侧栏，可以拖动栏目，也可以从栏目菜单选择目标页和栏。新增计划页后，可把原栏目移动进去。用户移除计划页时，先看到将移动到哪一页，再确认。支持整页通栏、栏目从新页开始、能放下时保持整栏同页，以及在长栏目内按稳定条目标记分页处。主题的题头、联系信息和依赖模板的装饰带沿用模板的阅读逻辑。

位置变化先在原纸面试穿。纸面与结构台突出同一个栏目，操作完成后焦点跟随该栏目。手机点击栏目后选择目标页和栏，纸面可直接展开至结果页。应用一次排版变化触发一次撤销命令。计划页中的内容超出容量时，自动增加续页并在结构台显示对应关系。例如计划第 2 页可能从实际第 3 页开始。纸型、字体、栏宽变化后重新核对整页和相关条目。

## 资料边界

现有 `sectionOrder` 表达全篇栏目顺序，`hiddenSections` 表达栏目显隐，`appearance` 承载侧栏位置和宽度等样式标量。持久化计划需要独立的本地结构。建议在版式中新增一个可选布局计划，省略时使用模板的自动布局。

| 内容 | 候选约束 |
| --- | --- |
| 页面与栏位 | 计划页有稳定 ID，顺序由列表确定。每页保存主栏及侧栏的有序栏目 ID，并可选择通栏。每个栏目只分配一次，布局里的 ID 必须能解析。纵向坐标和纸张页码由真实分页计算。 |
| 分页与内容生命周期 | 栏目起页和整栏同页按栏目 ID 保存。同一栏目可有多个条目前分页点，每个都复用栏目和条目的稳定定位结构。隐藏条目时保留分页点，恢复后生效。只含隐藏内容的计划页保留在排版设置里。删除、撤销和恢复同步处理引用。新建栏目时可以按模板默认栏位排入并明确标出。 |
| 模板切换 | 模板试穿可查看对手工安排的影响。单栏模板按计划顺序显示对应页面内容，侧栏内容进入主栏阅读流。同衡按现有中英镜像逻辑呈现。对布局限制和暂缓应用的设置提供明确提示。用户切回支持模板时，应能继续使用上次的布局配置。 |
| 兼容和备份 | 新版从原 Schema 校验旧稿和旧包，缺少布局计划时沿用自动布局。准确记录整库备份、单份可编辑文件、命名历史快照和投递快照使用的版式版本。旧客户端碰到无法表示的布局，应从包版本判断是否支持。布局仅在本地解析，现有 AI 事实输入沿用冻结规则。 |

## 分页引擎验证

隔离探针用实际分页函数重现了一个架构限制。把两个双栏段直接放进同一段分页输入时，后段会占用第一页已有的栏位输出，前段引用丢失。候选将每张计划页作为单独的实际测量和分页输入，再按计划顺序拼接，延续该页的溢出内容后进入下一张计划页。A4、Letter 的合成高度验证均输出四张物理页，20 个条目和双栏、通栏、双栏的顺序均完整。该验证用于布局模型评审，实际浏览器纸面、PDF 和跨版本读写按以下条目验收。 [分页函数探针](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/manual-layout-engine-probe.json>)

## 交互与 PDF 原型

隔离原型使用架构图谱、墨线 ATS 的实际渲染组件，以及 JDLens 的文字层与矢量 PDF 输出。1440 px 桌面的三个计划页产生六张纸。将语言栏从第 1 张纸的侧栏拖到第 6 张纸的主栏只需一次拖放，键盘从聚焦栏目到移栏完成实测六次按键，两种方式都把焦点留在移动的栏目。计划页直接显示它对应的实际页码。 [桌面整页](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/desktop-whole-page.png>) · [操作记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/manual-layout-browser.json>)

选择稳定的条目 ID 后，第二条工作经历从第 1 张纸移到第 2 张。试排可取消，应用后的布局可整次撤销、重做。开始新页、保持短栏目同页、在单栏与双栏之间试穿后恢复原栏位、增加空计划页及移除后合并栏目均在原型中核对。空计划页有排版入口，放入内容后才生成纸张。 [浏览器检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/manual-layout-browser.json>)

390 px 触控模拟将语言栏移入第 2 张计划页的通栏。切换到 Letter 后，选中栏目所在的纸页完整呈现在当前视口。从纸面返回排版，焦点回到该栏目的操作按钮。Letter 的纸面宽 358 px，页面没有横向溢出。独立工具核对了实际下载的桌面 A4 七页和手机 Letter 八页，17 个标记各出现一次，栏目的 PDF 页码和纸面一致，每页文字在物理边界内。 [手机定位](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/phone-letter-paper.png>) · [A4 文件](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/manual-proof-A4.pdf>) · [Letter 文件](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/manual-proof-Letter.pdf>) · [独立提取结果](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/independent-manual-pdf-geometry.json>)

原型在本次会话中保留试排和撤销记录。正式范围仍包括保存、备份、组装和历史恢复，以及其余模板的栏目定位、投递快照和跨窗口处理。产品裁决与正式契约评审按以下条目继续。

## 与逐条显隐和版本恢复的联合演练

同一工作栏设两个分页点，分别位于实际第 2、3 页。隐藏第一处分界条目后，第二处分界仍有效并移动到第 2 页。只含隐藏内容的计划页在排版设置中仍有位置，其内容恢复前无实际纸页。A4 从九页变为七页。与隐藏条目复用同一 ID 的项目及独立自定义小节保留。 [桌面 A4](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/A4-hidden.pdf>) · [页码核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/combined-pdf-verification.json>)

隔离联合草案复用本地资料库的修订检查和历史事务。恢复旧稿使用自动排版，再恢复此前的版本会一起找回页序、分页点和显隐状态。过期窗口的写入被拒绝。390 px 触控模拟从独立库恢复 ZIP 后，Letter 与桌面同为七页。点一次可定位原分页条目，再点一次回到原按钮。验证四份实际 PDF 的 28 页，文字和页码均与纸面对应。旧版读包仍接收 2.1、2.2 验收样例，并拒绝误标为 2.2 的新版包。此演练用于确定多分页点与显隐、历史及备份共存的规则。 [手机实拍](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/phone-letter-anchor.png>) · [检查记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/README.md>)

单份文件的隔离候选已在现有主线上复验。桌面 A4 的母版、定向稿及 390 px 触控模拟 Letter 的自定义稿，导入后各保持七页和相同的可见条目分布。刷新后恢复隐藏的工作经历，保留的分页点在第 2 页重新生效，手机 Letter 为八页。四份实际下载文件的独立核验覆盖 29 页。该证据供正式契约评审使用。 [文件复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/README.md>) · [独立 PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/single-file-pdfs.json>)

## 正式验收

1. 在桌面用鼠标和键盘移动栏目至下一页另一栏，在手机用触控完成同一个任务。记录从看见栏目到成功定位的操作，以及关闭布局后回到原条目和页码的过程。
2. 用带中英文、长条目、短侧栏和超页侧栏的虚构母版及派生稿，验证 A4、Letter、通栏、起页、条目前分页、溢出和同页提示。纸面、校样、结构定位和 PDF 的栏目、页码、正文需一致。对 PDF 实际文字和几何位置做独立核对。
3. 验证模板试穿取消、删除计划页后撤销、刷新和跨标签冲突、当前稿和旧命名版来回恢复、旧 2.0/2.1 数据以及新备份与单份文件。验收重复或悬挂引用、相同名称跨栏目、字体延迟、内容超过单页和资料迁移中断。

[产品决策请求](RESUME-EDITOR-DECISION-REQUEST.md) · [Reactive Resume 布局指南](https://docs.rxresu.me/guides/arranging-the-layout) · [v6.1.2 布局字段](https://github.com/reactive-resume/reactive-resume/blob/v6.1.2/packages/schema/src/resume/data.ts#L541)
