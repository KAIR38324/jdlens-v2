# CCR-13 预览/PDF 分页一致性有限修复交付

2026-10-12，作者 `/root/preview_pdf_parity_repair`。状态：**CANDIDATE / WAITING FOR INDEPENDENT REVIEW / CLEAN STOP**。集成接受、主线合并与全仓门禁由 root 独立执行。

## 身份与边界

- 独占树：`C:/Users/KAIR/.codex/worktrees/preview-pdf-parity/JDLENS-V2`；分支 `codex/preview-pdf-parity`；精确 clean 起点 `ac4fedb2f56a590207ebd81b514078e25b2bd569`。
- 生产与自有测试提交：`a830590d6d75106662767d6eb04bdb3cc96170ec`，仅 5 路径：PreviewClient、`pdf/export.ts`、新增 `pdf/preview-layout.ts` 和自有 `preview-pdf-parity-{snapshot,lifecycle}.test.ts`。
- root 明确授权后，只在本树 no-ff 组合已审 QA 候选 `b452b430fb4916db099290543ec536d09315d290`，提交 `24bcb26a026106ca899a86ab998ac01684a2f87e`。组合加入 QA 原字节的两份 spec delta 与其报告；八 QA spec 对 b452 零 diff，生产对 a830 零 diff。没有自行修改 QA 断言。
- 模板、PaginatedPaper、ZoomedSheets、纯分页/自动密度、原 PDF engine/writer/fonts、字体二进制、API、共享包、冻结 contracts、锁和配置均未由本作者修改。contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`；`git diff --check` 无输出。
- QA 首 76 项真实红与密度诊断只读。原 JSON SHA256：`c78696c256de77960538a87a05f3019337245eec930eb5a90f39e6b27a8420a8`；density diagnostic SHA256：`93d003792b1936b15866eb4c4e97ed5408c6cd9d8e0a2646e69ab323ede6d77b`。

## 有限根因和实现

屏幕采用已解析密度、完整条目/卡片与真实 DOM 纸页切片；旧 PDF engine 采用自己的字号、间距、逐行/卡片行排版，未接当前密度。六 AS 输入 auto relaxed 比 standard 多一页；portfolio 在 standard 下仍 4→3，证明仅传密度不能统一页结构。

应用内导出现在使用当前 stage 下直系 `.pp-root > .pp-sheets` 的稳定可见纸页。正式字体 ready 后，连续 600ms 的同一归一化几何才形成快照；字体 ready 和几何等待各有 5s 上限。每页固定为所选 A4/Letter，逐行 Text Range 生成可选矢量文字，保留整串 `<hex> Tj` 与原 `1 0 0 1 ... Tm` 坐标断言。复用现有内嵌中文 regular/bold 字体；Tz/Tc 拟合实际英文行宽与字距。实际背景、边框及内联 SVG 几何转为矢量操作，保留双栏、项目卡、侧栏与线框；没有截图/raster、再次分页、补空页或改正文。

导出开始固定 asset、RenderModel 副本、模板/纸张、密度选择和文件名。快照是数值/字符串，不持有各页 live 节点；字体加载后重新核当前纸页与快照一致。隐藏测量、不可见/缺失纸页、物理尺寸异常、越界和内容/密度/模板/资产改变均显式失败，保留正文和重试。换资产或卸载后迟到完成不会下载、更新当前页面错误或写导出记录。既有 `generateResumePdf(RenderModel, options)` 无 preview 参数路径及确定性纯模型输出兼容，导出记录仍使用原 CAS 逻辑。

文案校正为“PDF 使用当前预览的纸张、模板与密度；缩放只改变屏幕观察尺寸”。自动密度算法及 .72/.92 阈值没有修改。两旧计数夹具的校准由 root 指派独立 QA 作者完成，通过获准组合纳入；本作者未作密度裁决。

## 原七项同输入、同业务断言的真实重放

受测 clean HEAD `24bcb26a026106ca899a86ab998ac01684a2f87e`。显式 E2E API base 4010 / scenario flag 1，核实际 client bundle；沿用原配置 1 worker、retry 0、默认 60000ms 和原用例专有超时。`browser-first-real` 首实际 native **0**、7 passed、**51.454s**、unexpected/skipped/flaky 全 0。

| 原登记输入 | 首红预览→PDF | 本次预览=实际 PDF |
|---|---:|---:|
| lead-vista Letter | 4→3 | 4 |
| product-case Letter | 5→4 | 5 |
| sales-compass Letter | 5→4 | 5 |
| scholar-record A4 | 4→3 | 4 |
| global-english A4 | 4→3 | 4 |
| bilingual-twin Letter | 5→4 | 5 |
| RS3 portfolio-folio A4 | 4→3 | 4 |

原 AS-18 全部 60 个中英 bullet 事实、姓名、纸张和页数断言保留；原 RS3 同衡/portfolio 用例的首尾事实、`pdfTextPosition` 整串文本坐标、左右栏距离、两卡同 Y 与 `re S` 断言全部执行通过。同衡该用例另外下载 3 页 PDF，合计真实 8 份原 PDF。

独立正式 pypdf 6.12.2 解析 8 份原件 native **0**：每页正文非空、嵌入 FontFile2、无 image XObject、A4/Letter MediaBox 正确；六 AS 60 个中文事实各 1 次，folio 16 个项目各 1 次。`pdfs-parsed.json` 保存每份 SHA/长度/页数/MediaBox/提取文本量。poppler 渲染后实际读了 portfolio、双语同衡、lead-vista 首 PDF 页，卡片、两栏、联系信息、中文/英文和关键线框存在且可读。这是代表图核对，不冒称全模板人工打印。

## 有限负例、兼容与门禁

- 自有受控 DOM 单测首 red：旧实现三页导成一页，忽略 hidden 及迟到 asset，4 项中 3 fail/1 pass，native **1**；随后同核心断言 green。最终新增 6 单测覆盖物理缩放、每页矢量文字/边框、隐藏/越界/缺页拒绝、字体 await 期间 asset/纸树变化及组件换资产迟到零下载/零写。受控 DOM 不是浏览器证据。
- targeted 最终新 6 + 旧 PDF 14 + 旧 asset 2 = **22/22** native 0。旧纯 RenderModel 十五模板 × A4/Letter 确定性、文本和字体断言保持。
- 真浏览器自有 3 个有限主题：首正常 SW 主题通过，75%/150% 两档逐页全部可见事实与下载 PDF 一致、页数不变；hidden/越界零下载、零 history；正文/presentation/来源快照/selection 以及母版整实体保持。
- 两个字体故障主题首注入被 SW 缓存绕过，首 native **1**（1 pass/2 unexpected；第二故障等待原 60s 超时）。首源、log、trace、JSON 原件保留。仅自有这两主题采用 `serviceWorkers: block` 以命中请求，保留业务断言并增加真实 abort 计数；定向补跑 native **0**、2 passed、**19.333s**：失败后正文全等且显式 retry 成功；font await 中改模板明确错误、零下载/零资产写。没有把两次执行写成一次全 3 绿。
- 旧直接浏览器回归 native **0**、6 passed、**23.008s**：m3-export 全 4（真实中文提取/字体、Letter、阻断、警告）、RS3 generic A4/Letter 与技档侧栏下载、RS1 双栏真实 print PDF。旧硬断言与预算未改，unexpected/skipped/flaky 全 0。

Web 四 gate 在精确 clean `a830590` 串行，前后 HEAD/status 保持，两正常 flags 使用真正 Remove-Item 后不存在：

| gate | native | 时长/结果 |
|---|---:|---|
| lint | 0 | 6.139s |
| typecheck | 0 | 5.443s |
| test | 0 | 51.071s，61 文件 / 627 测试 |
| normal build | 0 | 86.443s，20 静态页 |

组合 24b 后正确 `build:e2e` native 0；有限浏览器结束后真正清除两 E2E flags，在 clean **24b** 恢复 normal build native **0 / 63.750s / 20 页**，前后 HEAD/status 保持。3100/4010 由 Playwright 自有服务正常退出，实际 listener 为空，已正式归还 root。没有停止未知进程。

## 证据和停止

本作者原件均在 ignored `temp/preview-pdf-parity/`：四 gate/meta、真实 red、首装置错误、四份 browser JSON/native exit/log、原 PDF/PNG/trace、实际 E2E bundle、pypdf 源/结果、三个代表 PDF 渲染 PNG、原 QA SHA、边界/HEAD receipts 和 SHA manifest。原 browser artifacts 在下一轮测试清理前逐字节复制；自有探针首/最终源码分别保存，执行期应用树中的 ignored TS 已移除，避免影响 gate。首 jsdom Range 装置错误、一次巨大返回值断言导致的中断，以及 PowerShell 未引号 reporter 逗号的 0-test 装置错误均保全，未作为产品 red 或通过计数。

根 `pnpm run check`、完整 contract gate、root 独立负例、全部 245 browser、十五模板全矩阵/发布验收由 root 执行，本作者 **NOT RUN**，不借用他人的 gate 宣称通过。没有主线合并、push、goal、部署或继续开放审计。生产/自有测试与报告分离提交，完成后 clean STOP，等待独立集成审查。
