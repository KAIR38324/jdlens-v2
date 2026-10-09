# UX 专项生产候选交付

日期：2026-10-09。状态：**CANDIDATE / 待独立复审**；本文不作集成 PASS、合并或发布裁决。

## 身份与范围

- 独占分支：`codex/ux-polish`。
- 独占工作树：`C:/Users/KAIR/.codex/worktrees/ux-polish/JDLENS-V2`。
- 起点：`11d7c8004a5fe2998804fbded93c77a3a4eb34ea`。
- 生产及自有单测提交：`b90fe9f48f9d16564c84d81b3e82a5fe85f1ec76`。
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
| Dialog 打开后背景 wheel 使 scrollY1198 到 1898 | 开启时计数锁定 root/body overflow，保留 scrollbar gutter；旧引擎补偿宽度。最后一个弹窗关闭时准确还原原内联样式，焦点进入/返回 preventScroll。 |

其他一致性处理：

- 页面抵达提供 140ms、仅透明度的反馈；不延迟导航、不加 pathname key、不重挂载页面，也不在输入时重播。导航 pending 点只延迟显示 120ms，导航本身不延迟。
- Dialog/toast 进入为 140–160ms，微小 4px 位移仅用于这些局部反馈；弹窗自身可滚动、层级高于编辑器。按钮 busy 提示放在原按钮内部，保存状态预留宽度。
- RS2 工作台用 flex 分配真实剩余高度，toolbar/提示占实际空间，三个 pane 独立滚动；移动工具栏两行稳定布局。保留原模板、密度、打印/PDF 引擎及业务操作。
- 初次 fit 测量移到 layout effect；ZoomedSheets SSR/首绘至少预留一整页 A4/Letter 高度，后续由 ResizeObserver 测量。**这些是源码风险预防，不是已验证的基线可见纸张缺陷**；audit 本轮纸宽保持 448.99px。
- Dialog 的 onClose/dismissible 使用最新 ref，避免父组件重渲染触发焦点清理。这也是预防性稳定处理；独立基线逐键输入、焦点和返回用例原本通过，不能称其为已复现缺陷。
- 总览底部按已实现的投递/面试导航说明；侧栏仅展示 v2.0.0，移除历史开发里程碑 M4。

## 作者验证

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

作者浏览器/E2E/截图：**NOT RUN**，固定 3100/4010 始终由独立 audit/主持人独占。独立基线最终 9 项为 6 红 / 3 绿；候选实际浏览器结果、三视口/键盘/保存/CAS/离开/后退/hash/打印/PDF 回归及必要截图由主持人隔离 review 树完成，本文不提前记绿。

生产候选保持未保存离开确认、CAS、错误和真实保存状态，未写入业务存储规则。UI 记忆仅当前文档内有效，刷新后按本地真实数据重新读取。没有真实用户数据、Key、付费 Provider、push、合并、部署或发布。

实现和报告提交后停止写入，等待主持人独立复审；若收到锁定返修范围，仅在本分支和本工作树续作。
