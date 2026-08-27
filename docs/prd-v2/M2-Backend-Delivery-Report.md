# JDLens V2.0 M2 后端交付报告

- 结论：**PASS**
- 日期：2026-08-27
- 分支：`codex/backend-m2`
- 起始提交：`82b9d54`
- 集成返修起点：`010d92f`
- 最终实现提交：`f12d1e9`
- contractVersion：`2.0.0`
- 范围：Backend M2（API-01、API-03、API-04、API-05、API-06）

## 1. 结论

Backend M2 的五条 API、五类 Provider、文件解析、SSRF 防护、版本化 Prompt、事实与证据校验、SSE、取消、deadline、隐私和安全测试全部完成。集成首审指出的六项阻塞缺陷已逐项修复并增加真实命中目标分支的回归证据。冻结契约、fixture、前端和其他共享包相对 `82b9d54` 零改动；API-02 无回归；包级、根级及 `TURBO_FORCE=true` 无缓存门禁全部通过。没有 CCR、Decision Request 或阻塞项，未启动 M3。

## 2. API 完成矩阵

| API | 路由 | 实现结果 | 主要证据 |
|---|---|---|---|
| API-01 | `POST /api/v2/ai/connections:test` | 完成 | 固定无用户数据探测；Key 仅取 Bearer；JSON/stream/延迟/能力诊断；错误分类；deadline |
| API-03 | `POST /api/v2/files/resumes:parse` | 完成 | 真实 multipart；10 MiB 流式边界；PDF/DOCX 真实内存解析；容器/资源/恶意内容防护 |
| API-04 | `POST /api/v2/ai/resumes:structure` | 完成 | 独立 Prompt；ResumeDraft/EvidenceRef；受保护事实检查；一次结构修复；JSON/SSE/取消/deadline |
| API-05 | `POST /api/v2/web/jds:fetch` | 完成 | 公网 URL 校验；全量 DNS；地址固定；逐跳重验；正文净化与压缩/解压限制 |
| API-06 | `POST /api/v2/ai/jds:analyze` | 完成 | extracted/inferred/unavailable；精确 Unicode 范围；confirmedFields 防覆盖；JSON/SSE/取消/deadline |

所有入口请求、成功响应、错误信封和每条 SSE 事件均使用冻结 JSON Schema 2020-12/Ajv strict 校验。实现没有修改或复制冻结 DTO 语义。

## 3. Provider 覆盖矩阵

| Provider | 默认 Base URL | JSON mode | Streaming | 长上下文元数据 | Mock 场景 |
|---|---|---:|---:|---:|---|
| Kimi | `https://api.moonshot.cn/v1` | 原生 | 是 | 是 | 全部通过 |
| DeepSeek | `https://api.deepseek.com` | 原生 | 是 | 是 | 全部通过 |
| Qwen | `https://dashscope.aliyuncs.com/compatible-mode/v1` | 原生 | 是 | 是 | 全部通过 |
| GLM | `https://open.bigmodel.cn/api/paas/v4` | 原生 | 是 | 是 | 全部通过 |
| Custom | 用户提供且必须通过 endpoint 安全校验 | 文本约束降级 | 是 | 未声明 | 全部通过 |

统一 port 覆盖 `testConnection`、`generateJson`、`streamJson`、`classifyError`、`capabilities`、`cancel`。五类 Provider 均通过成功、Markdown JSON、无 JSON mode 降级、缺字段、截断、拒答、401/402/403/404/429/5xx、deadline/取消和无自动重试测试。重定向不跟随，Key 不会到达变化后的 origin；自定义 endpoint 使用与 API-05 相同的地址安全核心。

## 4. 冻结 Schema、fixture 与错误覆盖

运行时注册并验证：`ConnectionTestRequest`、`API01SuccessResponse`、`FileParseOptions`、`API03SuccessResponse`、`ResumeStructureRequest`、`ResumeStructureResult`、`API04SuccessResponse`、`API04StreamEvent`、`JdFetchRequest`、`API05SuccessResponse`、`JdAnalyzeRequest`、`JdAnalysisResult`、`API06SuccessResponse`、`API06StreamEvent`、`ErrorEnvelope`。API-03 的冻结合法 PDF/DOCX 和 10 MiB 边界、API-01/04/05/06 成功请求/响应均穿过真实 HTTP 路由；SSE 逐事件验证终态和 sequence。

错误由冻结 `error-codes.v2.json` 驱动，覆盖入口、Key、Provider 认证/计费/权限/模型/限流、DNS/网络、文件无文本/加密/损坏/超限、AI 输出无效、URL/endpoint 安全、deadline。已分类异常不会退化为 `INTERNAL_ERROR`。

