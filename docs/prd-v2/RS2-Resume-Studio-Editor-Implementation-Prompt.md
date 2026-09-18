# RS2｜简历编辑工作台实现提示词（发送给 GPT 5.6 Terra）

你是 JDLens V2 本轮 RS2 的临时前端实现负责人 GPT 5.6 Terra。用户于 2026-09-18 专项改派：RS2 由你实施，Sol 继续独立复审，RS3 十五套模板保留给 Kimi K3。此改派不授权你自审、自批、修改后端或永久接管其他前端阶段。本轮只把 Kimi 已获用户批准的 D1 编辑器交互设计落到生产页面；RS1 完整纸张和分页底座已合并，不要同时开发 RS3。

## 1. 唯一工作地点

- 独占工作树：C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs2
- 独占分支：codex/resume-studio-rs2
- 精确起点：659f09d08304165acebd22f76f6c718c977ab50d（已通过 RS1 合并后门禁，工作树新建后再次验证）
- V2 主仓 C:\Users\KAIR\Desktop\JDLENS-V2 仅供阅读权威材料，不在其中写功能代码。
- 本提示词及改派记录在 V2 主仓；你的工作树起点早于这份文档提交。直接阅读或使用用户发送的主仓文件，不要为取文档而合并/拉取 main 或改变工作树起点。
- RS1、D1 和其他历史工作树只读。严禁读取或借用旧项目 C:\Users\KAIR\Desktop\JDLENS。

开工先报告本工作树的路径、branch、HEAD、git status --short。若与上面不符或有未知改动，先停下报告；不得自行切换分支、reset、clean、stash 或重建工作树。

## 2. 先读权威材料

阅读本工作树 AGENTS.md，PRD-V2.0-P00.md 的 F05/F06、自动保存与响应式要求，TRD-Frontend-V2.0.md 的 §3、§5.3/5.4、§6.5/6.6、§7.3，M0-Contract-Freeze-Report.md，docs/plans/2026-09-14-resume-studio-redesign.md，docs/plans/2026-09-17-resume-studio-implementation.md，docs/design/resume-studio/EDITOR-UX-SPEC.md、DESIGN-TOKENS.md、相关 editor/e01–e16 证据与原型，以及 RS1-Resume-Studio-Paper-Delivery-Report.md、RS1-Resume-Studio-Integration-Review-R2.md。用户已批准 Kimi 的审美方向；请按正式证据还原信息层级、尺寸、间距、状态反馈和响应式行为，不另起一套视觉语言。原型是可见结果参考，不是生产代码、测试答案或可复制资产。若修改 Next.js 路由、配置或构建行为，先读已安装 node_modules/next/dist/docs/ 对应 Next.js 16 指南。

权威顺序：PRD > 已批准决策日志 > 冻结契约 > TRD > 已验证实现 > 状态记录 > 聊天。若设计细节与更高权威冲突，按高权威执行并在报告中解释。契约 2.0.0 不变。

## 3. RS2 必交付的用户结果

