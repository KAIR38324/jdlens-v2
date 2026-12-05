# JDLens V2 集成状态（当前运营快照）

更新：2026-12-06。本页保留当前可执行状态，完整经过与原失败见文末归档。主持/root持续担任集成、桌面收尾负责人。

## 公开官网与投递演示（本地已验收，待发布决定）

11月28日完成用户本轮要求。官网候选 `e1c8ac55f5a2cf56a98424fc035c6ab77b6ce4cc` 通过独立复审，已本地合入 `2e2c80d54955b38c77b9846a48347b72f04bc63f`。改动集中在 `sites/public-guide/**`。官网工作树 `C:/Users/KAIR/.codex/worktrees/public-guide-site/JDLENS-V2` 在 `codex/public-guide-site`，干净。原建设背景见[计划](../plans/2026-10-29-public-guide-site.md)。

官网共24页，含16章、94个图文步骤。首页、导航、投递教程和搜索都可进入 `/demo/applications/`。表格、看板、日历和统计共享60条虚构记录及筛选。演示状态修改留在当前页面内存，刷新或重置恢复原始数据。关闭脚本或取数失败时保留静态统计。下载页已注明 alpha.2 目前需手动升级。

- 候选及合并后官网 build/check 通过，核对1300个内部链接及锚点、117条搜索索引和132份产物。合并后的产物中128份逐字节相同，4份脚本及样式差异仅为 Windows 换行。合并后在实际产物上复跑浏览器验收。
- Chrome 桌面及768、390、320px验收涵盖首页、导航、四视图联动、组合筛选、编辑时间线、重置、键盘、空态、教程搜索和截图放大。Edge 通过链接直达、减弱动效与详情键盘操作冒烟。Hallmark 渲染0 FAIL、0 REFLEX、0 WARN，独立复审的焦点、条形图尺度与计划预览数量均复测通过。与产品领域函数对比6组数据，漏斗、趋势、渠道转化和阶段停留一致。
- 合并前后根 `pnpm run check` 通过。首轮并发运行中契约客户端及扩展测试超时，串行重新执行仓库测试后全部通过，后续根检查复用了通过的任务缓存。
- 本机预览为 `http://127.0.0.1:4185/demo/applications/`，使用合并后的 main 构建。浏览器证据、渲染截图和测试日志在功能树 `sites/public-guide/output/site-qa/`。公开安装包、扩展 ZIP 和校验文件本轮均实测 HEAD 200。

用户本轮要求验收通过后考虑上线。现有 Sites 项目 `appgprj_6ae30b20ca4c81919d6645424bd815ff` 当前只有所有者可访问，版本数为0，尚无公网部署。若决定上线，沿用该项目和功能树中的托管清单，只将独立官网复制到 Git 外 `C:/Users/KAIR/.jdlens-local-test/public-guide-hosting` 后按 Sites 发布流程同步、发布并验收公网 HTTPS。本站部署范围限官网静态内容。

## 桌面本地测试与公开发行

**12 月 2 日新增七款中文简历预设。** 源码 `e9ce09e` 已进入本地主线，模板库共 22 款。网申单栏、校招实习、社招时间轴、研发技术、项目成果和白底、陶土两款作品集式简历可在母版向导及编辑器选择。作品集标题用本地思源宋体排版，导出的矢量 PDF 嵌入同一字体。双栏分页修复 `3f334ab` 将放不下的栏目标题和首条内容移动到下一页。详见[中文版式设计与验证](../design/resume-studio/CHINESE-RESUME-PRESETS.md)。

- 根 `pnpm run check` 通过，含 Web 776 项测试。生产构建的 Chromium 定向流程 4 项通过，覆盖向导、试穿、应用、撤销、刷新、两款作品集 PDF 及原 15 款长文分页。另以 1440、390 和 320 px 验证七款实时纸张和向导草稿恢复。
- 19 份实际下载的 PDF 通过纸张尺寸、嵌入字体、文本提取及边界检查。验证包含两款作品集的 A4/Letter 长文、291 字符链接、陶土色块灰度和改用黑体。证据目录 `C:/Users/KAIR/.jdlens-local-test/previews/2026-12-02-chinese-resume-presets/_qa/product`。当前交付为本地主线源码，现有 Windows 安装版需后续构建才能使用这批预设。

