# 真实 PDF 导入、URL 抓取与非 AI 兜底：独立测试候选证据

日期：2026-10-08（Asia/Shanghai）。独占工作树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-import-url`，分支 `codex/full-qa-real-import-url`，生产基线 `c5b46d4bafbaa976d0d84b79c0aff0c654feffb9`。测试源码最终 HEAD `cbfce8ed35ad802151123b1dfd80639277635e19`，本报告另行提交。这里只交付有限测试证据，不裁决整体 PASS、试用或发布。

先读取 AGENTS、FULL-QA-GOAL-HANDOFF-PROMPT、FULL-QA-TRACEABILITY-MATRIX，并按 PRD F02/F03/F07/F12、Frontend TRD §6.2/6.3/6.7、Backend TRD 和冻结 2.0.0 契约补高风险缺口。未读旧 JDLENS。

## 测试边界与真实链路

只新增三份自有测试：`apps/web/e2e/full-qa-real-import-url-server.ts`、`full-qa-real-import-url.node-test.ts`、`full-qa-real-import-url.spec.ts`，以及本报告。生产、现有测试、契约、锁文件、追溯矩阵和主持状态零改动。

PDF 使用已安装的 API 依赖 pdf-lib 标准 Helvetica 字体生成真实一页文本 PDF，包含合成姓名、职位、教育、技能和未归类片段；没有假 `%PDF` 签名文件或 Mock parser。主动内容变体由同一 PDFDocument 加入 JavaScript 后合法保存，实际 API-03 返回 `422/SECURITY_MALICIOUS_DOCUMENT`，不是 corrupt-file 兜底。既有 API parser 正反边界测试保留，不扩大无限文件 fuzz。

真实链路为浏览器 `apiBaseOverride` → 实际 Fastify HTTP/CORS → 原 API-03 parser / API-04 验证和 SSE writer / API-05 SafeWebFetcher → UI 用户确认 → 真实 IndexedDB。没有 route.fulfill、mock response、mock FileParser 或 mock WebFetcher。唯一 AI seam 是测试专属 Provider：API-04 从实际 parser 产生的 blockId/文本绑定 EvidenceRef，使用普通数字 UUID 条目，按冻结 schema 构造输出；API-02 根据实际请求明确模拟 `PROVIDER_UNAVAILABLE`。不调用真实厂商，不代表厂商连通。

API-05 使用本机 port 0 合成 HTTP 页面和原 SafeWebFetcher 的 `allowDevelopmentLoopbackHttp:true` 测试开关；正文过滤、URL/DNS/重定向策略仍由真实实现执行。合成网页的 302 指向 `http://172.16.23.45/never-requested`，实际 API 返回 `403/SECURITY_REDIRECT_BLOCKED`，没有访问私网目标。此开关只允许测试实例的开发 loopback，默认生产策略未改。

Fastify 与源网页都绑定 port 0，浏览器固定 3100/4010 经主持人授权串行使用，CI=true、清代理、NO_PROXY loopback。浏览器八次目标请求都明确指向该 Fastify 实例、无 X-Mock-Scenario；请求/响应或 SSE 均检查适用冻结 Schema、`X-Contract-Version=2.0.0`。API-03 multipart 的 FileParseOptions 在 HTTP helper 显式校验，实际浏览器 multipart 经真实服务端入口检查。非 AI 路由无 Authorization；API-02/04 检查单 terminal、sequence、requestId，API-04 检查 eventId 唯一和返回引用对应真实源块。

## 浏览器五条有限组合（全部无 skip / expected-fail）

