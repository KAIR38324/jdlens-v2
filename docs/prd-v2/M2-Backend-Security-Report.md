# JDLens V2.0 M2 后端安全验证报告

- 状态：**PASS**
- 日期：2026-08-27
- 基线：`82b9d54`
- 实现提交：`f12d1e9`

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
| PDF 活动内容/资源耗尽 | 页、对象、深度、块、请求 deadline；解析器 API 检查 JS/OpenAction/page action/attachment，解码 Name 纵深扫描 | PASS |
| 临时文件残留 | 纯内存实现，零磁盘写入；所有终态 `tempBytesReleased=0` | PASS |
| Prompt 注入/模型工具执行 | 输入只作不可信 JSON 数据；无工具权限；输出 URL/代码只作文本 | PASS |
| 模型事实篡改 | EvidenceRef/quote/range、protected facts、confirmedFields 后置校验 | PASS |
| SSE 伪终态 | sequence 单调、终态唯一；取消无终态；deadline 唯一 failed/TIMEOUT | PASS |
| 日志泄漏 | 编译期白名单 AuditEvent；零 Key/正文/query/文件名/baseUrl 测试 | PASS |

## URL 与地址策略

地址分类使用 `ipaddr.js` 解析实际 IPv4/IPv6，不使用字符串前缀。固定表覆盖 `0.0.0.0/8`、RFC1918、loopback、link-local、CGNAT、benchmark、documentation、multicast、broadcast、IPv6 unspecified/loopback/ULA/link-local/multicast/documentation 和 IPv4-mapped private IPv6。固定 seed 生成 256 个私网样本，全部拒绝。

DNS 查询独立 3 秒上限，并观察请求 AbortSignal。所有返回记录均检查；通过后只从已验证地址中选取连接目标。Undici lookup 被替换为固定地址，但 URL hostname 保持不变以维持 Host/SNI。API-05 每个 30x 跳转都重新执行该过程，最多 5 跳；Provider 30x 一律拒绝。开发 HTTP 例外只允许 hostname 及其全部解析地址均为 loopback 的目标；localhost、127.0.0.1 和 ::1 可用于受控本地测试，公网、私网、链路本地、混合 DNS 结果以及跳转后的非 loopback 目标仍拒绝。开发开关不跳过 DNS、IP、目标端口归属或重绑定检查。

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

PDF.js 关闭 eval、字体渲染、自动 fetch、stream fetch。文档成功解析后，通过 `getJSActions`、`getAttachments`、`getOpenAction` 以及逐页 `getJSActions`/annotations 检查语义活动内容；随后对解码 PDF Name `#hh` 转义后的危险名称作纵深扫描，原始字节正则不再是活动内容的唯一或主要安全边界。DOCX 只读取允许的 OOXML XML 部件，以 SAX 方式解析并拒绝 DOCTYPE。宏、ActiveX、embedded、custom XML 和危险 external relationship 在内容处理前拒绝。无 OCR；无文本 PDF 返回 `PARSE_FILE_NO_TEXT`。

## AI 安全与错误顺序

Prompt 文件不可变、版本固定，输入放在用户消息的 `untrustedInput` 内。模型返回先做结构校验，再做 Evidence/事实/领域校验；失败最多执行一次仅结构修复。修复调用在最终 user 消息中携带控制字符已规范化、最多 12,000 Unicode 字符的第一次无效输出，以及最多 20 条 path/keyword/schemaPath 结构化错误；固定 system 指令明确其为不可信数据，并禁止新增、推断、重释或修改事实。修复输出重新执行冻结 Schema、Evidence、confirmedFields 和 protected-fact 校验。单项证据无效时按契约删除并添加 `FACT_ITEM_DROPPED`，核心无效返回 `PARSE_AI_OUTPUT_INVALID`。API-06 的 confirmedFields 先比较模型值，数组与标量均不得被静默替换。

错误按入口验证、安全策略、Provider 认证/计费/模型、网络、结构、事实、超时/取消、未分类的顺序归一化。错误响应不包含底层 DNS、内网地址、完整 query、Provider body 或 stack。

## 依赖安全

OSV 首扫 89 个生产依赖发现 6 条公告：Ajv 1 条、Fastify 4 条、yauzl 1 条。随后升级 Ajv `8.18.0`、Fastify `5.8.5`、yauzl `3.2.1`；`2026-08-26T10:21:26Z` OSV querybatch 复扫同一 89 包生产树，`findingCount: 0`。pnpm 默认镜像缺少 audit endpoint，npm 官方 endpoint 在当前网络超时，这一工具可用性问题已由 OSV 完整树扫描替代，不是未关闭漏洞。

## 可复核测试位置

- `apps/api/src/net-safety.test.ts`：地址表、URL 混淆、DNS 任一受限、DNS deadline/取消、固定 seed fuzz。
- `apps/api/src/provider.m2.test.ts`：五 Provider 全矩阵、状态码、生命周期、取消、重定向零 Key。
- `apps/api/src/file-parser.test.ts`：真实冻结 PDF/DOCX、ZIP 元数据攻击、PDF 活动内容/深度、取消、OOXML 顺序。
- `apps/api/src/web-fetcher.test.ts`：净化、压缩/解压限制、同源/跨源重定向、rebinding、登录墙、取消。
- `apps/api/src/m2.contract.test.ts`：真实路由、冻结 Schema、10 MiB multipart、Prompt 注入、事实修复、SSE、deadline、取消、日志脱敏。
- `apps/api/src/api05.repair.contract.test.ts`：真实 API-05 路由的正文/标题精确边界。
- `apps/api/src/m2-eval.test.ts` 与 `apps/api/evals/reports/m2-offline-eval.json`：15 个离线确定性 case 的真实服务校验链和机器报告；不代表真实 Provider 在线质量。

