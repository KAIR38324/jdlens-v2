# 首页入口与简历展示交付候选

日期：2026-10-10。状态：作者候选，等待 root 独立浏览器、视觉与集成裁决；不代表 PASS / REVIEWED。

## 身份与边界

- 唯一写入树：`C:/Users/KAIR/.codex/worktrees/homepage-showcase/JDLENS-V2`。
- 分支：`codex/homepage-showcase`；基线：`5902e14f5826fc306ab02003505f60b1bc8db7c1`。
- 最终生产代码：`b038174eed2d0feb2daebb961942a3305292c729`。后续报告提交只推进本文；作者已经停止生产代码写入。
- 任务按主仓只读 `HOMEPAGE-SHOWCASE-PLAN.md` 与 root 的两项直接范围补充执行：隐私页的一句事实修正，以及首页入口造成的手机编辑壳高度补偿。原 QA / UX 已完成事项不重新开启。
- 作者不是集成负责人，不写 main、主持文档、其他工作树，不 merge / push / 部署 / 发布。未启动服务、未占用 3100 / 4010、未使用浏览器、真实用户数据或付费模型。

已分块完整阅读 AGENTS、PRD、Frontend TRD、M0 冻结报告、已批准 D1 与 Resume Studio 设计规范；布局与导航修改前阅读安装的 Next 16.3.8 layouts/pages、linking/navigation 与 Link 指南。交接规则以只读主持手册及集成状态为准。

## 产品呈现

1. 首页用更短的价值说明、立即开始、开源部署与三项实际信任信息组成左侧首屏；右侧只保留一张完整职业样例，随后以三种用途比较和十五模板名称说明选择，不再重复两张大纸。
2. 样例包含职业摘要、两段工作、两个项目、教育、三组技能与英语技术阅读 / 书面沟通能力，人物、机构和联系方式明确为虚构。删除旧百分比成果和使用团队数量，没有加入客户背书、招聘保证或真实个人数据。
3. 样例仍经过现有内容模型与 `ResumePaper`，不修改任何共享渲染器或模板。仅首页使用 CSS 缩放与自然高度的 flow 展示，不设置正文裁切容器。纸面作为视觉样例隐藏重复标题语义，桌面和手机均有原生“阅读示例全文”展开项，提供正常字号、等价内容和层级标题。
4. 四步闭环具体说明母版、JD / 证据 / 改写审核、四种投递视图和面试准备；同时介绍编辑预览、逐条审核、备份恢复。模板名称、栏数与 ATS 风险直接使用现有目录事实。
5. 本地保存、BYO Key 与 MIT / 自托管在首屏实际渲染。后文与 FAQ 明确区分本地持久保存和 AI / 文件解析 / 链接抓取的请求期间处理，说明 AI 请求经 JDLens 服务临时转发至配置的模型服务。
6. 保留“立即开始”“查看开源部署”“真实产品预览”“四步闭环”“常见问题”“隐私”等合法语义入口。首页正文、样例全文与 FAQ 由服务端输出，原生 details 无 JavaScript 也可阅读；`ContinuePanel` 原实现不变，返回用户仍需主动点击续作。

## 首页入口与直接几何补偿

- 桌面工作台品牌为普通 `Link href="/"`，有 12px 朱砂“首页”文字；手机新增 40px 正常文档流顶栏“JDLens · 首页”。原底栏六业务项及辅助导航不变，没有第七个窄入口，也没有固定覆盖或入场动效。
- 首页链接使用原生锚点语义，继续进入现有 EditorClient document capture 的未保存离开保护；守护、保存、CAS 和数据代码没有改动。真实取消 / 保存 / 续作行为由 root 独立验证。
- 独立 CSS module 只限定 AppLayout main 内的 `.rs2-shell`：手机为 `calc(100dvh - var(--mobile-nav-height, 48px) - 40px)`，保留原导航安全区；桌面仍 `100dvh`，print 仍 `auto`。未分层的限定规则避免 Tailwind 工具类被全局壳规则覆盖；没有修改 globals 或编辑器几何组件。
- 启动脚本仅把“已运行”和“健康就绪”两处浏览器 URL 改为根首页，并更新对应文字。端口、进程、就绪检查与设置提示不变；作者只解析脚本，没有执行启动。