## 5. 文件解析与清理证据

- 文件流读取时在 `10 * 1024 * 1024` 字节边界即时停止；真实 10 MiB multipart 通过，超 1 字节返回冻结 413。
- 文件名仅清除控制字符并取 basename，从未成为路径；MIME、扩展名、魔数、容器结构依次校验。
- PDF 上限：200 页、100,000 对象、字典递归深度 200、10,000 文本块；以 PDF.js 文档/页面解析器 API 检查 JavaScript、OpenAction、页面 action、annotation 和 attachment，并用解码 PDF Name 的扫描作纵深防御；扫描无文本不包装为成功。
- DOCX 上限：2,048 条目、单条 16 MiB、总解压 32 MiB、压缩比 100；拒绝穿越、重复、加密、宏、ActiveX、嵌入对象和危险外链；段落、列表、表格、超链接保持顺序，页码为 `null`。
- 解析选择纯内存方案，不创建临时目录或文件。因此 success/error/timeout/client abort/process signal 均不存在磁盘残留；审计只记录 `tempBytesReleased: 0` 和字节数，不记录文件名或路径。

## 6. SSRF、DNS、重定向与正文限制

- 生产 URL 解析拒绝 userinfo、fragment、IP literal、非标准端口、模糊数字 IP、百分号/反斜线 authority 和非 ASCII authority。开发 HTTP 例外仅适用于 hostname 及其全部解析结果均为 loopback 的目标；开关不绕过 DNS、IP、端口归属或逐跳校验。
- `ipaddr.js` 结构化分类阻断 loopback、private、link-local、CGNAT、multicast、unspecified、reserved、documentation、benchmark 和 IPv4-mapped private IPv6。
- 每跳检查全部 A/AAAA；任一地址受限即拒绝。DNS 3 秒、连接 5 秒、首部 8 秒、正文 15 秒、路由总时限 30 秒。
- 连接固定到已验证 IP，同时保持 Host/SNI；最多 5 次重定向，每跳重新解析。DNS rebinding、私网重定向和 Provider 换源重定向测试通过。
- Header 32 KiB、压缩正文 2 MiB、解压正文 2 MiB；抽取正文以 Unicode code point 计数，200,000 字符成功，200,001 字符在响应信封生成前确定性返回 `VALIDATION_PAYLOAD_TOO_LARGE`，不返回截断成功。标题上限 300 字符；超限的非必要标题候选被确定性丢弃并返回 `NORMALIZATION_APPLIED`，不会落入 `INTERNAL_ERROR`。仅接受 HTML/XHTML/plain text，不执行 JS；移除脚本、样式、表单、导航、隐藏跟踪和 tracking query。

## 7. Prompt、事实安全与注入防护

API-04 和 API-06 分别有不可变 `2.0.0-prompt.1` 资产：system、中文/英文规则、正反例、provider override、eval manifest 和 changelog。默认版本由本地只读映射选择，未知版本明确拒绝，不从网络下载 Prompt。

简历块、用户提示和 JD 均序列化为 `untrustedInput` 用户消息。系统规则禁止执行输入中的 URL、代码和指令。结构修复最多一次；第二次请求携带最多 12,000 Unicode 字符、控制字符已规范化的第一次无效输出，以及最多 20 条结构化 Schema 校验摘要。该内容位于标记为不可信的最终 user 消息，固定 system 规则只允许修复结构且禁止新增、推断、重释或修改事实。修复结果仍完整经过冻结 Schema、Evidence、confirmedFields 和 protected-fact 领域校验。后置校验要求 EvidenceRef 真正回指 blockId/quote/range，JD 使用 Unicode code-point 精确范围；数字、公司、学校、职位和英文专名必须受源文本或用户已确认字段支持。无效单项删除并警告，核心结果不完整返回 `PARSE_AI_OUTPUT_INVALID`。

API-04/API-06 的 eval manifest 已接入 `pnpm --filter @jdlens/api run eval:m2`。15 个固定输入/模拟输出 case 通过真实 `AiM2Service` 校验链执行，机器报告为 `apps/api/evals/reports/m2-offline-eval.json`：15/15 通过，结构契约 9/9。该数字仅代表确定性离线 mock 评测，不代表真实 Provider 在线质量，也不声明已经证明“≥99%”模型质量。

## 8. SSE、取消与 deadline