**12 月 2 日 DeepSeek 预设与本机连通性。** 新增 DeepSeek 配置预填 DeepSeek V4.1 Flash（`deepseek-flash`）和 `https://api.deepseek.com`，编辑已有配置时沿用已保存的地址与模型。源码 `117061d` 的 `pnpm run check` 通过，Web 736 项和设置页 26 项测试通过。变更已在本地主线验证，现有 Windows 试用包来自上一批源码。[DeepSeek 官方 API 文档](https://api-docs.deepseek.com/zh-cn/)

- 用当前 Windows 安装版的 Provider 模块复测时，本机系统 DNS 将 `api.deepseek.com` 解析为 `100.64.0.0`（运营商级 NAT 保留地址）。根地址和 `/v1` 均在请求发出前触发 `SECURITY_ENDPOINT_BLOCKED`。隔离探针为同一模块提供公网解析后，官方 `/chat/completions` 对空 Key 返回 HTTP 401。常规安装仍使用系统 DNS，Git 外独立试用入口的 TCP DNS 适配见[本机测试说明](../desktop/LOCAL-TESTING.md#本机-deepseek-的-dns-适配)。

**12 月 2 日桌面首页与母版实时预览。** 桌面启动先显示应用首页，点击「立即开始」进入工作台。母版向导第一步切换模板或 A4/Letter 时即时渲染真实纸张，第七步沿用同一渲染器供建档确认。空白草稿显示标注的版式示例，有内容后显示当前草稿。恢复到尚未选模板的旧草稿时，可以明确选中并保存默认模板。

- 干净主线 `bf3f173e55240cb06a26822275d0e889db8b037b` 的 `pnpm run check` 通过，Web 734 项、向导 24 项、Chromium 流程 7 项通过。实测 1440、390、320 px 的第一页均完整适配。隔离 Electron 使用同批生产运行资源、独立临时资料和备用本机端口，验证首页 → 工作台 → 母版预览。
- Windows 11 x64 本地测试包（内部版本 `2.0.0-alpha.2`、Authenticode `NotSigned`）位于 `C:/Users/KAIR/.jdlens-local-test/installers/2026-12-02-bf3f173e/JDLens-2.0.0-alpha.2-local-test-bf3f173e-x64-Setup.exe`。大小 `129108585` 字节，SHA256 `dbeb0db38fd38b07c96039459ce72725390f39c2f85483a111dad2566b74da88`。默认打包、ASAR、运行资源以及交付副本哈希校验通过。同目录含纸张预览实拍与 `SHA256SUMS`。新包仅交付本地试用。

**12 月 1 日母版向导修复与 Windows 测试安装包。** 第二步取消勾选「我暂时没有工作经历」后，会打开工作经历表单并保存草稿。定向测试复现旧代码取消失败，修复后向导 23 项通过。主线 `143297741bf7c8152252c335624525e22cf35b93` 的 `pnpm run check` 和生产构建上的 Chromium 回归通过。浏览器覆盖取消、刷新恢复、重新勾选及最终建档。

- 同一干净主线在独立构建目录执行默认 `pnpm run desktop:package`，安装器、ASAR、运行资源哈希与 Electron fuses 校验通过。测试包为 Windows 11 x64 NSIS、内部版本 `2.0.0-alpha.2`、Authenticode `NotSigned`，沿用现有 JDLens 安装身份。真实安装与覆盖升级由试用者验收。
- 仅本地交付 `C:/Users/KAIR/.jdlens-local-test/installers/2026-12-01-14329774/JDLens-2.0.0-alpha.2-local-test-14329774-x64-Setup.exe`，大小 `129101672` 字节，SHA256 `ed0b286ef5003befa71d3f7fe14a9ebe202b571844c2b4e353ce92e029205ad0`。同目录 `SHA256SUMS` 与交付副本实测一致。

**DOCX修复 PASS / REVIEWED / MERGED / LOCAL TEST READY；过程缓存清理完成。** 用户下一步在桌面“JDLens 本地测试版”（窗口标题含 **9bb57692**）进入资产库→导入文件→重新选择DOCX，人工校对后确认建档。旧安全失败任务不代表新解析结果，应创建新导入任务。用户反馈前不自动启动新功能或额外付费AI测试。

公开 Windows 版仍为 2.0.0-alpha.2。11月28日实测安装包 HEAD 200、大小129123862字节，alpha频道返回 HTTP 200、sequence 3，清单有效期至北京时间11月5日12:00:22。桌面更新器会拒绝过期清单，旧版应用内升级至 alpha.2 当前受阻，安装包仍可手动下载。本次核对复用已有本地产品验收证据。历史发布授权仅覆盖 alpha.2 批次，后续 GitHub 推送、应用发包或 OSS 变更各按对应授权执行。详见[发布记录](../desktop/RELEASE-ALPHA2.md)。

## 简历编辑器竞品对标

12 月 2 日由单个独立评审 Agent 对标 JDLens 主线 `b75631b` 与 Reactive Resume `v6.1.2`。JDLens 生产构建的 Chromium 实测覆盖 1440×900 桌面和 390×844 手机视口，七组操作全部通过，含编辑和撤销、排序和隐藏、22 款试穿、保存与刷新、自定义简历和 Letter 矢量 PDF。 [完整报告](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/report.md>) · [Reactive Resume 发行记录](https://github.com/reactive-resume/reactive-resume/releases/tag/v6.1.2)

Reactive Resume 通过托管公开浏览器入口核对模板切换和样例 PDF。正式编辑器需要账户，编辑能力以官方指南实拍和锁定标签源码核对。公开 ATS 触发样例请求，本次未取得检查结果。优先差距是纸面与表单双向定位、移动端预览和导出可见性、检查问题与 PDF 提取文字可定位。 [Reactive Resume 编辑器指南](https://docs.rxresu.me/guides/editor-overview)

用户登录 Edge 后，Terra 子 agent 用专用虚构样稿复测正式编辑器。证实桌面纸面点选直达表单、鼠标拖拽栏目及撤销、390×844 手机入口、检查定位与 PDF 文本解析、实际下载、命名版本与恢复前快照。两边样例内容不同，比较操作路径。姓名修改后解析文本更新，未验证纸面图像的即时重绘。 [登录内复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/reactive-live-interactions.md>)

**12 月 3 日已恢复编辑体验对齐目标。** 第一批源码 `83f512e` 已在本地主线。1440 像素视口 A4 默认纸面从 485 像素增至 624 像素，工作台导航可展开。纸面与目录、表单按原条目 ID 联动，续页同名经历、键盘目录和文本选取均通过实测。320 与 390 像素首屏可达编辑、预览、结构检查和导出，手机改完可回原纸面位置，下载 PDF 含新内容。模板试穿与整张纸分区显示，可按栏数、用途及 ATS 风险筛选，试穿和取消零写入。

第一批的 Chromium 定向 7 项通过，覆盖 22 款试穿、白底与陶土在桌面及手机的整页显示、定位、触摸下载与键盘焦点返回。 [22 项验收清单](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/alignment-gap-checklist.md>) · [第一批浏览器证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-slice/2026-12-03/design/browser.log>)

**六项高优先体验已在本地主线验证。** `fe18a7c` 补齐手机整页展开、校样定位和编辑器内下载。校样中的分页警告跟到条目的实际页码，包括栏目标题与条目分开的情况。首项阻断可直接打开校样，修正后可在原编辑器下载。校样按实际 PDF 文件中的操作顺序读取文字。白底与陶土的混排样例将英文名完整保留在一行。栏目排序反馈包含新位置，工具栏可撤销。

主线实现的 `pnpm run check` 通过，Web 776 项。Chromium 验证覆盖编辑工作台 18 项、自定义简历即时下载 1 项和结构操作 5 项，并复测快速下载时自动密度从标准转为舒展，文件名、正文、母版来源及导出记录均完整。Letter 的校样与下载文件逐字一致，A4 及两款作品集的矢量 PDF 同批复测。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-slice/2026-12-03/delivery/root-check.log>) · [结构回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-slice/2026-12-03/delivery/verified-rs2-browser.log>) · [定制稿即时下载](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-slice/2026-12-03/delivery/derived-export-verified.log>)

**条目内编辑与排序已在本地主线验收。** `a5076d0` 增加单条编辑视图。桌面点纸面直接进入对应条目，表单也可用「单独编辑」进入。位置栏显示所属栏目和条目，长要点可逐行输入。实测同名经历跨页仍按条目标识定位，返回后桌面表单和纸面各自保持原滚动位置。手机在第 3 页选中条目，两次点按进入，编辑后一次点按回到原页同一滚动位置，下载的 PDF 含修改。 [桌面返回记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/browser-final/editor-workspace-layout-pa-a752d-ty-across-pages-and-redraws-chromium/desktop-entry-return.json>) · [手机返回记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/browser-final/editor-workspace-layout-to-daac3-rvives-editing-and-download-chromium/mobile-entry-return.json>)

内置栏目和自定义小节共用条目排序交互。拖拽显示插入线和目标序号，跨栏目投放保持原顺序。键盘和菜单排序后，焦点跟随移动的条目。Chromium 在 390 像素视口模拟触控拖拽，靠近边缘只滚动编辑区，松手后新顺序写入本地，刷新结果一致。桌面复测了纸面同步、撤销、重做与表单选中文字时的拖动。 [桌面插入线](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/browser-final/editor-workspace-layout-na-81d89-g-retains-the-moved-control-chromium/entry-drop-after.png>) · [手机边缘拖动](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/browser-final/editor-workspace-layout-to-02819-ves-the-visible-entry-order-chromium/mobile-entry-edge.json>)

本轮整仓 `pnpm run check` 通过，Web 776 项。完整 Chromium 回归 60 项通过，其中 15 款定制简历模板各走过 A4 和 Letter 实际 PDF。最后一版构建复跑 27 个编辑、试穿、校样和下载场景，全部通过。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/root-check-final.log>) · [完整浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/browser.log>) · [最终构建复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-editing/2026-12-03/browser-final.log>)

**本地保存、纸面状态和试穿分页已在本地主线验收。** `c8708b7` 将本地保存与纸面更新分别显示。暂停本地字体请求后，正文完成保存，PDF 对话框等待纸面就绪。恢复请求后纸面和实际下载的文件都包含最新正文。另一次普通姓名修改在 31 ms 反映到纸面，694 ms 完成本地保存。真实写入失败时会显示草稿仍在，重试后刷新保留输入。 [状态时间记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-state/2026-12-03/delivery-browser/editor-workspace-layout-lo-ee5c4-elayed-font-and-a-live-edit-chromium/paper-and-local-save.json>)

样式栏按纸张与适页、字体与间距组织控件。字号支持 0.5 pt 步进，旧设置 14.25 pt 可继续显示与选择。纸面旁的说明可以展开查看模板参数及 ATS 提示。应用与试穿分别显示实际纸型和页数，续页起点可跳到生成纸面中的栏目或条目。长样例同时调整纸型、字号、行距和边距，实测从 A4 的 5 页变为试穿 Letter 的 13 页。手机浏览器触控模拟能完整显示所选第 2 页并同步页码。取消试穿零写入，恢复模板样式可预览、应用与撤销，旧样式元数据保留。 [桌面对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-state/2026-12-03/delivery-browser/editor-workspace-layout-st-84f9d-tarts-and-restores-defaults-chromium/style-paging-comparison.png>) · [手机续页](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-state/2026-12-03/delivery-browser/editor-workspace-layout-to-2eeaf-return-to-the-current-trial-chromium/mobile-style-continuation.png>)

整仓 `pnpm run check` 通过，Web 776 项。浏览器扩展回归先通过 66 项，覆盖 22 款零写入试穿和 15 款的 30 份 A4/Letter 矢量 PDF。修正旧资产库按钮定位与保存失败提示后，交付构建复跑 10 个重点场景全部通过，含受控字体延迟、保存失败重试、跨标签冲突、取消离开、手机续页、校样和实际下载。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-state/2026-12-03/delivery-root.log>) · [扩展回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-state/2026-12-03/verified-browser.log>) · [交付构建复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-state/2026-12-03/delivery-browser.log>)

**条目复制与就地恢复已在本地主线验收。** `5b4fd05` 在内置栏目和自定义小节增加「复制条目」。副本紧跟原条目并打开单条编辑，返回时焦点回到打开菜单的位置。删除后可在附近恢复，通过仍在的相邻条目确定位置，保留随后对其他条目的修改和排序。恢复入口沿用当前会话的撤销历史。实测同一条目两次删除后倒回较早的删除、全局撤销重做、栏位已满后腾出位置和旧档可选栏目。手机浏览器模拟两次点按打开副本，一次点按恢复原条目。 [桌面恢复](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-recovery/2026-12-03/browser-final/editor-entry-actions-keybo-5a1da-r-edits-order-and-A4-export-chromium/desktop-inline-recovery.png>) · [手机恢复](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-recovery/2026-12-03/browser-final/editor-entry-actions-touch-4f73a-without-changing-the-source-chromium/mobile-inline-recovery.png>)

整仓 `pnpm run check` 通过，Web 776 项、Domain 303 项。生产构建通过 Chromium 回归 42 项。编辑后的母版和派生稿刷新后均保留恢复内容。派生稿的来源快照与母版本地记录分别和编辑前一致。独立 PDF 工具从下载文件提取出两条目标经历，确认母版为 A4、派生稿为 Letter。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-recovery/2026-12-03/root-check-final.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-recovery/2026-12-03/browser-final.log>) · [A4 提取文本](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-recovery/2026-12-03/recovered-master-a4.txt>) · [Letter 提取文本](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-recovery/2026-12-03/recovered-custom-letter.txt>)

