# JDLens V2 集成状态（当前运营快照）

更新：2026-12-19。本页保留当前可执行状态，完整经过与原失败见文末归档。主持/root持续担任集成、桌面收尾负责人。

## 12 月 19 日 模拟面试报告证据展示复核

**待修复验证。** 在 `0131805` 对应的产品上，使用隔离的虚构资料、本地模拟模型与真实 API 完成一次技术面试。API-12 返回的六项评分均引用本场回答，页面却对六项都显示「无法定位」。在单轮作答、建议结束、生成完整报告的流程中重现。界面把 `interviewTurn` 交给只接受 `resume` 的解析器，与 [CCR-12](M4-Contract-Decision-CCR12-Evidence.md) 规定的回答引用不符。

已分配原 `codex/rc-interview` 工作树在 `0131805` 基础上修复报告展示。需独立验证有效引用、错轮次、错误摘录与范围处理，并复测完整流程。此前动效验收及本地包记录保留，公开分发仍待验证。

## 12 月 19 日 2.0.0 交互动效与本地候选验收结论

**动效与功能回归 PASS / REVIEWED，Windows 仅通过本地制品和隔离运行检查。** `codex/rc-2.0.0-fixes` 和 `codex/release-v2.0.0` 指向 `305c27ce76b3312973500e13fa400a97fe4de0cd`，原有导航提交和功能修复历史完整保留。主树在同一产品代码上接续集成与[产品评审](RELEASE-REVIEW-2026-12-19.md)记录。此次动效无契约、存储或依赖变更。

合入后 `pnpm run contracts:check` 及主树强制无缓存 `pnpm run check` 全部通过。代码检查、类型、测试、契约和构建的任务数分别为 10、18、19、11、9。桌面 61 项、API 205 项、Web 852 项。对比最终候选，独立浏览器副本的 1,649 个输入逐字节一致。最终 Chrome、Edge、Firefox 和 WebKit 合计 44/44。曾因缓存路径不正确导致两种引擎未启动。WebKit 首次打开总览另有一次超时，原时限单独复测 3 次通过，随后四个浏览器同轮全部通过。

全量 Chromium 回归单进程无重试，71 份规格的 379 项功能与可用性检查通过，另 4 项性能和视图检查通过。预览更新、热双页导出、千条投递筛选渲染 P95 为 19.5、173.0、34.1 毫秒，首次加载字体的导出为 941 毫秒。另以 1,000 条样本核对 80 次投递视图切换，在窗口宽度 1280 与 390 像素下，选中标记最终偏移均为 0。

Windows x64 2.0.0 的 `desktop:package`、`desktop:smoke -- --verify-only` 与本地 `prepare` 均通过。源树干净，stable 更新配置核对通过。安装文件共 139,997,730 字节，SHA-256 为 `d9d7aa4294ccf868e305acc545a4455cfb9f191896c1f59a2f310c487b667e33`。从安装器提取的 5,021 个文件与打包测试目录逐字节一致。开发版 Electron 使用候选启动模块和包内运行文件副本，验证两份隔离资料、三次启动、动态偏好、建档、重启、合成密钥、A4 与 Letter PDF 和跨目录备份恢复。9 项生命周期、6 个模拟服务场景、只读资源检查均通过。

**待实际安装与分发验收。** 安装程序和主程序 Authenticode 状态为 `NotSigned`。仍需在干净的 Windows 11 x64 环境验证最终包的全新安装、alpha.2 覆盖及数据与测试密钥留存。公开前核对下载后的完整字节、正式签名清单与升级路径。当前没有推送、打标签、上传、切换分发源、签发清单、操作真实用户资料或覆盖安装。

## 12 月 19 日趋势图修复与动效负载验收

**`e015baf` PASS / REVIEWED，已合入 `305c27c`。** 受影响的是投递统计页。周组将窄屏卡片撑开，高度为百分比的柱子又因父级高度消失而无法显示。Astra Medium 修改统计组件的三处布局类及原视图测试，未改变数据统计、性能阈值或更新跟踪截图。独立 Light 使用 Chrome、WebKit 对照新旧版本并验证 12 周独立样本。320 像素的 Chrome 在渠道转化表内仍需横滑约 24 像素查看完整的 Offer 列，但整页不会移动。

独立构建包含 1,649 个与最终候选相同的输入。原性能和视图测试 4/4，预览、热导出及千条投递筛选渲染 P95 依次为 19.5、173、34.1 毫秒。在 13 种宽度下分别测试集中在当周的 1,000 条投递与分布在 12 周的样本。修复前非零周的柱高全部为零，修复后与统计数值相符。普通和减少动态模式共 40 个宽度与视图组合均无整页横向滚动。80 次切换后选中位置误差均为零，两种偏好的帧回调间隔 P95 均为 16.8 毫秒。

第一父提交差异限于 `ApplicationStatsView.tsx` 和 `m4-perf.spec.ts`，与独立验收提交之间仅有集成记录差异。修复候选与主树已合入，原发布候选仍在 `2eb9b73`。整仓复验、浏览器全量回归和新版 Windows 打包进行中。

## 12 月 19 日安装文件、整仓回归和窄屏统计复核

**`0416c46` 的原定检查已通过，新增的窄屏复核发现统计图宽度问题。** 第一版动效整合包暂不作为最终发版文件。原候选仍停在 `2eb9b73`。

全量 Chromium 回归单进程无重试，71 份规格的 379 项功能与可用性检查通过，另 4 项性能和视图检查通过。预览更新、热双页导出、千条投递筛选渲染 P95 为 18.0、176.0、34.5 毫秒，首次加载字体的导出为 971 毫秒。 合入后冻结契约及无缓存整仓 `pnpm run check` 均通过。Windows 2.0.0 本地整合包 SHA-256 为 `ca303359444a96b97e38b6693b45835b844281dafc943ad7ee33561e11d5dc64`。提取 5,021 个文件与测试目录比对一致。隔离桌面窗口的启动、保存、重启、导出、备份还原通过。9 项生命周期、6 项合成服务和只读资源验证均通过。此记录对应统计调整前的构建。

千条投递量下在四个视图间切换，1280px 的普通偏好 20 次均归位，窗口宽 390px 的减少动态模式首次被横向溢出检查拦住。在 5 个宽度、两种偏好、4 个视图共 40 个组合中，只有统计视图在宽 320、390、414 像素时可横向滚动 99、29、5 像素。右边的转化率会被截断。原先按 `innerWidth` 比较所见的 14px 未计算留给滚动条的 15px。已交由 Astra Medium 在原 `codex/rc-motion-focus` 分支处理，等待独立 Light 复验及新制品。

## 12 月 19 日交互动效整合与制品构建

**交互动效合入本地候选。** `e94d5d1` 的整仓 `pnpm run check` 已通过，含缓存。主持人在 `codex/rc-2.0.0-fixes` 合入，生成 `0416c46`。与合入前的 `207c02c` 相比，仅包含桌面、Web 和动效设计说明 20 个文件，`git diff --check` 通过。与专项验收的 `e94d5d1` 相比，仅运营记录有差异。`main` 已快进至该合并版本并接续运营记录。原候选 `codex/release-v2.0.0` 暂留 `2eb9b73` 等待下述复核。

当前以 `0416c46` 制作本地 Windows 2.0.0 安装包。主树复核冻结契约和无缓存整仓门禁，独立构建副本跑全量浏览器检查。组件专项和真实用户安装验收分开记录。保留现有用户配置，不运行覆盖安装，不推送或上传。

## 12 月 19 日交互专项验收与发行复核

**交互专项 PASS / REVIEWED，整合包尚未制作。** `3104096` 对应的整仓 `pnpm run check` 强制无缓存成功，任务数依次为 10、18、19、11、9，Web 852 项、API 205 项、桌面 61 项。以独立构建复跑性能，预览 P95 为 17.6 毫秒、热双页导出为 230 毫秒、千条投递为 35.7 毫秒。较早 `ded7722` 的 375 项记录中有两项对比度失败，分别是 JD 新建页与简历库。它们和另一次走查的备份页有同一原因，已在 `f5030c1` 修正。

`codex/rc-motion-focus` 的 `e94d5d1` 已由 Medium 完成，Light 在旧版、新版间对比。旧 WebKit 点击导入后 Escape 失效，弹窗关闭后焦点留在页面主体。修复版的鼠标、键盘与模拟触屏操作均能正常回焦，导入链接、弹窗入口、Tab 移出及外部点击已独立验证。代码范围限于共享菜单、两个触发按钮和针对性测试。Web lint、类型检查、52 项定向 Vitest 通过。主审对同一候选单进程执行 11 项动效专项，在 Chrome、Edge、Playwright WebKit 及 Firefox 中合计 44 项全部通过，未重试。未做 macOS 或 iOS 真机验证。

`codex/rc-motion`、修复和独立验收分支均为 `e94d5d1`。只读对比原功能候选，新增或更改共 20 个文件，范围为桌面 3 个、Web 16 个和设计说明 1 个。已对新一轮浏览器副本核对 1,649 个源码与构建输入，独立执行 379 项非性能检查。最新整仓复核及发行验收进行中，未变更公网版本。

## 12 月 19 日对比度修正与跨浏览器复验

**动效主实现已通过专项，WebKit 鼠标操作正在补齐。** 选中标记与样式增量 `f5030c1`，设计说明 `3104096`。原来的备份按钮祖先透明度 0.58 会触发新增用例失败。改后备份按钮从第一帧保持完整不透明度，JD 工具栏保留位移。50 项 Chromium 回归和两轮 18 项视觉复测通过。独立 Light 在 0%、40%、80% 和 100% 四个时间点核验，导出按钮对比度 5.19，JD 工具栏至少 8.22，手动降低父层透明度会被检出。1280 和 390 像素宽度下各 24 次筛选切换，12 次故意中途转向，最后 12 次归位误差均为 0。

本机 Chrome、Edge 及 Playwright Firefox 的 10 项动效验证各自通过。Windows Playwright WebKit 首次 6/10。总览在 5 秒内未取到标题的两项原样重复两轮后 4/4，通过该复测无法确认最初的超时成因。另两项独立复演发现，点开菜单时焦点停在 BODY，Escape 无效。应用及 AI 配置弹窗能关闭但没有回到触发按钮。键盘打开正常。Astra Medium 已在 `codex/rc-motion-focus`（从 `3104096` 创建）处理。正式打包等待该增量独立验收。

最新登记 18 棵工作树。原 `codex/rc-verify-extended-gates` 工作树已不在列表，分支及提交 `2da44aa` 仍在，所在修复已进入三条候选历史。未主动清理其他工作树。

## 12 月 19 日动效专项验证

**桌面和 Web 动效分支待合入。** 新工作树 `codex/rc-motion` 与 `codex/rc-verify-motion` 已登记在同一位置约定下，共 18 棵。桌面 `30189e4`，前端 `cc25395`，设计说明 `ded7722`，焦点边界与扩展交接增量 `9b45216`。弹窗确认按钮已在动效开始、中途、结束保持同一位置与尺寸。双页 PDF 热导出在未经放宽的原用例中取得 230、249、227 毫秒，三轮均通过。跨组导航就近显现，同组连续切换采样前一次正在移动的位置。

GPT-6.3 Astra Light 独立验证启动页实际扫描、错误页静止、临时禁止动效反例、系统偏好切换、窄屏菜单和弹窗复开。320px 下两个表单焦点环左右曾各裁切 4px，新增测试在旧代码失败，修复后已独立复核，字段宽 239px，左右各 4px 空间，Escape 可还原焦点。交接页在减少动效下保留完整文字。

`9b45216` 重点回归 39/40。手机备份页入场时检测到主操作对比度 4.35，原淡入透明度为 0.58，新增逐帧属性检查会检出。正在将此处动效改到分区标题并核验其他交互块。不得据未完成的上一个浏览器批次对最终动效增量下结论。

## 12 月 19 日完整浏览器复验与动效收尾

**原功能基线通过，动效整合中。** 本地 main、`codex/release-v2.0.0` 和 `codex/rc-2.0.0-fixes` 已快进至 `2eb9b73`。仓库检查退出 0，部分任务命中缓存。隔离副本核对 1,644 个源码与构建输入，70 份非性能规格 368/368 通过，单进程、无重试，用时 25.3 分钟。另两份性能规格 4/4 通过，再重复两次 8/8。三轮 DOM 更新 P95 为 17.6、19.0、18.1 毫秒，热双页 PDF 为 236、232、231 毫秒，千条投递为 34.3、34.7、34.4 毫秒。

此前额外扩展的 251 项中有 18 项首轮失败，含 PDF 最终确认时机、一次速度超预算及 16 项脚本与界面、文本提取不一致。补充 `2da44aa` 后复核中英文姓名，原始文件和复导文件均可完整搜索，独立核对同一行的实际文字坐标及多组反例。此处记录按同一候选重新跑全套的结果，不能用上一轮 121 个通过项代替。

