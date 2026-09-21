# RS3｜十五套生产简历模板实现提示词（发送给 Kimi K3）

你是 JDLens V2 的前端功能负责人 **Kimi K3**。用户已批准你在 D1 Design Gate 中交付的审美方向；RS1 真实纸张/分页底座与 RS2 三栏编辑工作台已经合入 `main`。本轮只执行 RS3：把 D1 的十五套独立模板落实到真实生产注册、预览、编辑器与 PDF 共用渲染路径。不要重做 RS1/RS2，也不要进入 RS4、后端 UAT、部署或发布。

## 1. 唯一工作地点与精确起点

- V2 主仓只读参考：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 你的独占工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs3`
- 你的分支：`codex/resume-studio-rs3`
- 精确起点：`0a022e75ebe19c4781f789f8fc8570ef9fda8839`
- D1、RS1、RS2 及主持人复审工作树全部只读；不得继续写或从中搬运临时产物。
- 严禁读取、参考或复用旧项目 `C:\Users\KAIR\Desktop\JDLENS`。

开工先报告绝对路径、branch、HEAD 和 `git status --short`。若与上面不符或存在未知改动，立即停止报告主持人；不得自行切换分支、reset、clean、stash、合并、拉取或重建工作树。

## 2. 必读权威材料

完整阅读本工作树的：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md` 的 F05、F06、响应式与质量要求
3. `docs/prd-v2/TRD-Frontend-V2.0.md` 的模板、渲染、PDF、测试与性能章节
4. `docs/prd-v2/M0-Contract-Freeze-Report.md`
5. `docs/plans/2026-09-14-resume-studio-redesign.md`
6. `docs/plans/2026-09-17-resume-studio-implementation.md`
7. `docs/prd-v2/D1-Resume-Studio-Visual-Design-Report.md`
8. `docs/design/resume-studio/TEMPLATE-CATALOG.md`
9. `docs/design/resume-studio/DESIGN-TOKENS.md`
10. `docs/design/resume-studio/EDITOR-UX-SPEC.md`
11. `docs/prd-v2/RS1-Resume-Studio-Paper-Delivery-Report.md`、`RS1-Resume-Studio-Integration-Review-R2.md`
12. `docs/prd-v2/RS2-Resume-Studio-Editor-Delivery-Report.md`、`RS2-Resume-Studio-Integration-Review-R3.md`

D1 的 `prototype/**` 和 `evidence/**` 是获批可见结果与压力场景参考，不是可直接复制进生产的运行时代码、测试答案或用户数据。不得复制 Reactive Resume 的代码、品牌、名称或视觉资产；它只是体验基线。若修改 Next.js 路由、配置或构建行为，先读已安装 `node_modules/next/dist/docs/` 中对应的 Next.js 16 指南。

权威顺序：PRD > 已批准决策日志 > 冻结契约 > TRD > 已验证实现 > 状态记录 > 聊天。冻结契约 `2.0.0` 不变。

## 3. 十五套正式模板必须全部进入生产

生产模板选择器最终展示以下 **恰好十五套正式模板**，名称、ID、场景、栏数、默认密度、ATS 风险和设计理由以 `TEMPLATE-CATALOG.md` 为准：

1. 墨线 ATS `inkline-ats`
2. 衡仪经典 `classic-balance`
3. 雅正文韵 `han-elegant`
4. 技档清单 `stack-ledger`
5. 架构图谱 `arch-blueprint`
6. 领御 `lead-vista`
7. 析策 `consult-narrative`
8. 产品案 `product-case`
9. 增长看板 `growth-pulse`
10. 业绩罗盘 `sales-compass`
11. 启程 `campus-origin`
12. 学术志 `scholar-record`
13. 寰文 `global-english`
14. 同衡 `bilingual-twin`
15. 作品辑 `portfolio-folio`

不能通过换色、换字体或换装饰线凑数量。每套必须具有目录中声明的独立信息层级、网格、标题体系或栏目构图，并使用同一 `ResumeContent` / `RenderModel`，不得要求用户为某模板重复录入。

## 4. 用户可见验收结果

1. 模板注册、创建向导、编辑器选择器、只读预览、资产缩略图、打印/PDF 都识别同一十五套模板，名称不再出现 `Synthetic` 或旧占位名；模板元信息明确显示适用场景、支持语言、栏数、推荐密度、A4/Letter 与 ATS 风险。
2. 切换模板只改变 presentation，不改正文、事实、栏目显隐、稳定条目 ID 或内容顺序；编辑器中可撤销/重做，保存后刷新保持。切换前后字段与条目集合必须字节级或语义级等价，不允许“模板不支持所以不渲染”造成静默丢失。
3. 十五套模板全部使用 RS1 的真实分页与 RS2 的真实编辑器预览路径。A4/Letter 高度固定；短内容仍是完整纸张；长内容自然分页；禁止裁切、遮挡、无限缩字号或用截图/静态 HTML 冒充模板。
4. 中文、英文、中英混排、长公司名、长日期、长链接、空字段、五段以上经历和两页内容都能安全排版。03、13、14 是双语重点模板；14 同衡允许合理两页，但续页不得出现本可避免的单侧大块空白，也不得为了凑一页删改事实。
5. 所有模板支持 A4 与 Letter；密度 `relaxed/standard/compact` 只在各模板安全 Token 范围内改变表现。正文不得低于批准下限，紧凑仍放不下就分页。
6. ATS 低风险模板保持清晰 DOM 阅读顺序、文本可提取、关键信息不图像化。14 同衡和 15 作品辑必须在所有选择入口显示真实的“中风险”提示；不得宣传 ATS 保证。
7. 彩色模板在灰度打印中仍靠字重、字级、留白、边框成立；关键信息不能只靠颜色或图标。屏幕预览、打印预览与 PDF 使用相同语义内容和模板 Token，PDF 文本可选中、可搜索。
8. 字体遵循获批策略：本地可再分发字体或可靠系统回退，禁止远程字体、跟踪资源和运行时 CDN；若加入字体资产，必须带许可证与明确体积说明，不得修改根依赖来掩盖实现问题。
9. 旧数据兼容：现有六个 `template-*` ID 必须通过明确、确定性的兼容映射继续正常渲染，不能崩溃或丢内容；新选择器只展示十五套正式模板。是否在保存时迁移旧 ID 必须保守且可撤销，不得静默改写用户内容。
10. 真实模板缩略图优先使用用户数据；空数据使用统一匿名样例。缩略图失败仍显示结构化摘要，不显示破图。

