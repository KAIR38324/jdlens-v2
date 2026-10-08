# QA1-A09：定向改写完成竞态候选交付

状态：CANDIDATE，等待集成负责人独立复审；修复作者不裁决 PASS / REVIEWED，不合并、不推送、不部署。

## 基线与边界

- 独占工作树：`C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a09`；分支 `codex/qa1-a09-rewrite-completion`。
- 接手基线：`db989a1d00745e7bf0553d6f44742d969873f5e7`，依赖由主持人冻结离线安装成功，接手 Git clean。
- 生产与新增回归测试提交：`6a71fa34ba91d5c2971f6744a09157df007ad126`。
- 此前 A04、A07 所有权已结束，本任务没有继续写这两树。
- 已阅读 AGENTS、PRD F09/事实边界、Frontend TRD §2.4/§5.3/§6.9、冻结报告、架构审查及真实 API 原红测。没有读取旧工程。

完整 diff 仅三文件：`apps/web/app/app/match/_lib/match-run.ts`（4 行增加）、自有 `apps/web/app/app/match/__tests__/qa1-a09-rewrite-completion.test.ts`、本报告。未改原 `full-qa-real-api-positive.spec.ts`、Provider helper/node-test、原 match 测试/断言、API、shared、contracts、锁文件、主持记录或其他工作树。

## 诊断与最小修复

主持人在 main 独立复现原真实 API 正向测试：面试链通过，匹配链失败；API06/07/08 合法 SSE completed，但任务仍 rewrite、proposals 空、rewritePartial 保留，不能审核。这是根因证据输入，不以修复作者报告替代主持人裁决。

真实 `BusinessGateway.saveTaskStateCAS` 在串行 IndexedDB rw 事务内部校验 expectedUpdatedAt。`runMatchRewrite` partial 异步写链推进 row.updatedAt，但成功路径在等待链前调用终态写入，提前捕获旧 stamp；已排队 partial 先提交，review CAS 随后被拒绝。原正向改写单测没有 partial，不能覆盖此竞争。API07 成功路径已有等待链纪律。

修复在 API08 客户端返回后、生成终态前 `await persistChain`，先完成 pending partial 并使用更新后的 CAS stamp；等待期间 signal 被取消则走原 cancelled 终态。没有 Provider 延时、超时增加、绕过 CAS 或共享语义变化。partial 仍只进入 rewritePartial，合法 completed 才进入 review/proposals；用户明确采纳后仍须显式生成版本，来源母版零写入。

## 独立有限正反回归

新增 5 项单测使用真实 `createContractClient`、冻结 API08 NDJSON 事件、成功数据运行时 Schema 校验。用显式事务屏障在 CAS 事务内部暂缓首个 partial，模型流一次返回合法 started/progress/partial/completed，不引入 Provider 延时。测试从未改旧断言、期望失败或 skip。

- 即刻合法 completed：review 最后落库，partial 写入不含审核 proposals；最终 UI update 与持久化行一致。接收/采纳都零变体，显式 commit 后一个有 parentResumeId/targetJdId 的变体，母版深相等。
- 没有 completed：failed，partial 保留，零审核/零变体。
- Provider failed：同样诚实 failed，partial 保留。
- completed 等待存储期间取消：cancelled，partial 保留，不自动审核或提交。
- 外部 CAS 更新：LOCAL_PERSIST，不覆盖外部行、不报 done、不生成版本。

未修改生产的基线新测 **5 项：2 失败、3 通过，exit1**。合法 completed 为 error 而预期 done，等待期间取消为 error 而预期 cancelled。最小修复后新增 5 + 原有 match-run 15 = **20/20，exit0**。这只是候选验证，不是独立集成结论。

## 执行账