用户新增启动及产品内动效。主持人在 `codex/rc-motion`（从 `2eb9b73` 建立）工作。桌面提交 `30189e4`，启动页无需外部资源，错误时静态，系统减少动效时不启动动画。桌面单测 61 项、契约任务 8 项通过。Web 首轮 7 项专项通过，首轮弹窗变换影响按钮位置，双页热导出 P95 为 460 毫秒，正在固定点击区域并按原预算重测。动效尚未整合到发行候选，暂不发布。

## 12 月 19 日导出确认与扩展用例复验

**第二轮修复已进入整合候选。** PDF 修复 `62e4c86` 已独立复验，合入 `4547998`。编辑器及独立预览等待自动密度排版完成再允许确认，生成时检查页面状态。Web 852 项、作者浏览器 11 项通过。独立检查在 4 页时直接触发仍被禁用，排版稳定后确认页数、最终纸面及实际文件均为 Letter 5 页，逐页正文一致。延迟字体加载时保持不可用，就绪后可下载。独立回归首轮出现 1 项返回编辑器等待超时，未改代码的针对性复跑通过，保留记录。

扩展脚本 `b75a2bf`、`a66568d` 已独立验收，合入 `fe697e1`。覆盖触屏菜单、分析响应头、导入标题和原文展开、投递详情历史链接、清空数据与返回编辑保护、筛选观测目标等。作者复跑 21 项及 3 项通过。单独注入错误计数会触发原性能量测超时，预算未放宽。工作树 `codex/rc-{pdf-confirm,extended-gates}` 与对应 `codex/rc-verify-*` 保留。第二轮组合尚须重建、整仓检查并重跑浏览器。上一轮并行构建下曾观测双页 PDF 导出 P95 为 265 毫秒，预算为 250 毫秒，待独立复测。

## 12 月 19 日扩展复测（第二轮起点）

**暂停使用 cd51033 的安装包作为最终制品。** 扩大浏览器覆盖后，独立复演确认了一个实际影响导出判断的问题。自动密度排版期间，技档清单 Letter 可在 4 页时确认，最终得到 5 页。两份 Letter 文件逐页文本相同，60 条事实各一次，页内词框未越界。该问题与 12 月 11 日版心误报不同，交给 `codex/rc-pdf-confirm` 处理。另一个触屏回归仍直接查找已转入菜单的撤销按钮，由 `codex/rc-extended-gates` 校验。两棵树从 `cd51033` 创建，路径沿用下方约定。扩展回归尚未结束，新增项待复核。

此前来源的实际 Electron 在两个新建隔离资料目录中走通向导、编辑保存、退出重启、A4 和 Letter 各一页 PDF、12 个文件的 ZIP 备份以及跨目录恢复。核对过两份 PDF 的纸张尺寸、姓名、技能、学校和新正文，页面未发起非本机请求。该测试使用桌面启动模块与打包资源副本，不涉及实际账户。Chromium 真实加载生产 MV3 扩展、打开弹窗、重启清理到期待交接内容、注册定时清理均通过。

## 12 月 19 日 2.0.0 本地整合与验收（第一轮）

**已完成本地整合，尚未公开发布。** 用户允许本地提交及更新 main 和原候选。四组修复经 GPT-6.3 Astra Medium 实施和独立 Light 复验，主持人核对后整合。面试 `923d340`、更新 `39b4f65`、生产依赖 `c94c171`、首访与导入回归 `e1409d6` 均在提交历史内。既有导航改动保留。main、`codex/release-v2.0.0` 与 `codex/rc-2.0.0-fixes` 已快进至同一软件来源 `cd5103334cf23cd57f5c58eb1f11848149db99ad`，随后 main 单独记录验收。复核 12 棵工作树均干净。冻结契约没有改动，未推送、打标签、上传或切换更新源。

- main 离线冻结安装后强制无缓存执行 `pnpm run check` 原生退出 0。lint 10/10、typecheck 18/18、test 19/19、test:contract 11/11、build 9/9 均无缓存命中。Web 851 项、API 205 项、桌面 59 项。独立契约检查通过。官方源生产依赖审计无严重或高危记录，仍有中危 9、低危 5。
- 隔离构建的 19 份 Chromium 规格 121 项一次通过。合成资料的真实 Chrome 请求、返回、刷新、分批存题及配额写入失败恢复均已复验。其余 53 份规格在补跑，独立预览返回编辑器时出现预览与导出窗口页数断言差异，结论待核。
- 新制品由 `codex/rc-2.0.0-fixes` 执行 fresh 打包，来源记录与离线 prepare 复核通过。内置 stable，未做 Authenticode 签名，140000792 字节，SHA256 `dfce56ed12cde80ad179e354d6d7ba2b26aba9b84e7f1894edce5970c3f6309c`。本机证据目录 `C:/Users/KAIR/.jdlens-local-test/release-review-20261219/`，新文件及校验值在 `candidate/releases/2.0.0/`。12 月 12 日历史制品不再作为待发制品。隔离 Electron 只读资源、合成模型和 9 个生命周期场景通过。未在当前用户上覆盖安装，干净环境安装、旧版升级资料和密钥验证、公开分发与更新清单仍待执行。

## 12 月 19 日发布复审与修复分工（整合前记录）

**本地整合进度。** `codex/rc-2.0.0-fixes` 先合入导航，保留候选版本号与新版帮助页结构。更新修复 `39b4f65` 经独立复验后并入 `5194549`，核验了 34 项更新测试，错配配置与发布凭据被拒绝，旧 alpha 状态与 stable 缓存隔离。版本资料在 `22333df` 区分公开预览和本地候选。

面试首版 `31be245` 通过原用例，但独立模拟在保存中返回、随后因配额写入失败，仍会无声丢失回答。返修 `923d340` 的 47 项面试测试和独立反例通过，保存失败保留文本，可重试或确认放弃。已在 `84c4472` 合入整合候选。首轮浏览器从现有工作区隔离构建，121 项中 114 项通过，7 项未通过，分别为删除最后配置 1 项、导入表单折叠宽度 1 项和模板交互 5 项。由 `codex/rc-flow-gates` 处理，并补首次总览导入入口。独立检查分支使用 `codex/rc-verify-*` 前缀。功能验收与实际发行验收分别记录。

**进入收尾，暂缓发布原制品。** 复审起点为本地 main `3a5fcca`、远端 main `08f6ffc`、原 Windows 候选 `1c9adf6`。用户允许本地提交及整合至修复分支、main 与原候选，未授权推送、上传或切换公网更新源。既有 22 项工作区导航修改经比对后独立保留为 `9dc6a06`。原工作区根检查全部命中 Turbo 缓存。独立契约检查通过。隔离源码构建后 Web 86 文件 847 项及快速切页、标准和减少动效导航 3 项通过。初次隔离复制漏了 nginx 配置，补齐后全套 Web 单测通过。

- Chrome 使用合成资料与本地服务复现三处面试问题。切换简历后继续同岗位旧会话时，页面选中 B，发送的事实仍来自 A。回答未提交时返回列表会无提示丢字。两道候选题分两次保存，第二次遇到已提交任务。由 `codex/rc-interview` 处理。
- 2.0.0 制品内嵌 alpha 频道，正式版本号不符合该频道规则。旧缓存的频道检查还可能使切换后的检查更新失败。由 `codex/rc-updater` 处理。公开 alpha.2 安装包 HEAD 200，alpha 清单 sequence 3，已于 11 月 5 日到期。2.0.0 安装包和校验文件当次 HEAD 403。
- 原锁文件经 npm 官方源生产审计报 2 条严重、9 条高危，涉及 Next.js、undici 和 js-yaml，含不同版本的重复公告。由 `codex/rc-dependencies` 处理。
- 三项均以 `1c9adf6` 为起点，修复后由独立模型复验，再在 `codex/rc-2.0.0-fixes` 组合检查。各树位于 `C:/Users/KAIR/.codex/worktrees/<分支去掉 codex/ 前缀>/JDLENS-V2`。原安装包证据仅适用于原制品。

## 12 月 12 日 Windows 2.0.0 发布候选验收

**整仓门禁和本机覆盖安装通过。发布验收仍待完成。** 候选工作树 `C:/Users/KAIR/.codex/worktrees/release-v2.0.0/JDLENS-V2`，分支 `codex/release-v2.0.0`，干净来源 `1c9adf66ce0d247b3f8cf01079ec3f2161bae88d`。`pnpm run check` 退出 0，Web 85 个文件、843 项，契约客户端 74 项，部分任务使用缓存。默认 fresh 打包退出 0，Windows x64 安装包未签名，139936112 字节，SHA256 `df0102a2dbd5923287cb72398c043d76d205bb7232282e456643bfa850740af2`。资源全哈希、ASAR 和 fuses 静态校验通过。

用户授权在当前 Windows 账户覆盖安装。先核验 alpha.2 回退安装包，再对关闭状态的现有资料做本地备份，170 文件逐字节核对。真实 NSIS 从 alpha.2 到 2.0.0 退出 0，已安装 EXE、ASAR 与运行资源清单匹配候选，首次启动前资料目录仍与备份一致。真机进入工作台、打开简历资产库和投递管理，正常退出重启后再次进入工作台。既有条目正文、Key 解密、干净 Windows 环境的全新安装和在线升级未验。候选未合入，未打发布标签，未上传或切换更新渠道。

过程目录中的桌面暂存资源与 Webpack 缓存共 750900033 字节，已移入回收站。保留最终安装包、发布来源校验所需的解包副本、集中日志及独立的用户资料安全备份。备份留在当前用户本机，不入 Git。验收日志位于 `C:/Users/KAIR/.jdlens-local-test/release-v2.0.0-acceptance/`。

## 12 月 11 日简历 Letter 分页误报与模板视觉抽查

**本批 PASS / REVIEWED / MERGED。** 主持人验收后授权快进合入 `cc106386384fe321902aa91073304f4e997ae110`。原分页允许超出测量容量 2 px，最终预检超过 1 px 即阻断；同一虚构长稿在墨线 ATS Letter 第 6 页内容尚在物理纸内，盒底比版心整数高度多 1.125 px，两个独立会话均误禁导出。修复保留正常分配余量，仅在实际预检发现可重排溢出时以严格容量重排一次，再运行原有预检；未放宽真实裁切检查。

最终生产浏览器实际下载墨线 Letter、墨线 A4 和架构图谱 Letter 各 7 页，三份中 FLOW01–66 各出现一次、项目与末尾文字保留，所有文字词框均在物理纸边以内。墨线 Letter 项目连同标题移至第 7 页；墨线 A4 与基线逐字节相同。不可拆的超长条目负例在第 2 页实际有 53 个文字行框越出物理纸边，导出仍禁用。最终浏览器回归 2/2；单栏、双栏与不可拆块容量定向回归及分页／打印单测共 33 项通过，旧版对应回归失败。

同一虚构长稿的 22 款 A4 基线逐款实际下载并制作首页接触表；五款抽查第 1→2 页，未见所抽页面标题落单、遮挡或物理纸边越界。最终候选对 22 款 A4 只复核预览 DOM、导出可用性与标记，页数全部与基线一致，不能称为候选重新下载了全部 22 份。原 22 款 × A4／Letter 的 44 份历史文件属 2.3 隔离候选，渲染源码与主线有差异，不能当作当前主线 Letter 的全覆盖。社招时间轴同稿首页较稀、共 13 页，续页及是否存在缺陷仍待查；未测试 22 款 Letter 全部页面、物理打印或读屏。[审图、前后与覆盖范围](<C:/Users/KAIR/.jdlens-local-test/template-visual-review-20261211/README.md>) · [22 款 A4 首屏](<C:/Users/KAIR/.jdlens-local-test/template-visual-review-20261211/contact-22-A4.jpg>)

最终 `pnpm run check` 退出 0，Web 85 文件、843 项实跑，部分其他任务复用缓存。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/template-visual-review-20261211/root-check-adaptive.log>)。本批不涉及发布。

## 12 月 11 日投递表长名称可辨性

**本批 PASS / REVIEWED / MERGED。** 主持人验收后授权快进合入 `a6eb95a553077117e6a7800a69c945f47b5d73aa`。桌面投递表的公司和职位只有实际溢出时才显示首尾，保留完整无障碍名称及原有编辑、详情入口；短名称、表格列宽、行高及正常横滚不变。若差异只存在于被省略的中间部分，仍须打开详情核对。

本地 Chrome 141 生产浏览器以同前缀、南京／深圳后缀不同的虚构记录实测：旧版在 1440×900 和 1024×768 将两行显示为相同前缀，横滚不能恢复单元格省略文字；候选可见完整四字尾部，桌面键盘 Tab、行内编辑、状态变更、筛选、详情及回焦通过。1440 和 1024 表格横滚分别为 99 和 489 CSS px；390×844 触控模拟的卡片、筛选、详情及回焦通过。前后图的公司、岗位、状态与时间相同；基线种子的 2.1 可选关联字段组合不合法，状态交互改用有效 2.0 种子，未将此前种子导致的失败记为产品回归。未测试物理触屏。[前后图、原始测量与验证脚本](<C:/Users/KAIR/.jdlens-local-test/application-long-identity-20261211/compare.html>)。

