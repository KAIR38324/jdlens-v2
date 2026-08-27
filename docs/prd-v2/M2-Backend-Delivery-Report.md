# JDLens V2.0 M2 后端交付报告

- 结论：**PASS**
- 日期：2026-08-27
- 分支：`codex/backend-m2`
- 起始提交：`82b9d54`
- 最终实现提交：`01d160d`
- contractVersion：`2.0.0`
- 范围：Backend M2（API-01、API-03、API-04、API-05、API-06）

## 1. 结论

Backend M2 的五条 API、五类 Provider、文件解析、SSRF 防护、版本化 Prompt、事实与证据校验、SSE、取消、deadline、隐私和安全测试全部完成。冻结契约、fixture、前端和其他共享包相对 `82b9d54` 零改动；API-02 无回归；包级、根级及 `TURBO_FORCE=true` 无缓存门禁全部通过。没有 CCR、Decision Request 或阻塞项，未启动 M3。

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
- PDF 上限：200 页、100,000 对象、字典递归深度 200、10,000 文本块；禁止 JavaScript、Launch、嵌入文件等活动内容；扫描无文本不包装为成功。
- DOCX 上限：2,048 条目、单条 16 MiB、总解压 32 MiB、压缩比 100；拒绝穿越、重复、加密、宏、ActiveX、嵌入对象和危险外链；段落、列表、表格、超链接保持顺序，页码为 `null`。
- 解析选择纯内存方案，不创建临时目录或文件。因此 success/error/timeout/client abort/process signal 均不存在磁盘残留；审计只记录 `tempBytesReleased: 0` 和字节数，不记录文件名或路径。

## 6. SSRF、DNS、重定向与正文限制

- URL 解析拒绝 userinfo、fragment、IP literal、非标准端口、模糊数字 IP、百分号/反斜线 authority 和非 ASCII authority。
- `ipaddr.js` 结构化分类阻断 loopback、private、link-local、CGNAT、multicast、unspecified、reserved、documentation、benchmark 和 IPv4-mapped private IPv6。
- 每跳检查全部 A/AAAA；任一地址受限即拒绝。DNS 3 秒、连接 5 秒、首部 8 秒、正文 15 秒、路由总时限 30 秒。
- 连接固定到已验证 IP，同时保持 Host/SNI；最多 5 次重定向，每跳重新解析。DNS rebinding、私网重定向和 Provider 换源重定向测试通过。
- Header 32 KiB、压缩正文 2 MiB、解压正文 2 MiB；不返回截断成功。仅接受 HTML/XHTML/plain text，不执行 JS；移除脚本、样式、表单、导航、隐藏跟踪和 tracking query。

## 7. Prompt、事实安全与注入防护

API-04 和 API-06 分别有不可变 `2.0.0-prompt.1` 资产：system、中文/英文规则、正反例、provider override、eval manifest 和 changelog。默认版本由本地只读映射选择，未知版本明确拒绝，不从网络下载 Prompt。

简历块、用户提示和 JD 均序列化为 `untrustedInput` 用户消息。系统规则禁止执行输入中的 URL、代码和指令。结构修复最多一次且提示只允许修结构。后置校验要求 EvidenceRef 真正回指 blockId/quote/range，JD 使用 Unicode code-point 精确范围；数字、公司、学校、职位和英文专名必须受源文本或用户已确认字段支持。无效单项删除并警告，核心结果不完整返回 `PARSE_AI_OUTPUT_INVALID`。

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
  PASS: 41/41

pnpm --filter @jdlens/api run test:contract
  PASS: 19/19（包含 API-02 10 项无回归）

pnpm run check
  PASS

$env:TURBO_FORCE='true'; pnpm run check
  PASS: lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached

git diff --check
  PASS
```

安全专项包含固定表和固定 seed 的 IP fuzz、DNS 任一受限地址、DNS deadline/取消、DNS rebinding、逐跳 redirect、Provider endpoint SSRF、ZIP 穿越/重复/炸弹、PDF 活动内容/资源上限、纯内存清理、Prompt 注入、日志脱敏、Key 换源和 AbortSignal 传播。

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
8. 文档证据提交的哈希在最终交付消息中记录（提交哈希不能自包含于其自身文件）。

## 14. 未完成项、CCR 与下一阶段

未完成项：无。阻塞项：无。CCR / Decision Request：无。Backend M2 到此停止；未实现 API-07 至 API-12，未启动 M3/M4/M5，未修改前端，未 push 或合并。