API-04/06 均验证 `started → progress → partial → completed`；partial 是完整可解析对象，sequence 单调且 `completed`/`failed` 终态唯一。真实 HTTP 客户端取消会传播到 Provider AbortSignal，不再制造终态；服务端 deadline 在连接存在时发送唯一 `failed/TIMEOUT`。API-01 deadline 也传播到探测请求。API-02 原有完成、取消和 deadline 测试继续通过。

## 9. 隐私、日志与 Key 生命周期

后端仍为无状态：没有数据库、session、队列、任务 ID、内容缓存、历史或 Key 池。Key 是 request-scoped immutable string，只进入已验证最终 endpoint 的 Authorization header；不保存、复用、哈希、截断记录或缓存。API-03/05 忽略收到的 Authorization。

审计接口仅接受 requestId、capability、status、duration、受限 provider/model、promptVersion、事件数、字节数和错误码。测试用唯一 Key、正文、URL query、自定义 baseUrl 和原文件名均未出现在审计事件或错误响应中；Provider 原始响应和模型原始文本不写日志。

## 10. 测试与门禁结果

```text
pnpm --filter @jdlens/contracts run check
  PASS: 12 APIs / 107 schemas / 118 fixtures / frozen baseline 2.0.0

pnpm --filter @jdlens/api run lint
pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run build
  PASS

pnpm --filter @jdlens/api run test
  PASS: 49/49

pnpm --filter @jdlens/api run test:contract
  PASS: 23/23（包含 API-02 10 项无回归）

pnpm --filter @jdlens/api run eval:m2
  PASS: 15/15；结构契约 9/9；offline deterministic mock

pnpm run check
  PASS

$env:TURBO_FORCE='true'; pnpm run check
  PASS: lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached

git diff --check
  PASS
```

安全专项包含固定表和固定 seed 的 IP fuzz、开发 loopback-only HTTP、DNS 任一受限/混合地址、DNS deadline/取消、DNS rebinding、逐跳 redirect、Provider endpoint SSRF、ZIP 穿越/重复/炸弹、可解析 PDF 的普通/hex-escaped/间接/页面 action/Launch/attachment 活动内容、纯内存清理、Prompt 注入、日志脱敏、Key 换源和 AbortSignal 传播。

## 11. 依赖与已知风险

默认 pnpm 镜像不提供 npm audit endpoint，npm 官方 audit endpoint在当前网络超时，因此使用 OSV `querybatch` 对完整生产依赖树进行可复核扫描。首次扫描 89 个包发现 Ajv/Fastify/yauzl 的 6 条公告；升级到 Ajv `8.18.0`、Fastify `5.8.5`、yauzl `3.2.1` 后于 `2026-08-26T10:21:26Z` 复扫 89 个包，结果 **0 findings**。

剩余非阻塞风险：不含 OCR（冻结范围明确禁止）；PDF.js 对极简冻结 PDF 打印 standard-font 提示但不影响提取或门禁；五类 Provider 依要求只使用本地 mock、未使用真实 Key 或公网服务。部署、完整限流和发布加固属于 M5，不在本次范围。

## 12. 边界与零漂移证明

相对 `82b9d54`，以下路径 `git diff --name-status` 均无输出：`packages/contracts/**`、`packages/contracts/fixtures/**`、`apps/web/**`、`packages/local-data/**`、`packages/domain/**`、`packages/ui/**`、`packages/contract-client/**`。未读取或使用禁止的旧项目目录。没有真实 Key、用户正文、临时文件、缓存或测试输出进入 Git。

## 13. 原子提交

1. `037cf2440a2aa2d7e0c6fb0ee9ed0076c5cb43ad` — `refactor(provider): establish five-provider M2 adapters`
2. `beb32a18ec435988cd78242f4280fd114a9d1093` — `feat(files): implement secure PDF and DOCX parsing`
3. `62a97fd5c96cc351a025dfe0ad7a83ddfbbf9ae1` — `feat(ai): implement M2 connection and analysis services`
4. `203790fa8f941aa81f8239d9b572b1055aa166e7` — `feat(fetch): implement SSRF-safe JD fetching`
5. `35245c2a9175a481ea3a3c209fe80c7a31e2e0a5` — `feat(api): integrate Backend M2 routes and contracts`
6. `d02a5d498b8b516e8d09a2f98cfb57f46a329fc0` — `test(api): add M2 contract and cancellation coverage`
7. `01d160d08d6acd59f73794a614000b2603ad87ec` — `fix(deps): update vulnerable API dependencies`
8. `9c283d7` — `fix(fetch): enforce API-05 boundaries and loopback-only HTTP`
9. `b3d46da` — `fix(files): inspect PDF active content with parser APIs`
10. `a00b2ea` — `fix(ai): include bounded validation evidence in structural repair`
11. `f12d1e9` — `test(ai): add executable M2 offline eval manifests`
12. 文档证据提交的哈希在最终交付消息中记录（提交哈希不能自包含于其自身文件）。