最终 `pnpm run check` 退出 0，Web 85 文件、840 项实跑，其他任务部分复用缓存；定向生产浏览器回归旧版失败、候选通过。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/application-long-identity-20261211/root-check.log>)。本批不涉及发布。

## 12 月 11 日总览投递提醒

**本批 PASS / REVIEWED / MERGED。** 主持人验收后授权快进合入 `1a23b8022af83e18344f4970eb87d65b838001d1`。总览“下一步”保留最近简历主操作，仅有投递提醒时显示次级入口；数量复用投递页同一领域提醒规则，进入既有提醒面板，零条时不占空间。提醒入口参数在载入后消费，面板关闭后回焦投递页提醒按钮；未变更契约或持久数据格式。

本地 Chrome 141 生产构建使用虚构资料，在 1440×900 键盘及 390×844 触控模拟下，分别验证总览三条提醒与面板一条逾期、两条长期无进展对应，关闭回焦、浏览器返回及归档后零条隐藏。窄屏入口高 44 CSS px；首次触控遮罩关闭曾使焦点落到页面主体，局部修复后严格验证回到提醒按钮。未测试物理触屏或原生安装版。[同数据前后图和浏览器结果](<C:/Users/KAIR/.jdlens-local-test/four-page-review-20261211/reminder-compare.html>)。

最终 `pnpm run check` 退出 0，Web 85 文件、840 项实跑，其余任务部分复用缓存。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/four-page-review-20261211/reminder-root-check-final.log>)。本批不涉及发布。

## 12 月 11 日弹窗滚动核查与岗位审核

**本批 PASS / REVIEWED / MERGED。** 主持人验收后授权快进合入 `a5d14a780227e5393139d5d58258cea3dba7a763`。共享 Dialog 增加可选的具名正文滚动布局，岗位分析差异审核使用该布局，标题和操作区保持可见；冻结契约及数据语义未改。

生产浏览器以虚构长正文和冻结的合成 API-06 回包实测。旧版 390×640 岗位审核同时出现弹窗 685/607 和列表 1363/320 两层滚动，应用按钮 y=639–677；修复后为一个 1477/368 的正文滚区，应用按钮 y=561–599，背景锁定。1440×900、390×844 和 390×640 回归覆盖滚轮、键盘到末尾、可见操作、放弃回焦和重新打开后采纳；投递侧栏及嵌套预览一并复跑，最终构建 7/7。[前后图、覆盖矩阵与旧版失败](<C:/Users/KAIR/.jdlens-local-test/overlay-scroll-audit-20261211/README.md>) · [最终浏览器回归](<C:/Users/KAIR/.jdlens-local-test/overlay-scroll-audit-20261211/browser-verified.log>)

资产库的 12 项依赖删除确认、设置配置、长文件名备份确认、岗位长字段编辑和投递新建分别在桌面与 390 宽使用合成资料检查了实际滚动、背景和取消回焦；长文本框内部滚动和桌面编辑器并列分栏按独立工作区域记录。窄屏目录在同一交互会话两次观察到滚轮带动被遮住的编辑区，但独立 Chromium 147 三次和本机 Chrome 141 一次未复现，触发条件尚不确定，**未将该边界记为通过或已修复**；强制点击遮罩误命中目录项的测试操作已排除。具体视口与几何见矩阵。

最终生产构建 `bm1iKwrbAjfDlcykHSUTq` 的 `pnpm run check` 退出 0，Web 85 文件 838 项，部分其他任务复用缓存。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/overlay-scroll-audit-20261211/root-check.log>)。未测试真实 AI、真实用户资料、物理触屏或原生安装版；本批不涉及发布。

## 12 月 11 日投递详情滚动与 JD 证据

**本批 PASS / REVIEWED / MERGED。** 主持人独立验收后授权快进合入候选 `bcbfed392a51fb1b5d5433dde42d706223e95e38`，含 JD 来源显示 `f865698` 和投递详情滚动修复。契约、持久数据格式和官网未改。

投递详情的内侧滚动条来自详情正文，紧邻右侧的第二根来自背景文档，非对照页面图片容器。打开详情时复用支持嵌套弹窗的文档滚动锁；详情正文保留可聚焦的滚动区域，关闭后释放背景并恢复入口焦点。以同一组 8 条虚构投递的生产 Chromium 截图对照：1440×900 原背景文档高 951、视口 900，详情内容高 1516、可视高 822；390×844 分别为 1043/844 和 1563/766。修复后详情仍可滚动，390 鼠标滚轮实测详情滚动 796 CSS px、背景位置为 0、标题顶部为 0。最终构建的 1440 和 390 触控模拟长备注、键盘、嵌套投递稿、背景位置及焦点回归共 4/4（含既有投递稿往返）。此前一次 390 视口连续 End/Home 未返回顶部，原因未确定；等待滚动事件稳定后两视口各 5 次通过，不据此宣称快速反向按键已验证。截图来自前一构建，后续变更仅 JD 字号及测试，最终构建另复跑交互。[前后对照与原始失败](<C:/Users/KAIR/.jdlens-local-test/application-flow-20261211/compare.html>) · [最终浏览器回归](<C:/Users/KAIR/.jdlens-local-test/application-flow-20261211/scroll-browser-verified.log>) · [重复回归](<C:/Users/KAIR/.jdlens-local-test/application-flow-20261211/scroll-repeat.log>)

JD 原文与画像将已知字段路径呈现为中文字段及可辨识的条目序号，手工项标记“我的输入”且不显示置信度；提取、推断及未知来源按各条记录显示，未知路径保留原值，混合来源不再将手工分数与其他来源平均。最终生产构建以同一手工虚构岗位和直接注入的合成提取、推断、未知证据验证两种视口；原文引文可定位高亮，手工覆盖后保存刷新仍显示用户来源。[验证报告与截图](<C:/Users/KAIR/.jdlens-local-test/jd-evidence-20261211/README.md>)

最终生产构建 `oCrWSZVbSUT7bi8Oj5ogW` 的整仓 `pnpm run check` 退出 0，Web 85 文件 838 项；其他工作区部分任务复用缓存。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/jd-evidence-20261211/root-check-verified.log>)。未测试真实 AI、真实用户资料、物理移动设备或原生安装版；本批不涉及发布。

## 12 月 11 日投递快照备份预检

**本批 PASS / REVIEWED / MERGED。** 主持人验收后快进合入 `6fc51609e06211ad40f194decdef59fa32e71bb3`。现行备份预检复用网关写入时的自定义投递快照身份校验，身份不一致的包在恢复计划前拒绝。合法的旧快照即使原稿已删除仍可恢复；冻结契约未改。

从留存的虚构 2.3 整库中取出合法 2.1 脱离原稿快照，独立构造 2.2 包并重算文件及包校验值；另用合成数据覆盖 2.1 / 2.2 两种包。修复前，错 `assetId` 或错内部 `resultId` 的包预检通过，但最终写入层拒绝且原库未变；修复后预检即拒绝，原数据与任务不变。生产 Chromium 选择坏包时显示“检查未通过”和身份原因，不显示“确认恢复”，隔离库全部表在检查前后相同。合法快照的两个版本备份均通过和恢复。

最终生产构建 `iaTKyehHZp2fMbNIOByBy` 的整仓 `pnpm run check` 通过：local-data 29 文件 253 项、Web 85 文件 835 项，其余任务部分复用缓存。未测试真实用户资料或原生安装版。 [可复跑对照与证据](<C:/Users/KAIR/.jdlens-local-test/joint-review-recovery-20261211/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/joint-review-recovery-20261211/root-check.log>)

三项 2.3 联合评审范围已按本次授权选定，但 12 月 6 日原评审适配器、探针及大部分候选工件不在记录位置，历史日志和虚构 ZIP 仍在；本次没有重放原适配器。现行读器对原 2.3 包和重算错包均因版本不支持而拒收，不能据此判断候选的快照校验。下一步须重建并核验候选与生成器，在精确 CCR 中明确三项版式语义、旧格式兼容、快照身份与正文绑定、整库和单份文件恢复、事务、按需启用及旧版回退；正式接入和迁移未获批准。

## 12 月 11 日手机模板试穿纸面

**本批 PASS / REVIEWED / MERGED。** 主持人验收后快进合入 `1544c329f5be1251c2a3857ed404f07a0b5063cd`。手机点模板卡后直接展开现有纸面，应用或取消后返回所选卡片；筛选和滚动位置、继续浏览、手动展开及键盘焦点保留。点当前已应用模板仍可展开，因无待应用变更，应用与取消保持禁用。

生产 Chromium 同一虚构长稿在 390 × 844、320 × 640、768 × 1024 和 1440 × 900 实测编辑、试穿、取消、应用与下载。390 试穿纸宽约由 133 增至 347 CSS px，320 由 79 增至 190 CSS px；390 从“排版”到取消并关闭由 6 次操作降至 4 次。四视口取消后记录与修订不变，试穿至取消后 900 ms 的 IndexedDB 写入监控为零；另一次应用白底模板修订 2→3 且正文不变。四份真实 A4 PDF 均为 7 页，独立提取到第 5 页修改文字。结论限浏览器模拟触控及该观察窗口，未测真实设备或原生安装版。

最终生产构建 `Fy2ebkbdVXQq_P04rXCND` 的针对性浏览器回归 12/12；整仓 `pnpm run check` 通过，Web 85 个测试文件共 835 项，其余任务部分复用缓存。[同稿前后对照与复跑说明](<C:/Users/KAIR/.jdlens-local-test/mobile-template-auto-20261211/compare.html>) · [完整说明](<C:/Users/KAIR/.jdlens-local-test/mobile-template-auto-20261211/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/mobile-template-auto-20261211/root-check.log>)。本批不涉及公开发布。

## 12 月 11 日投递稿与详情往返

**本批 PASS / REVIEWED / MERGED。** `a67d3361ce5de17335b07a468a896040828f8a0e` 将投递时只读历史快照入口移至详情上部，说明其不随原稿更新；当前定向稿入口说明内容可能与投递时不同。由投递详情进入定向稿预览时，可见“投递详情”返回入口，编辑入口保留；来源查询上下文仅在同一标签页内存中恢复。返回时若共享视图配置 ID 或修订已变化，采用最新自定义字段定义，避免旧上下文覆盖别处更新。

生产 Chromium 使用 8 条近似命名虚构投递，390 表格和 1440 看板均实测状态筛选、搜索、查看正确的历史快照与当前定向稿正文、返回同一详情、关闭后回到原入口焦点；畸形来源参数保留普通返回编辑入口。第二浏览器标签页以脚本修改共享 IndexedDB 配置并新增字段，旧版返回后覆盖该字段；修复后在返回及再次保存后字段仍保留。最终浏览器回归 2/2，整仓 `pnpm run check` 通过，Web 85 个测试文件共 835 项，其余任务部分复用缓存。深滚动看板原卡片可见位置、预览进入编辑再绕回、真实用户资料及原生安装版未单独实测。[前后对照](<C:/Users/KAIR/.jdlens-local-test/application-flow-20261211/compare.html>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/application-flow-20261211/browser-final.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/application-flow-20261211/root-check-concurrency.log>)。本批不涉及公开发布。

## 12 月 11 日资产库编辑返回

**本批 PASS / REVIEWED / MERGED。** `ef14722440158538433e4193ce9dfbda30f4032c` 修复从资产库筛选结果进入编辑，再返回时查询、类型、滚动位置和目标焦点丢失。恢复信息只保留在当前标签页内存，刷新或从其他入口进入编辑器不恢复该来源上下文；编辑器未能载入时的旧来源清理、目标编辑期间被其他标签页删除的情况未单独实测。

同一批 36 份近似命名虚构稿件，生产 Chromium 在 1440 母版、390 定向稿、768 自定义稿分别搜索、筛选、打开正确的 01 号并返回；返回按钮和浏览器后退均恢复对应查询、类型、焦点及 275 / 3941 / 1590 CSS px 滚动位置。桌面另实测未保存修改时取消离开、保持编辑内容，保存后正常返回。针对性浏览器回归 3/3；历史 QA 脚本启动超时，未算作通过。整仓 `pnpm run check` 通过，Web 85 个测试文件共 835 项实跑，其余任务部分复用缓存。[前后对照与可复跑脚本](<C:/Users/KAIR/.jdlens-local-test/asset-library-20261211/compare.html>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/asset-library-20261211/root-check-retry.log>)。本批不涉及公开发布。

## 12 月 11 日平板中间页与连续翻页

