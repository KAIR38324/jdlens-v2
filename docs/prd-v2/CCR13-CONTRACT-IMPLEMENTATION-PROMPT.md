# CCR-13 / Task1：精确增量契约实施任务

日期：2026-10-10。由主持人/root分配；产品已明确批准CCR-13，不需重复请求同一审批。本文仅分配契约阶段，不授权依赖功能提前启动。

唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-contract/JDLENS-V2`。
分支：`codex/resume-assembly-contract`。精确起点：`a5a26ee8234f8ed5054c496e8a97dd8016588276`。
Owner：`/root/resume_assembly_contract_author`。不是独占整个仓库；其他作者在各自树工作，不得回滚/覆盖他们的变更。main与历史树只读。

## 当前上下文与授权

用户唯一事实母版 → 命名/卡片勾选 → 可不填方向、不用AI → 完整原文组装并自动保存独立版本。方向建议、方向表达、预览调整均可选；AI表达通过系统校验后自动保存，不改变母版/旧JD逐条审核。新增CustomResume保留旧Variant必填JD/AI语义；首版接编辑/预览/PDF/备份/投递，不扩展自定义版作为面试或旧JD改写输入。

必读：本树AGENTS.md、完整PRD-V2.0-P00.md、两个TRD、M0-Contract-Freeze-Report.md、M0-Contract-Decision-Log.md；RESUME-ASSEMBLY-PRD.md、已批准RESUME-ASSEMBLY-CCR13.md、RESUME-ASSEMBLY-CONTRACT-AUDIT.md。主持手册和INTEGRATION-STATE只读。不得读取旧JDLENS。

## Task1完整任务

允许写：`packages/contracts/**`中CCR-13所需源/生成器/检查链/增量Schema、OpenAPI、目录、fixtures、baseline；PRD与两个TRD的本次增补、M0-Contract-Decision-Log追加审批记录；自有交付报告`docs/prd-v2/CCR13-CONTRACT-DELIVERY.md`。
禁止写：apps、其他packages、锁、根配置、已有测试断言、M0历史冻结报告/其他历史交付、主持手册/状态、env/Key/cache/temp输出。旧2.0生成产物/fixtures/catalog/baseline原件须保留；脚本可以为获批多版本机制调整。

1. 核用户审批与技术范围，追加已批准决策追溯。CCR-13批准仅覆盖该具体增量，发现额外breaking先问root，不静默扩大。
2. 先定义有限兼容验证：原2.0所有合法fixtures仍合法；新增CustomResume/任务/方向/两mode严格判别、无效字段/引用/模式有真实阴性；保存旧产物文件身份。
3. 新类型只能从Schema生成，字段级定义在单一正式源：CustomResume复用content/presentation/meta，真实facts/direction-ai来源、母版revision/选择/原文快照/任务与独立ID；选择以类别/sectionId/itemId和source/snapshot/target映射定位。ResumeAssemblyTask为taskStates的新本地kind生成payload，不扩旧AiTaskState.capability、不建第二任务store；阶段、stable resultId、request身份/已验证结果/终态足以恢复和幂等。
4. API-13固定`POST /api/v2/ai/resumes:compose`，JSON两mode(selection-suggestions/rewrite)，不增加SSE。沿用真实provider/请求头Key/错误与warning语义。rewrite只发送已选原文与允许目标映射，EvidenceRef路径相对于该次不可变request snapshot；stable定位映射本地母版source到request snapshot和成品target。提案无伪jdRequirement，E1/E2表达/E3问题/E4拒绝，未知或歧义目标不合法；方向不是事实。
5. 2.1新增Application可选customResumeId（与旧variant引用互斥）与独立customResumeSnapshot，不扩旧assetType枚举；BackupPackage可选customResumes集合，旧必填/原合法shape保持。包版本不同于实体版本，新2.1包可含旧2.0实体；本地任务不进入业务备份。
6. 明确多版本布局与生成链：旧2.0Schema/OpenAPI/fixtures/目录/baseline保持可定位原件，2.1独立生成与manifest/验证；同$id不同版不得同Ajv。旧API-01–12/health继续2.0身份与shape，新API13为2.1；后续client按能力白名单版本检查。不改全局header后宣称旧client透明兼容。
7. 生成器不能覆盖M0历史审批/冻结报告；不要因PRD本次增补的sourceHashes变化批量重生成旧2.0历史原件。新生成可记录新authority hashes，旧产物校验仍实际执行。目录布局由你提出有限可运行方案，尽早向root报告，然后实施。
8. 串行`pnpm --filter @jdlens/contracts run check`；legacy和current完整fixtures与新阴性均实跑。breaking显式对比原2.0正式baseline，补required删除/enum扩展/const/header身份人工diff；默认缺baseline跳过不算PASS。只有root接受精确candidate后才称新冻结，不自动重baseline掩盖差异。
9. 安装依赖仅本树冻结锁，优先离线；pnpm从根运行，不升级无关包。不启动服务/浏览器、不跑其他树/消费者生成器。全仓门禁需要依赖包环境；本阶段至少合同检查完整通过，若root check因下一Task2尚未改client等有相关阻塞，准确记录，不私自改消费者。
10. Conventional Commits，契约+获批authority文档为独立提交，自有报告独立提交；报告包含精确HEAD、目录/版本策略、所有实跑命令/结果/真实失败、旧产物身份核验、逐项diff/禁区零变化、剩余消费者阻塞。停clean候选，禁止自裁PASS/merge/push/部署/发布，不启动Task2。

独立规格复审、质量复审和root验收后才能进入客户端/领域/数据/界面/API实现。测试作者不得自行修复或裁决自己的生产发现。