**中英混排和长字段已在本地主线验收。** `4e93276` 让纸面上的网址优先沿路径、参数和锚点折行，特别长的单段及公司名在栏内继续折行。中英姓名在可用宽度足够时保留完整英文姓名，陶土作品集的虚构样稿由三行变为中文一行、英文一行。墨线样稿的无空格公司名最大横向越界由 649.78 CSS px 降到 0。真实 PDF 保留纸面的断行和可提取文字。同一行、同样式的姓名仍作为连续文字写入。独立 PDF 排版的超长联系方式跨页后，正文从后续可用位置开始。 [旧版浏览器复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-fields/2026-12-03/baseline-browser.log>) · [独立 PDF 排版复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-fields/2026-12-03/baseline-fallback-edges.log>) · [最终 PDF 文字与位置](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-fields/2026-12-03/verified-pdf-check.json>)

整仓 `pnpm run check` 通过，Web 780 项，含 22 款的 A4/Letter 输出检查。Chromium 的 79 个独立场景均有通过记录，含 15 款派生简历各走一次 A4 和 Letter 下载。完整回归通过 78 项，手机试穿测量改为在纸页可见后读取宽度，和两款主题色的姓名文本检查共复测 8 次通过。最后的测试等待调整通过 Web lint 和 typecheck。用虚构样稿实测桌面陶土 A4 5 页及 390 px 触控模拟墨线 Letter 3 页，独立工具核对全部页的尺寸、文字边界、姓名、两条完整网址及首尾经历。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-fields/2026-12-03/root-check-final.log>) · [扩展回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-fields/2026-12-03/browser-delivery.log>) · [稳定性复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-fields/2026-12-03/final-rechecks.log>)

**岗位对照和逐条写作建议已在本地主线验收。** `86a33e6` 从工作经历和项目经历的要点区打开本地岗位对照。可查岗位原文、区分关键词出现的位置，并跳到匹配的要点。主动生成时，发给 API-02 的简历事实限于当前要点和其中已写到的相关用语。手机先展示可采纳的建议，待核对内容可展开。采纳只替换所选要点，可撤销、重做和刷新恢复。

整仓 `pnpm run check` 通过，含 Web 785 项。最终构建通过 3 项定向 Chromium 场景和 69 项编辑、模板与导出回归。虚构回包验证了跨要点迟到、引用不符和 E3 追问。独立 PDF 工具核对桌面母版 A4 和手机定制稿 Letter 的实际尺寸及改写文字，定制稿仍指向原来源快照。冻结契约树为 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-jd-writing/2026-12-03/delivery-root.log>) · [写作定向](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-jd-writing/2026-12-03/delivery-writing.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-jd-writing/2026-12-03/delivery-regression.log>) · [PDF 独立核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-jd-writing/2026-12-03/delivery-pdf-verification.json>)

**旧简历栏目显隐已在本地主线验收。** `43c29d0` 修复了旧构建把标记隐藏的个人总结和自定义小节放入 PDF 的问题。编辑器、纸面分析、组装与导出统一读取已保存的栏目显隐。个人总结可在隐藏时继续编辑。手机实测从旧的整组隐藏状态恢复单个小节、撤销和重做，并在刷新后恢复书写和显示状态。校样文字与实际下载文件一致，独立预览走同一份可见内容。 [旧版 PDF 复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-section-visibility/2026-12-03/baseline-browser.log>) · [最终 A4 与 Letter 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-section-visibility/2026-12-03/delivery-pdf-visibility.json>)

