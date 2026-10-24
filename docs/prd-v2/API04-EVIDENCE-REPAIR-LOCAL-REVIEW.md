# API04 原文证据修复：本地验收（2026-10-24）

**PASS / REVIEWED / LOCAL FIX COMPLETE，限本次自动修正指导缺口。** 用户再次在新版68块真实文件任务收到PARSE_AI_OUTPUT_INVALID。本轮不把上次15秒成功当稳定性证明；原失败任务保留，原文和正式资料未覆盖。原始模型响应未保存，不能回溯用户该次输出的具体坏字段；此前被动观察已经确认过Schema及事实通过、全部44条原文引用不合格的同类失败。

## 修复与来源

候选3091ff1c645189bc60049ca49c75b0f5c3ecf68b，起点bf54ad3b7e3bc17134d429fedafbed558303bb38；本地merge69c0677327edd49cd633f642d95f21b743446f49。实际快照/主线完整门禁来源ecd23d705967da9c374c654a8c354c735897c101，之后仅运营文档。

仅改apps/api/src/ai-m2.ts、ai-prompts.ts及新增resume-evidence-repair.test.ts。此前引用全无效时只将domain-validation通码交给模型，同时要求只修JSON且保持证据exactly；模型没有具体纠错依据。现在原有一次修复只接收最多20个固定原因与生成路径：缺来源块、引文不符、范围越界、范围与引文不符、无引用等。可信修复指令允许只改失败的来源引用元数据，保留受支持事实；API04初始及修复提示优先逐字quote，允许省略range，说明Unicode偏移规则。

引用接受条件逐项保持原样，不补造来源ID、不归一化错误引文、不放宽Schema或事实检查。仍最多一次自动修复，修复后继续失败仍返回原错误；API06的system指令及公共DTO/contract/版本/Provider/DNS/前端/超时均未改。

## 验证

- 有效新增回归8红/1绿，修后9/9；加原M2合同及prompt回归23/23，主线直接9/9。
- 候选完整pnpm run check native0 / 327.036s；主线完整check native0 / 91.082s，API193 / Web718。所有受影响包lint/typecheck/test/contract/build通过。
- 有限独立复核12/12，0 Critical / Important / Minor。Unicode quote/range正控、UTF-16错位拒绝、混合坏引用丢弃告警、20条诊断限制、HTTP/实际审计脱敏、API06基线指令逐字相等均实测。主持全文核报告、独立测具及三源码SHA。
- 独立报告OS-temp/jdlens-evidence-repair-review.md，SHA256 9977796bfac2028517595d365e1557e06e70106452e885381401f4f97f55a1f3；独立测具jdlens-evidence-repair-independent.test.mts，SHA256 408242564b89ffd86db21d2316a0b1e5b254485f440da8bae93a25ac1841f074。
- 源码SHA：ai-m2.ts 7e6301ec91d438b903de74e1f3b49369bdbfed7611b2ece80a138f282784f3d2；ai-prompts.ts 1a51e881f30837311d9e37c008d236ddd0f0042da6fb9a78bb82c4c9615b1224；新增测试31be1335747586a0bb8092bb742f0c8db8a224c8d247ad5b58773624b809680a。合后三文件逐字一致，contracts tree仍a289d77a3dae28e11ba0c3f4c4360fe66dbdf728。

首轮测试环境失败保留：新树尚缺domain dist导致原合同文件无法启动；测试相对导入生成类型越过后端rootDir。补原依赖build及使用正式package类型出口后通过，未改产品断言。首次快照复制误在stage未完成时启动，缺manifest而失败、current未改；待stage native0后重做通过。均不冒充产品失败或首轮全绿。

## 真实文件与本机交付

使用用户授权的同一PDF、保存的DeepSeek Flash配置及实际Electron bootstrap/preload/认证gateway/生成client/API03/API04，普通生产来源无观察器，顺序两次：

| 次数 | 解析 | AI结构化 | 合计 | 结果 |
|---|---:|---:|---:|---|
| 1 | 447ms | 25441ms | 25887ms | 68块；Schema/事实/证据及buildReviewModel通过 |
| 2 | 109ms | 22938ms | 23047ms | 68块；同链路通过 |

Git外C:/Users/KAIR/.jdlens-local-test/evidence-real-pdf-two-runs-ecd23d70.json，PID23968，status=ok、taskMetadataUnchanged=true，两次masterCreated=false。不记录个人正文、Key或原始Provider响应，不据这两次估算99%稳定性或保证每次成功；完整原生UI校对/建档仍由用户验证。先前失败及本轮被动诊断首次15.027秒成功各保留原范围，不替代上述普通来源结果。

测时进程正常退出，已恢复普通快捷方式入口；PID12424（后续先核身份），标题含“本地测试版 · ecd23d70”，ready/visible=true、非零窗口句柄、updates=false。无自动AI测试、无诊断Provider，后续启动不会重复这些调用。继续原独立profile，不重seed；正式profile289文件/32522805B、SHA256 7a789f307d693c382a388b63ab2703b904ec8984f127995753b3028afca4f14e保持未变。12份desktop code与原已审入口逐字一致，四API模块匹配主线编译产物，原net-safety/精确DeepSeek TCP DNS helper身份不变。

80工作树仅原3历史dirty保持；第80功能树3091ff1 clean STOP。用户可在本地测试版重试当前68块任务或重新选PDF，校对后手动保存。本轮不用CU，无GitHub推送、安装、OSS或发布操作。真实更广文档/模型稳定性统计、完整原生UI矩阵、干净VM及新正式包仍NOT RUN。
