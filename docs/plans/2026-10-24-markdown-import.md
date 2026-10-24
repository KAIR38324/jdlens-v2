# Markdown Import Implementation Plan

> 执行者：root；按测试先行逐项实现，不另开功能代理。独立复审按 requesting-code-review 技能委派。

**Goal:** 本机完整读取Markdown并一次交AI填写母版，按场景提取且保留原文/人工校对。

**Architecture:** CCR-14批准本地契约扩展而非改写冻结API。MD单块最长20000码点，直接复用API04；PDF/DOCX保持现状。本地表单/CAS/提交保持统一。

**Tech Stack:** TypeScript、Next.js现有客户端组件、JSON Schema/Ajv构建时独立验证器、Vitest、Node test、headless Chromium。

## 设计选择

推荐本机完整读取MD：少一次上传、离线可归类、准确保留Markdown结构。备选API03新增格式会涉及已冻结响应协商；转DOCX会增加无意义转换和出处误差，故不采用。超长文档明确拒绝，后续如需整书导入另作需求，不拆碎普通简历。

## Task 1：本地契约

- 新增packages/contracts/extensions/markdown-import/{source.mjs,generate.mjs,*.schema.json,manifest.json}；tests/markdown-import.test.mjs。
- 先测试单块/旧任务/半填/恶意额外字段，再最小生成。保留2.0/2.1所有既有字节。
- contract-client/scripts/{generation-sources,generate,standalone-validators,copy-validator-runtime}.mjs及新markdown出口，新增类型/严格及草稿验证器；确定性与漂移检查。
- 先contracts独立提交，再client提交；均不带业务实现。

## Task 2：提示词

- apps/api/src/ai-prompts.ts；新版本化markdown场景资产及tests。
- 先红测MD标记选择、无标记原提示逐字、API06不变，再实现受限路由。MD语义包括表格列/标题归属/日期精度/重复与冲突/技能分组/校园及论文自定义章节/引用Markdown字面量/无推断/注入防线。
- AiM2Service固定合成Provider正控与事实/引用负控；不打真实API。单独backend提交。

## Task 3：前端与领域

- packages/domain/src/import-review.ts：生成ResumeImportTask与来源类型、MD预检。
- apps/web/app/app/resumes/import/_lib/markdown-import.ts：本机严格解码，单块与不可变原文，ContractError复用既有码。
- import-task-state.ts使用新生成半填验证器并兼容旧；FilePicker/ImportClient/ReviewScreen引用来源类型。MD文件本机解析，离线不自动AI，格式标记随草稿保留，md文件名去后缀。
- 先有效红测，实施后绿测；默认单列完善母版/取消/只读/一次建档不变。单独frontend/domain提交。

## Task 4：验收和交付

- 包级定向测试、lint/typecheck/contract/build，精确候选pnpm run check。
- 有限独立审查只覆盖新增契约/读取/提示词/恢复边界；少量独立反例，不扩无限语料。
- 主持核全文diff/报告/源码SHA，合main后根check及核心headless流程重放。
- stage普通快照、沿用profile及TCP DNS适配/原guard、正常重启入口；正式profile前后hash一致。
- 更新INTEGRATION-STATE和有限验收，停在本地测试可用，不做CU/AI实付/安装包/OSS/推送发布。