**本批 PASS / REVIEWED / MERGED。** `9546743e4d587091e5d3416fa879b9f357e13607` 修复分页控件快速连点漏跳：离散分页由平滑滚动改为即时跳转，避免中间滚动事件覆盖后一次请求；手动滚动处理不变。旧版 1024 连续两次下一页在独立临时库三次均停在第 2 页，修复后三次均到第 3 页；平板双向连点与手动滚动的新增回归及既有平板、手机、桌面回归共 6/6 通过。

同一份 24 条虚构工作经历的长稿，768 × 1024 在 A4 第 2 / 4 页、1024 × 768 在 Letter 第 3 / 5 页选中经历、修改、返回；页码和焦点恢复到同一条目，纵向滚动位置分别保持 1052 和 2160 CSS px。两份实际下载的 PDF 经 PyMuPDF 独立检查纸型和文字：修改分别位于第 2 页和第 3 页。正式中页脚本在翻页之间等待 800 ms 稳定观察；快速连点另有专项回归。未验证真实用户资料或原生安装版。[截图、PDF 和可复跑脚本](<C:/Users/KAIR/.jdlens-local-test/tablet-multipage-20261211/report.html>) · [实测说明](<C:/Users/KAIR/.jdlens-local-test/tablet-multipage-20261211/README.md>)

最终生产构建 `iQMvQrSJlngouOpGo9T_E` 的整仓 `pnpm run check` 通过，Web 85 个测试文件共 835 项实跑，其余任务部分复用缓存。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/tablet-multipage-20261211/root-check.log>)。本批不涉及公开发布。

## 12 月 11 日平板纸面编辑

**本批 PASS / REVIEWED / MERGED。** `4045516c3b1039bb4c5463af81fb99f1a8b4bf03` 将 768–1279 px 纸面选中按钮由“编辑所选”改为显示“编辑：所选名称”，触控高度至少 44 CSS px；长名称视觉省略，完整名称保留在无障碍标签中。手机和桌面原有入口不变。

同一虚构简历在 768 × 1024 和 1024 × 768 的生产浏览器均完成纸面选中工作经历、修改、返回原纸页及下载。选中前纸面宽分别约 728 和 794 CSS px，无整页横向溢出；样稿按钮由 58 × 32 增至 147 × 44 CSS px，返回焦点落在同一条目。两份实际下载 PDF 均经独立工具核对为单页 A4，修改文字位于第 1 页；后续多页补证见上节。[前后对照和 PDF](<C:/Users/KAIR/.jdlens-local-test/tablet-editor-20261211/compare.html>) · [操作实测](<C:/Users/KAIR/.jdlens-local-test/tablet-editor-20261211/after-workflow.json>)

长名称定向回归验证视觉省略、完整无障碍名称、邻近控件不重叠与返回焦点；平板、手机和桌面 Chromium 定向回归共 4/4。最终生产构建 `fG_-Gaok-Qtqg9TUxI8u9` 的整仓 `pnpm run check` 通过，Web 85 个测试文件共 835 项实跑，其余任务部分复用缓存。[整仓门禁](<C:/Users/KAIR/.jdlens-local-test/tablet-editor-20261211/root-check.log>)。本批不涉及公开发布。

## 12 月 11 日手机编辑和模板首屏

**本批 PASS / REVIEWED / MERGED。** `67bfb73ba1f4fe6023935b4f8705e591811fcc7f` 仅收紧手机基础字段组内间距，姓名、职位、邮箱、电话和城市仍全宽，组与组之间及桌面布局不变。使用含长中文姓名、职位和城市的同一虚构简历，390 × 844 的个人总结及后续内容上移 32 CSS px；添加链接仍需少量滚动。1440 的前后截图逐像素一致。320 下长职位与邮箱原本需横向查看，此改动未缩小输入框。

`c7d787fbb34f6bcd22f1ec786a23ad2f16a3c42e` 重新分配手机模板面板空间、提前显示卡片名称并缩短缩略图。390 首屏两张模板卡完整可辨且可直接点选；320 × 640 首屏显示名称和缩略图上部，可直接点选，筛选和已应用状态保留。高度不超过 700 px 时模板数量视觉隐藏但保留读屏。390 纸面缩放由 24% 降至 18%，320 × 640 约 10%；均可点“展开纸面”看细节。这是首屏可选性与纸面大小之间的取舍。

同稿浏览器实测从编辑首屏点“排版”进入默认模板页，试穿陶土模板、取消并返回编辑，保存的版式和修订不变。最终生产构建 `k_NlHTmn5dHwxJ3UJuh3l` 的 Chromium 定向回归 7/7，包含 390 × 844、320 × 844、320 × 640 的首卡直接触控、筛选、试穿焦点和纸面展开；基础字段切片另有中文输入法、手机纸面编辑与 PDF 回归 2/2。整仓 `pnpm run check` 通过，Web 85 个测试文件共 835 项实跑，其余任务部分复用缓存。[同稿对照](<C:/Users/KAIR/.jdlens-local-test/editor-comfort-20261211/compare.html>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/editor-comfort-20261211/root-template-short-final.log>)。本批不涉及公开发布。

## 12 月 11 日跨页交接与工作区恢复

**本批 PASS / REVIEWED / MERGED。** 主持人审查后批准集成。`6d3b0c6441266118147cc72c06e730ab4569bea9` 收录原有 13 项交接候选；`ea6ccd48d7b86254dbaf65402e54c612f7a42e0b` 补上匹配定向版本与投递创建事务内的来源 ID、活跃状态及修订校验。来源冲突时不写入变体、完成任务、投递或首事件；已读旧来源的生成请求仍使用旧快照，不保证请求发出后来源不会再变更。冻结合同未改。

- 隔离工作树的真实本地网关测试先复现预检后变更来源仍写入，再验证修复；来源变更、归档、删除和正常写入的定向回归通过。`pnpm run check` 退出 0，Web 85 个测试文件、835 项通过；契约客户端 74 项单独通过后由根门禁复用缓存。首轮整仓检查曾因并发下契约客户端一项超时失败。最终生产构建 ID 为 `s82hNao2Kza97xHda8nCA`。[最终门禁日志](<C:/Users/KAIR/.jdlens-local-test/crossflow-recovery-20261211/root-check-final.log>)
- 1440 和 390 px 的独立 Chromium 临时库使用同一组合虚构母版、JD 和定向稿，从实际定向稿预览点击记录投递。确认前投递与事件均为零，保存后各一条，JD、定向稿和事件关联正确。详情进入面试页面后实际 URL 与三个上下文选择对应同一 JD、母版和投递，浏览器后退恢复同一详情。模拟资料由测试写入本地库；未通过 AI 生成定向稿或发起面试。[独立脚本](<C:/Users/KAIR/.jdlens-local-test/crossflow-recovery-20261211/variant-application-interview.cjs>) · [实测结果](<C:/Users/KAIR/.jdlens-local-test/crossflow-recovery-20261211/variant-application-interview.json>)
- 用户确认工作区缺失源于手工清理并授权恢复。主线原有 330 个缺失文件均从本地 Git 对象精确恢复，涉及 contract-client 289 个、domain 41 个；原有 11 个修改及 2 个未跟踪文件逐项与候选 Git blob 字节一致。完整暂存树核等于 `6d3b0c6` 后安全接续，快进至 `ea6ccd4`，合并后的代码树与已测候选相同。合并前远端 `origin/main` 为 `0afcff8d85de306b910817623735bae7401f109d`，本地主线在其上超前 146 个提交；仓库唯一 Actions 工作流只接受手动触发，仓库外自动化不在此核查范围内。
- 隔离工作树位于 `C:/Users/KAIR/.codex/worktrees/crossflow-recovery/JDLENS-V2`。清理其约 558 MiB 的 `.next/cache` 命令被自动审批策略拒绝，缓存保留，未尝试绕过。公开官网与安装包不在本批发布范围内。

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

**12 月 6 日执行分工。** 用户指定 GPT-6.2 Sol max 负责规划、设计方向、任务分配和验证标准；gpt-6.1-terra xhigh 子 agent 在明确分配下执行资产制作、代码、浏览器与测试及其他执行工作。主持人保持集成裁决和责任边界。

**12 月 6 日编辑器对齐复核与试穿焦点修复。** 原正式构建 `scXq5Ozr1P9av9L7O0TT7` 的独立合成样本在 1440、768、390 完成纸面选中、编辑、返回、撤销/重做、刷新及白底/陶土试穿取消；六份实际 A4/Letter PDF 独立核验纸型与修改文字。原样本仅一页；另加八条虚构工作经历的副本在三个视口验证第 2 页返回及阅读位置。390 陶土试穿展开纸面约 175→347 CSS px；另用超长条目副本在桌面与触控模拟实际定位、修正阻断并下载两份含修正中文的 A4。样本、视口及限制见 [对照页](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/compare.html>) · [原 22 项当前证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/current-alignment.md>) · [同稿与六份 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/jdlens-core/README.md>) · [试穿及校样补证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/jdlens-core/followup/README.md>)。

旧版 390 键盘取消试穿后焦点落到 BODY；源码 `6de7e2dc7ae26e303be83e86e465eda89e959020` 仅修试穿焦点并增加 E2E。独立候选 `s5NVs7TNekwUrQoRn3ncC` 中，390 展开纸面时取消与应用均回到可见“收起纸面”，Tab 可达缩小控件；取消未改已存外观或修订，应用实际保存陶土、撤销恢复原模板。1440 取消回到“模板”，Tab 到“样式”。新增焦点浏览器回归 2/2、现有试穿样式回归 5/5，范围分别对应各自用例。最终根门禁生产构建 `N4LwH57mgUhTj8dIPAcS2`；根 `pnpm run check` 退出 0，Web 83 个测试文件、826 项实跑，共享工作区及契约相关任务使用缓存。 [独立焦点复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/jdlens-core/followup/focus-fixed/README.md>) · [新增回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/trial-focus/candidate.log>) · [既有回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/trial-focus/regression.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/trial-focus/root-check.log>)。

当前浏览器历史、备份、单份文件及模板定向回归合计 17/17；旧 2.0 包由测试合成，非旧安装版实际导出。另在原正式构建真实下载 22 款模板 × A4/Letter 共 44 份、132 页，独立核验尺寸、页数和文字标记，不证明页内视觉重叠或阅读顺序。42 枚界面 SVG 的路径与属性逐一核对，品牌与 favicon 单列，ICO 仅隔离验证，不代表安装后 Windows 呈现。 [14 项浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/current-regressions/production.log>) · [3 项模板回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/current-regressions/catalog.log>) · [44 份 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/current-template-pdfs/README.md>) · [图标与品牌审计](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/asset-check/README.md>)。

Reactive Resume v6.1.2 官方固定版本文档与先前不同虚构样本为参考；当前公开主页页脚自报版本、显示登录入口，不能证明部署提交或同稿实时测量，更不能据此宣称速度对齐。用户授权请求仍待答复，并非已批准。2.3 产品范围、精确 CCR 与迁移批准，以及公开分享 Major 决策仍为独立待决事项；整体目标继续进行。 [参考证据边界](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workflow-alignment-audit/2026-12-06/reference/reference-evidence-matrix.md>)。

**12 月 6 日数据、帮助和参考页本批已在本地主线验证。** 源码 `3a7326f76fc6d1f6606e3ac13b0c1815e0735ca2` 调整本地备份、帮助、文档和隐私页面的品牌及操作层级。320 基线的原生备份文件输入导致整页横向溢出 9 CSS px，精修后为 0。首候选 `BUGJtbTULwxbZpgr6FbPh` 的独立隔离浏览器从虚构 1 简历、2 JD 库实际导出 ZIP，在独立空库检查与合并并获得新增 3 条、完整性通过的报告；四宽取消后简历/JD 计数不变并返回焦点，坏 ZIP 不提供恢复入口。合成同 ID 内容冲突需先选择处理方式，确认取消后 JD 内容不变；清除需准确输入确认词，仅清空独立合成库。精修 `VFOacB2IBQjoUHv_nOpQ3` 重验同一 ZIP 的四宽预检、320/390 文件控件点击和 190 字文件名预检及确认换行；独立空库导出后刷新，页面最近导出时间与本机 `lastBackupAt` 一致。前述恢复、冲突及清除属于首候选，不声称精修后重复全部事务。 [前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/data-help-layout/2026-12-06/compare.html>) · [数据独立验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/data-help-layout/2026-12-06/final-data/README.md>)

精修帮助页的桌面桥为隔离模拟：320×640 配对与断开按钮分别位于 y=490–529、541–580，底栏顶 586；模拟剪贴板拒绝时可选中代码手动复制，短时过期后可重试；键盘验证断开确认的取消、模拟失败和成功。未验证实际原生配对、扩展或已安装 Windows 应用。Docs/Privacy 接入统一品牌与返回入口，正文内容保持不变。独立 `file:` 离线指南加载本地 CSS 和 12 张图、跳转扩展锚点并打印 19 页 A4；精修 HTML/CSS 哈希与离线证明一致。独立文件状态下应用返回链接不作为有效离线返回；`sites/public-guide` 是单独的公共站点。 [帮助及离线指南范围](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/data-help-layout/2026-12-06/candidate-help/refined/README.md>)