## 有限复审收口

- 初始生产 `158fd7b` 的三处 `.home-hero h1` 会同时命中纸面姓名标题。root 源码复审定位后，`5e131f3` 仅将三处收紧为 `.home-hero-copy > h1`，保留真实模板字体、字号和行距；未修改模板。
- `eb25d7a` 仅把入口高度补偿的硬编码 88px 换成既有 `--mobile-nav-height` 减 40px，保留安全区，桌面与打印规则不变。
- 首轮检查、构建与 root 复审以 `eb25d7a` 的生产代码为准；最终有限样例返修为 `b038174`，不能移用首轮绿色包检查作为最终视觉或行为裁决。

### R1：真实样例信息量收口

root 首轮实际浏览器 33 项为 31 普通通过 / 2 失败（84.209s，0 skip / flaky，errors[]）：原 29 项与两项 dirty / 续作新 probe 通过；两项首页展示 probe 因纸面正文填充率 `0.585769` 未达到原 `>0.6` 门槛而失败。root 已保全 JSON、trace、截图和 probe SHA 于隔离 review 树 `temp/homepage-review/first`。作者没有运行该浏览器，也不把工程检查通过当作信息量达标。

按登记的有限返修，`49e6e1b` 只给两段现有工作、两个现有项目各补一条具体职责 / 方法 / 协作细节，并添加英语技术阅读与书面复现能力：查询竞态与失效会话、财务金额 / 退回 / 跨期验收、事件接口与只读排查、组件参数与升级文档。没有加入成果数字、重复空话或装饰条目。首次 typecheck 指出冻结生成类型中的 `languages` 可选，`b038174` 在同一样例文件以显式数组初始化修正；原失败日志 `homepage-r1-typecheck.log` 保留，不隐去或借旧绿色结果。

相对首轮报告候选 `7ab0605`，最终生产增量仅 `sample-resume.ts` 的 10 行新增。字号、模板、纸张尺寸 / 高度、缩放、首页样式、Nav / 入口、渲染 / 分页 / PDF、业务逻辑和全部测试均零改动；没有裁去 A4 空白或调整填充率断言。目标是约七成舒适内容密度，实际范围、首屏与填充率仍由 root 同四项 probe 和原直接回归独立测量，作者不自行宣称达标。

## 改动清单

| 文件 | 改动 |
| --- | --- |
| `apps/web/app/page.tsx` | 首页结构、具体产品说明、真实目录事实与 FAQ |
| `apps/web/app/homepage.css` | 全部 selector 限定 `.homepage` 的首页样式 |
| `apps/web/app/_components/HomeResumeShowcase.tsx` | 首页专用视觉纸与正常字号等价全文 |
| `apps/web/app/_lib/sample-resume.ts` | 完整虚构样例，仅被首页消费 |
| `apps/web/app/app/layout.tsx` | 两视口普通首页 Link 与专用样式引用 |
| `apps/web/app/app/home-navigation.module.css` | 入口占位直接补偿，保留安全区、桌面与 print |
| `apps/web/app/privacy/page.tsx` | 仅三条原则中的 AI 转发事实一句，与既有矩阵一致 |
| `scripts/start-local-trial.ps1` | 两个打开 URL 与对应提示 |
| 本文 | 作者交付证据与停止记录 |

## 首轮作者检查

以下首轮检查在本树生产代码 `eb25d7a` 执行。运行日志均是本地 ignored 文件，不提交构建或缓存；最终 `b038174` 检查另列，不移用这些结果。