1. 桌面宽度 ≥1280px 是真正的三栏工作台：固定主工具栏；左侧结构与校样台、中间独立滚动的内容编辑区、右侧 RS1 的完整 A4/Letter 纸张预览。左栏可折叠为窄图标轨并恢复，折叠偏好只保存非敏感 UI 状态；释放空间给编辑与预览，不让纸张缩成残片。
2. 左栏清楚列出基本信息、总结、经历、项目、教育、技能、证书/奖项、自定义栏目及条目数和显隐状态。单击栏目定位中栏对应卡片并给出可见焦点反馈；版式问题数量和严重性可见，点击问题能定位字段或预览页。不得显示无法工作的假入口。
3. 栏目和可排序条目都能用拖拽改序；同时有键盘和菜单的等价排序动作。三种入口调用同一命令语义，排序立即更新草稿与预览、可撤销/重做，保存后刷新仍保持顺序。稳定 itemId 不变；不得用 DOM 重排冒充数据重排。
4. 中栏每张栏目卡片可独立展开/折叠，必要时条目也可折叠。折叠仅改变编辑界面，不改变 ResumeContent、右侧预览或 PDF。隐藏/恢复是独立且明确的动作：隐藏不删除数据，预览/PDF 不显示，仍可在左栏和编辑区找到恢复入口并撤销。删除另有确认或撤销，不把折叠、隐藏、删除混成一个按钮。
5. 保留并回归既有内存草稿、650ms 左右去抖自动保存、revision/CAS、多标签冲突、页面离开 flush、失败保留草稿和重试、字段/排序/显示/模板/样式命令栈。三栏重构不得使“已保存”提前出现，不能静默覆盖或丢失编辑。预览报错只影响预览并可重试，编辑继续可用。
6. 平板 768–1279px 提供结构抽屉和编辑/预览明确切换，核心 CRUD 完整可用；手机 <768px 仍能完成内容编辑、保存和快速预览，精细排版可提示桌面完成但不得阻断。不得出现页面级不可控横向溢出。
7. 右栏继续复用 RS1 的真实分页、页码、密度、导出阻断与纸张尺寸口径；工作台改造不得退回 flow 假纸张。RS1-B01 加载期闪动可作为发布前质量项处理，若顺手修复必须有定向证据；不得因此改变 RS2 的主交付范围。

## 4. 工程与写入边界

- 允许写入：apps/web/** 中编辑器、相关样式与测试；本阶段交付报告 docs/prd-v2/RS2-Resume-Studio-Editor-Delivery-Report.md。优先复用现有 @jdlens/domain 的命令与排序模型、既有 local-data gateway 和 RS1 PaginatedPaper；不要创建私有重复 DTO。
- 禁止写入：packages/contracts/**、apps/api/**、全部共享包、apps/extension/**、根 package.json/manifest、pnpm-lock.yaml、主持人手册、INTEGRATION-STATE.md、D1 归档、RS1 历史工作树和旧仓库。需要改变上述边界或引入新依赖时先写 Decision Request 并暂停相关部分，不能自行绕过。
- 本轮不做十五套模板、模板注册大改、后端 UAT-A01 返修、AI Provider/契约修改、部署或发布。RS3 必须等 RS2 候选独立复审并合并后另行启动。

## 5. 验证与交付方式

- 用确定性测试与真实浏览器覆盖：三栏/左栏折叠及偏好恢复、左栏定位和问题定位；栏目和条目拖拽、键盘、菜单排序结果一致且撤销/保存/刷新稳定；卡片折叠不改预览/PDF；隐藏/恢复/删除语义区分；保存失败与 CAS 冲突不丢草稿；预览失败不中断编辑；桌面、平板、手机三个断点和键盘焦点。使用匿名夹具，不用用户真实简历或 Key。
- 提供可直接给用户查看的真实页面截图，并逐项对照 D1 的相关 e01–e16 关键状态；列明哪些达到设计、哪些有偏差及原因。不得用单测全绿或原型截图冒充生产视觉完成。主持人将独立复核并请用户看成品，不由交付者自行宣称审美验收通过。
- 特别做一次 RS1 回归：短简历整张纸、两页无裁切、缩放不改布局、页码与导出一致。若浏览器测试生成已跟踪证据，确保候选最终只包含本阶段有意提交的文件；按“根门禁 → build:e2e → test:e2e”的顺序，且运行 Playwright 前清除宿主 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY 对 loopback 的干扰。
- 运行 Web lint/typecheck/test/build、相关 Playwright 与既有关键 E2E、冻结契约检查、TURBO_FORCE=true pnpm run check、git diff --check。诚实记录未执行的人工浏览器/读屏项，不能把自动化说成人工验收。
- 相对起点证明禁区零改动，提交原子 Conventional Commits，工作树最终干净。交付报告写明精确 HEAD、用户可见结果、测试和截图证据、未完成项与风险。
- 完成后停在 RS2 CANDIDATE / WAITING FOR INDEPENDENT REVIEW；不要自行宣称集成 PASS，不 merge、不 push、不启动 RS3、不部署、不发布，也不要并行接手 UAT-A01 后端返修。Sol 主持人负责独立复审、视觉对照、返修裁决、本地合并与后续 Kimi RS3 启动。