正式 Web 构建和根 `pnpm run check` 均退出 0，Web 83 个测试文件共 826 项本轮实跑，共享门禁使用缓存。T27/T29 在本地 mock 服务配合真实浏览器的定向回归 5/5；不将此前环境不匹配的运行视为该次通过。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/data-help-layout/2026-12-06/candidate/root-check.log>)。本批为范围内验收，整体产品及原生体验目标仍在进行。

**12 月 6 日岗位录入与交接本批已在本地主线验证。** 源码 `4fab5c665d0dfffa5c69dc1b3edb63565f09b89d` 调整岗位新建、详情和交接层级，并允许从详情进入匹配时预选同一有效岗位。390 手工有效表单的保存按钮由 y=2603.5–2642.5 移至 259.7–298.7 CSS px，滚到长表单末端仍可操作；390/320 长 URL 原文的整页横向溢出分别由 53/123 降为 0，合成原文逐字保留。独立浏览器覆盖重复创建取消、返回确认、编辑对话框焦点与取消，以及模拟跨页修订的 CAS 冲突；详情到匹配自动选择同一活跃岗位但不创建任务，未知、已归档及重复参数的负例不预选，用户仍可手动选择。上述交互与精修几何分别使用首候选 `J_ETbnCUrg0MeCJEU6dSO` 和精修构建 `Lg3n1jDdJA4Nv7cE60chR`，以隔离合成资料验证。 [前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/jd-intake-layout/2026-12-06/compare.html>) · [独立验证和范围](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/jd-intake-layout/2026-12-06/final-jd/README.md>)

最终 URL 确认阶段专项使用构建 `DDBxKrmXfjBsVtQNd5GWF`；320 保存按钮 y=411–450，底栏顶 586，390 为 365–404、底栏顶 790。模拟 API-05 返回的 2,904 字正文逐字保留，可跳转聚焦并滚到末尾，返回后 URL 值和焦点恢复，未创建岗位；本专项未点击保存，未验证真实抓取。较早候选的独立交接验收覆盖安全 ACK 副本和未保存时零写入。最后的待处理来源锁由延迟读取测试验证，并非新一轮浏览器实测。 [URL 专项](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/jd-intake-layout/2026-12-06/final-handoff/refined/url-phase-final/README.md>)

正式 Web 构建实跑通过，根 `pnpm run check` 退出码 0；Web 82 个测试文件共 824 项本轮实跑，契约检查使用缓存。模拟 API-05/06 定向回归 8/8，较早候选交接及 TTL 回归 7/7，各自对应测试范围。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/jd-workflow-layout/2026-12-06/root-final-check.log>)。本批为岗位流程范围内验收，全产品与原生体验目标仍在进行；数据备份及帮助页仍需按其实际状态继续审查。

**12 月 6 日简历建档入口本批已在本地主线验证。** 源码 `6850c47c3885654759ecdf209384fbfb4fc1cd15` 统一母版向导、文件导入与原文组装的操作层级。390×844 向导的下一步、模板和纸型选择与实时预览在同一可用首屏，选择产品案或陶土模板、A4 或 Letter 后实际纸面随之变化；滚到长表单末尾仍可使用下一步，表单键盘焦点不被粘性操作栏遮挡。320 首屏预览区域下部仍被底栏遮住，需要滚动。首候选构建 `BCWYuBGWh7ASDvmpR24SD` 中，已有工作经历只有确认后才清除；取消保留字段，关闭无工作经历选项后重填、刷新并恢复通过，独立完整向导创建 1 份母版并进入编辑器。精修布局与纸面交互使用构建 `a0IV52dd2pBzkPPW03ixn`；两轮之间未改工作经历确认和草稿持久化。 [三入口前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/resume-onboarding-layout/2026-12-06/compare.html>) · [向导独立验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/resume-onboarding-layout/2026-12-06/final-wizard-refined/README.md>)

320×640 导入文件选择按钮由 y=550–589 移至 401–440 CSS px，底栏从 y=586 开始；界面显示选文件、校对、建档三阶段，并在校对附近保留原文证据和必填校验。独立浏览器用本地冻结回包和虚构 PDF 字节完成 1 份母版创建；取消路径各创建 0 份，损坏回包后重新选择、刷新恢复也通过。本项不代表真实 PDF/DOCX 后端解析。原文组装将首个工作经历组较首候选上移 80 px；离线按原文生成在各隔离库各创建 1 份，母版内容及修订号不变，注入事务故障后回滚并重试成功。320 预览及窄屏的部分经历组选项仍需滚动；390 首个全选按钮部分被底栏覆盖。 [导入与组装独立验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/resume-onboarding-layout/2026-12-06/final-import-assembly/refined/README.md>)

正式 Web 构建通过，根 `pnpm run check` 退出码 0；Web 81 个测试文件共 814 项本轮实跑，契约检查使用缓存。最终 Edge 定向回归 20/20。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/resume-entry-root-check.log>)。本批为三入口的范围内验收，全产品及原生体验目标仍在进行。

**产品入口、设置和品牌本批已在本地主线验证。** 源码 `a3f00d67006cd1c37311a3a306117dcae1847402` 将 J 形标志接入产品欢迎页、工作台及帮助页，统一总览的下一步入口与 AI 设置页的配置卡、记录菜单和操作层级。390×844、两条虚构配置下，首条“编辑”按钮底部由 850.5 移至 291.3 CSS px，底栏顶部为 790；旧版总览的继续向导按钮本已完整可见。四种视口的七类入口页面无整页横向溢出。 [前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/final/compare.html>) · [独立验收及范围](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/final/independent-verification.md>)

虚构资料的独立浏览器复验覆盖向导草稿菜单、取消和确认丢弃：取消保留两份草稿，确认只删除目标；模拟另一页面更新后，CAS 冲突提示出现且两份均保留。设置的两个配置分别完成默认切换、菜单和取消焦点、删除非默认项；留空 Key 单独保存及受控 API-01 失败测试后，原合成 Key 和已保存名称保留，请求正文及 DOM 不含完整 Key。320×670 与 390×844 的最终弹窗三个操作按钮初始均完整可见；320 用触控手势滚动字段并保存，两个视口的 Tab 限制、Escape 和触控取消焦点返回通过。健康检查的 live 成功、ready 失败没有误报全部可达；非环回请求被阻断。模拟无效桌面 bridge 仅验证保护未就绪提示和隐藏网页 API 覆盖，未验证实际 Windows 密钥库。

浏览器实际 favicon 与欢迎页头、页脚、桌面及移动导航、帮助页使用同一 J 形路径；候选 SVG 按打包转换算法在隔离环境生成并核对 16、24、32、48、64、128、256 px 的七帧 ICO。尚未验证该图标在实际 Windows 安装包或已安装应用中的呈现。 [ICO 七帧校验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/brand/ico-validation.json>) · [像素证明](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/brand/ico-pixel-proof.png>)

正式 Web 构建通过；根 `pnpm run check` 退出码 0，Web 81 个测试文件共 814 项本轮实跑，契约检查使用缓存。最终设置 E2E 6/6，上一轮调整时设置和体验回归 14/14，较早的 M1 回归 24/24，分别对应各轮范围。独立编辑器浏览器复验使用 E2E 构建 `mS510tnx4_PCyqgOhQRg3`，早于仅修改配置弹窗滚动与操作区布局的 `bHoD5nVboJUOY0vYWnl0f`；实际 A4 和 Letter 各两页，尺寸及修改后的文字通过独立核验。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/root-check-final.log>) · [实际 PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/independent-editor-smoke/final/pdf-verification.json>) · [22 项历史基线证据盘点](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/product-entry-layout/2026-12-06/alignment-evidence-89ed296.md>)。该批验收不代表全产品体验对齐目标完成。

**匹配与面试工作流本批已在本地主线验证。** 源码提交 `97e4ce17fd9e022c1aea37e5bef8d86db25d37e0` 统一匹配任务列表、报告与建议审核，以及面试资料栏、题库、自我介绍和模拟面试的布局与操作。正式 Web 构建通过，根 `pnpm run check` 退出码 0；Web 81 个测试文件共 810 项为本轮实跑，契约检查使用缓存。最终 Playwright 19/19 通过。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/match-interview-workspace/2026-12-06/root-check-final.log>)

独立 Edge 验收以同一组合成简历、岗位和会话对照原构建及最终 E2E 候选。390×844 首屏未滚动时，匹配报告主按钮顶部由 1400 降至 431.7 CSS px，模拟面试回答框由 1094 降至 440.2 CSS px，均完整位于顶部为 790 px 的手机底栏上方。1440×900 分别由 1151 降至 309.3、由 939 降至 351.5；320×670 和 768×900 的报告及会话页面横向溢出均为 0。 [五页面前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/match-interview-workspace/2026-12-06/compare.html>) · [独立验证、范围和测量](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/match-interview-workspace/2026-12-06/independent-verification.md>)

独立隔离浏览器中，打开会话 A 后改选不同岗位 B 和简历 B，拦截的面试请求仍引用岗位 A，且不含 B 的简历标记。另在隔离合成库移除会话 A 的源简历，重开时提示源实体缺失、无提交入口或面试请求，历史会话保留。关闭会话和返回匹配列表时焦点分别回到原按钮及任务链接；离开面试页后浏览器后退及刷新保留岗位、简历和模拟面试标签。上述缺失来源负例针对简历；独立复验阻断非环回请求。本批验证完成，全部业务页面体验对齐的整体目标仍在进行。

**A 版 J 形标志的原始 SVG 候选。** 已在 Chrome 的 16/24/32 CSS px、DPR 1/2 查看，保留独立证明页和资产包。横向组合使用可编辑文字，字体外观取决于平台。该原始候选批次未生成 ICO；后续产品接入和七帧隔离校验见上文。 [标志证明](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/brand-identity-study/selected-a-proof.html>) · [SVG 资产包](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/brand-identity-study/JDLens-A-refined-SVG-assets.zip>)

**12 月 6 日按产品反馈调整对齐目标。** JDLens V2 产品内各页采用一致、精致、容易操作的界面。简历工作台以 Reactive Resume v6.1.2 的体验等级为参照，沿用 JDLens 自有的视觉语言、交互与代码。

- 优先重做工作台布局和操作层级。纸面是首屏的视觉中心，内容、排版、校样、下载的入口清楚，低频操作归入有明确名称的菜单。图标按动作放在用户操作的位置，纸面、表单和校样之间切换后可回到原条目、阅读位置或焦点。
- 建立应用共用的原创矢量图标资产及视觉规范，在工作台和各业务页统一导航、图标语义与摆放、菜单层级、字体、间距、色彩及悬停、选中、焦点和禁用反馈。同一动作跨页可辨认，桌面、平板和手机均可获得一致的操作反馈。
- 用同一份虚构简历复测改造前后，记录首屏视觉重心、入口查找、点按次数、焦点和返回位置，并实际完成编辑、试穿、校样、下载和历史恢复。原 22 项仍须逐项验收，覆盖中文排版、本地保存、母版派生、22 款预设、长内容、旧数据、A4/Letter 和实际 PDF。各应用页面的视觉与操作一致、原体验路径可用且相关回归和整仓门禁通过后，才判定目标完成。共享结构及公开分享仍按现有审批流程执行。

**工作台布局与应用共用导航已在本地主线验收。** `c31e41c` 将稿名、保存状态和返回放在左侧，编辑、预览、排版与校样居中，导出 PDF 靠右。版本历史、可编辑文件和工作台导航归入「简历操作」。纸面旁保留缩放入口，窄屏将四个视图放在底部。用同一份虚构简历对照，1440 px 桌面工具栏由 106 降至 64 px，纸面由 624 增至 794 px。390 px 手机首屏可看完整张 A4，320 px 无横向溢出。768 px 平板展开全局导航后，视图入口可见且不重叠。 [三种尺寸的前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/compare.html>) · [平板打开导航](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/after-tablet-application-navigation.png>)

九个业务入口共用图标及选中、聚焦反馈，另交付 33 枚独立 SVG。模板与样式来回切换可保留试穿及各自浏览位置。按 Escape 可先取消拖动或关闭当前菜单，退出目录后回到打开的位置。390 px 触控模拟从试穿、改经历到原位返回、校样及下载，独立提取确认 Letter 文件为 612 × 792 pt，含编辑前的公司及修改后的职位。各业务页内部的版式与操作层级继续按新目标逐页验收。 [图标预览](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/workspace-icons/index.html>) · [SVG 图标包](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/JDLens-workspace-icons.zip>) · [实际下载 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/after-touch-letter-proof.pdf>)

