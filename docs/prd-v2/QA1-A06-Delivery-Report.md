# QA1-A06 / ARCH-FACT-01 API-12 报告事实校验候选

日期：2026-10-08（Asia/Shanghai）。独立修复作者工作树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a06`，分支 `codex/qa1-a06-report-facts`，起点 `6e2ea2f7daadd5dd9dd869f61dee52863f8280a4`。本报告是待独立复审的候选证据，作者不裁决 PASS、不合并。

最终受测代码 HEAD：`17c9487dcdba95316c163ece8c1f2f821f041159`。生产与自有测试提交：`8fbb2c8bdb82e5d9216d0dc75c54bc9150b27493`（报告叙述事实校验）和 `17c9487dcdba95316c163ece8c1f2f821f041159`（保留普通评价正例）。本报告另行文档提交；完整交付 HEAD 以最终 `git rev-parse HEAD` 为准。

## 缺陷及修复范围

实现前完整读取 AGENTS、PRD-V2.0-P00、TRD-Backend-V2.0、M0-Contract-Freeze-Report，依据 PRD §11、F11-AC02/05、Backend TRD §6.3 和冻结 API-12。原架构红测保持零修改：仅 strengths 虚构公司、CTO 任期、团队人数与营收，合法 EvidenceRef、分数、引用和其他字段全部保留，正常控制通过而 JSON/SSE 两条阴性失败。

原基线命令 `pnpm --filter @jdlens/api exec tsx --test src/full-qa-architecture-report-facts.contract.test.ts` 在 clean 起点得到 **3 项：1 通过、2 失败，exit 1**，JSON 接受 200、SSE 接受 completed；与主持人的独立主线复现一致。生产修改后同一不可削弱测试通过，异常输出得到 JSON `502/PARSE_AI_OUTPUT_INVALID` 或唯一 SSE `failed`，不产生 partial/completed。

生产修改限于两处：

- `apps/api/src/ai-m4.ts`：在既有评分证据检查之外，验证 strengths、risks、总体 actions、总体 score.action、recommendedQuestions、逐题 actions 和逐题 score.action。总体事实源只取 resumeFacts 与用户 answers；逐题只取相应 turn.answer。JD、题目、历史模型反馈与 ID/时间元数据不能作为申请人经历来源。原评分/证据/引用/招聘结论检查继续执行；结构修复后的输出仍执行相同校验。
- `apps/api/src/interview-report-facts.ts`：提取数字/单位、职位和组织名称等保护事实，按来源语句约束组合以及指标方向、任职/领导/教育/创造关系。无数字的已发生任职/成就叙述也需实际来源。通用分析评语允许；未来练习建议可引入练习次数/时长/工具，但“请说明某段已发生经历”等预设事实仍验证。

独立复核指出首版把普通“你有 / You have”视为经历，可能误拒真实评价。第二代码提交收窄具体经历触发词，并通过真实 JSON/SSE 正例证明“你有清晰的表达结构”“You have a clear answer structure”允许返回；没有给既成职位、年限、领导或成就叙述通用豁免。

这是针对登记事实类别的确定性约束，不声称能理解所有自然语言或完成普遍事实核验；未作无限措辞 fuzz。来源语句与实体识别较保守，超出有限正反矩阵的语料由独立复审判断其分级与后续范围。

## 自有有限真实路由矩阵

新增 `apps/api/src/api12-report-facts.contract.test.ts` 共 **13 项**，每个矩阵成员同时运行真实 Fastify API-12 JSON 和 SSE，先检查请求/模型结果冻结 Schema，再检查响应或事件 Schema。无 skip/expected-fail，Provider 只提供合成输出。验证无效输出执行一次有界结构修复后仍拒绝，成功输出不额外修复。

| 范围 | 正反证据 |
|---|---|
| 七个实际展示叙述槽位 | strengths、risks、总体 actions、总体 score.action、逐题 actions、逐题 score.action、预设经历问题，分别注入另一组虚构经历；分数与原引用保持合法 |
| 独立事实类别 | 单独未知公司、英文职位/公司、中文九年与英文 ten years、团队人数、营收单位、指标方向、无数字项目成就；不只拦原攻击字符串 |
| 提问/建议预设事实 | 中文某公司 CEO 任期、工作经历和英文 CTO 角色/ten years，均不得借建议措辞进入结果 |
| 来源边界 | JD、question、历史 feedback 中出现的经历不当作用户经历；真实 resumeFacts 经历可进入整体评价，但不得进入当前题 actions |
| 关系边界 | 来源只说团队 30 人，不能变为用户领导 30 人 |
| 普通评价与未来建议 | 中文/英文结构评价、普通“你有 / You have”评价、来源支持的 30→12 分钟结果，以及未来 2 分钟、3 次、STAR/TypeScript 练习和通用问题均完整返回 |

组合定向命令：`pnpm --filter @jdlens/api exec tsx --test src/api12-report-facts.contract.test.ts src/full-qa-architecture-report-facts.contract.test.ts src/m4.contract.test.ts`，**26/26，exit 0**。包括原架构 3 项、既有 M4 10 项、自有 13 项。最终代码 HEAD 上的全量与契约命令再覆盖这些定向断言。

## 最终代码 HEAD 门禁

以下均从专属工作树根运行；冻结契约再生成完成后再启动读取 fixtures 的测试，不与再生成并行。

| 命令 | 结果 | exit |
|---|---|---|
| `pnpm --filter @jdlens/api run lint` | 通过 | 0 |
| `pnpm --filter @jdlens/api run typecheck` | 通过 | 0 |
| `pnpm --filter @jdlens/api run test` | 112/112；包含 M2/M3/M4 固定评测及原架构测试 | 0 |
| `pnpm --filter @jdlens/api run test:contract` | 67/67 | 0 |
| `pnpm --filter @jdlens/api run build` | 通过 | 0 |
| `pnpm run contracts:check` | contract 2.0.0 frozen，107 schemas、118 fixtures；breaking check 通过 | 0 |
| 只读 M4 评测（下述命令） | total 21、passed 21、failed 0、severeFactErrors 0、schemaValidatedCases 7 | 0 |
| `git diff --check` / 禁区与原红测 diff 检查 | 无空白错误、禁区零改动 | 0 |

为保留历史评测证据，主持人批准直接调用与 `eval:m4` 相同的 exported runner，不使用包脚本的 `--write`：

```powershell
$env:NO_PROXY='127.0.0.1,localhost'
$env:HTTP_PROXY=''
$env:HTTPS_PROXY=''
$env:ALL_PROXY=''
pnpm --filter @jdlens/api exec tsx --eval "import('./src/m4-eval.ts').then(async (m) => { const r = await m.runM4Eval(); console.log(JSON.stringify(r.summary)); if (r.summary.failed) process.exitCode = 1; })"
```

执行过程异常如实记录：首轮将 API 全量测试与 `contracts:check` 并行时，fixture generator 临时删除/重建目录，使部分读取出现 ENOENT，该轮 exit 1，不能算有效绿证据。之后先完成契约再生成，独立重跑全量为 112/112；最终代码提交再次按上述顺序完成所有门禁。现有 PDF.js standardFontDataUrl 和 npm env-config 提示不影响退出码。没有降低断言或修改 fixture 解决此执行竞态。

## 写入边界与停止点

相对起点完整交付范围仅：`apps/api/src/ai-m4.ts`、新增 `apps/api/src/interview-report-facts.ts`、新增 `apps/api/src/api12-report-facts.contract.test.ts`、本报告。原架构红测/报告、contracts、contract-client、domain、Web、锁文件、历史 M4 evidence 与主持状态文档零修改。冻结离线依赖由主持人于派发前安装，作者未升级依赖。

未占用 3100/4010、未启动浏览器组、未调用真实 Provider、未使用真实用户 Key/业务正文。未 merge、push、部署或发布。最终无缓存全仓门禁、浏览器显示与持久化回归、独立反例及试用门槛裁决由集成负责人执行；作者交付 clean 候选后停止写入，不自行关闭 QA1-A06。