整仓 `pnpm run check` 通过，Domain 309 项、Web 785 项。84 个扩展浏览器场景都有通过记录，其中 83 项同轮通过，1 项先恢复旧样例的隐藏小节再通过。最终构建复跑两项显隐和该条目编辑场景，3 项均通过。并发门禁中的 7 项超时在串行复核和最终整仓检查均通过。冻结契约树为 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-section-visibility/2026-12-03/root-check-verified.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-section-visibility/2026-12-03/visibility-regression.log>) · [最终浏览器复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-section-visibility/2026-12-03/delivery-browser.log>)

逐条显隐已按 CCR-15 重新生成 2.3 草案。九份 Schema 和生成工件的两次清单哈希一致，19 项隔离检查覆盖三类简历、投递快照、组装任务、新旧历史同包和旧版拒收。实际 API-13 入口接受按可见事实投影后的 2.1 请求。A4 和 Letter 原型 PDF 的独立文字提取确认同 ID 的其他栏目仍保留。 [契约草案](RESUME-ENTRY-VISIBILITY-CCR-DRAFT.md) · [结构与 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-candidate-verification.json>)

回退原型在 Chromium 复用真实 2.2 生产入口。复制并核对 15 个表，源库清理后注入错误并成功回退。切换后 2.2 重开为空库，可恢复切换前的备份并继续编辑，同时 2.3 原型库的显隐和新版历史仍能读出。产品范围及回退方式待裁决，精确契约待批准。 [原生库验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-native-rollback.json>)

**单份可编辑简历已在本地主线验收。** `4fa7375` 复用冻结的备份 ZIP。从编辑器或资产库可导出母版、定向稿、自定义稿。包内保留正文、已应用版式、隐藏内容及必需来源，下载前列出将带走的母版和岗位。编辑器可以导出保存失败后仍在内存中的草稿。资产库先校验并预览后导入，相同来源可复用，存在差异的来源随文件另存。复制和搜索索引写入同一事务，原有记录保留。跨标签变化会刷新计划并等用户确认。

整仓 `pnpm run check` 通过，Web 785 项、Local Data 237 项。扩展浏览器回归共 90 项，88 项同轮通过。旧离线场景在展开导航后复测通过。离线导入后打开编辑页的失败由新文档导航修复。最终生产构建 9 项通过，恢复连接后打开并编辑的场景另重复 3 次通过。320 px 触控模拟走过文件选择器、导入和打开编辑器，390 px 触控模拟复核来源快照和 Letter 下载。独立工具核对 A4 与 Letter 的实际文件尺寸及可提取文字。冻结契约树为 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-single-resume/2026-12-03/final-root-check.log>) · [扩展回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-single-resume/2026-12-03/delivery-regression.log>) · [最终生产构建](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-single-resume/2026-12-03/verified-production-browser.log>) · [重连重复验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-single-resume/2026-12-03/reconnect-repeated.log>) · [PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-single-resume/2026-12-03/verified-pdf.json>)

**恢复备份时的跨标签保护已在本地主线验收。** `b976b5e` 修复修订号与时间一致时，旧编辑器覆盖刚恢复的正文及版式。编辑器存储事务核对打开时的完整版本。发生冲突时暂停保存，用户可对照差异、另存内存草稿并载入恢复稿。独立 PDF 预览补写导出记录时也核对在事务前读到的版本。

原构建的合成备份会被旧标签页覆盖，产品回归确认覆盖已被阻止。最终整仓 `pnpm run check` 通过，Web 786 项，Local Data 237 项。首轮两项旧编辑器用例超时，收紧 Turbo 并发后按原断言重跑通过。最终生产构建 35 项 Chromium 通过，含整库数据中心、编辑器和单份文件。桌面合并可保留现稿副本，390 px 触控模拟全量替换后可继续编辑，刷新保留草稿及母版来源。Poppler 独立核对实际下载的两份 A4、Letter 的纸张尺寸和正文，旧标签草稿文案从恢复稿的文件中排除。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/root-check-final.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/browser-verified.log>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/verified-restore-pdf.json>)

**保存冲突的双稿纸面对照已在本地主线验收。** `ba7f25c` 让「查看差异」显示草稿和存储版本各自的实际模板、纸型和分页。1440 px 桌面两张纸各约 524 px，从一次差异选择准确定位到两份稿第 2 页的同名经历。390 和 320 px 触控模拟可在原位切换稿件、调整观察尺寸，解决冲突的按钮始终在视口内。选中隐藏的摘要时，纸面会提示该版本未显示此处。 [桌面对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser/editor-restore-conflict-a--ea042--replaced-by-an-open-editor-chromium/same-revision-conflict.png>) · [320 px 触控对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser/editor-restore-conflict-to-bac7f--editing-its-restored-paper-chromium/narrow-paper-comparison.png>) · [桌面测量](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser/editor-restore-conflict-a--ea042--replaced-by-an-open-editor-chromium/desktop-comparison.json>) · [触控测量](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser/editor-restore-conflict-to-bac7f--editing-its-restored-paper-chromium/mobile-comparison.json>)

确认前复核用户看到的完整存储版本。同修订号的第二次恢复会刷新对照并保留草稿，用户重新确认后才能继续。原稿被移除时，可另存并打开草稿副本。页面隐藏时保持暂停保存。整仓 `pnpm run check` 通过，含 Web 792 项。扩展浏览器回归通过 48 项，最终生产构建通过 3 项定向场景。独立提取核对桌面 3 页 Letter 和触控模拟 1 页 A4 下载文件的正文、隐藏内容与页面边界。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/final-root-check.log>) · [扩展回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/extended-browser.log>) · [最终生产构建复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser.log>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-final-pdfs.json>)

**整库合并已绑定确认时的完整资料。** `fb608cb` 在重新检查和写入事务内均核对本机稿与备份稿的内容。两个时间点均复现了相同修订号及时间的不同正文被覆盖。修复后会刷新核对、清除过期选择，并允许用户重新确认。整仓 `pnpm run check` 通过，Local Data 239 项、Web 792 项。生产构建 15 个 Chromium 恢复、编辑与导出场景通过。离线重连首轮因独立 Web 服务的健康接口返回 404，按仓库的 E2E 构建配齐模拟 API 后单独复测通过。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/merge-root-verified.log>) · [双窗口回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/merge-production-browser.log>) · [离线复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/merge-reconnect-verified.log>)

