# UX 专项生产候选交付

日期：2026-10-10（初轮及 R1/R2 为 2026-10-09）。状态：**CANDIDATE / 待独立复审**；本文不作集成 PASS、合并或发布裁决。

## 身份与范围

- 独占分支：`codex/ux-polish`。
- 独占工作树：`C:/Users/KAIR/.codex/worktrees/ux-polish/JDLENS-V2`。
- 起点：`11d7c8004a5fe2998804fbded93c77a3a4eb34ea`。
- 生产及自有单测提交：`b90fe9f48f9d16564c84d81b3e82a5fe85f1ec76`。
- 有限 R1 生产增量：`9626ea0e260d5d107b9fcc613d42fa2ac27d6363`；详见文末。
- R2 生产增量：`bf199fc1e02c3973faf26209e0abba0397491944`；撤回 Preview 的首绘测量预防与 R1 unscale，保留手机 R1。
- R3 生产及自有单测增量：`023b7de92efc577826818f4d87db955b7b2cb3d0`；ZoomedSheets 完整恢复原生产，稳定 gutter 限定普通页面，Dialog 使用实际 gutter 判断。此前相应纸张预防及 SSR 单测说明为历史候选，不代表最终实现。
- 当前 R4 生产增量：`4da3378b4ae039a498c0ea1d9fc88e1d548936fe`；仅取消 Dialog 整面板入场位移，保留透明度反馈，详见文末。
- 写入仅为 `apps/web/**` 与本报告。未升级依赖，未改冻结契约、API、domain、local-data、contract-client、extension、锁文件、旧测试断言或主持人记录。

实现前分块阅读 AGENTS、PRD、Frontend TRD、契约冻结报告、批准的 D1 视觉规则与 RS2 UX 规则；交付时只读核对主持手册和集成状态。路由/layout/loading 变更依据安装的 Next **16.3.8** 文档：layouts-and-pages、loading、linking-and-navigating、use-link-status、use-router。库页历史项使用官方 `router.bfcacheId`，没有改写 Next 私有 history 状态。

## 根因与实现

下列基线浏览器事实由独立 audit/主持人提供；生产作者未重复占用固定端口，不将这些事实冒充作者自测。

| 基线事实 | 生产处理 |
| --- | --- |
| 编辑器旧两栏骨架转为 RS2 三栏，4× CPU 下观察到 7 帧旧布局 | StorageGate、Next loading 与各页本地读取共用 PageSkeleton；编辑器骨架直接采用三栏 chrome。占位标题不是 ready 页面的 h1，保留真实忙碌状态。 |
| 总览已有用户统计位置从 y128.5 到 y270，跃动 141.5px | 统计与 ContinuePanel 均读取完成后一次呈现；等待期维持完整占位。读取失败显示错误与重试，不把未知备份状态显示为“没有备份”。 |
| 24 母版长库 scrollY900 时主导航和辅助导航均滚出视口 | 桌面侧栏 sticky、固定视口高度，主导航内部可滚；main 加 min-w-0，移动底栏和 toast 纳入 safe-area 留位。 |
| 简历库 master 筛选→预览→浏览器返回，筛选变 all、scroll2045 变 0 | 按原历史项缓存 query/type/archive/scroll 四类轻量 UI 状态，最多 20 项；返回等本地读取和搜索 debounce 结果稳定后恢复位置。文档刷新清空缓存，不缓存实体、正文或 Key。 |
| reduce 模式下定位动作仍多帧平滑滚动 | 去掉 html 全局 smooth；明确定位动作读取当前 reduce 偏好，使用 auto/smooth。CSS reduce 停止动画、过渡和平滑滚动，路由 WAAPI 也跳过或即时取消。 |
| Dialog 打开后背景 wheel 使 scrollY1198 到 1898 | 开启时计数锁定 root/body overflow；实际有 stable gutter 时沿用，无预留时按实际 scrollbar 宽度补偿。最后一个弹窗关闭时准确还原原内联样式，焦点进入/返回 preventScroll。 |

其他一致性处理：

