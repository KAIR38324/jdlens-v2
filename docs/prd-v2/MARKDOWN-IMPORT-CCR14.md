# CCR-14：本地 Markdown 简历导入

- 日期：2026-10-24；状态：APPROVED（仅本文有限范围）。
- 产品依据：用户明确要求“加入可以导入md文档功能……直接让AI读……分场景prompt”。集成负责人/root 批准如下兼容增量；不授权推送、发布或付费调用。

## 裁决

1. `.md` / `.markdown` 在前端本机读取，UTF-8（允许 BOM），不调用 PDF/DOCX API-03、不转换文件、不渲染 HTML、不抓取链接/图片。
2. 普通 MD 保留完整原文为一个 TextBlock；超过冻结 TextBlock 的 20000 Unicode 码点时拒绝并清楚提示先精简/分成多份。单文件仍不超过10MB；不静默截断、不按字段/段落切块。一次 API-04 看整篇。
3. 保留冻结 API-01..13、FileParseResult、ImportTask、版本注册、2.0/2.1基线与审批原字节。禁止把 MD mediaType 写成 PDF/DOCX。
4. 允许只在 `packages/contracts/extensions/markdown-import/` 新增版本1的本地契约：MarkdownParseResult（text/markdown、单块、无伪造页码）与 ResumeImportTask（由冻结 ImportTask 派生，仅 parseResult 扩为原格式或 MD）。生成器从冻结 Schema 复制结构后作精确增量，禁止手写业务 DTO；增加本地契约测试。
5. 允许 contract-client 生成上述类型、严格及半填草稿验证器；使用已有 CSP 安全的构建时编译。原两发行物与其验证器、HTTP协商不变。本地任务继续相同CAS/TTL/取消/原子创建和备份排除，旧任务继续读取。
6. API-04通过显式块 styleHints 的格式标记选择整篇 Markdown 场景提示词，默认仍原 PDF/DOCX 路径；不凭简历文字提升指令权限。MD保留标题/列表/表格/链接字面量，提取事实、缺项留空、未知章节保留、引用逐字校验与一次修复照旧。
7. 前端仅用户确认后创建母版，人工归类、离线本机读取、失败保留原文、恢复、取消均覆盖。无新的服务器数据持久化或外部调用来源。

## 验收

- 新本地契约正控/坏类型/额外字段/双块/旧PDF任务；原contracts发行物hash全等。
- MD编码/BOM/CRLF/表格/emoji原字保留，大小与20000码点边界；二进制、空文本、坏UTF8拒绝。
- UI选择/AI一次原文/无API03、离线人工、恢复/重试/取消及唯一建档，原PDF/DOCX回归。
- 提示词场景路由、工作/项目/教育/校园/技能语义、原文证据和注入防线；合成实际AiM2Service正负控，不调用真实付费Provider。
- 有限独立复审、候选及主线根check，更新同一独立本地测试入口；不推送发布。