本地主线的 `pnpm run check` 通过，含 Web 806 项。生产 Chromium 的 76 个不同场景均有通过记录。整组通过 73 项，历史回退用例更新菜单入口后完整复测通过，另有离线下载及单语模板两项通过。验证覆盖 22 款试穿、A4/Letter、旧稿、跨窗口、历史恢复和实际 PDF。 [复现与验收记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/README.md>) · [主线整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-unified-editor-ui/2026-12-06/root-check-main.log>)

**简历资产库、JD 库和投递管理的页内布局已在本地主线验收。** `4d8619b` 统一页标题、搜索、视图切换及记录菜单。简历卡突出真实纸面，十个常驻操作收为预览、编辑和更多，导入集中在页头。JD 整行可打开，返回时保留搜索及原记录焦点。投递四视图共享筛选，详情关闭后焦点回到原条目，窄屏摘要可直接改状态。共用菜单在空间不足时向上展开，按当前可见底栏计算，全屏编辑器的简历操作仍在视口内。 [三页前后对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/compare.html>) · [四种视口交互证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/interaction-checks.json>)

以同一组虚构资料在 Edge 对照。390 px 首条记录顶部由资产库 518 降至 296 px、JD 库 278 降至 202 px、投递 399 降至 252 px。320 与 390 px 三页无整页横向溢出。默认列表在桌面、平板和手机的九组 axe 检查中均通过选定规则。原创图标库增至 42 枚，分别核对矢量路径。其余业务页面内部布局继续按整体目标验收。 [复现及测量](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/README.md>) · [独立 SVG 图标包](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/JDLens-interface-icons.zip>)

整仓 `pnpm run check` 通过，含 Web 806 项。Chromium 的 88 个不同场景均有通过记录。整组通过 87 项，减少动效定位按现有桌面目录入口更新测试后连续通过三次。390 px 触控下载的定制稿 PDF 独立核对为一页 Letter，保留导入后修改的姓名。 [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/root-check-verified.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/browser-verified.log>) · [减少动效复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/browser-motion.log>) · [PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/business-page-layout/2026-12-06/mobile-letter-pdf-check.json>)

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

**公开分享在清除本地资料后的撤回已通过环回原型验证。** 分享者保存指定链接的管理凭证，用全新 390 px 触控会话核对编号并确认。接收端重新打开或再次下载时均显示失效，另一条有效链接仍可访问。核验前无写入。常规撤回和凭证撤回遇到权限不匹配或已到期时均提示无法确认结果。8 组管理用例、既有 6 组浏览器和 6 组传输回归通过。独立核对三份实际 PDF 共 7 页。整仓门禁通过，复用含 Web 801 项的缓存。正式服务及存储规则仍待 Major 决策。 [复验与确认界面](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-management-recovery/2026-12-06/README.md>) · [收件 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-management-recovery/2026-12-06/management-pdf-verification.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-management-recovery/2026-12-06/root-check.log>)

**公开分享重启与清除已在单进程环回原型中复验。** 同地址连续启动四次，三次通过强制终止结束前一进程。未到期分享保留原期限和聚合计数，收件端停机时提示重试，重启后与确认稿下载的 A4 逐字节一致。发布和撤回的注入写入故障均可重试。已撤回链接跨重启仍失效，停机期间到期的记录在接收请求前清理，最终库中为零条有效记录及零密文载荷。实测清除了 12 段密文探针。修正凭证核验后的焦点并通过原有 8 组管理、6 组浏览器和 6 组传输回归。整仓门禁通过，复用含 Web 801 项的缓存。本机 SQLite 试验供 Major 决策与正式协议评审。 [复验记录](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-durable-expiry/2026-12-06/README.md>) · [重启后实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-durable-expiry/2026-12-06/durable-share-pdf.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-durable-expiry/2026-12-06/root-check.log>)

**公开分享发布响应丢失后的重试已复验。** 旧环回原型在落库后丢弃响应，重试使有效记录数从 1 增为 2。候选的同一次确认使用同一个编号和同一份密文，重试仍只有一条记录，返回原链接和到期时间。服务重开后，保留会话记录的标签页刷新即可只读找回已生成的链接。并发同稿、不同稿、取消、过期和未上传请求均独立核对。注入释放编号时的写入故障，浏览器未收到成功提示，已开始写入的密文随事务回退。收件端下载的两页 A4 与首次确认稿逐字节一致。6 组新增浏览器用例与原浏览器、撤回管理、持久化及传输回归通过。整仓门禁通过，复用含 Web 801 项的缓存。发布协议仍是隔离候选，正式服务及备份规则待 Major 决策。 [断线与恢复复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-idempotent-publish/2026-12-06/README.md>) · [原行为对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-idempotent-publish/2026-12-06/publish-before-fix.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-idempotent-publish/2026-12-06/root-check.log>)

**旧分享备份的恢复边界已复验。** 对照中，回滚旧单库使撤回稿重新出现在收件端。候选将密文备份与当前授权分开，在同一服务的当前授权库可用时，只恢复授权仍有效且摘要一致的稿件。实测从三份旧密文恢复一份，撤回、到期的两条仍失效，备份之后创建的另一条继续可用。恢复稿的原期限、聚合计数及两页 A4 逐字节保持。独立核对了损坏密文告警、缺失授权拒绝启动、跨库事务回退和密文缺失时仍可撤回。5 组新增用例和既有浏览器、管理、重试及传输回归通过。整仓门禁通过，复用含 Web 801 项的缓存。授权库自身的灾难恢复、备份清理及公开服务仍待 Major 决策。 [备份与恢复复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-backup-recovery/2026-12-06/README.md>) · [原行为对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-backup-recovery/2026-12-06/restore-before-fix.json>) · [独立 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-backup-recovery/2026-12-06/share-checkpoint-pdf.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-backup-recovery/2026-12-06/root-check.log>)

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

四份 A4 和 Letter 实际 PDF 共 10 页，每份的 43 个编号均跨页延续。独立工具核对了全部 11 个链接区域、粗体及校样文字。候选读包挡住七份重算校验值的异常文件，以及两次整库与单份文件混用。正式读包器仍可读 2.0、2.1 和 2.2，并拒绝两个新文件及错误标成旧版本的副本。候选生成清单两次一致。主线 `pnpm run check` 通过，含 Web 799 项。保存与迁移的本批复验面向虚构母版和两款模板。 [复验入口](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/README.md>) · [PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/inline-storage-independent-pdf.json>) · [旧版读包](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/inline-legacy-readers.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/root-check.log>)

**长简历编辑时的纸面更新已加速。** `440534d` 先按原要点的位置估算长条目的分页点，再测量实际分片。86 条要点的四页 Letter 虚构稿在 390 px 触控模拟及 4 倍 CPU 限速下，输入到纸面就绪 P95 从 333 降到 201 ms，浏览器重新排版次数中位数从 30 降到 17。桌面同稿 A4 从 51 降到 38 ms，普通单页与复杂双页的 P95 均低于 20 ms。160 组确定性对照的切点、分片文字和尺寸一致。 [生产构建实测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/README.md>) · [分片对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/matching-cuts.json>)

两份实际下载的 A4 与 Letter PDF 共 6 页，保留每份全部 86 条要点及最后一次编辑。另四份来自不同模板的实际 PDF 共 30 页，逐页要点与上一版对应。Chromium 50 个场景通过，含试穿、纸面定位、校样、导出、历史与单份文件。整仓 `pnpm run check` 通过，含 Web 801 项。 [PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/profile-independent-pdfs.json>) · [四款模板分页](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/regression-independent-pdfs.json>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/verified-browser.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-responsiveness/2026-12-05/root-check.log>)

**局部格式已覆盖 22 款模板的隔离渲染验证。** 同一份虚构母版在 1440 px 桌面和 390 px 触控模拟中生成 44 份 A4、Letter 实际 PDF，共 93 页。独立核对了 294 个链接区域、粗体、逐页编号和实际 PDF 校样。同衡按原要点序号分配中英两栏，跨栏链接保留原地址。作品辑的首字和作品集式简历的成果数字保留模板排版。技档清单、架构图谱两款的 Letter 因编号占宽由两页变为三页。三类简历另用实际本地数据网关和模拟 IndexedDB 验证单份文件、命名与恢复前版本、整库恢复及来源关系。正式局部格式接入仍待 2.3 启用与回退裁决。 [22 款实际文件与复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/README.md>) · [PDF 独立核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/full-independent-pdf-matrix.json>) · [三类简历往返](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/formatted-asset-roundtrip.json>)

**领御统计带的分页顺序已在本地主线修复。** `0d4e00e` 将模板声明的正文栏作为可跨页的列，统计带按完整区块排在摘要及经历前。旧版 A4 长稿在原文和局部格式下均报告首张纸溢出。修复后从正式编辑器下载的 A4 保留统计、摘要和全部 58 个跨页要点。Chromium 51 个场景均有通过记录，含领御的定向复测。整仓 `pnpm run check` 通过，含 Web 801 项。 [旧版复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/before-leadership.log>) · [领御正式入口复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/after-leadership.log>) · [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/verified-browser.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/root-check.log>)

**逐条显隐、手工分页与局部格式的联合候选已复验。** 以 `6f6ca28` 的纸面和本地资料网关测试同一份虚构母版。隐藏并编辑经历后，A4 由九页变为七页，纸面、校样及 PDF 均省略该经历的文字和链接，同 ID 的项目仍有原链接。390 px 触控模拟分别恢复整库与单份文件，两份隐藏版 Letter 逐字节一致。恢复显示后为八页，找回原分页点、编号及链接。2.0 旧稿恢复为纯文本、自动排版，恢复前版本可找回三项状态。独立核对五份实际 PDF、38 页与 17 个格式链接区域。三份重算校验值的异常包在写入前被拒绝，按问题所在提示重新导出当前稿或整库。 整仓门禁通过，含 Web 801 项。 [联合复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-format/2026-12-06/README.md>) · [PDF 核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-format/2026-12-06/joined-independent-pdfs.json>) · [导入拒绝和恢复](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-format/2026-12-06/joined-archive-rejections.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-format/2026-12-06/root-check.log>)

**2.3 回退后继续编辑的候选已复验。** 在生产 2.2 Web 界面先恢复完整演练备份，再通过普通 2.1 可编辑 ZIP 导入三种来源的最新可见稿。旧版按独立母版保存，恢复点中的原稿、岗位、投递和命名历史保持原值。三份实际 A4、Letter PDF 共 15 页，均保留旧版及新版改动、同 ID 的可见项目及普通链接。只删新版字段的对照文件使隐藏文字重新出现在 PDF。回到 2.3 候选后，原稿和三条命名历史完整读回。整仓门禁通过，复用含 Web 801 项的任务缓存。补充回退范围待产品裁决。 [回退复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visible-downgrade/2026-12-06/README.md>) · [PDF 对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visible-downgrade/2026-12-06/old-independent-pdfs.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visible-downgrade/2026-12-06/root-check.log>)

**2.3 联合候选补齐组装和旧版读包验收证据。** 在 `f70b1a1` 基线上两次生成 10 份 Schema 和校验工件，14 个文件与上次浏览器验证所用工件哈希一致。实际 Fastify 处理器配合测试提供商接收冻结 2.1 建议与改写请求。默认略过隐藏事实，显式选中的隐藏经历可用，同 ID 的可见项目仍独立。虚构母版原路径 `/work/2/bullets/0` 对应请求的 `/work/1/bullets/0`。隔离适配器保留 2.3 原始任务，复用 Dexie 网关拒绝旧修订响应和错误的源修订。写入后注入异常能回退，重试只生成一份独立稿。 [执行与复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/README.md>) · [26 项核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/verification.json>)

本批重放 2.0、2.1、2.2 旧包、2.3 整库与单份文件及三份重算校验值的无效包。三项版式与混合历史读回，旧版在写入前拒收新版包。主线 API-13 42 项和本地数据 48 项重跑通过。整仓门禁通过并复用缓存。2.3 候选仍须产品裁决、正式 CCR 批准和集成验收。 [候选哈希](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/candidate-sha256.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/root-check.log>)

**投递详情可打开历史纸面并下载 PDF。** `1bf8836` 从现有自定义简历快照读取关联时的正文、模板和纸型。1440 px 桌面以键盘开启并返回触发按钮。原稿修改后按保留快照删除，再从整库备份恢复到一个 390 px 触控环境。一次点按打开投递稿，可切换实际大小、下载及返回。独立核对实际 PDF 的三页 Letter 及 60 条要点。10 个 Chromium 生产构建场景和整仓门禁通过，Web 802 项。 [复验与样例](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-application-snapshot/2026-12-06/README.md>) · [PDF 文字与尺寸](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-application-snapshot/2026-12-06/delivery-pdf-verification.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-application-snapshot/2026-12-06/root-check.log>)