| T / 实际 test title 简称 | 实际断言 | 最终结果 |
|---|---|---|
| T04/T05 `real PDF evidence review cancels without entities, then edited confirmation creates one persistent master` | 真实03/04原文、姓名、教育字段证据和未归类片段可见；确认前 resumes=0；取消后仍0/task cancelled，刷新无未完成导入恢复；第二次人工改姓名/母版名、片段并入附加信息，确认仅创建一份母版，刷新整行保持 | 通过，3.6s |
| T05 `real parseable active-content PDF is classified and leaves an existing resume unchanged` | 先通过真实向导建立一份旧母版；实际03安全422经UI显示明确code，整份旧实体数组不变；重新选文件与刷新保持旧实体 | 通过，5.1s |
| T14 `real URL fetch creates raw JD; private redirect is 403 and paste fallback saves without any AI key` | 未配置AI；网页抓取确认前JD=0；确认后1份/精确原文/刷新保持；私网redirect实际403后旧JD不变；页面粘贴兜底无需Key，再建立一份原文JD，刷新两份保持且配置仍空 | 通过，1.4s |
| T24 `deleting the last AI config keeps saved local editing, PDF and backup available without AI calls` | UI明确确认删除末配置后秘密库空；本地摘要修改等“已保存”后刷新保持；真实PDF下载提取出新摘要；解包真实ZIP含母版ID/新摘要且无Key哨兵；非AI流程无任何AI请求 | 通过，5.1s |
| T03 `real API-02 provider failure retains wizard fields and manual continuation creates only one master` | 真实API02返回SSE failed/PROVIDER_UNAVAILABLE；姓名/名称/摘要原输入未被自动采用或覆盖，母版0；手工填教育/技能继续完整向导后唯一母版，摘要与刷新整行保持 | 通过，3.9s |

最终完整命令：

```powershell
$env:CI='true'
$env:NO_PROXY='127.0.0.1,localhost'
$env:no_proxy=$env:NO_PROXY
$env:HTTP_PROXY=''
$env:HTTPS_PROXY=''
$env:ALL_PROXY=''
pnpm --filter @jdlens/web run test:e2e -- e2e/full-qa-real-import-url.spec.ts
```

**5/5，exit 0，39.5s**。实际 API 调用：合法 PDF03/04 各两次、主动内容 PDF03 一次422、URL05成功200与拒绝403各一次、向导02失败SSE一次，共八次。每条产生的 schema/version/SSE ledger 以 Playwright attachment 留在本地运行证据中；构建输出/trace/下载缓存不提交。

首轮浏览器 **4/5，exit 1**：T03 的 `getByLabel("个人总结")` 同时匹配 textarea 与带同名 aria-label 的 AI 区域，strict mode 报错；错误输出确认实际 textarea 保留原摘要。只把自有新测定位收窄为精确 textbox，不改产品或数据断言，随后上述五条完整重跑均绿，没有将该 harness 错误登记为产品 A 类。未增加 timeout/retry/skip。

## 非浏览器门禁

| 命令 | 结果 / exit |
|---|---|
| `pnpm --filter @jdlens/web run lint` | 最终测试源码通过 / 0 |
| `pnpm --filter @jdlens/web run typecheck` | 最终测试源码通过 / 0 |
| `pnpm --filter @jdlens/web run test` | 41 文件、502/502 / 0 |
| `pnpm --filter @jdlens/web run build:e2e` | 生产 E2E 构建成功，测试无生产 bundle 修改 / 0 |
| `pnpm run contracts:check` | 12 APIs、107 schemas、118 fixtures、breaking check / 0 |
| `pnpm --filter @jdlens/api exec tsx --test ../../apps/web/e2e/full-qa-real-import-url.node-test.ts`（同上清代理） | 2/2，实际八次HTTP，03合法/主动内容、04 JSON/SSE、05网页/安全redirect、02 JSON错误/SSE failed / 0 |
| `git diff --check`、禁区 diff / 最终 status | 零空白错误、禁区零改动；报告提交后clean |

Web 无独立 test:contract 包脚本，本候选对应实际 HTTP helper 与 Playwright 中的冻结契约断言；最终无缓存全仓五阶段由主持人负责。现有 PDF.js standardFontDataUrl、jsdom navigation、NO_COLOR/FORCE_COLOR 与 standalone启动提示均如实保留，未改变成功退出码。

## 剩余范围与停止点

本候选没有稳定新增产品红点；测试作者不据此关闭全部 T03/T04/T05/T14/T24。未重测所有10MB/加密/无文本文件组合、真实站点反爬或真实厂商、完整错误码词表、所有Provider配置删除/切换路径。这些与已有分层断言及最终主线矩阵结合，不能从本次有限组合推出全场景安全或公开发布。

主持人已登记依赖安全 A10，本测试树不修改依赖、不裁决其关闭；生产基线功能结果仍有价值，但不能自称达到安全试用门槛。合并与最新主线独立回归仍由主持人执行。

结束后 Playwright next/mock servers 与自有 port0 Fastify/网页 child 均退出；afterAll 等待 child exit，`Get-NetTCPConnection -State Listen` 对3100/4010为空，精确本树 helper node 进程查询为空。未 merge/push、部署或发布，clean 候选交付后停止写入。
