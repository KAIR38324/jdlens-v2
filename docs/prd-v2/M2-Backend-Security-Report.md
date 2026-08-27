# JDLens V2.0 M2 后端安全验证报告

- 状态：**PASS**
- 日期：2026-08-27
- 基线：`82b9d54`
- 实现提交：`01d160d`

## 威胁边界与结论

本报告覆盖 Backend M2 的请求级 Key、Provider endpoint、文件上传、PDF/DOCX 解析、JD URL 抓取、Prompt 注入、事实完整性、SSE 取消/超时和日志隐私。所有业务数据只存在于单请求内存；服务端没有业务持久化、队列、session、回调、历史或内容缓存。

| 威胁 | 控制 | 验证结果 |
|---|---|---|
| Key 泄漏/换源 | Bearer request scope；endpoint 先校验后发送；禁止重定向；白名单审计 | PASS |
| Provider SSRF | HTTPS、authority 规范化、全量 DNS、受限地址分类、IP pinning | PASS |
| JD 抓取 SSRF/rebinding | 初始与每跳重验；任一 A/AAAA 受限即拒绝；Host/SNI 保留 | PASS |
| 压缩炸弹/超大正文 | 压缩与解压分别 2 MiB；Header 32 KiB；不截断成功 | PASS |
| 上传绕过 | 真实 multipart；10 MiB 流式限制；MIME/扩展/魔数/容器校验 | PASS |
| DOCX ZIP 攻击 | 条目、单条、总量、压缩比、穿越、重复、加密、活动内容限制 | PASS |
| PDF 活动内容/资源耗尽 | 页、对象、深度、块、请求 deadline；禁 JS/Launch/embedded | PASS |
| 临时文件残留 | 纯内存实现，零磁盘写入；所有终态 `tempBytesReleased=0` | PASS |
| Prompt 注入/模型工具执行 | 输入只作不可信 JSON 数据；无工具权限；输出 URL/代码只作文本 | PASS |
| 模型事实篡改 | EvidenceRef/quote/range、protected facts、confirmedFields 后置校验 | PASS |
| SSE 伪终态 | sequence 单调、终态唯一；取消无终态；deadline 唯一 failed/TIMEOUT | PASS |
| 日志泄漏 | 编译期白名单 AuditEvent；零 Key/正文/query/文件名/baseUrl 测试 | PASS |

## URL 与地址策略

地址分类使用 `ipaddr.js` 解析实际 IPv4/IPv6，不使用字符串前缀。固定表覆盖 `0.0.0.0/8`、RFC1918、loopback、link-local、CGNAT、benchmark、documentation、multicast、broadcast、IPv6 unspecified/loopback/ULA/link-local/multicast/documentation 和 IPv4-mapped private IPv6。固定 seed 生成 256 个私网样本，全部拒绝。

DNS 查询独立 3 秒上限，并观察请求 AbortSignal。所有返回记录均检查；通过后只从已验证地址中选取连接目标。Undici lookup 被替换为固定地址，但 URL hostname 保持不变以维持 Host/SNI。API-05 每个 30x 跳转都重新执行该过程，最多 5 跳；Provider 30x 一律拒绝。

## 文件解析资源预算

| 资源 | 上限 |
|---|---:|
| 上传压缩文件 | 10 MiB |
| PDF 页数 | 200 |
| PDF 对象数 | 100,000 |
| PDF 字典深度 | 200 |
| 输出文本块 | 10,000 |
| DOCX ZIP 条目 | 2,048 |
| DOCX 单条解压 | 16 MiB |
| DOCX 总解压 | 32 MiB |
| DOCX 压缩比 | 100:1 |

PDF.js 关闭 eval、字体渲染、自动 fetch、stream fetch；DOCX 只读取允许的 OOXML XML 部件，以 SAX 方式解析并拒绝 DOCTYPE。宏、ActiveX、embedded、custom XML 和危险 external relationship 在内容处理前拒绝。无 OCR；无文本 PDF 返回 `PARSE_FILE_NO_TEXT`。

## AI 安全与错误顺序

Prompt 文件不可变、版本固定，输入放在用户消息的 `untrustedInput` 内。模型返回先做结构校验，再做 Evidence/事实/领域校验；失败最多执行一次仅结构修复。单项证据无效时按契约删除并添加 `FACT_ITEM_DROPPED`，核心无效返回 `PARSE_AI_OUTPUT_INVALID`。API-06 的 confirmedFields 先比较模型值，数组与标量均不得被静默替换。

错误按入口验证、安全策略、Provider 认证/计费/模型、网络、结构、事实、超时/取消、未分类的顺序归一化。错误响应不包含底层 DNS、内网地址、完整 query、Provider body 或 stack。

## 依赖安全

OSV 首扫 89 个生产依赖发现 6 条公告：Ajv 1 条、Fastify 4 条、yauzl 1 条。随后升级 Ajv `8.18.0`、Fastify `5.8.5`、yauzl `3.2.1`；`2026-08-26T10:21:26Z` OSV querybatch 复扫同一 89 包生产树，`findingCount: 0`。pnpm 默认镜像缺少 audit endpoint，npm 官方 endpoint 在当前网络超时，这一工具可用性问题已由 OSV 完整树扫描替代，不是未关闭漏洞。

## 可复核测试位置

- `apps/api/src/net-safety.test.ts`：地址表、URL 混淆、DNS 任一受限、DNS deadline/取消、固定 seed fuzz。
- `apps/api/src/provider.m2.test.ts`：五 Provider 全矩阵、状态码、生命周期、取消、重定向零 Key。
- `apps/api/src/file-parser.test.ts`：真实冻结 PDF/DOCX、ZIP 元数据攻击、PDF 活动内容/深度、取消、OOXML 顺序。
- `apps/api/src/web-fetcher.test.ts`：净化、压缩/解压限制、同源/跨源重定向、rebinding、登录墙、取消。
- `apps/api/src/m2.contract.test.ts`：真实路由、冻结 Schema、10 MiB multipart、Prompt 注入、事实修复、SSE、deadline、取消、日志脱敏。

结论：本次范围内没有未关闭的高、中、低安全发现，没有真实 Key 或公网 Provider 依赖，没有安全例外或待批 Decision Request。