**2.3 投递快照事务已隔离联验。** 已保存的 2.1 记录保持原格式，含新版稿件的记录按 2.3 保存。删除时保留当时的已存快照，仅为缺少快照的历史引用补录删除前原稿。活稿和来源母版都移除后，整库仍能恢复投递历史。关联错稿、删除依赖变化、事务中断以及两份重算校验值的错误包均有独立失败路径。8 项复验的两次明细哈希一致，正式接入待产品裁决及精确 CCR 批准。 [隔离数据验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-application-snapshot/2026-12-06/application-candidate-verification.json>)

**版本历史可在跨窗口变更后继续同一份对照。** `11883c8` 修复了载入最新稿后退回列表的流程。另一窗口保存后，旧确认仍由事务拦截。一次点按载入最新稿并保留已选历史，用户再次确认才会恢复。恢复前版本保存另一窗口的最新正文，回到编辑器可直接继续编辑。390 px 触控验证所选历史被删除时回到版本列表并恢复焦点。四个生产构建浏览器场景通过，三份实际 A4、Letter PDF 共七页，整仓门禁通过。 [界面与复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-history-resume-after-restore/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-history-resume-after-restore/2026-12-06/root-check.log>)

**2.3 联合候选完成原生库切换及回退演练。** 在主线 2.2 Web 界面与隔离候选目标之间演练。复制 15 个表后，另一窗口修改正文并新增历史会使切换作废。再次导出后，清空原库和写指针之后的异常触发整笔回滚。重试成功后，旧界面可从核验的 2.2 整库恢复并继续编辑。独立 2.3 目标的逐条显隐、手工分页、局部格式及四条历史保持原值。该证据面向一份虚构母版，正式切换和精确契约待裁决。 [原生事务演练](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-history-resume-after-restore/2026-12-06/joint-cutover-native.json>)

**2.3 回退候选补齐 Windows 客户端的恢复和继续编辑证据。** 独立 Electron 配置使用已验收的 2.2 生产运行资源。15 个表的迁移演练覆盖原库回滚、切换后两次强制终止和重开。旧版在空库和非空库均拒收 2.3 包。恢复实际导出的 2.2 包后，三类原稿和四条历史可读。三份旧版兼容副本均完成导入、修改、刷新与实际下载，A4、Letter 共 15 页经独立提取和边界检查，保留新版及旧版的改动和可见链接，省略隐藏内容。隔离 2.3 目标的格式与七条新旧历史保持原值。整仓门禁通过并复用缓存，两轮候选各 14 份工件哈希一致。正式切换范围、回退和精确契约仍待批准。 [Windows 演练](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-windows-rollback/2026-12-06/README.md>) · [独立文件核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-windows-rollback/2026-12-06/verified-windows-files.json>)

**独立预览与 PDF 衔接已在本地主线验收。** `a5ec938` 让「独立预览」等最新草稿写入后再打开，写入失败时保留草稿，可再次进入并重试。编辑器和独立预览的导出确认显示实际模板、纸型和页数。390×844 触控模拟在首屏看到完整 A4，320 px 看到下载入口且无横向溢出。临时切换纸型和密度可按当前纸面导出，返回编辑时显示已应用的样式。实际下载 5 页 Letter、3 页 A4 和手机恢复后的 1 页 A4，分别核对正文、纸张尺寸与字形边界。两份长稿各保留全部 60 条虚构要点。生产 Chromium 33 项通过，整仓 `pnpm run check` 通过，含 Web 802 项。 [复验与截图](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-delivery-continuity/2026-12-06/README.md>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-delivery-continuity/2026-12-06/verified-pdf.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-delivery-continuity/2026-12-06/root-check.log>)

**独立预览可定位问题并进入修正。** 本地主线 `cee9791` 在桌面标出 A4 第 7 页，在 390×844 触控模拟标出 Letter 第 8 页。手机定位后收起检查列表，保留修正入口。同名同 ID 的两个条目分属不同栏目时，可直接进到有问题的自定义条目。邮箱、长网址和主题色进入各自的编辑位置。另一窗口删除前面的链接后，旧入口会提示检查当前稿。两份修正后的实际 PDF 各 7 页，核对了目标正文、其他 55 或 60 条要点和纸张边界。29 个 Chromium 场景均有通过记录，含滚动结束后的桌面重复定位复测。整仓 `pnpm run check` 通过，含 Web 802 项。 [桌面、手机与复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-preview-issue-repair/2026-12-06/README.md>) · [实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-preview-issue-repair/2026-12-06/verified-repaired-pdf.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-preview-issue-repair/2026-12-06/root-check.log>)

**键盘滚动中可直接定位问题纸面。** `ba3a239` 修复了旧滚动在定位完成后继续移动纸面的情况。用真实 Home 键开始滚动并在中途点击，桌面 A4 从旧实现回到第 1 页，改为稳定停在目标第 7 页。定位后 250 毫秒的采样位置一致。24 个生产 Chromium 场景通过，覆盖表单双向定位、手机纸面、历史对照和打印。重新下载的 A4 与 Letter 各 7 页，与上轮对应修正稿逐字节一致。整仓 `pnpm run check` 通过，含 Web 802 项。 [滚动复现与核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-proof-scroll-handoff/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-proof-scroll-handoff/2026-12-06/root-check.log>)

**修正后可直接返回同一份独立校样。** 本地主线 `29bf3db` 在收到「到编辑器处理」后提供「返回校样」，等草稿保存才打开。临时模板、纸型和密度随本次浏览器校样保留，简历仍使用已应用的样式。1440 px 键盘及 390 px 触控模拟均一次操作返回，焦点和纸面按新分页落到修正后的条目。独立核对两份 7 页 PDF，显示的桌面 A4 第 6 页、手机 Letter 第 7 页均包含修正文字。刷新编辑器与校样、跨标签旧链接及普通保存失败后重试均已复验。生产 Chromium 45 项和整仓 `pnpm run check` 通过，含 Web 802 项。 [操作与 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-proof-recheck/2026-12-06/README.md>)

**本页条目可从纸面直接进入编辑。** 本地主线 `a8b47f4` 在页码旁增加按实际纸页列出的条目入口。方向键浏览同步标出片段，Esc 回到入口，Tab 可继续到页码。320 px 入口完整可见。1440 px 键盘与 390 px 触控样稿核对同名同 ID 跨栏目定位，新增正文后按原阅读行返回，纸面内偏移变化小于 1 个 CSS 像素。实际下载的 A4 4 页和 Letter 7 页核对了阅读行页码、86 条要点顺序与文字边界。48 项生产 Chromium 回归及整仓 `pnpm run check` 通过，含 Web 802 项。 [复验、截图及 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-keyboard-paper-entry/2026-12-06/README.md>)

**独立预览可读实际下载的 PDF 文字。** 本地主线 `e1d4312` 在版式检查提供逐页阅读和纸面定位。读取按当前临时模板、纸型和密度生成 PDF，下载复用已校样的文件。切换版式时过期的读取结果不会显示，普通导出可等待自动密度稳定。1440 px 桌面 A4 和 390 px 触控 Letter 样稿各 4 页，正文与侧栏顺序不同，分别核对了实际下载文件的逐页文字、纸张尺寸及边界。320 px 下读取和导出入口完整可见。 [操作、截图和实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-standalone-pdf-text/2026-12-06/README.md>)

**历史对照退出后恢复列表焦点。** 本地主线 `7e1432f` 等历史列表重新显示后再恢复焦点。另一窗口移除所选版本时，焦点回到版本列表。最终构建的生产 Chromium 编辑器回归 59 项通过，移动历史焦点单独连跑五次通过。整仓 `pnpm run check` 通过，含 Web 802 项。 [浏览器回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-standalone-pdf-text/2026-12-06/full-final-browser.log>) · [历史焦点复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-standalone-pdf-text/2026-12-06/history-focus-verified.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-standalone-pdf-text/2026-12-06/root-check.log>)

**编辑工作台可从 PDF 文字打开同页纸面并继续编辑。** 本地主线 `aa7213f` 在逐页文字中提供纸面入口。1440 px 桌面用键盘保留文字按钮焦点，390 px 触控在整页纸面和原文字位置间各一次点按。320 px 可见返回文字、纸面编辑及导出。两种设备均在六页样稿的第 3 页继续改同一条目。四份 A4 和 Letter 下载文件独立核对了页码、72 条要点、纸面边界及同页修订。在文字与纸面之间切换不写入简历。46 项生产 Chromium 回归和整仓 `pnpm run check` 通过，含 Web 802 项。 [截图、实测和 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-workbench-pdf-page-link/2026-12-06/README.md>)

**PDF 可保留更多中文姓名用字。** 本地主线 `69e3e7c` 补充 3,282 个基本平面汉字，预览和导出按需使用本地黑体与宋体。`fded27b` 固定覆盖元数据的字节格式，两次生成的七份文件均与 Git 中的字节一致。桌面 A4「張昀」和 390 px 触控 Letter「歐陽䶮」的纸面字形、校样、文件名和实际 PDF 文本逐项核对。普通对照文件与旧版逐字节一致。桌面实测首次字体资源失败后重试，手机实测读取校样后断网下载。68 个生产 Chromium 场景均有通过记录，含两项字体顺序断言更新后的样式复测。整仓 `pnpm run check` 通过，含 Web 803 项。 [截图、文件与复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-chinese-pdf-coverage/2026-12-06/README.md>)

**PDF 保留《通用规范汉字表》中的 196 个补充平面汉字。** 本地主线 `f269529` 修复校样和导出缺字。桌面两页 A4「林𠅤」、390 px 触控模拟四页 Letter「歐陽𬀩」的纸面字形、文件名、校样及实际 PDF 文字一致。另从同一份矢量 PDF 中依序独立提取了全部 196 字。普通对照稿与旧版逐字节一致。实测首次字体资源失败后重试、已读校样后离线下载及独立预览下载。七份字体和度量资产再生成的字节一致，字库范围外仍由预检提示。68 项生产 Chromium 回归及整仓 `pnpm run check` 通过，含 Web 805 项。 [实际 PDF、截图和回归](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-supplementary-han-pdf/2026-12-06/README.md>)

**手机展开试穿时可看更大的整页并直接应用。** 本地主线 `0c15cc9` 为展开纸面收起重复导航。390 px 触控模拟的陶土 A4 由约 236 增至 332 px，320 px 显示 246 px 宽的整页，应用按钮可点按。以同一份虚构母版实测桌面取消试穿并回第 5 页原阅读行、编辑、校样、下载、命名版恢复和 2.2 整库导出。触控模拟在隔离资料库还原同稿的恢复前版本，从 Letter 第 9 页编辑原经历，再校样和下载。两份 PDF 共 19 页，分别保留 66 条有序要点、同 ID 的项目与完整链接，校样逐页文字与独立提取一致。50 项生产 Chromium 回归及整仓 `pnpm run check` 通过，含 Web 805 项。 [测量、截图、实际文件与门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-editor-end-to-end/2026-12-06/README.md>)

**公开分享完成本机双进程切换演练。** 两个独立进程共用 SQLite 授权库和密文库。发布写入后进程退出，由另一进程重试仍返回原编号、密文及到期时间。同一次确认的并发重试也只生成一条记录。跨进程撤回后，已打开的收件页面无法再次下载。另一个进程保持运行时，从旧密文备份恢复了仍有效的稿件，已撤回的稿件继续失效。到期边界两个进程均拒绝下载，库中授权与密文均清零。手机收件人实际下载的两页 A4 和三页 Letter 与发送确认稿逐字节一致。6 组双进程演练、6 组传输回归和整仓门禁通过。演练使用本机共享卷，正式运营、存储和授权库灾难恢复待 Major 决策。 [演练与实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-process-failover/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-process-failover/2026-12-06/root-check.log>)

**公开分享补齐本机授权库恢复演练。** 隔离候选用单独保留的保护记录核对授权批次与修订号。同批次的旧授权和密文备份在一次撤回后无法启动。保护记录写入失败时，授权和密文同事务回退，另一进程可重试。暂停期间两个进程都拒绝旧下载和上传。明确启用空授权库后，原地址上的旧链接统一失效，新链接可正常发出。390 px 收件页下载的三页 Letter 与确认稿逐字节一致。11 组双进程用例连续两轮结果一致，6 组传输回归及整仓门禁通过。结论以保护记录独立保留且可信为前提，保护记录的灾难恢复、多机存储、留存和运营待 Major 决策。 [恢复过程与实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-share-authority-recovery/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-share-authority-recovery/2026-12-06/root-check.log>)

**2.3 联合范围与回退方式已提请产品裁决。** 两轮各 14 个候选文件重新计算 SHA-256 后符合已记录清单。联合方案与逐条显隐先行方案均可由产品选择。正式接入按选定范围评审精确 CCR。 [决策请求](RESUME-EDITOR-DECISION-REQUEST.md) · [候选文件哈希](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/candidate-sha256.json>)