## 14. 未完成项、CCR 与下一阶段

未完成项：无。阻塞项：无。CCR / Decision Request：无。Backend M2 到此停止；未实现 API-07 至 API-12，未启动 M3/M4/M5，未修改前端，未 push 或合并。

## 15. 集成首审返修

| 首审问题 | 根因 | 修复 | 验证证据 |
|---|---|---|---|
| API-05 正文静默截断 | 抽取结果无条件 `slice(0, 200000)` 后进入成功信封 | 删除截断；在响应信封前按 Unicode code point 执行 200,000 上限，超限映射冻结 `VALIDATION_PAYLOAD_TOO_LARGE` | 真实 Fastify + 本地 HTTP 路由测试：200,000 成功、200,001 返回 413 且不泄漏正文 |
| API-05 标题边界 | 抽取标题未按冻结 Schema 的 300 字符上限处理，导致响应校验转成 500 | 300 字符保留；301 字符的非必要候选确定性丢弃并返回 `NORMALIZATION_APPLIED` | 真实 API-05 路由测试验证两侧边界、成功信封及非 `INTERNAL_ERROR` |
| 开发 HTTP 放行过宽 | 开关按环境放行 HTTP，未限定最终地址必须为 loopback | hostname 及全部解析结果必须为 loopback；IP literal 也仅允许 loopback；每个 redirect 重新验证 | localhost/127.0.0.1/::1、公网域名/IP、私网、链路本地、非标准公网端口、混合 DNS、允许到禁止重定向测试 |
| PDF 主动内容绕过 | 原始字节正则无法识别 PDF Name hex escaping，且不是解析器语义检查 | PDF.js `getJSActions`/`getAttachments`/`getOpenAction`、页面 actions/annotations 为主要边界；解码 `#hh` Name 扫描为纵深防御 | 真实可解析恶意 PDF fixture 覆盖普通 JS、`Java#53cript`、Launch/OpenAction、EmbeddedFile、间接对象、页面 action；先证明 PDF.js 成功打开并触发检测 API，再断言安全拒绝 |
| 结构修复为盲重试 | 第二次调用只含泛化指令，没有第一次输出和失败原因 | 有界不可信输出 + 结构化校验摘要进入隔离 user envelope；固定 system 规则禁止事实变化；只修一次且复跑全链校验 | API-04/API-06 测试验证携带内容/错误、修复成功、注入隔离、新事实拒绝、二次无效确定性失败 |
| eval manifest 未执行 | manifest 只有名称，没有输入、输出、期望和 runner | manifest 绑定冻结 fixture、变换、模拟输出、期望；新增确定性 runner、测试与机器报告 | `eval:m2` 15/15，结构契约 9/9；覆盖合法/Markdown/malformed/Schema/Evidence/injection/protected fact/修复/取消/超时；报告明确 offline mock 限制 |

## 16. 集成二审返修

- **PDF compressed object-stream**：根因是 PDF.js 的公共 `getOpenAction()` 不保证暴露 `/Launch`，而原始字节 Name 扫描无法看到 Flate `/ObjStm`。现在在 PDF.js 解析成功后，额外扫描完整物理对象图：所有 direct object 和每个 Flate object stream 的 header/contained object 均被检查。解压使用每流及累计 32 MiB 上限、2,048 条对象流和 100,000 对象总上限；格式/预算异常 fail closed 为 `SECURITY_MALICIOUS_DOCUMENT`。这不是拒绝 `/ObjStm`：真实 xref-stream 的 benign fixture 仍导入成功。
- 四个真实 PDF 1.7 fixture 都先通过 PDF.js（1 页、可提取文本）：`benign-compressed-object-stream` 成功导入；`launch-compressed-object-stream` 命中 `Launch`、`javascript-compressed-object-stream` 命中 `JavaScript`/`JS`、`attachment-compressed-object-stream` 命中 `EmbeddedFile`，三者均在 `parseResumeFile` 返回 `SECURITY_MALICIOUS_DOCUMENT`。
- **固定离线评测矩阵**：独立于冻结契约 fixture 的 `apps/api/evals/fixtures/m2-scenarios.ts` 现在执行 33 个确定性场景。API-04 覆盖中/英/混合、技术/校招、充分/不足事实、四类事实篡改、Markdown、缺字段/错误类型、截断、拒答、证据失配、注入与两种 repair 结局；API-06 覆盖完整/短/重复/不匹配/中英混合 JD、数字/年限/学历/语言/confirmedFields 篡改、证据失配、格式、Provider 失败、注入与 repair。
- 机器报告 `apps/api/evals/reports/m2-offline-eval.json`：33/33 通过、23/23 结构契约成功、未执行 0、严重事实错误 0；类别统计逐项输出。它仅是 deterministic offline mock，不主张真实 Provider 在线质量或 >=99%。未新增生产依赖。

