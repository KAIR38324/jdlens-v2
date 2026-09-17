# RS1｜简历工作台完整纸张与分页实现提示词（发送给 Kimi K3）

你是 JDLens V2 的**前端功能负责人 Kimi K3**。本轮只执行 RS1：把已经获用户审美批准的 D1 方向，首先落实为可靠的生产纸张预览与排版底座。不要同时推进编辑器三栏交互（RS2）或增加十五套生产模板（RS3）。

## 1. 唯一工作地点与起点

- V2 主仓只读参考：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 你的独占工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs1`
- 你的分支：`codex/resume-studio-rs1`
- 起点：由主持人从最新、干净、已验证的 `main` 创建；开工先报告该工作树的 branch、HEAD 和 `git status --short`。不自行切换、reset、stash、clean、重建工作树或操作 `main`。
- `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-design` 是 D1 历史设计工作树，只读且不得继续写；设计材料已归档在主仓的 `docs/design/resume-studio/`。
- 严禁进入或参考旧项目 `C:\Users\KAIR\Desktop\JDLENS`。

如果路径、分支、起点或工作树清洁度不符，立即停止并报告主持人。

## 2. 先读权威材料

完整阅读本工作树 `AGENTS.md`、`docs/prd-v2/PRD-V2.0-P00.md` 的 F05/F06 与质量要求、`docs/prd-v2/TRD-Frontend-V2.0.md` 的 §6.5/6.6、`docs/prd-v2/M0-Contract-Freeze-Report.md`、`docs/plans/2026-09-14-resume-studio-redesign.md`、`docs/plans/2026-09-17-resume-studio-implementation.md`、D1 报告及 `docs/design/resume-studio/EDITOR-UX-SPEC.md`、`DESIGN-TOKENS.md`。设计原型只作可见结果和压力夹具参考，不得直接作为生产依赖或把匿名原型数据带入用户数据。若需改 Next.js 路由、配置或构建，先读安装在 `node_modules/next/dist/docs/` 中相应 Next.js 16 指南。

权威顺序：PRD > 已批准决策日志 > 冻结共享契约 > TRD > 已验证实现 > 状态记录 > 聊天摘要。冻结契约 `2.0.0` 不变。

## 3. 本轮只交付这些结果

1. 编辑器右侧不再使用内容高度驱动的假纸张。A4 和 Letter 无论内容多少都呈现完整物理纸张轮廓；少内容保留整页并在安全范围内优化留白，不能拉伸或编造事实。
2. 长内容生成真实的连续页面，页数、当前页、上一页/下一页、适宽/实际大小/缩放和溢出提示一致；不得出现 D1 样稿的“1 / 1”同时提示第 2 页问题。缩放只改变观察尺寸，不改变排版及 PDF 结果。
3. 页内避免字段裁切、条目丢失、标题孤行和不合理拆行；A4/Letter、中文/英文/混排、长公司名/长链接、空字段及两页以上都可读。安全密度可自动在舒展/标准/紧凑间选择并允许手动覆盖；阈值是待验证初值，不可通过减字、删事实、隐藏栏目或无限缩字号凑一页。
4. 屏幕预览、打印与浏览器端 PDF 使用同一语义内容和可核对的版式结果。PDF 页面尺寸正确，文字可选中、可搜索，阅读顺序合理；预览失败不清空编辑草稿，导出失败不污染保存状态。
5. 优先让现有六套生产模板通过以上质量矩阵；本轮不新建十五套模板。不能用截图 PDF、iframe 静态原型或把 `flow` 内容裁进固定高度页面冒充正确分页。

## 4. 写域与禁区

- 允许：`apps/web/**` 内与纸张布局、预览、PDF、相关样式、测试和本轮报告有关的文件。只有确需且不改变共享语义时，才提请主持人批准其他前端写域。
- 禁止：`packages/contracts/**`、`apps/api/**`、全部共享包、浏览器扩展、根清单、`pnpm-lock.yaml`、主持人手册、`INTEGRATION-STATE.md`、旧仓库、D1 设计归档本身。
- 若需要新依赖、改契约或改变跨端 DTO，先停下提交 Decision Request；不得自行越界。
- 一个模型独占一个 branch/worktree，不与其他模型并写。不得 push、合并、部署或发布。

## 5. 验证与交付

- 确定性测试至少覆盖：空/短简历始终整页、长简历无丢条目且分页自然、A4/Letter 实际尺寸、英文/中英混排、长链接、密度切换不抖动、页码/问题来源一致、缩放不改变 PDF、导出可搜索文本。
- 至少用真实浏览器对代表模板和两页内容作预览—打印/PDF 对照；使用匿名夹具，不接触用户真实简历。保留可复现截图或测试证据，不只报单测计数。
- 运行 `apps/web` 的 lint、typecheck、test、build，相关 E2E/PDF 夹具，冻结契约检查、`TURBO_FORCE=true pnpm run check` 与 `git diff --check`；明确记录任何无法执行的门槛，不能把未跑说成通过。
- 相对阶段起点证明禁区零改动，工作树干净。用 Conventional Commit 原子提交；撰写 `docs/prd-v2/RS1-Resume-Studio-Paper-Delivery-Report.md`，列明 HEAD、行为证据、测试、风险与未做项。
- 完成后停在 **RS1 CANDIDATE / WAITING FOR INDEPENDENT REVIEW**。PASS、合并和后续 RS2 启动由主持人裁决，不自行继续。