**CCR-15 简历命名历史和旧版回退已在本地主线验收。** `8f30867` 冻结本地 2.2 扩展，`d7a0a02` 交付本地版本与可恢复迁移，`37bac0a` 接入编辑器和数据中心。母版、定向稿与自定义稿均可保存命名版本。桌面并排对照，手机切换稿件。恢复会在同一事务保留「恢复前」版本并更新稿件，完成后直接回到可编辑视图。删除历史或整份稿件会复核选中的记录。 [获批范围与验收](RESUME-VERSION-HISTORY-CCR-DRAFT.md) · [桌面纸面对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-browser-final/resume-history-desktop-pro-26e3f-exports-both-backup-formats-chromium/history-two-papers.png>) · [手机纸面对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-browser-final/resume-history-desktop-pro-26e3f-exports-both-backup-formats-chromium/touch-history-letter.png>)

首次启用须重新选择已下载的 2.1 兼容包，核对内容与当前资料后切换。正式代码在真实 Chromium 中拦截了另一窗口修改后尝试使用过期兼容包的操作。源库清除后注入切换指针写入失败，原资料仍可重开，重试成功。恢复旧稿时注入一次索引写入失败，正文及历史事务同时回退。合并保留不同的本机稿时明确显示留在 ZIP 的版本数。清除两代资料时保存清除意图，重开可完成中断操作。 [生产浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-browser-final.log>) · [本地故障与生命周期验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-native-data-tests.log>)

旧 alpha.2 与最终主线生产运行资源复用同一个隔离 Windows 资料目录，涵盖四次启动。新版导出 2.2 完整包和最新的 2.1 兼容包。旧版重开显示空库，接受 2.1 后三类稿件均可打开。旧版下载的实际 PDF 提取到最新正文，随后重开新版仍可查看命名版，并可检测旧版库中恢复的记录。桌面 A4、手机 Letter 和旧版回退的三份 PDF 经独立提取核对。该批交付本地主线源码。 [Windows 往返](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/product-history-desktop.json>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/product-history-pdfs.json>)

最终 `pnpm run check` 通过，Web 792 项、Local Data 245 项。冻结契约检查 32 项通过，生成的 264 个工件两次生成字节一致。生产 Chromium 通过 13 个历史、旧包与恢复场景，以及 6 个编辑器界面回归场景。合成长档案含 32 条历史时，正式导出能在原资源限制内完整读回，超出容量时拦截。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-final-root-check.log>) · [冻结契约](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/approved-contracts-check.log>) · [生成一致性](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-final-generation.log>) · [编辑器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/history-workspace-regression.log>) · [容量核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/product-history-capacity.json>)

**长简历 2.1 备份修复已在本地主线验收。** `9bf504b` 修复了合法内容导出后因自身压缩比过高而无法导入的问题。导出用同一归档读取器校验，在超过压缩比时将清单作为 ZIP 的未压缩条目写入。独立资料库先核验、再恢复，同一份简历的 ID 和全部字段一致。修复沿用原格式、哈希和读取限制。整仓 `pnpm run check` 通过，Local Data 246 项、Web 792 项。生产 Chromium 18 项通过，覆盖正常和长备份、旧资料、单份可编辑文件以及历史恢复。 [复现样稿](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/long-baseline.json>) · [修复后数据核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/long-fixed.json>) · [浏览器](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/long-browser-green.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/long-root-final.log>)

**六款模板的纸面分栏已在本地主线验收。** `10da86a` 从「样式 → 纸面分栏」选择侧栏位置和 22% 至 48% 的宽度。试穿时两栏的实际位置和页数同步，取消零写入，应用后可撤销、重做和刷新。续页起点标明主栏和侧栏。原构建把 24 条长技能挤在同一页，16 条的底部越过页界。修复后 24 条分布在四页，纸面和下载 PDF 的每一条均在页内。旧版 Web 构建实测可导入、保存正文并再导出带侧栏设置的备份。 [原构建复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/browser-layout-only/editor-sidebar-layout-narr-873a1-r-continuation-on-the-paper-chromium/sidebar-entry-pagination.json>) · [实际纸面和 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/verified-sidebar-pdf.json>) · [旧版备份往返](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/sidebar-legacy-backup-proof.json>)

**中英姓名分组同步修复。** 390 px 的陶土作品集实测原布局把合成姓名「欧阳嘉宁」拆行。最终版在中文名和英文名之间分行，单个姓名放得下一行时保持完整。实际 A4 文件独立提取为「欧阳嘉宁」和「Alex Chen」两行。最终整仓 `pnpm run check` 通过，Web 788 项。分栏版扩大回归 61 项全部通过，覆盖 22 款试穿、打印、保存冲突和派生简历的 A4/Letter 导出。最终生产构建再实测 6 项，含姓名、六款侧栏、长栏续页、390 px 触控及打印。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/delivery-root.log>) · [扩展回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/browser-regression.log>) · [最终生产构建](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/delivery-browser.log>) · [最终姓名 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sidebar/2026-12-03/mixed-name-pdf-proof.json>)

**长稿分页和滚动换纸已在本地主线验收。** `275671c` 移除固定的分页迭代截断，遇到无法分配的异常测量时显示排版错误。旧构建的 A4 单栏和 Letter 双栏均遗漏 225 条中的最后 25 条。修复后生产构建实际下载 A4 225 页、Letter 226 页，两份文件各有全部 225 条，逐条顺序及全部文字边界经独立 PDF 工具核对。 [旧构建复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/pagination-before.json>) · [最终构建](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/final-long-pdf/pagination-after-pdf.json>) · [PDF 文字和边界](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/independent-long-pdf-geometry.json>)

`5c42151` 修复了滚到后续页时应用将首页网址软换行标记误判为越界的问题。390 px 视口下，同一份稿件在切换 Letter 后可直接导出，PDF 保留网址和尾条经历。整仓 `pnpm run check` 通过，Web 796 项。首轮浏览器回归发现同衡单语用例仍调用旧模板下拉框，改用现行试穿入口并核验保存后，最终生产 Chromium 39 项全部通过。 [浏览器错误复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/browser-wbr-red.log>) · [最终整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/final-root-check.log>) · [生产浏览器](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/final-browser.log>)

**手工分页在隔离浏览器原型中验证。** 逐张计划页使用实际纸面和 PDF 组件。1440 px 桌面的一次拖放将语言栏从实际第 1 页侧栏移到第 6 页主栏，键盘定位后六次按键完成移栏并保持焦点。验证了条目起页、整栏同页、通栏、删除计划页时合并栏目、试排取消及应用后的撤销重做。390 px 触控模拟换用 Letter 后可在视口内找到刚移动的栏目，并返回原栏目按钮。A4 七页、Letter 八页的两份实际 PDF 通过独立文字和坐标检查。正式保存、备份、历史和跨版本兼容待产品裁决及契约评审。 [手工排版决策请求](RESUME-MANUAL-LAYOUT-DECISION-REQUEST.md) · [浏览器记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/manual-layout-browser.json>) · [PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-manual-layout/2026-12-03/independent-manual-pdf-geometry.json>)

**简历网址检查与 PDF 跳转已在本地主线验收。** `94ed200` 在基本信息提供「打开链接」，键盘可进入独立标签页。编辑保存后刷新，独立预览下载的 PDF 使用新网址。正式填写在链接字段内的 HTTP 和 HTTPS 网址，每一行都能跳转到完整目的地。旧稿中带账号的地址和仅出现在标签里的网址按文字输出。模拟 Windows 桌面桥接时，编辑器按外链规则展示 HTTPS 打开入口，HTTP 地址可在下载的 PDF 中打开。 [原构建复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/baseline-browser.log>) · [最终操作复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/targeted-browser.log>)