- 页面抵达提供 140ms、仅透明度的反馈；不延迟导航、不加 pathname key、不重挂载页面，也不在输入时重播。导航 pending 点只延迟显示 120ms，导航本身不延迟。
- Dialog 进入为 140–160ms，仅透明度反馈；toast 保留 160ms、微小 4px 的局部位移。弹窗自身可滚动、层级高于编辑器。按钮 busy 提示放在原按钮内部，保存状态预留宽度。
- RS2 工作台用 flex 分配真实剩余高度，toolbar/提示占实际空间，三个 pane 独立滚动；移动工具栏两行稳定布局。保留原模板、密度、打印/PDF 引擎及业务操作。
- Workbench 初次 fit 测量使用 layout effect。Preview fit/default measurement caller 与 ZoomedSheets 完整沿用原生产；最初新增的纸张 SSR 高度和 ZoomedSheets layout effect 已在 R2/R3 撤回。**本轮没有已验证的基线可见纸张缺陷**；audit 基线纸宽保持 448.99px。
- Dialog 的 onClose/dismissible 使用最新 ref，避免父组件重渲染触发焦点清理。这也是预防性稳定处理；独立基线逐键输入、焦点和返回用例原本通过，不能称其为已复现缺陷。
- 总览底部按已实现的投递/面试导航说明；侧栏仅展示 v2.0.0，移除历史开发里程碑 M4。

## 初轮作者验证（历史候选）

| 检查 | 实际结果 |
| --- | --- |
| `pnpm contracts:check` | exit 0；12 APIs / 107 schemas / 118 fixtures；2.0.0 breaking baseline 不变 |
| Web lint、typecheck、test、production build | 均通过；Web 47 文件 / 540 tests；正常生产构建编译、类型及 19/19 页面生成通过 |
| 新增有限自有单测 | 2 文件 / 9 项：Dialog 输入重渲染/Tab/Escape/返回/不可取消、叠加滚动锁与精确样式还原、A4/Letter SSR 高度、live reduce、bounded UI 缓存、总览等待与读取失败重试 |
| `TURBO_FORCE=true pnpm run check` | exit 0；lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8；五阶段均 0 cached |
| 全仓代表测试数 | Web 540；API 112 / contract 67；local-data 156；domain 196；client 28；mock 58；UI 43；extension 77 |
| `git diff --check`、禁止路径 diff | 通过；禁止路径最终零 diff |

强制根门禁的本地 ignored 日志为工作树根 `ux-polish-check.log`。门禁完成后仅按主持人要求收口侧栏版本文案及 JSX 排版，再次 Web lint 和 diff-check exit 0；该末次静态文案不影响行为或类型。生成器运行中短暂重建的 contract-client 文件在完成后与起点一致，未提交任何生成漂移。

首轮新增 SSR 测试曾传入 buildRenderModel 类型不接受的 appearance 属性，导致一次 typecheck 失败；删除该测试冗余属性后，随后 fresh production build、全仓 typecheck/test/build 均通过。未修改旧断言来消除失败。

提交时遇到本树 Git metadata 的 0 字节残留 index.lock；确认路径为本树 git-dir、系统无 Git 进程后仅移除该残留锁并重新提交。没有 reset/clean/stash、清理工作文件或操作其他树。

## 复审边界与停止点

初轮与 R1/R2 作者浏览器/E2E/截图：**NOT RUN**，固定 3100/4010 当时由独立 audit/主持人独占。独立基线最终 9 项为 6 红 / 3 绿；候选实际浏览器结果、三视口/键盘/保存/CAS/离开/后退/hash/打印/PDF 回归及必要截图由主持人隔离 review 树完成。R3 仅按主持人授权运行下述三组限定的旧用例对照，不代替最终独立复审。

生产候选保持未保存离开确认、CAS、错误和真实保存状态，未写入业务存储规则。UI 记忆仅当前文档内有效，刷新后按本地真实数据重新读取。没有真实用户数据、Key、付费 Provider、push、合并、部署或发布。

实现和报告提交后停止写入，等待主持人独立复审；若收到锁定返修范围，仅在本分支和本工作树续作。