**2.3 联合候选通过当前工作台组件的隔离复验。** 基线 `6aa0197` 的表单、撤销、样式、文字校样与历史比较组件接入隔离候选。桌面直接选择要点加粗和加链接，隐藏后仍可编辑，撤销与重做同步恢复文字及格式。同 ID 的可见项目仍可定位和下载。A4 由 8 页变为 6 页，触控会话恢复同一备份和旧命名版，再从恢复前版本找回三项状态。候选修复冻结版样式检查挡住 Letter 应用的问题，实际 Letter 下载 7 页。五份 PDF 含未接入投影的对照文件，共核对 32 页、6 个链接区域和连续物理页码。旧版读包器拒绝新归档，14 份候选工件与既有哈希一致，整仓门禁通过。正式接入继续等待 2.3 产品裁决与精确 CCR。 [工作台复验、失败对照和实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-editor-integration/2026-12-06/README.md>)

**2.3 条目操作候选补齐原位显隐以及复制、排序、删除和恢复。** 基线 `10246b0` 的条目菜单和单独编辑页接入显隐，隐藏时保留编辑焦点，恢复后纸面重新选中该条。对照候选会在复制和就地恢复时把隐藏内容带进实际 PDF。适配后复制继承显隐及局部格式，手工分页点仍归原项。全局撤销和就地恢复同步带回原条目、显隐和适用的分页及格式。390 px 触控模拟从独立资料库恢复同一份整库，再操作同 ID 的自定义条目与工作条目。独立工具核对四份 A4 和 Letter 的 28 页、13 个链接区域，以及归档条目及格式绑定。另重跑工作台和命名历史流程，五份实际下载共 32 页通过核验。旧版读包器拒绝 2.3，14 份工件哈希与既有清单匹配。主线整仓门禁通过，复用含 Web 805 项及本地数据 246 项的缓存。正式接入待 2.3 产品范围及精确 CCR 批准。 [条目操作、反馈和 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-entry-actions/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-entry-actions/2026-12-06/root-check.log>)

**2.3 手工排版候选接入工作台的样式栏和页码导航。** 基线 `afb85e3` 上可按计划页分配主栏和侧栏，试排后取消或一次应用及撤销。桌面拖放把教育经历从实际第 7 页主栏移到第 8 页侧栏，键盘六次按键完成另一次移栏并保留栏目焦点。390 px 触控模拟恢复桌面整库，移动自定义小节后能在同一视口看整页并回到原定位按钮。Letter 和栏目位置可一次保存。独立工具核对 A4、Letter 两份实际下载的 16 页和 6 个链接区域。六款可调侧栏模板与墨线 ATS 共七款完成纸面位置复验。另一标签保存正文时，过期的排版写入被拒。对照期间存储再次更新会要求确认最新稿，随后可继续编辑。14 份候选工件哈希与既有清单一致，旧版读包器拒绝 2.3，整仓门禁通过并复用缓存。正式接入待 2.3 范围及精确 CCR 批准。 [工作台、跨窗口与实际文件](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-layout-inspector/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-layout-inspector/2026-12-06/root-check.log>)

**2.3 局部文字格式候选接入工作台的摘要和要点字段。** 基线 `33cc6e4` 的旧候选在整段替换带格式摘要后因空格式记录保存失败。隔离接入修复此路径，一次撤销恢复原摘要及格式。就地工具条在长字段上方，粗体、链接及编号在编辑框里可见。桌面通过 Ctrl+B、Ctrl+K、撤销重做、中文选词确认及要点拆合。390 px 触控模拟恢复独立资料库后完成链接修改、移除、撤销及 Letter 下载。独立工具核对两份实际 A4、Letter 的 14 页、6 个链接区域及 11 个要点标识。字库外的「𠮷」触发 PDF 校样拦截，撤销后可下载并保留「𠳐」及原格式。旧读包器拒绝新版归档，14 个候选契约工件哈希一致。既有工作台及历史流程五份实际下载共 32 页复跑通过，主线整仓门禁通过并复用缓存。正式接入待 2.3 范围和精确 CCR 批准。 [就地编辑与实际下载](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-inline-tools/2026-12-06/README.md>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-inline-tools/2026-12-06/root-check.log>)

**简历纸面和 PDF 已补齐一批生僻姓名用字。** 本地主线 `3181566` 更新黑体常规、粗体和宋体的补充字体，增加三种字体共同支持的 2,055 个补充平面汉字。旧构建会在校样与导出时拦截「𠮷」，修复后桌面墨线 ATS A4 和 390 px 触控模拟的陶土 Letter 均保留实际纸面字形、校样文本、文件名和 PDF 原字。五份实际下载共 14 页，独立提取两份压力测试中的全部 2,251 字。普通稿与旧版逐字节一致。字体失败后重试、校样后离线下载及两处字库外字符同时提示均通过。 [实际文件、取字和字体哈希](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-han-name-glyphs/2026-12-06/README.md>)

同一批字体也在隔离的 2.3 局部格式候选中复验。摘要中的「𠮷」和「𠀋」随整库迁移，A4、Letter 的 14 页保留原字、粗体和六个链接区域，14 份候选工件哈希一致。该候选仍待 2.3 范围和精确 CCR。生产 Chromium 回归覆盖 72 个不同场景，71 项在整组运行通过，触控独立预览量测断言修正于 `6f961f5` 后连续通过三次。整仓 `pnpm run check` 通过，Web 81 个测试文件共 806 项。 [隔离 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-han-name-glyphs/2026-12-06/inline-candidate/inline-independent-files.json>) · [浏览器覆盖](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-han-name-glyphs/2026-12-06/browser-coverage.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-han-name-glyphs/2026-12-06/root-check-final.log>)

**手机校样可读整页文字并原位往返。** 本地主线 `deb1664` 把已读出的校样文字铺满编辑器的窄屏工作区。320 px 触控模拟的阅读区域高度从 149 增至 534 px，整张 A4 纸面宽从 204 增至 280 px。390 px 的 Letter 文字区域从 197 增至 638 px，整页从 303 增至 350 px。独立预览新增「返回 PDF 文字」，第 3 页纸面及文字可单次点按来回切换。当次校样滚动位置与原按钮焦点均恢复，320 px 的独立预览纸面完整可见。桌面保持并排校样与键盘定位。手机翻页后可留在当前纸页编辑。

同一虚构长稿的五份实际 A4、Letter 下载共 41 页，独立核对文件、逐页文字、纸张边界、78 条要点和生僻姓名字，下载文件与旧构建逐字节一致。51 个不同的 Chromium 回归场景均有通过记录。整组先通过 50 项，翻页后立刻编辑的场景在最终构建的 Chromium 连续通过三次，Edge 连续通过两次。另一起手机校样往返用例同批重复通过。整仓 `pnpm run check` 通过，含 Web 806 项。 [实测、原版对照和下载](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-mobile-proof-reading/2026-12-06/README.md>) · [独立 PDF 复核](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-mobile-proof-reading/2026-12-06/verified-pdfs.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-mobile-proof-reading/2026-12-06/root-check.log>)

**长简历放大后保留原阅读位置和页码。** 本地主线 `a1d3095` 在编辑器和独立预览中按当前纸面阅读位置缩放，并用同一位置计算页码。旧版 390 px 触控模拟从第 4 页放大到 150% 时，纸面会回到第 2 页。修复后，桌面和触控模拟的 A4、Letter 四组样稿，在页中和页尾放大均留在第 4 页，纵向偏差小于 0.5 CSS px。恢复适宽后回到放大前的纸面位置。四份实际下载共 36 页，与旧版对应文件逐字节一致，独立核对纸张尺寸、文字边界、78 条编号及姓名用字。最终 Chromium 67 项、Windows Edge 2 次定向复验和整仓 `pnpm run check` 通过，含 Web 806 项。 [缩放、页码与 PDF 实测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-zoom-anchor/2026-12-06/README.md>) · [最终 Chromium](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-zoom-anchor/2026-12-06/browser-final.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-zoom-anchor/2026-12-06/root-check.log>)

**手机独立预览首屏能看全第一张纸。** 本地主线 `ddc4a31` 在手机端将模板、纸型、密度、缩放和版式说明收进「设置」，翻页、版式检查及下载都在首屏。320×640 触控视口的墨线 ATS A4 可见高度由 270 增至 396 CSS px，纸面宽度为 280 CSS px，顶部从 307 移至 153.5 CSS px。390×844 的陶土 Letter 首张纸也完整可见。320 px 可读完整的临时纸型标识。Escape 收起设置后焦点回到入口，翻页和点按纸面也可收起设置。桌面纸面位置与基线一致。三份实际 A4、Letter PDF 共 11 页，校样文字、纸张尺寸、生僻姓名用字和逐页渲染均通过独立核对。Chromium 67 项流程及三视口无障碍走查、Windows Edge 4 项通过。补上测试环境缺少 `matchMedia` 时的适宽回退后，6 项定向单测与最终构建的 8 项预览流程通过。整仓 `pnpm run check` 通过，含 Web 806 项。 [首屏前后对照和 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-mobile-preview-first-sheet/2026-12-06/README.md>) · [最终预览流程](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-mobile-preview-first-sheet/2026-12-06/browser-focused-verified.log>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-mobile-preview-first-sheet/2026-12-06/root-check.log>)

**2.3 的独立预览和编辑器已共用候选纸面。** 基于 `debefb8` 的隔离对照中，母版在编辑器隐藏的经历和小节仍出现在独立预览下载，分页点也未生效。接入后，母版、定向与自定义三类稿件在独立预览保持同页分组，临时 A4 或 Letter 下载排除隐藏内容，同 ID 的其他栏目保留。可见经历的分页点由对照的第 1 页移到第 2 页，项目在第 3 页。桌面在进入预览前编辑摘要，两种触控视口分别新增项目和摘要的粗体链接。四份候选 PDF 共 28 页，另有 5 页对照文件，经独立核对文字、纸型和准确链接范围。Windows Edge 的自定义稿与 Chromium 逐字节一致。派生稿各新增一条导出历史，三条命名历史及已应用纸型保留。14 份契约工件哈希一致，主线整仓门禁复用通过缓存。候选仍待 2.3 范围、回退及精确 CCR 批准。 [复现、浏览器和实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-standalone-proof/2026-12-06/README.md>)

**只读分享已通过实际工作台到收件端的隔离复验。** 使用主线 `63ed1b0` 的实际编辑与独立预览组件接入本地候选服务。从已保存稿点击「分享此稿」继承已查看的纸型和模板，联系方式按邮箱、电话及单条网址勾选。对照的五页确认稿含隐藏经历并漏掉手工分页，接入统一纸面后为七页且省略隐藏内容。修复发送确认结束时意外关闭分享面板的问题。桌面打开确认窗后从另一标签修改原稿，确认文件与收件文件逐字节一致。Chromium 与 Windows Edge 的三组 A4、Letter 收件稿共 21 页通过独立核对。390 px 收件人可在首屏下载，口令开稿、撤回及长条目阻断均通过。确认前及阻断路径无稿件上传。6 组传输与整仓门禁通过，整仓复用缓存。正式服务的运营方和留存范围已提请产品裁决。 [编辑、确认与收件的完整复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-editor-sharing-handoff/2026-12-06/README.md>)

**独立预览已复验跨窗口的稿件更新。** 原构建 `8cd3155` 在另一窗口隐藏个人总结后仍能下载含该总结的三页 Letter。主线 `fdda094` 在检测到已保存稿变化时收起旧校样和导出对话框，载入最新稿保留临时模板、纸型和密度。生成校样途中恢复到同一修订号也会作废旧结果。Chromium 桌面和 390 px 触控模拟、Edge 触控模拟均完成更新、校样和实际下载。四份 A4、Letter 下载共 12 页通过独立文本和几何核对。旧校样链接仍会提示内容变动，重新校验可指向正确字段。整仓 `pnpm run check` 通过，Web 806 项测试，最终生产 Chromium 回归 68 项通过。 [复现与最终证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-preview-cross-window-freshness/2026-12-06/README.md>) · [独立 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-preview-cross-window-freshness/2026-12-06/verified-pdfs.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-preview-cross-window-freshness/2026-12-06/root-check-final.log>)

**编辑工作台内的跨窗口校样及下载已复验。** 对照构建 `27b410a` 在另一窗口隐藏个人总结后仍可从工作台下载含该总结的三页 Letter。主线 `d5f063b` 检测到已保存稿变化时提示纸面待更新，收起旧校样和导出框。桌面和 390 px 触控模拟一次操作载入最新稿，继续在工作台校样和下载。生成途中恢复同一修订号会作废旧结果。实测冲突中的本地输入可另存副本，原稿保留已恢复正文。四份 A4、Letter 实际文件共 14 页通过独立提取及边界检查。整仓 `pnpm run check` 通过，Web 806 项，最终生产 Chromium 回归 78 项通过。 [跨窗口复验与文件](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-editor-cross-window-delivery/2026-12-06/README.md>) · [独立 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-editor-cross-window-delivery/2026-12-06/verified-pdfs.json>) · [整仓门禁](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-editor-cross-window-delivery/2026-12-06/root-check-verified.log>)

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