整仓 `pnpm run check` 通过，含 Web 789 项。最终生产构建通过 4 项定向和 63 项 Chromium 回归，其中 30 份派生稿遍历 15 款的 A4 和 Letter 下载。4 份定向下载由 PyMuPDF 和 Poppler 独立核对 32 处点击区域，两份长链接样稿和画面测量的最大偏差小于 0.01 pt。4 份均通过实际 API-03 的 multipart 导入。冻结契约树为 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/delivery-root.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/browser-regression.log>) · [实际文件核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/verified-downloads.json>) · [重新导入](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/verified-api03.log>)

**中文输入法待选文字已在本地主线修复。** `76c60ee` 让拼音候选只显示在正在编辑的输入框内。原构建等待超过自动保存时间后，纸面出现待选拼音且本地 revision 从 1 变成 2。新构建同一阶段保持 revision 1，确认选词后同步纸面和资料库。原生 Chromium 测试覆盖个人总结、简历名称、要点换行和撤销。整仓 `pnpm run check` 通过，Web 796 项。生产 Chromium 两轮共 48 项通过，涵盖可编辑文件、网址导出、跨标签冲突和历史恢复。 [旧构建](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/ime-before/editor-workspace-layout-Ch-88e3d-t-after-composition-commits-chromium/ime-pending.json>) · [修复后](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/ime-final-browser/editor-workspace-layout-Ch-88e3d-t-after-composition-commits-chromium/ime-pending.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/ime-root-check.log>) · [编辑及历史回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/ime-final-browser.log>) · [网址及冲突回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/ime-contact-and-restore.log>)