## 有限 R1：预览测量与手机动作（2026-10-09）

主持人独立反馈：原候选 9 项 UX 加 2 个阴性 probe 通过，六个基线 UX 问题关闭；11 spec / 48 case 的直接回归为 **47 通过 / 1 失败**。唯一失败为旧 `rs3-templates.spec.ts:477` 同衡双语镜像，实际第 525 行原断言要求每页右栏正文长度 >20，候选第三页为 18。主持人在正确重建的原生产 `11d7c800` 对同一旧用例得到 **1/1 通过**，确认本轮回归；作者只读其保全 JSON/error-context/纸张与手机截图。

源码边界明确：PaginatedPaper 的容量为未缩放 CSS px，DOM 高度来自 getBoundingClientRect。Workbench 既有 caller 显式使用 measurementScale=1；Preview caller 原来默认跟随视觉 fit/zoom。候选把 fit 移到 layout effect 后，子测量与父 fit 的时序更易暴露这个尺度耦合，分页签名又不随视觉 scale 重测。本次仅让 **Preview caller 同样显式 measurementScale=1**，通过既有反向 transform 抵消屏幕缩放，不改纯分页算法、模板、字体、正文或 PDF 引擎。浏览器旧失败用例是否关闭仍由主持人重建后独立确认，不用单位测试冒充真实几何证据。

手机截图确认撤销/重做等文本竖排、导出 PDF 换行拥挤。原动作区 nowrap，但子 flex 项默认收缩；共享按钮默认 padding 又优先于 Tailwind 的紧凑工具类。本次在 ≤767px 限定动作不收缩、文字单行，统一 32px 最小高度、12px 字号和紧凑 padding，保留原窄屏水平滚动与全部可访问名称，避免撑宽页面。原手机基线更差，此项按 UX 收口，不描述为新增核心业务故障。

R1 只改两个生产文件（17 行增加、2 行删除），未新增或修改测试。实际作者检查：Web lint、typecheck、47 文件/540 tests、正常 production build、contracts:check、diff-check 全部 exit 0；禁止路径和旧断言仍零 diff。ignored 日志 `ux-polish-r1-{test,contract,build}.log` 保留。本增量没有重跑作者全仓强制门禁；前述五阶段 0 cached 是初候选证据，不能移作 R1 结果。作者仍未占用浏览器端口，R1 浏览器和手机成品截图 **待主持人独立复核**。

R1 代码与报告提交后再次停止写入，保持干净候选，不自行裁决或合并。

## 有限 R2：保留已验证的预览分页基线（2026-10-09）

主持人正确重建后 R1 的 17 项实际浏览器结果为 **16 通过 / 1 失败**：9 UX 全绿，原双语第三页右栏断言通过，十五模板/Letter/长文/网格/单语/A4-Letter PDF 通过。唯一新回归为旧 `rs3-templates.spec.ts:645` 多页真实 PDF 的第 664 行原断言：portfolio-folio 预览 4 页、PDF 3 页；前一个 bilingual PDF 场景通过。原证据保全在独立 review 树 `temp/ux-review-r1`，旧断言未改动。

只读调查确认失败时预览最终仍为“自动（当前：舒展）”及“第 1 / 4 页”，并非捕获页数后变为 3 的测试漂移。Preview 会话密度参与 DOM 测量和自动密度输入；导出只向既有 PDF engine 传 RenderModel/accent，engine 使用自身固定边距/度量，不接收该会话密度。R1 的全量 unscale 改变测量输入，使这条既有独立边界形成直接回归。本轮不扩展引擎、密度、模板或分页规则，也不人工补页、删正文或替换分页事实。

经主持人明确批准，撤回**未有基线可见缺陷证据**的 Preview fit layout effect 预防，恢复其原 useEffect，并撤回 R1 的 measurementScale=1 caller，保持 Preview 原测量调用。相对原生产，Preview 最终只增加共享加载与 reduced-motion 定位行为；手机 R1 和六项 UX 修复保留。此次撤回不称为修复已实测纸宽缺陷，纸宽首绘风险本轮没有成立实证。

