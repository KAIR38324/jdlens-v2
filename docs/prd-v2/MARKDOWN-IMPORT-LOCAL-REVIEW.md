# Markdown 整篇导入：本地有限验收

2026-10-24；结论：**PASS / REVIEWED / LOCAL TEST READY**。依据用户新增MD导入与分场景提示词要求、[CCR-14](MARKDOWN-IMPORT-CCR14.md)及[实现计划](../plans/2026-10-24-markdown-import.md)。仅本地开发与测试交付，不推送或发布。

## 用户行为

在“JDLens 本地测试版”的导入文件入口选择 `.md` / `.markdown`，点击“开始解析”。本机UTF-8解码（允许BOM），整篇保留标题、列表、表格、CRLF和emoji，不按版面、字段或段落拆块；一次API04填写母版，用户校对确认后才建档。原文默认收起、未归类内容集中保留。未配置AI或离线时仍可人工归类，刷新恢复、取消及CAS保护照旧。

单文件不超过10MB，MD整篇最多20000 Unicode码点（含空格换行）。超长、空文本、坏UTF-8或二进制控制字符在AI前明确拒绝，不截断。MD不调用API03，不转DOCX/PDF，不执行Markdown/HTML/代码或抓取链接/图片。使用AI时原文只发给用户配置的Provider。

## 提示词与契约边界

- MD场景版本 `2.0.0-prompt.1+markdown.1`，中英两资产；单块、空页码及显式source:markdown元数据选择。正文/userHints不进入可信system或资源路径。明确新版pin可用，显式旧base pin可回退；PDF默认和API06完整提示逐字不变。
- 覆盖章节/列表归属、表格同一行的列关系、工作/实习/项目/教育区别、技能分组、校园/实践/论文自定义章节、日期精度/预计毕业、数字关系/单位/限定词、重复与冲突、未知内容保留、原始Markdown逐字引用和注入隔离。原Schema/事实/证据校验及一次修复不放宽；ai-m2.ts未改。
- 冻结2.0/2.1既有发行物、注册、基线、审批、HTTP/SSE及原FileParseResult/ImportTask原字节不变。CCR14仅新增本地MarkdownParseResult/ResumeImportTask契约及测试；DTO与CSP安全验证器由冻结定义派生并生成。新模块用专用./markdown出口，原client index恢复基线，不让其他功能加载可选验证器。任务仍相同本地envelope/CAS/TTL，导入任务不进备份。

## 来源与复审

- 精确候选025b4fb4fb5524c1d15e054022b81c470ed2c296，44文件；本地merge1d7ca5726fd64074133592bb42769c915ebc2ef6。主线门禁、stage及正常快照来源2a71207d421ad1be0ce6b8254a2137564b25e794。此后只允许本报告与运营状态记录，避免循环回写自引用HEAD。
- 有限独立审查C/I/M=0；亲自执行去重47项，含4组独立正负控、旧任务兼容、真实AiM2Service事实/引用负控、禁止字符串代码生成的五场景及主入口负载隔离。主持全文核报告/保留测具，并核44文件SHA及合后逐字相符。
- 独立报告Git外`C:/Users/KAIR/AppData/Local/Temp/jdlens-markdown-import-review.md`，SHA256 `4f36140ee4bd5593f36d6569e12685bfa64938b079a13983bfd22842e6a49db5`。保留测具SHA256 `cb4bd0ecf4e3c1964f19af52a51ea5278d5d589b93dbf4a463fd4262dc12bc43`。机器绑定及主持核验见Git外markdown-reviewed-bindings-verified.json / markdown-merged-bindings.json。

## 实际验证与保留失败

Git外原件统一在`C:/Users/KAIR/.jdlens-local-test/`。

- 有效先红后绿覆盖缺本地契约/出口、MD预检/UI入口、新版pin、资源复制与真实esbuild主入口负载隔离。定向contracts3、domain30、Web28、API16；最后client全74/desktop57/API197/Web726通过完整门禁。
- 候选完整`pnpm run check` native0/330.493s，五阶段10/18/19/11/9；合后主线完整门禁native0/92.851s，相同输入复用候选缓存，另主线直接28项绿和普通生产构建Chromium离线恢复/取消、超长拒绝2/2绿。见markdown-candidate-bounded-check.* / markdown-main-check.* / markdown-main-focused.log / markdown-main-browser.*。
- 真实Chromium新MD3/3 native0/14.8s（合成SSE响应，非真实模型）；旧六项首轮均绿。新AI流程验证单块/一次API04/零API03/零远程图片请求，确认才创建唯一母版。后续产品仅import子路径替换，由CSP/直接28及主线浏览器重放补证，未重复原模型或全部浏览器矩阵。
- 首两次E2E测具缺响应X-Request-Id、basics.summary，实际生成客户端均拒绝且保留原文；补正确合成响应并逐事件Schema校验后才绿。两个原trace与日志保留，不称首轮全绿。
- 首两次根check native1，分别150.899s和163.026s：整仓并发触发原CSP子进程5秒、esbuild5秒/beforeAll10秒时限。原红保留；修可选模块全局加载，并将client worker限为2/min1，原超时/断言不改，精确最终门禁才通过。见markdown-candidate-check-initial-csp-timeouts.* / markdown-candidate-final-check.*。不拿独立低并发绿冒充当时整仓PASS。
- 交付准备发现stage原固定列表未列MD场景；已只增加中英两文件，复制正负控通过。实际主线stage native0，4911普通文件/148208532B、0links；从stage实际模块调用中英resolver均选择新scene且原文不进system，两个资源、编译模块和普通生产UI chunk均与主线逐hash相同。见markdown-stage.* / markdown-staged-scenes.json。

## 本地测试入口

同一独立profile未重seed。旧owned测试PID54004核身份后正常退出，无force；新普通入口PID40624（后续操作先重核身份），ready/visible=true且有非零主窗口句柄，标题含“本地测试版 · 2a71207d”，updates=false。未挂自动AI测时或观察器。11个普通桌面JS模块逐字等于上个已审入口；4个API编译模块、原net-safety和精确DeepSeek TCP DNS适配器身份已核，系统DNS/Clash/SDP未改。见markdown-runtime-bindings.json / markdown-normal-restart.json / runtime-status.json。

正式profile前后均289文件/32522805B，SHA256 `7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e`，未改变。未动正式安装、版本号、OSS或更新频道。

## 验收范围

本轮没有真实付费AI调用、个人MD外发或完整原生UI/CU验收；不宣称真实模型语义准确率或99%成功。主线普通构建实测为无AI的两条MD链路；此前AI浏览器用合成流，真实服务用合成Provider正负控。用户可在已打开本地测试版自行选择MD、使用原DeepSeek配置验证，再校对确认。真实Provider延迟/质量和全面系统矩阵不以本轮自动化结果替代。
