# PDF AI 导入本地验收（2026-10-24）

本批结论：**PASS / REVIEWED，限定为下列三项源码修复及本地测试入口。** 真实个人 PDF 最新一次普通来源实测：解析 445 ms、AI 14681 ms、合计 15126 ms，客户端已生成校对模型。此前仍出现过模型输出校验失败；不声明稳定性统计、每次成功或完整原生 UI 验收。用户仍需人工校对并确认创建母版。

## 范围与来源

用户要求修复 PDF AI 结构化等待三四分钟后超时、伴随任务只读提示；继续使用独立本地测试版，不用 CU、不推送或发布。真实文件只在本机读取，通过用户已授权的 DeepSeek Flash 配置调用；正文、Key、Provider 原始响应均不进入 Git 或诊断日志。

| 修复 | 精确候选 / 本地 merge | 行为与直接验证 |
|---|---|---|
| PDF glyph 合并、旧页面取消 | 3c37860 / 66952ecd | 按内容原序合并可信同基线绘制项，保留原始 10000 非空项预算；卸载/真实冲突取消请求，拒绝迟到完成或超时回写。真实旧页面竞态两项原红，20 项导入组件回归绿。 |
| API04 官方 DeepSeek Flash 时延 | 0729b7c / 8bb3e559 | 仅 API04 内部偏好、精确官方 deepseek-flash 请求映射 thinking.disabled，初始生成与最多一次修复均适用；其他能力/模型/端点不变。两项有效原红转绿，原 Provider 四项绿。 |
| 水平斜体日期碎字 | 1b4b6a2 / 15664a3e | b≈0 保留旋转隔离，只允许受限 c 轴 shear；日期可形成完整原文。正确合成原判据两红，修后十项 parser 直接回归绿。 |

实际一页 PDF 的源绘制项形成 1518 块（1514 单字）；修复后 68 块。真实 UI 不含坐标请求由 236567 B 减至 14276 B，所有非空白字符和原序精确保留。首轮包围盒不足已由原基线锚定及矩形 union 修复；独立负向确认旋转、过大 shear、列顺序、页边界与原始预算仍受保护。

官方 [DeepSeek API 文档](https://api-docs.deepseek.com/api/create-chat-completion/) 在本次核验中说明 Flash 默认启用 thinking。此项按单变量实验定位后才限定实现；没有提高 120 秒客户端时限、增加自动修复次数或放宽 Schema/事实/原文证据校验。

## 独立复核与门禁

三个候选分别完成有限独立复核，主持已阅读完整 diff、报告及独立负向测具并核对源码 SHA；最终均 0 Critical / Important / Minor。三个候选及各次合后主线完整 pnpm run check 均 native 0。最后候选 1b4b6a2 为 325.581 秒，主线来源 4621caf106cb1f4a6ae5cd51c56187ca5410d079 为 94.577 秒，API 184 / Web 718；相关包 lint/typecheck/test/contract/build 均由完整根门禁覆盖。没有因文档收尾重开已关闭门禁。

独立报告原件位于 OS temp：

- jdlens-glyph-import-review.md，SHA256 5388c978343640d347b1c3f3af437fb0199212aee5d66b579838e0642d69be0c。
- jdlens-api04-latency-review.md，SHA256 2be1133b1248461c554bd85042d23e1a2c3199487d716d2bfac5099988f77481。
- jdlens-oblique-glyph-review.md，SHA256 54bca64e85c0ec9908defe921b697b3b53d1c76c3791cef913e36874fd75720d。

原始失败保留：第一轮 glyph 门禁运行中源码返修，不能代替最终候选门禁；oblique 首轮测试跨边界 import 导致后端 strict 编译失败，改为仍通过冻结 Schema 的完整最小合成草稿后重测；早期 MockAgent/转义/fixture 设置错误不冒充产品红。冻结 contracts tree 恒为 a289d77a3dae28e11ba0c3f4c4360fe66dbdf728，未改版本、DTO、事实归属或证据规则。

## 真实文件结果与边界

Git 外原件根目录 C:/Users/KAIR/.jdlens-local-test；以下失败均保留，不改记成功：

| 实测来源 | 结果与收据 |
|---|---|
| 原设置、124 块 | 120431 ms CLIENT_CANCELLED；real-pdf-timing-initial-120s.json。显式 120 秒诊断取消，不等同用户截图精确请求时限。 |
| 正常 f446ed8、124 块 | 24937 ms PARSE_AI_OUTPUT_INVALID；real-pdf-timing-f446-invalid.json。 |
| 正常 4621caf、68 块 | 33414 ms PARSE_AI_OUTPUT_INVALID；real-pdf-timing-4621-first-invalid.json。 |
| 4621caf 被动元数据观察副本 | 41141 ms 成功；real-pdf-field-diagnosis-result.json。相同生产请求及校验器，首次 Schema/事实通过但 44 个原文引用无效，现有一次修复后 52/52 有效。只记录布尔/字段位置，不记录正文；不冒充未加观察器的普通入口成功。 |
| **正常 4621caf、68 块，最终复测** | **parse 445 ms / AI 14681 ms / total 15126 ms，status ok；real-pdf-timing-4621-final-success.json，PID52716。** 实际 Electron bootstrap/preload/认证 gateway、生成客户端、API03/API04、Schema、原文证据与 buildReviewModel 完成；masterCreated=false，taskMetadataUnchanged=true。 |

早期约 26 秒只是一页七块虚构 PDF，不是个人文件基准。模型结果仍可能偶发不合格；保留失败提示、最多一次自动修复及人工归类退路，不因此持续新增修复、重复付费调用或放松事实防线。旧失败任务保存旧解析块，用户应重新选文件创建新导入，以使用新解析器；不要只重试旧任务 AI。

## 本机交付

普通桌面“JDLens 本地测试版”已切到来源 4621caf 的正常入口；最终测时进程正常退出后，PID40156 普通入口 ready/visible=true、updates=false，标题含“本地测试版 · 4621caf1”。不含自动 AI 测试或诊断 Provider，后续启动不会重复付费测试。仍使用原独立 profile，不重新复制资料；正式 profile 289 文件 / 32522805 B、SHA256 7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e 保持未变。

12 份 desktop code 与原已审入口逐字一致；原 net-safety SHA256 13355f82ffbdce2d6325be4a6a8cf4f0b70ff552989181caeb3335afd24ed873 不变，仅精确 api.deepseek.com 沿用已审 TCP DNS helper。系统 DNS、hosts、Clash、SDP、正式安装和 OSS 未动。79 工作树仅原 pre-uat-qa / rs3-review / uat-a01-review 三历史 dirty；本批三个功能树 clean STOP，运营记录仅本地 main。

用户下一步：打开“JDLens 本地测试版”→资产库→导入文件→重新选择该 PDF→等待结构化→人工核对→确认后再创建母版。本轮脚本没有替用户保存母版；完整原生 UI 矩阵、干净 VM、全国网络/稳定性统计、正式更新包均 NOT RUN。