## 集成首审返修

| 问题 | 安全根因 | 修复与验证 |
|---|---|---|
| 正文和标题边界 | 截断可伪装成功；超长元数据会退化为 500 | 正文 200,000/200,001 精确路由边界；标题 300 保留、301 丢弃并警告；均在响应信封前处理 |
| 开发 HTTP 例外 | 环境开关将非 loopback HTTP 也视为允许 | 例外与所有 DNS 结果的 loopback 分类绑定；混合解析、私网/链路本地/公网、redirect 逃逸均有受控测试 |
| PDF Name escaping | 原始正则无法表达 PDF 对象语义并可被 `#hh` 绕过 | parser API 为主要检测证据、Name 解码扫描为纵深；恶意 fixture 均先由 PDF.js 成功打开并触发目标路径，不以 corrupt 代替安全命中 |
| AI 结构修复 | 缺少错误上下文导致盲重试；直接拼接原输出会带来注入风险 | 有界 JSON envelope 隔离原输出与错误，system 规则固定；注入、新事实、二次失败测试覆盖 |
| eval 证据 | case 名称清单不可证明代码路径执行 | 固定 fixture/mock 输出驱动真实 M2 服务；15/15、结构 9/9；明确只属离线确定性结果，不声明“≥99%”真实模型质量 |

结论：本次范围内没有未关闭的高、中、低安全发现，没有真实 Key 或公网 Provider 依赖，没有安全例外或待批 Decision Request。

## 集成二审返修：compressed object-stream

此前的 PDF.js 公共 action API 与原始 Name 扫描都不能可靠覆盖 xref stream 指向的 Flate `/ObjStm` 内对象，尤其是 `/Launch`。文件解析器现在在完整 PDF 对象图上执行第二道语义扫描：解析每个直接对象的 ObjStm 字典，受限解压 Flate 内容，校验 `/N`、`/First` 和对象 offset 表，再扫描每个压缩对象。累计输出限制 32 MiB、ObjStm 数限制 2,048、对象总数限制 100,000；未知过滤器、损坏 header、异常 offset 或任何预算超限均 fail closed。不会因为含 ObjStm 而拒绝文件。

回归测试使用四个真实 PDF 1.7/xref-stream 夹具，均先确认 PDF.js 正常打开为 1 页并能抽取文本。Catalog 位于压缩对象流的 benign fixture 继续成功导入；压缩对象流中的 Launch、JavaScript/JS 与 EmbeddedFile/Filespec fixture 分别命中对象图检测并由 `parseResumeFile` 返回 `SECURITY_MALICIOUS_DOCUMENT`。未新增依赖，因此本轮没有新增依赖漏洞面；既有 OSV 生产树扫描结论不变。

同轮离线评测报告固定为 33 个独立 API-04/API-06 场景，报告输出全部 case 的执行状态、能力/场景统计、结构契约通过率、未执行数与严重事实错误数。当前为 33/33、23/23、0、0；结果明确标注为 deterministic offline mock，不能外推为真实 Provider 在线质量。

## 集成三审返修：PDF lexer 与评测真实性

## 集成四审返修：解析对象图而非原始字节 lexer

整文件 latin1 lexer 已从 PDF 安全边界移除；不会再扫描 stream payload、猜测 `endstream` 或为单个 delimiter 增加例外。`pdf-lib@1.17.1` 以严格选项读取 xref/object stream 并枚举解析后的间接对象，递归 dict/array/name/ref/stream、使用 visited set 限制循环并在 PDF.js 文本提取前执行。安全解析失败与 PDF.js 成功的意见不一致时一律拒绝。

拒绝条件是对象 dictionary 的语义，而不是字面危险单词：危险 `/S` action、EmbeddedFile、Catalog OpenAction、AA、annotation A、Names EmbeddedFiles/JavaScript。literal/hex string、comment、普通正文和任意二进制 stream 内容不触发。`stream-desync-before-objstm` 及 `%`、`obj`、`/Type /ObjStm`、Flate delimiter、多 ObjStm 反例均由 PDF.js 成功解析/提取，但对象枚举实际包含压缩 Catalog `1 0 R` 与 Launch `6 0 R`，随后返回 `SECURITY_MALICIOUS_DOCUMENT`；benign binary stream + benign ObjStm 继续可导入。

新增依赖后对 API 完整 production tree 的 100 个包执行 OSV querybatch。扫描发现既有 `undici@6.21.1` 的 14 条公告；升级固定版本到 `6.28.0` 后复扫 `findingCount: 0`。详见 ADR-M2-004；此前报告中「未新增依赖」的表述由本节取代。

对象流检查不再通过 `/Type /ObjStm` 原始正则定位。受限 lexer 跳过 comment、literal string 和 hex string，只向对象图扫描提供解码后的 Name/number/keyword/delimiter token；因此 `/Obj#53tm`、`/Ty#70e`、`/Fl#61teDecode` 和 comment whitespace 被正常解析，文档说明文字不触发主动内容拒绝。评测的事实篡改也按目标字段产生并由 meta test 检查，避免类别标签代替真实载荷。