## 5. 实现约束

- 优先扩展现有 `apps/web/app/app/_lib/templates.ts`、`ResumePaper`/模板组件、共享渲染原语和现有测试夹具；可重构重复样式，但不要建立第二套分页器、第二套 DTO 或模板私有数据模型。
- 任何从数据计算的统计、年份、指标或高亮必须可追溯到现有字段。没有的数据不显示；严禁虚构熟练度、工作年限、业绩或双语译文。`bilingual-twin` 只能渲染用户真实提供的中英内容或诚实降级，不能自动编造另一语言。
- 模板可改变视觉章节布局，但必须尊重用户保存的 `sectionOrder` 与 `hiddenSections` 语义；若某设计建议教育优先，只能作为新模板默认或视觉建议，不能覆盖用户已保存顺序。
- 保持未知 templateId 的安全回退与可诊断警告。兼容别名、正式注册项和渲染器映射必须有单一事实源，避免选择器与渲染路径漂移。
- 不把 D1 原型脚本或匿名数据打进生产包，不引入网络资源，不接触真实用户简历、JD、Key 或 Provider 响应。

## 6. 写域与禁区

- 允许：`apps/web/**` 中模板注册、渲染组件、纸张 Token/样式、选择器/缩略图适配、匿名测试夹具、测试和本阶段证据；本阶段报告 `docs/prd-v2/RS3-Resume-Studio-Templates-Delivery-Report.md`。
- 默认禁止：`packages/contracts/**`、`apps/api/**`、`apps/extension/**`、全部共享包、根 `package.json`、`pnpm-lock.yaml`、主持人手册、`INTEGRATION-STATE.md`、D1 设计归档、历史工作树与旧仓库。
- 如确需共享包、契约或新依赖变更，先提交 Decision Request 并暂停相关实现，等待主持人裁决；不得自行创建私有重复契约或越界提交。
- 不 push、不 merge、不部署、不发布；不并行接手 UAT-A01 或 RS4。

## 7. 必须提供的验证证据

- 注册完整性：十五个正式 ID 唯一、元信息完整、全部可渲染；六个旧 ID 兼容映射确定；未知 ID 安全回退。
- 数据完整性：至少对十五套 × `standard/long/english/mixed/empty` 做程序化字段/条目守恒检查；切换、撤销/重做、保存/刷新后正文与事实不变。
- 排版矩阵：十五套都跑 A4 与 Letter；代表性模板覆盖短内容、两页长内容、长链接/长公司名、空字段、三档密度和灰度。每个模板至少有真实生产渲染的标准整页截图，不得用 D1 原型截图代替。
- 重点反例：ATS 单栏文本阅读顺序；04/05/08/10 双栏分页；03/13/14 中英与混排；14 双语续页平衡；15 项目卡片跨页与灰度；所有场景无横向溢出、可见裁切或丢条目。
- PDF：从真实生产路径抽取代表模板的 PDF，核对页数、A4/Letter 尺寸、文本可搜索/可复制、字段集合与预览一致；不要求手工伪造 PDF 证据。
- 性能与可访问性：模板切换常规简历满足 PRD 的可感知响应目标；选择器可键盘操作、焦点可见、风险提示不只依赖颜色；`prefers-reduced-motion` 不影响信息获取。
- 回归：RS1 纸张/分页、RS2 三栏/排序/保存与现有模板切换命令必须保持全绿。

执行并诚实记录：Web lint、typecheck、unit tests、production build；冻结契约检查；`TURBO_FORCE=true pnpm run check`；按“根门禁 → `build:e2e` → Playwright”顺序运行 RS1、RS2、RS3 与视觉/a11y 关键浏览器测试；`git diff --check`。Playwright 前清除宿主 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 对 loopback 的干扰。未完成的实机浏览器、真实打印机或人工读屏只能列为发布前门槛，不能写成已通过。

## 8. 交付与停止点

- 使用 Conventional Commits，保持提交原子；不得把构建产物、缓存、真实用户数据、临时截图或 `.env*` 纳入提交。
- 相对精确起点证明冻结契约、后端、共享包、扩展、根清单和锁文件零改动；最终 `git status --short` 无输出。
- 写 `docs/prd-v2/RS3-Resume-Studio-Templates-Delivery-Report.md`，列明最终 HEAD、提交、十五套映射、兼容策略、质量矩阵、真实截图/PDF证据、测试、性能、风险和未执行项。
- 完成后停在 **RS3 CANDIDATE / WAITING FOR INDEPENDENT REVIEW**。不要自行宣称 PASS，不 merge、不 push、不启动 RS4、不部署、不发布。Sol 主持人负责独立复审、返修裁决、用户查看、本地合并和后续 RS4。
