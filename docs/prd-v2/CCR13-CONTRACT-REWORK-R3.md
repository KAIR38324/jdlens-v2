# CCR-13 Task1 有限质量返修R3

日期：2026-10-10。Owner仍为/root/resume_assembly_contract_author，唯一resume-assembly-contract树/codex分支，当前clean候选ea286f955669e0cee3cfa494683371b8cc155b56。root已显式派工授权，只修首次质量审查登记的以下两个机制项；不扩主题/Schema/API业务语义/authority或消费者，不实际批准真实树。

## A-01：精确候选未绑定能力注册表

质量reviewer与root在各自隔离repo独立同一CLI复现：只将manifest.operationVersions.API-13.responseVersion由2.1改为2.0，candidate SHA仍8c8f12e05ac30824185fa806c39b3b221bf215a1788f4e24f0fafb6aa2c81d09。approve、frozen generate、current lint均exit0；审批receipt把漂移registry字节纳入批准。实际shared registry是后续客户端的版本/目录/能力身份来源，不应在相同获审SHA下批准未经审查的语义。

修复须让candidate SHA约束完整批准registry核心语义；验证version目录/集合、operation whitelist/request/result/responseVersion/supportedResponseVersions、catalog和身份规则及完整对象闭集。候选可保存精确registry或使用共用canonical正式源，但不能仅手写半张版本表。批准前必须核exact registry；冻结后只允许明确列举的frozen状态/正式baseline/approval时间与hash等发布元数据增补，核心语义仍实际验证。保留source/file/hash闭集和原327 SHA。

## B-01：新文件partial write失败回滚

同一CLI中对新approval.json实际写32字节后抛ENOSPC，原written列表因新文件写入未返回而没登记该文件，残留receipt令后续生成拒绝。现有工件未损坏、失败封闭，按维护B登记。小范围一并修复：独占创建成功后先登记本调用拥有的文件，再写入/释放fd，发生partial失败须删除自身新文件并回滚原件；wx竞争失败时绝不能删除别人的既有审批。不能通过预先登记潜在路径并一律unlink来修复。

## 证据与停止

测试作者只读探针quality-probe.mjs/quality-probe-result.json位于ccr13-quality-review树temp/ccr13-quality-review；root自有registry-probe.mjs/result位于resume-assembly-review树temp/resume-assembly-review/r2，真实contracts均未改。作者先用同一临时CLI真实红→绿：注册表漂移拒绝零写、正常批准/冻结零写、partial新文件/原文件回滚、独占失败不删原件；不改旧断言/fixtures。完整contracts check、正式2.0比较、327旧原件、业务Schema/API语义无变及提交后两次生成clean，新candidate SHA报root。实现与自有报告独立Conventional commits，clean停写。root仅复核已登记项、源哈希/直接回归，通过后才真实批准/合main/Task2。