| 检查 | 结果 / 证据 |
| --- | --- |
| `pnpm install --frozen-lockfile --offline` | exit 0，40.1s；`homepage-install.log`，锁文件零变动 |
| `pnpm --filter @jdlens/web lint` | exit 0；`homepage-candidate-lint.log` |
| `pnpm --filter @jdlens/web typecheck` | exit 0；`homepage-candidate-typecheck.log` |
| `pnpm --filter @jdlens/web test` | exit 0，47 文件 / 540 项通过，43.82s；`homepage-candidate-test.log` |
| `pnpm --filter @jdlens/web build` | exit 0，正常生产构建，19 / 19 静态页面生成；`homepage-candidate-build.log` |
| PowerShell AST parse | 语法有效，没有执行启动脚本 |
| `git diff --check` / 边界 diff | 通过；最终文档提交后再核 clean |

构建前清除 `NEXT_PUBLIC_JDLENS_API_BASE` 和 `NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED` 两个 E2E 标志，使用正常 `build`，没有改构建配置。未新增或修改测试、旧断言、预算、skip、预期失败或 harness。

实际生产 CSS 产物 `92db82eb9733c77b.css` 单独输出未分层 `.home-navigation_content__IXzCD .rs2-shell`：手机保留导航变量减 40px，`min-width:768px` 为 `100dvh`，其后 `print` 为 `auto`，限定 specificity 高于原全局 `.rs2-shell`。首页产物中三处主标题规则均为 `.homepage .home-hero-copy>h1`。这是构建样式证据，不代替浏览器 computed / 打印实测。静态首页 HTML 中两段工作、两个项目、教育、技能及预览 / 全文 / 闭环 / FAQ 共十一项内容标记存在，没有 4010 E2E API 地址；禁用 JS 的真实交互由 root 验证。

基线到最终生产的变动仅上述八个生产文件。packages、API、冻结契约、锁与配置、模板 / 渲染 / 分页 / PDF、持久化、AI、旧测试、globals 和主持文档均零 diff；冻结 contracts Git tree 在基线和候选均为 `5de6d5403b8ba503e248be18dd74299b4a1bdd96`。首页样例的生产引用搜索仅命中首页与样例文件；展示组件不调用本地存储、数据写入或 API。

## R1 最终作者检查

以下在 `b038174` 的完整生产代码执行；正常构建前再次清除两个 E2E 标志，没有浏览器 / 服务启动，也没有修改依赖或配置。

| 检查 | 结果 / 证据 |
| --- | --- |
| Web lint | exit 0；`homepage-r1-final-lint.log` |
| Web typecheck | exit 0；`homepage-r1-final-typecheck.log`，完整重跑已关闭可选语言集合类型错误 |
| Web test | exit 0，47 文件 / 540 项通过，46.05s；`homepage-r1-final-test.log` |
| Web 正常 build | exit 0，19 / 19 静态页面生成；`homepage-r1-final-build.log` |
| diff / 禁区与旧测试身份 | 仅 sample 增量与自有报告；最终提交后核 clean |

最终正常构建的静态首页 HTML 已包含查询竞态、财务验收、事件标识、组件参数、语言阅读与英文复现步骤六项新增正文标记；这证明新增内容进入静态展示和等价全文，不代表实际纸面填充率或无裁字的浏览器测量已经通过。contracts Git tree 仍与基线相同，所有首页样式、入口补偿及共享渲染文件相对首轮候选零 diff。

## 独立验证与停止

作者没有运行浏览器或人工视觉验收，不宣称纸面文字范围、三视口首屏、实际 computed 壳高度、打印行为、跨路由 CSS、dirty guard、续作数据或 a11y 已通过。root 在隔离复审树负责旧 Landing 回归、390 / 1280 / 1440 实际截图与纸面全文范围、样例不写库、首页键盘与六导航、未保存取消 / 保存后离开 / 主动续作，以及受影响编辑预览 PDF、串行契约和强制根门禁。

提交报告并核 clean 后作者停止全部写入，保留候选待独立裁决，不扩大原 QA / UX、模板、业务或发布范围。