R2 仅一个生产文件（3 行增加、4 行删除）；未触及 ZoomedSheets/Workbench、模板、算法、PDF engine、共享包或任何测试。作者 Web lint/typecheck、47 文件/540 tests、正常 production build、diff-check 均 exit 0，禁止路径和旧断言零 diff。ignored 日志 `ux-polish-r2-{test,build}.log` 保留；没有移用初候选全仓 0 cached 结果，也没有重复浏览器。两条旧用例、后续完整 RS3/9 UX 与最终无缓存门禁由主持人重新构建后独立复核。

R2 代码和报告提交后再次停写，保持干净候选，等待有限独立裁决。

## 有限 R3：预览宽度与弹窗实际 gutter（2026-10-10）

主持人正确重建 R2 后的 17 项结果仍为 **16 通过 / 1 失败**：portfolio-folio 多页 PDF 一致性已通过，旧双语镜像第三页右栏长度再次为 18（原断言 >20），9 UX 均通过。证据位于主持人 review 树 `temp/ux-review-r2`。本轮继续只处理这两条原分页/PDF 回归，不扩展引擎、纯分页算法、模板或密度规则。

主持人释放 3100/4010，明确授权作者最多三组、只运行原 `rs3-templates.spec.ts` 的“同衡双语镜像”及“同衡与作品辑多页真实”两条用例；每组均正确 `build:e2e` 后执行原断言，未改旧测试、skip、超时、配置或增加模糊场景。三个有效对照如下：

| 有效对照 | 唯一生产对照变量 | 实际结果 |
| --- | --- | --- |
| 组 1 | ZoomedSheets 从 layout effect 恢复 useEffect，其余首绘预留仍在 | 1 通过 / 1 失败，12.3s；双语第三页右栏仍 18，多页真实 PDF 通过 |
| 组 2 | ZoomedSheets 整体恢复 `11d7c800` 原实现（包括首次高度、依赖和 flex 属性） | 1 通过 / 1 失败，12.1s；双语仍 18，PDF 通过 |
| 组 3 | 保持组 2，仅撤去 html 全局 stable gutter | 2 通过 / 0 失败，10.0s；JSON expected 2 / unexpected 0 / skipped 0 / flaky 0 / errors [] |

组 1/2 阴性表明只撤回测量生命周期/SSR 预留不足以关闭该回归；组 3 的有限对照支持**全局 gutter 改变预览可用宽度，影响其既有 fit/视觉尺度测量**的判断。没有把这一结果推演为全面纸张缺陷修复，也没有调 fit 数值迎合断言。先前怀疑的纸张首绘风险未获可见基线实证，故 ZoomedSheets 最终完整恢复原实现，`git diff 11d7c800 -- ZoomedSheets.tsx` 为零。

最终代码依主持人限定收口：普通工作台继续使用 stable gutter；RouteSurface 根据**当前 pathname**标记独立 Preview，CSS `html:has(.jd-route-preview)` 仅对它使用 auto gutter，加载与 ready 同范围，不受 Next 保留的旧页面子树影响。不增加 key、不重挂载、不修改预览 fit、测量 caller 或分页事实。Dialog 读取 `getComputedStyle(root).scrollbar-gutter`，实际未预留且 scrollbarWidth >0 时补 paddingRight，关闭后精确还原；不再用 CSS.supports 误认为支持即已启用。背景滚动锁、原位置和焦点行为保留。

最终范围撤回了作者自己新增的 A4/Letter SSR 高度两项单测，因为对应预防已经撤回；新增 auto/stable 两项实际 gutter 单测，即使 CSS.supports 返回 true，auto 仍需要真实宽度补偿。自有有限测试仍为 2 文件 / 9 项，全 Web 仍为 47 文件 / 540 项；没有修改旧回归测试或独立 9 UX 的纸张宽高断言。

