# CCR-13 最终回归：预览与实际 PDF 分页一致性有限修复

ASSIGNED / PRODUCTION CANDIDATE。唯一作者 `/root/preview_pdf_parity_repair`，独占 `C:/Users/KAIR/.codex/worktrees/preview-pdf-parity/JDLENS-V2` / `codex/preview-pdf-parity`，精确起点 `ac4fedb2f56a590207ebd81b514078e25b2bd569`，clean；managed操作 `a5d88a22-ea0b-44d3-ad80-933c214c78bb` 已 completed/attached。起点包含独立 QA 作者的八项兼容测试修正候选，只读，不代表 root 已接受。你不是测试发现作者或集成裁决者，最终由 root 独立复审和合并。

## 有限登记项

独立 QA 正确 E2E 环境、字体就绪且 DOM 连续稳定600ms后，首76项实际 native1：67通过、9失败、0skip/flaky。真实原件在 QA 树 `temp/ccr13-qa-compatibility/browser-first/`。七项实际应用内 PDF 与屏幕纸页不同：AS18 lead-vista Letter4→3、product-case Letter5→4、sales-compass Letter5→4、scholar-record A4 4→3、global-english A4 4→3、bilingual-twin Letter5→4；旧 rs3 portfolio-folio4→3。原字体/DOM稳定前曾通过不构成最终证据。另旧RS1两项自动密度预期（15条高填充compact却relaxed、13条死区standard却compact）待实际物理fill诊断，不能让算法迎合陈旧条数。不得扩大开放审查。

先读 AGENTS、PRD F05/F06及NFR、Frontend TRD相关章节、M0、RS1纸张提示词/最终复审、RS3最终复审、Task5最终集成报告、本提示词、八个相关spec。PRD要求可核对的屏幕/实际PDF结构一致、A4/Letter尺寸、文本可搜索、十五模板关键构图和全部事实保持。缩放不改变物理排版。当前生产 PreviewClient 使用物理 measurementScale=1；自动密度按 lastPageFill 与 .72/.92/连续两次评估，PDF engine 另行布局且未接屏幕当前密度。只读诊断已发现首四个AS项切manual standard时与首PDF相等，隔离原因而非关闭问题。不要先入为主重做整个排版引擎。

## 所有权和禁区

你不是独自在仓库工作；不要撤销其他作者改动。只允许必要的 `apps/web/app/app/resumes/[id]/preview/_components/PreviewClient.tsx`、`apps/web/app/app/_lib/pdf/**`，自有 `apps/web/app/__tests__/preview-pdf-parity-*.test.ts`、自有 ignored 浏览器探针/证据与 `docs/prd-v2/CCR13-PREVIEW-PDF-PARITY-DELIVERY.md`。如确需 PaginatedPaper/ZoomedSheets 的小型布局身份/稳定接口，先报告 root 获得具体授权。renderer模板/纯分页/自动密度算法默认只读；不得重做整个编辑器。不得修改八个 QA spec/任何旧断言、contracts/shared包/API/锁/依赖/根配置/其他功能/主持状态。不用 goal 工具，不切其他树/分支、不merge/push/部署。只有 root 可以记录 PASS/REVIEWED。

## 结果要求

1. 原七真实失败在相同合法输入与相同业务断言下红→绿；预览/真实应用内 PDF 每页结构可核对且全部事实守恒，不通过假页、额外空页、硬编码模板/fixture/pageCount、只改计数、删文、无限压缩或降低断言凑绿。
2. 优先有限、可维护的同一排版依据。可先调查实际密度是否能安全传入现有PDF布局。若采用实际稳定纸页生成矢量 PDF，必须保留真实可选/可搜索文本、正式嵌入字体、正确物理尺寸/缩放取消、双栏/项目卡/关键线框，不能截图/raster PDF、不读整个文档/隐藏测量/秘密入口。导出对应当前资产/模板/纸张/密度的不可变内容，异步字体/数据变更不混页；导出记录保持CAS和不回写母版。
3. 既有纯 RenderModel PDF API/确定性单测兼容；失败保留正文和可重试错误，不能静默 fallback 到另一份不一致排版；不虚称手动/自动密度只是缩放。
4. 有限负例证明缩放两档 PDF 不改页数/内容、隐藏/越界测量不导出、失败/迟到不污染当前资产；原中英/双栏/卡片字体和文本几何断言保留。不开放fuzz。
5. 密度两项只诊断，不自行改预期或生产算法；QA作者与root核实际fill区间，有证据后由root分级/授权。

## 验证与停止

浏览器3100/4010目前归 QA 作者，你可安装冻结依赖、只读调查、写生产/自有unit和提交；未经 root 明确交接不得启动/访问/停止该端口服务。不杀未知进程。用真正 Remove-Item Env 清变量，E2E显式4010/flag1且核实际bundle；normal/unit清两flag。保持1worker/retry0/旧超时和预算，report与meta分名保全。

提交生产/自有单测与报告分离，Web lint/typecheck/unit/build以及原七PDF/必要相关原测试真实执行；完整根门禁和实际main全回归由root执行。首红/装置失败不覆盖，列真实tested HEAD、native exit、源边界、未跑项和原件SHA。完成后 clean STOP 于 CANDIDATE / WAITING FOR INDEPENDENT REVIEW，不自裁、不扩功能。