| 命令 / 范围 | 实际结果 | Exit |
|---|---|---:|
| `pnpm --filter @jdlens/web exec vitest run app/app/match/__tests__/qa1-a09-rewrite-completion.test.ts`（生产未改） | 新测 2 红 / 3 绿 | 1 |
| `pnpm --filter @jdlens/web exec vitest run app/app/match/__tests__/qa1-a09-rewrite-completion.test.ts app/app/match/__tests__/match-run.test.ts`（修复后） | 20/20 | 0 |
| Web `lint` / `typecheck` | 各通过 | 0 / 0 |
| `pnpm --filter @jdlens/web run test` | 42 files，507/507 | 0 |
| `pnpm run contracts:check` | 12 API / 107 Schema / 118 fixture，冻结 baseline breaking 通过 | 0 |
| `pnpm run check`（一次普通运行） | lint/typecheck 完成，API99 项97绿2红，仅原 A06；test阶段14 successful/16tasks、13cached，后续全仓契约与最终 build 未在该命令达成 | 1 |
| `pnpm run build` | 8/8 tasks，7cached，Web 实际编译/类型检查/19页生成成功 | 0 |
| `pnpm --filter @jdlens/web run build:e2e`（根 build 结束后串行） | mock 专用构建成功，无构建锁竞争 | 0 |
| `pnpm --filter @jdlens/web run test:e2e e2e/full-qa-real-api-positive.spec.ts e2e/m3-match.spec.ts` | 7项6绿1红：真实面试与m3五项绿；真实匹配完成已修复，但原 exact 文本定位红，后续真实采纳/变体/投递尚未在该测试执行 | 1 |

基线无关阻塞为 `apps/api/src/full-qa-architecture-report-facts.contract.test.ts` 的 API12 invented strength：JSON200 而预期502，SSE completed 而预期failed；均属于主持人已登记 A06，本作者不自改 API 依赖、不复跑相同阻塞的 root check。Web 没有独立 test:contract 脚本，冻结契约门禁如上；全仓契约与无缓存最终主线门禁由主持人在依赖修复集成后完成。普通 Turbo 命令含缓存，不声明无缓存全仓通过。

## 原真实浏览器定位阻塞与实际修复证据

主持人明确授予固定端口后，清除测试进程 HTTP/HTTPS/ALL_PROXY，CI=true、NO_PROXY=loopback，原测原样执行。7项结果6绿1红，不声明真实两链全绿。真实匹配红仍位于 `getByText("共 1 条建议", { exact: true })`，但附件与基线原竞态结果已经不同：

- `rewrite-failure-task-states.json` 实际 `status=stage=review`、`proposals.length=1`、`rewritePartial=null`、`decisions=[]`。
- `rewrite-failure-visible-ui.txt` 实际“阶段：审核建议”，显示完整 `共 1 条建议 · 已采纳 0 · 已拒绝 0 · 待审 1` 计数摘要及“生成定向版本”。
- `real-fastify-schema-validated-sse.json` 为 API06/07/08 各 started→progress→partial→completed，合法200与冻结事件Schema、版本、单终态及requestId检查通过。
- 原测错误附件中的 variants0、母版内容不变断言通过。

根因分类：现有 `MatchWorkspaceClient.tsx` 将计数摘要渲染在同一个p，原测试 exact短语不能匹配整个p；后续原测 `已采纳 1` exact同样存在定位风险。该测试作者定位问题在原生产竞争阻塞解决后才暴露。修复作者没有改变这个原测试，也没有把产品拆成span迎合错误定位。主持人已确认上述harness问题，将在main用完整计数正则保留数量和采纳前后状态，并于独立组合树继续实际采纳→版本→投递断言；这些后续真实链未在本候选执行，不以m3 fixture测试冒充。按主持人明确停止指令，本树不再重跑浏览器或修改原测。

trace保存在忽略目录 `apps/web/test-results/full-qa-real-api-positive--ae233-ewrite-→-linked-application-chromium/trace.zip`，附件从ZIP只读提取核对，不提交trace/cache。全部浏览器结束后固定3100/4010 Listen count=0，已向主持人明确释放。

构建有已知 Turbo Windows standalone `picocolors` link-name warning，exit0。单测有既有 jsdom navigation/localstorage warning，未导致失败。没有改变 Next 配置、构建脚本或依赖来处理这些观察。

最终候选 HEAD、clean 状态、diff 边界及固定端口释放状态由提交后 Git/进程核对交付。仅使用合成数据和 loopback Provider，无真实 Key、付费厂商、部署或推送。
