# JDLens V2 Frontend M2 一次性定向返修提示词 R1（Kimi K3）

> 原工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m2`
> 原分支：`codex/frontend-m2`
> 当前候选：`802765c7ff21b74c4d0e796c2d2a6ca636cd211f`
> 复审报告：`C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M2-Frontend-Integration-Review.md`

## 可直接发送给 Kimi K3 的完整指令

你现在只对 Frontend M2 首审登记的 M2-FE-A01 至 M2-FE-A04 做一次定向返修。继续使用原工作树和原分支；不要重做 M1，不扩大到开放式视觉/a11y/性能审查，不启动 Frontend M3，不自行提出或修改 CCR。

### 1. 开始前核对

```powershell
Set-Location C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m2
git branch --show-current
git rev-parse HEAD
git status --short
```

预期分支为 `codex/frontend-m2`，起始 HEAD 为 `802765c7ff21b74c4d0e796c2d2a6ca636cd211f`，工作区干净。

完整阅读：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`
3. `docs/prd-v2/TRD-Frontend-V2.0.md`
4. `docs/prd-v2/M2-Frontend-Execution-Prompt.md`
5. `docs/prd-v2/M2-Frontend-Delivery-Report.md`
6. 主仓只读报告 `C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M2-Frontend-Integration-Review.md`

不得读取旧仓库 `C:\Users\KAIR\Desktop\JDLENS`，不得修改主仓或其他工作树。

### 2. M2-FE-A01：让片段归并只有一个权威执行点

- 当前选择“包含/映射”时已经写入 `reviewDraft`，最终 `finalizeImportReview()` 又按 decisions 重放一次，产生重复。
- 用户先包含、后排除时，先前写入内容不会撤销，最终仍进入 Resume。
- 重构状态模型，使选择、改选、排除、恢复和 commit 具有单一、可解释的权威来源。可以让 decision 只记录意图并在最终提交统一应用，或从不可变基线按全部 decisions 重新派生预览；不得叠加式重放到已应用的草稿。
- 新增回归测试至少覆盖：单片段包含不重复；包含后排除最终不存在；从字段 A 改映射到字段 B 不在 A 残留；多个片段顺序稳定；刷新/恢复后提交结果一致。
- 测试必须走与 UI commit 相同的组合调用链，不能只分别测试 `applyFragmentDecision()` 和 `finalizeImportReview()`。

### 3. M2-FE-A02：按路由最小披露 BYO Key

- 不能再由全局 `getAuthToken` 给每个 contract-client 请求统一添加 Authorization。
- 原始 Key 只允许发送给确实需要 Provider 鉴权的 AI API。API-03 文件解析、API-05 JD URL 抓取、health 和其他非 AI 路由不得携带 Key。
- 保持 Key 仅在本地加密存储、请求时解密、不可进入 URL/日志/错误/持久 task state/React 可序列化树的既有边界。
- 可在 `apps/web/**` 或本阶段获准的 `packages/contract-client/**` 内采用最小兼容修复，但不得修改 OpenAPI、Schema、生成 DTO 或后端。
- 新增捕获真实 fetch headers 的矩阵测试：每个需要鉴权的 AI 路由有 Key；API-03、API-05、health 和至少一个无 Key 常规路由没有 Authorization；Provider 未激活/Key 缺失继续 fail closed。

### 4. M2-FE-A03：修复数组/对象字段编辑后的 API-06 重分析

- 冻结 `confirmedFields` 只能表达 primitive。不得再把 hardSkills、softSkills、responsibilities 或 experienceYears JSON-stringify 后伪装成 primitive 发送，因为后端会与真实数组/对象比较并返回 `PARSE_AI_OUTPUT_INVALID`。
- 保持冻结契约不变，不修改 `apps/api/**`。最小方案可以只发送契约可表达的标量 confirmed fields，并继续在前端以 source=`user`、差异审核和落盘守卫保护数组/对象；也可使用其他契约兼容方案。
- 必须证明 AI 结果不能静默覆盖用户编辑值，且用户可以明确审核候选差异。
- 新增真实 API-06 路由或等价生产构建集成测试，覆盖：title 标量、hardSkills 数组、responsibilities 数组、experienceYears 对象，以及混合编辑。不得只 mock 一个 200 响应绕过后端事实校验。

### 5. M2-FE-A04：把 JD 关联解绑/级联删除变成图级原子操作

- UI 不能继续逐个 `update/remove` 后在中途冲突或异常时直接返回。
- 在 `packages/local-data/**` 建立有界的图级事务/领域操作：开始写入前验证目标 JD 和全部 dependent 的存在性、revision 与关系；同一 Dexie transaction 内完成全部实体及 search document 变更；任一检查或写入失败则整体回滚。
- detach 与 delete-with-children 都必须全有或全无。成功后 undo payload 必须覆盖完整图操作；失败时不得产生部分变更或虚假成功提示。
- 新增确定性测试至少覆盖：两个以上 dependent；第二个 revision 冲突；中途 remove/update 抛错；JD 自身 revision 冲突；成功 detach；成功级联删除及 undo。每个失败测试都要断言所有实体和搜索索引保持原样。

### 6. 固定回归范围

保留：

- F03 PDF/DOCX 导入、取消、校对、未归类片段和建档；
- F06 六模板和三视口/打印证据；
- F07 粘贴、URL、手工、API-05/06、证据、去重和关联管理；
- F12 五 Provider、API-01 连接测试、Key 本地隔离与诊断；
- Frontend M1 全部回归，冻结契约与现有 Playwright 58 项。

本轮不要处理 `JdAnalysisResult` 缺少五个可选业务字段的 Decision Request；该事项不阻塞 M2，由主持人后续决定。不要借返修重写模板、视觉系统、备份恢复或非相关架构。

### 7. 完成门禁

运行：

```powershell
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/domain run lint
pnpm --filter @jdlens/domain run typecheck
pnpm --filter @jdlens/domain run test
pnpm --filter @jdlens/local-data run lint
pnpm --filter @jdlens/local-data run typecheck
pnpm --filter @jdlens/local-data run test
pnpm --filter @jdlens/web run lint
pnpm --filter @jdlens/web run typecheck
pnpm --filter @jdlens/web run test
pnpm --filter @jdlens/web run build
pnpm --filter @jdlens/web run test:e2e
$env:TURBO_FORCE='true'
pnpm run check
$exitCode=$LASTEXITCODE
Remove-Item Env:TURBO_FORCE
if ($exitCode -ne 0) { exit $exitCode }
git diff --check
git status --short
```

另附四项定向反例修复前/后的实际输出，并证明相对 `802765c` 没有修改：

```text
packages/contracts
apps/api
根 manifest
pnpm-lock.yaml（本轮原则上不需要新增依赖）
```

### 8. 提交、报告与停止

- 更新 `docs/prd-v2/M2-Frontend-Delivery-Report.md`，加入 M2-FE-A01～A04 的关闭证据；不要修改 `INTEGRATION-STATE.md` 或主持人复审报告。
- 使用 1–2 个 Conventional Commits 提交返修和证据，保持 `git status --short` 无输出。
- 完成后停止：不得 merge、push、修改冻结契约/后端、启动 Frontend M3、进入 Backend 工作树或自行处理 CCR。

最终回复只需列出：新 HEAD、提交、四项修复及定向反例证据、domain/local-data/web 测试、58 项 Playwright、强制无缓存根门禁、禁区零改动和工作区清洁状态。