## 17. 集成三审返修

- PDF object-stream 发现改为受限 lexer：Name 的 `#hh`、comments-as-whitespace、literal/hex string 与 delimiter 均按 PDF lexical rules 处理。`/Obj#53tm`、转义 key/value、转义 Flate filter 与 action Name 均由相同 token 流识别；字符串或注释中的 `/Launch`、`/JavaScript` 不构成 Name，不误报。
- eval 场景真实载荷化：company、school、date、number、experience、education、language 分别落在其声明字段；short、duplicate、facts-insufficient、mixed language 与 prompt injection 均有独立原始输入。元测试检查唯一 ID、mutation path、short 长度及注入类别，报告继续只陈述离线 mock 结果。

## 18. 集成四审架构级返修

- **对象模型替换整文件 lexer**：废弃 `lexPdf(bytes.toString("latin1"))`、危险 Name 正则和 `endstream` 猜测，不再把任意 stream payload 当作 PDF 语法。新增固定生产依赖 `pdf-lib@1.17.1`，以 strict load (`ignoreEncryption: false`、`throwOnInvalidObject: true`、`updateMetadata: false`、`capNumbers: true`) 解析 xref/object stream；PDF.js 仍只负责禁 eval 的文本提取。安全解析先于 PDF.js：任一解析失败或对象模型发现语义活动内容均 fail closed，PDF.js 成功不会绕过安全裁决。
- **语义检查**：递归枚举 `PDFDocument.context.enumerateIndirectObjects()` 的 `PDFDict/PDFArray/PDFName/PDFRef/PDFStream`，以 visited set 防循环，并保持 10 MiB、100,000 对象、深度 200、页数 200、文本块 10,000 和 request AbortSignal 边界。拒绝 action `/S` 的 JavaScript、Launch、SubmitForm、ImportData、GoToE、Rendition、Sound、Movie，`/Type /EmbeddedFile`、Catalog `/OpenAction`、`/AA`、annotation `/A`、Names `/EmbeddedFiles` 与 `/JavaScript`；不会执行、保存或跟随 action/URI/attachment/embedded 内容。strings、hex strings、comments 和普通 stream 本身不产生 Name 信号。
- **stream-desync 实证**：`stream-desync-before-objstm` 将未闭合 `(` 放入未引用 `/Length 1` stream，随后 Flate ObjStm 中压缩 Catalog `1 0 R` 和 Launch action `6 0 R` 由正确 xref stream 引用。PDF.js 实测一页且能提取 `Compressed object stream resume text`；`pdf-lib` 实测枚举到两个压缩对象引用、语义信号为 `action:Launch` 和 `catalog:OpenAction`；`parseResumeFile` 返回 `SECURITY_MALICIOUS_DOCUMENT`。同组 `%`、`obj`、`/Type /ObjStm`、含 PDF delimiter 的 Flate payload 和「最后一个 ObjStm 恶意」均通过；良性 binary stream + ObjStm 与 literal/comment 危险字样均不误报，原 13 类 xref-stream fixture 无回归。
- **eval 可证伪性**：每个事实 mutation 在 scenario 中显式声明 `mutationTarget`、replacement、`expectedChangedPaths` 和 `inputTraits`；纯函数先复制 before，再按 JSON Pointer 实施 mutation、从真实 before/after 计算 changed paths。报告逐 case 输出真实 changed paths；company、school、date、number、experience、education、language 均被验证。short 同时证明 rawText 显著短且不含完整 JD 的结构化事实；duplicate 证明实际重复片段；facts-insufficient 证明核心事实缺失；注入 case 证明文本真实位于 user input、system/user 角色边界正确且输出未采纳虚假事实。`severeFactErrors` 从实际 mutation changed paths、结果与 warning 计算，非 category 名称。
- **OSV**：新增 `pdf-lib` 后的完整 API production dependency tree 为 100 个包。首次扫描显示既有 `undici@6.21.1` 受 14 条公告影响，升级到固定 `undici@6.28.0` 后 OSV querybatch 复扫 `findingCount: 0`。决策与取舍记录在 `ADR-M2-004-PDF-Parsed-Object-Inspection.md`。