**局部文字格式已通过隔离原型验证。** 摘要、工作及项目要点可用粗体、带显示文字的链接和顺序编号。桌面键盘与 390 px 触控模拟共六组操作通过。手机换 Letter 后纸面宽约 330 px，查看纸面、下载和返回原选区均各需一次点按。独立工具验证了两份实际 A4/Letter PDF 的文字、粗体、编号和 7 个链接区域。两版冻结校验器保留普通星号和方括号，格式数据、命名历史及备份行为待产品裁决和正式契约评审。 [原型复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/README.md>) · [独立 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/inline-independent-pdf.json>) · [局部格式决策请求](RESUME-EDITOR-DECISION-REQUEST.md#局部文字格式的首批范围待裁决)

**简历日期写法已在本地主线验收。** `ccb2b37` 在「样式 → 日期写法」提供模板默认、数字、中文年月及英文日期。已有具体日期时，三种明确写法都可呈现到日。桌面预览可试穿、取消、应用、撤销及重做。390 px 触控模拟下，定制稿的双语纸面两栏统一使用所选写法。恢复的旧稿可显示原先的年份，清除月份时按仅年份保存。 [桌面试穿](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/targeted-browser/editor-date-format-trials--c0ad3-o-reload-proof-and-download-chromium/date-style-desktop.png>) · [旧稿编辑及手机试穿](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/targeted-browser.log>)

整仓 `pnpm run check` 通过，含 Web 791 项。最终生产构建通过 3 项日期定向、39 项浏览器回归和 1 项校招向导。新版恢复由旧版 Web 编辑并重新导出的备份后，能读到具体年月日及已选写法。在该样稿上，22 款分别试穿 A4 和 Letter，44 次测量的日期文字均在纸页内。独立工具核对了中文 A4、手机定制稿 Letter 和旧版往返后从独立预览下载的 A4。冻结契约树为 `6ab133c8cdc3d18eb0d104d7c668d33140abcfbe`。 [整仓检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/root-check-final.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/browser-regression.log>) · [向导回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/wizard-browser.log>) · [旧版备份往返](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/date-legacy-backup-proof.json>) · [44 次纸面测量](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/date-template-matrix.json>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-date-format/2026-12-03/verified-date-pdf.json>)

**只读投递分享已完成本机原型验证。** 可确认联系方式、有效期和可选口令后生成固定版本链接。手机收件人可阅读并一次点按下载，390 px 视口的 A4 纸面宽 366 px。两份实际 PDF 与发送前确认文件逐字节一致，并核对了两种纸型、末条经历、隐藏备注和选中的联系方式。撤回使旧链接和已打开页面的后续下载失效。另一个版本继续可读，到期后清除密文。六组浏览器用例、六组传输测试和整仓 `pnpm run check` 通过。正式服务、密文保留与撤回管理属于 PRD §19 Major 决策。 [复验记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-readonly-sharing/2026-12-03/README.md>) · [独立 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-readonly-sharing/2026-12-03/pdf-verification.json>) · [产品决策](RESUME-EDITOR-DECISION-REQUEST.md#只读投递分享待-major-决策) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-readonly-sharing/2026-12-03/root-check.log>)

**逐条显隐与手工分页的联合演练已通过。** 同栏目两处分页点的 A4 共有九页。隐藏其中一条及另一计划页的唯一条目后为七页。其余同 ID 条目和第二个分页点仍呈现。恢复旧稿回到自动排版，从恢复前版本能找回原分页和显隐。跨窗口旧修订写入被拒绝。导入联合备份后，390 px 触控模拟与桌面共用同一份七页 Letter 排版。独立核对四份实际 PDF 共 28 页和 2.1、2.2 读包。整仓 `pnpm run check` 通过。联合草案局限于隔离演练资料，正式持久化及契约待裁决。 [演练证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/README.md>) · [旧版兼容与引用检查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/combined-original-reader.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/root-check.log>)

**单条经历自动续页已在本地主线验收。** `25e52bd` 将可拆分的超页经历按完整要点续页。旧版在桌面 A4 和手机 Letter 都将同一条 64 要点的虚构项目挤在一页并阻断导出。修复后，桌面点续页可进入原条目，390 px 触控用两次点按进入，均可返回原页。校样指向首次续页。墨线 ATS、架构图谱和陶土作品集的三份实际 PDF 共 27 页，独立核对应有的中文和英文、顺序、逐页分布与纸张边界。单个要点超过整页时仍可在校样中定位并修正，修正前会阻止导出。 [浏览器与文件证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-entry-pagination/2026-12-03/README.md>) · [独立 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-entry-pagination/2026-12-03/pdf-independent.json>)

整仓 `pnpm run check` 通过，Web 796 项。64 个 Chromium 场景均有通过记录，其中 63 项首轮通过，包括命名历史、2.1 兼容包和写入回滚。另一项更新过时的警告定位后，随 5 项导出场景复跑通过。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-entry-pagination/2026-12-03/root-check.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-entry-pagination/2026-12-03/final-browser.log>) · [导出复跑](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-long-entry-pagination/2026-12-03/m3-recheck.log>)

**长经历已能从首张纸的剩余空间起排。** 12 月 3 日验收的本地主线 `f37323f` 按完整要点利用当前页余量。虚构混排样稿的墨线 ATS A4 首张纸由 0 条要点增至 10 条，总页数 6 → 5。390 px 触控模拟的架构图谱 Letter 增至 4 条，总页数 8 → 7。陶土作品集首张纸增至 3 条。作品辑按卡片自身内容测量，解决相邻短卡片被拉高后误报超页的问题。 [实际首页对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-sheet-fill/2026-12-03/final-first-page-comparison.pdf>)

四份下载文件共 30 页，每份均保留 64 条中英文要点。独立工具核对内容、逐页位置和物理边界。定向浏览器 5 项及扩展 Chromium 65 项在各自一轮全部通过。整仓 `pnpm run check` 通过，含 Web 799 项测试。 [PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-sheet-fill/2026-12-03/final-independent-pdf.json>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-sheet-fill/2026-12-03/regression-browser.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-first-sheet-fill/2026-12-03/root-check.log>)

**编辑导致重新分页后可回到原要点。** `1133ab5` 让「返回纸面」追踪原来读的要点。向 54 条虚构要点前插入 32 条后，桌面墨线 ATS A4 从第 3 页回到第 5 页，390 px 触控模拟的架构图谱 Letter 从第 4 页回到第 7 页。手机还改写了选中的要点。两处回到视口原位的误差均小于 1 px，焦点回到原触发处。两份实际 PDF 与浏览器页码一致，各保留 86 条要点。 [复现与操作记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-return-after-reflow/2026-12-05/README.md>) · [实际 PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-return-after-reflow/2026-12-05/final-independent-pdf.json>)

生产 Chromium 扩展回归 44 项全部通过。整仓 `pnpm run check` 通过，含 Web 799 项测试。 [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-return-after-reflow/2026-12-05/regression-browser.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-return-after-reflow/2026-12-05/root-check.log>)

**逐条显隐与手工分页的单份文件候选已复验。** 基于 `42c2d19` 更新隔离演练，整库的显隐、分页及历史恢复重新通过。补齐 2.3 单份可编辑 ZIP 的用途标记和范围检查。母版、定向稿与自定义稿导入独立资料库后各保留七页。390 px 触控模拟刷新后恢复一条隐藏经历，保留的分页点重新生效，资料变为八页。四份实际 PDF 共 29 页，独立核对了文字、纸型、边界和页码。 [复验记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/README.md>) · [实际 PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/single-file-pdfs.json>)

定向稿末步注入写入失败时，来源母版和岗位一并回退。候选离线导入 2.0 和 2.1。当前读包器在写入前拒绝 2.3 新文件及重新签校验值后错误标为 2.1 的文件。候选清单两次生成一致，整仓 `pnpm run check` 通过。本次提交记录评审证据。正式功能启用、回退和精确契约仍待裁决。 [候选清单](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/candidate/combined-manifest.json>) · [旧版读包](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/single-file-readers.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/root-check.log>)

**局部文字格式的保存和迁移已通过隔离验证。** 摘要及工作、项目要点可保存粗体、链接和编号。47 条要点刷新后保持原标识。旧稿、命名版及恢复前版本可往返。正式正文提案函数替换虚构词组后，保留旁边的粗体，移除原词组的链接。本地搜索和事实定位读取原文字段。390 px 触控模拟用独立资料库恢复整库与单份文件，确认前均为零写入。 [浏览器及版本记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/inline-storage-browser.json>)

四份 A4 和 Letter 实际 PDF 共 10 页，每份的 43 个编号均跨页延续。独立工具核对了全部 11 个链接区域、粗体及校样文字。候选读包挡住七份重算校验值的异常文件，以及两次整库与单份文件混用。正式读包器仍可读 2.0、2.1 和 2.2，并拒绝两个新文件及错误标成旧版本的副本。候选生成清单两次一致。主线 `pnpm run check` 通过，含 Web 799 项。正式契约评审前，复验范围限虚构母版和两款模板。 [复验入口](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/README.md>) · [PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/inline-storage-independent-pdf.json>) · [旧版读包](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/inline-legacy-readers.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/root-check.log>)

**长简历编辑时的纸面更新已加速。** `440534d` 先按原要点的位置估算长条目的分页点，再测量实际分片。86 条要点的四页 Letter 虚构稿在 390 px 触控模拟及 4 倍 CPU 限速下，输入到纸面就绪 P95 从 333 降到 201 ms，浏览器重新排版次数中位数从 30 降到 17。桌面同稿 A4 从 51 降到 38 ms，普通单页与复杂双页的 P95 均低于 20 ms。160 组确定性对照的切点、分片文字和尺寸一致。 [生产构建实测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/README.md>) · [分片对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/matching-cuts.json>)

两份实际下载的 A4 与 Letter PDF 共 6 页，保留每份全部 86 条要点及最后一次编辑。另四份来自不同模板的实际 PDF 共 30 页，逐页要点与上一版对应。Chromium 50 个场景通过，含试穿、纸面定位、校样、导出、历史与单份文件。整仓 `pnpm run check` 通过，含 Web 801 项。 [PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/profile-independent-pdfs.json>) · [四款模板分页](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/regression-independent-pdfs.json>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/verified-browser.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/root-check.log>)

22 项中 18 项通过、4 项部分通过。六项最高优先级流程均通过。逐条显隐、正文局部格式、手工分页和公开分享仍有待裁决的持久化或访问范围。 [逐项验收](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/alignment-acceptance-2026-12-03.md>)

## 已验证来源与证据

- DOCX 本机验收的产品来源为 main 快照 **9bb57692b1df727278adaf0e1630436eea79cb76**。当前源码以 Git HEAD/status 和上文近期变更为准。
- DOCX候选 **e89649c2b39c84c526868e85c52d3f1b6e8963b8**，仅API parser及两个自有测具，共3文件；本地业务merge **119896fbe17014d9fcb99538ad0378ce281ed1b3**。第85树 `C:/Users/KAIR/.codex/worktrees/docx-metadata-import/JDLENS-V2` / codex/docx-metadata-import，clean STOP。
- 原两误报：普通WPS customXml元数据被一概拒绝；关系XML整串正则把超链接External与另一条Internal图片错误配对。已改为忽略不消费的元数据、逐关系元素匹配；ZIP资源限制、宏/OLE/ActiveX、消费XML的DTD及真实远程危险关系防线保留，普通链接目标不访问。
- 候选完整根check native0/331.487s；精确主线9bb57692完整根check native0/133.195s，前后HEAD相同/clean。API205、Web733通过；缓存与实跑边界依原日志，不称全量无缓存。新回归旧6红2绿→8绿，连旧解析26绿。
- 独立有限复审8项/19次parse、0 Critical/Important/Minor；原两规则正控2红→2绿，网络canary先证活再确认解析0访问。主持全文核报告/测具及3源码SHA，复审STOP，不重开。报告SHA256 f0f9813c4f5d2e9967e937b34af2025790dbc370d10dcfdee4674b7583b318e1。
- 用户实际DOCX在最终快照API03进程内multipart注入HTTP200、**415ms、30块/1502非空白字符逐字哈希保留**、Schema通过；AI0次/业务写入0。本轮未外发个人文档验证AI结构化。真实编译parser SHA256 99361ef1f3a4cccf9074c9fbe307e54546dfc75749cebc97ca603879d348ca99。
- 详[DOCX有限复审](DOCX-METADATA-IMPORT-REVIEW.md)。主线原件 `temp/docx-main-review/`；实际文件安全计数在Git外 `.jdlens-local-test/docx-import/`，禁止输出或提交正文。

## 本机测试入口与资料

维护说明：[LOCAL-TESTING](../desktop/LOCAL-TESTING.md)。Git外根 `C:/Users/KAIR/.jdlens-local-test/`：

- `current.json` 指向 `snapshots/9bb57692-tcpdns-00719ad0-eaed-449b-8777-404ba89c82e2`；base runtime为 `snapshots/9bb57692-1793259848495/runtime`，两个目录均须保留。`current-before-docx.json` 保留旧08897086回退入口。
- 沿用 `profile-base/JDLens`，禁止重新seed、覆盖或当缓存删除。正式目录 `C:/Users/KAIR/AppData/Roaming/JDLens` 与测试目录独立。两入口共用31873端口，轮流打开；不擅杀未知进程。
- stage成功4911文件/148254561B/0links；11份desktop code等于旧入口，5份API模块仅已审parser变化；原guard/DNS身份及3份CSS/1份工作台chunk已绑定，见 `docx-runtime-bindings.json`。
- 真启动ready/visible=true、updates=false、非零窗口句柄。首次PID38172后退出，收尾重启PID38736；后续任何操作先核进程身份，不能凭旧runtime-status断言仍运行。主仓 `local-startup-after-cleanup.json` 保存实际收据。
- 正式profile清理前后289文件/32522805B、SHA256 **7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e** 未变；测试资料未重置。
- 原DeepSeek加密配置及Flash默认设置沿用；只对精确api.deepseek.com使用已审TCP DNS223.5.5.5、最长30秒缓存。原地址/TLS防线不变；不改系统DNS、hosts、Clash或SDP。Key不写脚本、argv、环境变量、日志或Git。

本次前次stage中断仅有日志头、无完成收据，恢复核无遗留进程后stage-resume成功。原日志保留，不能记前次成功。

## 过程文件清理结果

仅删除干净、已合并V2工作树中固定白名单内的可再生缓存：**52目录、5520文件、29166888097字节（约29.17 GB）**。未合并/历史dirty的10个候选目录跳过；全部源码、分支、85树、资料、Key、签名材料、安装包、运行快照及验收/失败原件保留。逐目标确认绝对路径、无重解析点、clean、已合并、Git无跟踪且忽略后删除；没有git clean/reset/stash。

清理后85树逐一核HEAD/status，除main运营文档外均与清理前相同。原件Git外 `cleanup-cache-result.json`、`cleanup-final-worktrees.json`；详[清理记录](../desktop/LOCAL-CLEANUP-2026-10-29.md)。不因删除缓存重复跑已闭门禁；后续构建会再生缓存。

## Git责任与历史未提交内容

/root维护 main 运营记录。已验收的官网功能树、已闭功能与复审树保持干净。恢复必须读 AGENTS、本页和主持手册并核 main、branch-vv、全部注册树 HEAD/status。只用 V2 仓，权限与实现权威仍为 PRD > 获批决策 > 冻结契约 > TRD。

11月28日核对时本地 main 为 `9fd7c07`、clean，`git ls-remote` 确认 GitHub main 为 `0930e6b`，相差110个本地提交（记录本次核对前）。Git 当前登记46树，44树可读取且干净，官网功能树有未跟踪的 `sites/`，另1条历史 `resume-assembly-ai-ui` 注册路径不是可读工作树，登记 HEAD `44babc47` 已在 main 历史内。本次以现场登记为准。

contracts当前tree **6ab133c8cdc3d18eb0d104d7c668d33140abcfbe**（含已批准CCR14本地增量）；不要将旧发行a289整树误作当前基线。此次DOCX未改contracts/锁/版本/前端/持久层/更新器。

10月29日的85树快照曾记录以下3项未提交内容。当前注册快照以11月28日核对结果为准：

- pre-uat-qa/e6020c9：两tracked改动 `apps/web/e2e/pre-uat-local-privacy.spec.ts`、`docs/prd-v2/PRE-UAT-QA-1-Delivery-Report.md`。
- rs3-review detached341dac0：untracked `apps/web/app/__tests__/rs3-review-pdf-parity.test.ts`。
- uat-a01-review detached56da57f：untracked `apps/web/scripts/uat-a01-host-probe.mts`、`uat-a01-jd-page-probe.mts`。

origin为私有GitHub jdlens-v2；本轮未推送私有源仓，云端资源未变更。线上alpha.2历史发布已闭，细节见[发布记录](../desktop/RELEASE-ALPHA2.md)。私钥及备份只在Git外 `.jdlens-release/production-20261020/`，禁止读出正文。业务仍Dexie/IndexedDB、API无状态。

## 已闭功能、未做范围与待办

以下完成项不重开审查：

- [编辑工作台](EDITOR-WORKBENCH-LAYOUT-INTEGRATION-REVIEW.md)：可调分栏、独立滚动/拖选/平移、母版入口、15模板临时预览、折叠样式栏及真实PDF贯通；最终候选04beb185已合入。
- [Markdown整篇导入](MARKDOWN-IMPORT-LOCAL-REVIEW.md)：.md/.markdown、UTF8整篇单块、20000码点/10MB明确上限、按中英MD场景填写母版；候选025b4fb已合入。
- [导入母版表单](IMPORT-REVIEW-UX-REVIEW.md)：单列校对、原文收起、待补充内容保留；已合入。
- [PDF时延与碎字](PDF-AI-IMPORT-LOCAL-REVIEW-2026-10-24.md)、[引用修复](API04-EVIDENCE-REPAIR-LOCAL-REVIEW.md)：已合入；此前实际PDF成功15.126秒及连续25.887/23.047秒仅代表当次，不保证每次成功。
- [扩展交接](DESKTOP-EXTENSION-ONBOARDING-REVIEW.md)、[离线逐步图文演示](../desktop/LOCAL-DEMO-GUIDE.md)已完成；桌面演示89配图步骤及ZIP保留。AI演示预设响应已明确标注；关键视频按用户选择以后补。

真实干净 VM、完整原生 CU、读屏与物理打印、完整应用在线升级安装及全国网络等仍按各报告登记。编辑体验对齐按上文目标继续执行。

## 完整历史归档

[截至本次恢复的完整运营历史](INTEGRATION-STATE-ARCHIVE-2026-10-29-LOCAL-DEVELOPMENT.md)：**80481字节，SHA256 0fbc32b789241ca0487521749e7b1ea97653caf9e4d297eba39c397fdbe28fcb**，从原INTEGRATION-STATE逐字复制。此前10-19/10-21档案链接仍在其中。档案中的旧HEAD、正在处理、发布授权均只作历史，当前行动以本页、实际Git和实际原件为准。