三个有效组的 build/browser/JSON 日志在作者工作树根 `ux-polish-r3-group{1,2,3}-{build,browser,result}.log`，各组 test-results、原失败 trace/error-context 和纸张截图在 `temp/ux-r3-group{1,2,3}/test-results`，均为 ignored 本地证据。组 1 首次命令的 reporter 参数曾被 PowerShell 逗号解析，执行前报 `Cannot find module 'list json'`；正确引用后才运行有效组 1。该错误单列 `ux-polish-r3-group1-reporter-argument.log`，没有执行测试，不计产品失败或第四组。

三组作者对照结束后检查 3100/4010 listener 数量为 0，并已交还主持人；不再运行第四组。最后的限定 Preview CSS 与实际 Dialog 补偿没有继续作者浏览器测试，须由主持人正确重建后独立验证两条旧用例、完整 RS3/9 UX、横向几何阴性 probe 和最终全仓无缓存门禁。组 3 的 2/2 不能移作最终候选浏览器结论。

R3 代码提交为 `023b7de92efc577826818f4d87db955b7b2cb3d0`，5 文件 37 行增加 / 35 行删除。作者最终范围的自有 9 项、Web lint/typecheck、47 文件/540 tests、正常 production build、contracts:check、diff-check 均 exit 0；构建编译、类型和 19/19 页面生成通过，契约 12 APIs / 107 schemas / 118 fixtures 及 2.0.0 breaking baseline 不变。ignored 日志 `ux-polish-r3-{test,build,contract}.log` 保留。没有移用初候选全仓 0 cached 结果。无共享包、锁、旧断言、业务规则、真实用户数据、Key、付费调用、push、merge 或发布。

代码与本报告提交后停止全部写入，工作树保持干净，端口已释放，等待主持人独立复审；生产作者不裁决 PASS、不合并。

## 有限 R4：弹窗入场与动作几何稳定（2026-10-10）

主持人在主线 `6e1dbb` 的完整 181 项回归得到 178 普通通过、原 T21a 预期失败 1 项及 2 项 unexpected。其一为旧 `m3-perf.spec.ts:194` 的复杂双页 PDF 导出：原 250ms 门槛实测 warm P95 为 **285ms**，十二次样本为 415、270、249、282、246、252、246、251、285、251、249、283ms。此为主持人实际证据，作者未占浏览器重复测量。另一 unexpected 的 nativeDB store 读取就绪问题由主持人另行交测试作者诊断，不属于本次生产返修。

只读原性能测试确认计时在 Dialog footer 的“导出” click 之前开始，随后等待对话框关闭。原 UX 候选 Dialog 整面板使用 160ms、translateY(4px) 的入场动画，会同步移动 footer 按钮几何；这与 Playwright 点击前等待稳定几何的行为形成直接延时风险。该定位解释了 UI 入场为何进入导出耗时样本，不能据此把 285ms 归咎于 PDF 生成算法，也不能提前声称移除动画后必然满足预算。

本轮仅 `globals.css` 2 行增加 / 1 行删除：Dialog 使用独立 `jd-dialog-arrive`，维持 160ms、opacity .8→1 的克制反馈，完全取消整面板入场 transform；overlay 仍使用透明度，toast 的局部 4px 位移保留。未延迟按钮启用或增加交互等待，原焦点、滚动锁、reduced-motion、a11y 语义和所有业务操作保持。未改 PDF engine、模板、分页、旧 250ms 断言、测试配置或任何测试文件。

这次纯 CSS 几何收口没有新增会镜像实现的单测；作者重新运行原 Web 包 lint/typecheck、47 文件/540 tests 及正常 production build，均 exit 0，编译/类型和 19/19 页面生成通过。`git diff --check` exit 0，相对 R4 起点 `f268efdb` 的旧测试/禁区零 diff；此次增量仅 CSS 和本报告。ignored 日志 `ux-polish-r4-{lint,typecheck,test,build}.log` 保留；没有重跑或移用初候选全仓无缓存门禁。

生产提交 `4da3378b4ae039a498c0ea1d9fc88e1d548936fe`。浏览器、性能预算改善和集成结论仍由主持人使用正确构建独立验证，3100/4010 始终由主持人保留，作者未运行浏览器。代码与本报告提交后停止全部写入，保持干净候选，不合并、不 push、不裁决 PASS。
