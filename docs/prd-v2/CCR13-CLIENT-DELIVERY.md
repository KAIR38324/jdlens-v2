# CCR-13 Task2 客户端与 Mock 交付候选

日期：2026-10-10。状态：**CANDIDATE / 待 root 独立复审**。本文仅报告作者实现与实跑证据，不作集成验收裁决。

唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-client/JDLENS-V2`；分支：`codex/resume-assembly-client`；起点：`bf5d36ad7b15b03208f47ea858cd0d411692b2b2`。源码和生成产物提交：`e84bd82ac5120f7f757d9e199ded8f652e8839ed`，`feat(contract-client): add dual-version resume composition transport`。本文另作独立 Conventional 文档提交；最终候选为该报告提交 HEAD，由交付消息给出完整 SHA，以免报告自引用尚未产生的提交。

## 依据与修改范围

消费正式冻结的 `packages/contracts/manifest.json`，保留 legacy `2.0.0`，新增显式 current `2.1.0`。依据批准 CCR-13、自由组装 PRD、对应 TRD、Task1 最终集成审查、正式 baseline / approval 及主仓正式 Task2 派工文本。未合并主仓之后的主持文档提交。

仅修改 `packages/contract-client` 的生成链、当前生成产物、运行时校验、客户端及新测试；`packages/mock-server` 的当前契约加载、API13 JSON 接线及新测试；本报告。共享业务 DTO 全由正式 Schema / OpenAPI 生成。transport 选项、manifest 读入结构与校验辅助记录不另建业务 DTO。

## 固定出口与版本策略

| 消费入口 | 公开行为 |
| --- | --- |
| `@jdlens/contract-client/generated` | 原 2.0 类型 barrel，路径与旧文件字节不变 |
| `@jdlens/contract-client/generated/current` | 新增 2.1 类型 barrel，含 CustomResume、ResumeAssemblyTask、ResumeComposeRequest / Result 及 Application / BackupPackage 增量 |
| 包根原 validator 出口 | `SCHEMA_TITLES` 仍为 107；`getValidator`、`getFrozenSchema`、`validateSchema`、`assertValid` 保留 legacy 2.0 语义 |
| 包根新 validator 出口 | `CURRENT_CONTRACT_VERSION`、`CURRENT_SCHEMA_TITLES`（127）、`getCurrentValidator`、`getCurrentFrozenSchema`、`validateCurrentSchema`、`assertCurrentValid`、`validateVersionedSchema` |
| 包根新 transport 出口 | `ContractClient.composeResume`；`ComposeResumeRequest`、`ComposeResumeResponse<M>`、`ComposeResumeOptions` |

两版 Schema 使用独立 Ajv 实例，避免相同 `$id` 相互覆盖。严格未知字段、枚举和条件校验，不删除非法字段；两版 frozen-schema 访问器返回深拷贝。`validateVersionedSchema` 仅接受 `2.0.0` / `2.1.0`，未知版本抛校验异常；未知标题的 validate / assert 入口同样失败。后续 local-data 可按备份版本显式选择校验入口。

原 `CONTRACT_VERSION = 2.0.0`、旧 HTTP 方法、SSE adapter 和结果类型保留。API01–12 与 health 响应仍要求 2.0；API13 的成功与该路由错误响应按正式 operation registry 要求 2.1。未知 header、缺 header、API13 收到 2.0 均明确 `CONTRACT_VERSION_MISMATCH`，提示升级服务端。没有接受任意 `2.x` 的兼容分支。

## API13 JSON、取消与身份

`composeResume` 在任何 auth / network await 前复制并严格校验本次输入，发送 `/api/v2/ai/resumes:compose` 完整 JSON。rewrite / suggestions 使用正式判别联合请求与结果，成功信封先通过 2.1 Schema 校验，再要求 `result.data.mode === request.mode`。截断 JSON、未知字段、E4、禁止的 rewrite path、SSE content type 等不能作为成功返回。没有伪造 JD、调用 API08、进入 SSE 或扩充旧 AiTaskState。

caller 可通过 `ComposeResumeOptions.requestId` 提前固定 UUID v4，供后续本地 AssemblyTask 绑定。未提供时，也在 auth / network 前生成一次 UUID v4。客户端用大小写不敏感的 `Headers.set` 固定 X-Request-Id / JSON headers，`extraHeaders` 的任意大小写变体不能覆盖或合并掉本次请求身份。**成功信封的 `requestId` 必须精确等于实际发送的 requestId**，否则拒绝；没有发送后另造第二个身份。此校验针对 JSON 信封字段，客户端未额外要求响应 X-Request-Id header；正式 mock 同时保证 header / 信封一致。

非 2xx 使用 2.1 ErrorEnvelope 校验并沿用既有 ContractError 映射，保留服务端错误信封的 requestId，不另加错误身份策略。请求标识以外的动态事实、allowedTargets / proposal 引用匹配、自然语言事实一致性仍属 Task3 / Task7，本实现不宣称 Schema 已完成这些规则。

AbortSignal 传给 fetch，并在调用前、await token 后、fetch 后和读取成功 JSON 后检查取消；即使注入 fetch 忽略 signal，也不返回取消后的成功。key 按本次 AI 请求解析并只放 Authorization header，不进入请求正文、日志或持久化；API13 的 extraHeaders Authorization 被本次选择的 key 通道覆盖，无 key 则不发送该 header。解析错误消息不含原始 JSON。mock 最终异常日志仅输出固定文本。

## Mock 行为

旧 `API_ROUTES` 的 12 项和旧 fixture manifest 保留公开身份；实际 server `routes` 明确为 13 项并派发 API13。新增 current 独立 Ajv 与正式 19 项 fixture manifest。rewrite / suggestions 各自回放同一正式目录的对应响应；provider / validation error 场景取正式错误 fixture 和原错误目录 httpStatus。未知或另一 mode 的成功场景选择器失败。成功和路由校验 / 方法 / 场景 / 内部错误均使用 operation 2.1 header。

mock 消费有效入站 UUID v4，缺失或非法时只分配一次本 route 身份；新成功与错误的 header / 信封使用同一值。旧 API / health / SSE 2.0 header 及原测试断言未改。测试仅使用 port 0 临时 server 并在 afterAll close；没有常驻服务。全部 19 个正式 fixture 的 SHA256 与对应 Schema 均在新增测试中检查，fixture 回放成功不是实际后端交付。

## 生成闭集与阴性证据

生成链从正式 registry 取两个版本目录、冻结状态和 operationVersions，并核对批准 registry hash、当前 formal baseline hash / approval 及 baseline 中 operation 闭集。每版 Schema 文件名集合必须等于 artifact manifest 声明集合，Schema / OpenAPI 哈希和版本标注必须匹配。仅暂存副本重写 fictional refs；current OpenAPI 保留的旧 Schema 引用在生成暂存区解引用，正式 contracts 不写入。

产物闭集为旧 111 件、`current/` 131 件及根 `version-registry.json` / `GENERATION-META.json` 共 **244 件**。GENERATION-META 绑定 242 个正式源输入、4 个生成脚本与 package.json 的实际 LF 字节、243 件其他产物哈希；每版 META 另检查版本和源集合。旧 META 格式 / 内容不变。drift 不能忽略缺失、新增或改动文件；determinism 在生成前先执行 drift，并在两次生成各自前后要求已提交的产物 clean，避免先生成修复缺失再宣称通过。

实际阴性使用 `temp/ccr13-client/drift-copy` 自有 ignored 副本；mutation 路径限制在副本内，**正式 contracts 从未被改动**。`node temp/ccr13-client/drift-probe.mjs` 实跑更新后的 drift / determinism CLI，以下每类两条 CLI 都 exit 1：

| 副本 mutation | drift / determinism |
| --- | --- |
| current Schema 改字节、删除、新增（3 类） | 各 1 / 1 |
| current 生成类型删除、改字节、新增（3 类） | 各 1 / 1 |
| legacy 生成类型删除 | 1 / 1 |
| current META 改成 2.0 | 1 / 1 |
| GENERATION-META 删除 | 1 / 1 |
| registry 的 API13 responseVersion 改成 2.0 | 1 / 1 |

共 20 次预期失败；drift 前置 / 恢复后阳性均 exit 0，probe 汇总 exit 0。复制环境里的 determinism 阴性均在前置 drift 真失败，未在那里尝试构造已提交正例。正式正例在真实分支实现提交后运行，见下表。

## 实际命令与结果

所有命令 cwd 均显式为上述唯一工作树根，生成与消费者门禁串行。Windows 最终调用 `pnpm.cmd`，与 pnpm 同一安装；未重装依赖 / 改锁。离线 frozen install 的 exit 0 是 root 建树阶段证据，未当作作者本次执行。

| 实际命令 | 结果与证据 |
| --- | --- |
| `pnpm --filter @jdlens/contract-client exec vitest run src/__tests__/current.test.ts` | 实现前 10 条真实失败：缺 current validator / compose；后有限绿，再扩为 21 条。红日志 `temp/ccr13-client/client-red.log` |
| `pnpm --filter @jdlens/mock-server exec vitest run tests/compose.test.ts` | 实现前 4 条真实失败：新 route 500 / current manifest 缺失；后有限绿，再扩为 13 条。红日志 `temp/ccr13-client/mock-red.log` |
| `pnpm --filter @jdlens/contract-client run generate` | 首次多版生成 exit 1：current OpenAPI 的 legacy refs 未在暂存区正确重写；修正暂存解引用后历次生成 exit 0。最后预提交日志 `final-generate-precommit.log` |
| `pnpm --filter @jdlens/contract-client run lint` | 中间 exit 1：新测试两个未使用 type import，另有显式 any warning；修正使用生成类型与 JSON 读入后最终 exit 0，`final-client-lint.log` |
| `pnpm --filter @jdlens/contract-client run typecheck` | exit 0，`final-client-typecheck.log` |
| `pnpm --filter @jdlens/contract-client run test` | exit 0，3 文件 / **49 tests**（原 28 + 新 21），`final-client-test.log` |
| `pnpm --filter @jdlens/contract-client run build` | exit 0，内含真实双版 generate + tsc，`final-client-build.log` |
| `pnpm --filter @jdlens/contract-client run check:drift` | exit 0，242 sources / 244 outputs，`final-client-check-drift.log` |
| `pnpm --filter @jdlens/mock-server run lint` | exit 0，`final-mock-lint.log` |
| `pnpm --filter @jdlens/mock-server run typecheck` | exit 0，`final-mock-typecheck.log` |
| `pnpm --filter @jdlens/mock-server run test` | exit 0，2 文件 / **71 tests**（原 58 + 新 13），含正式 fixture 契约测试，`final-mock-test.log` |
| `pnpm --filter @jdlens/mock-server run build` | exit 0，`final-mock-build.log` |
| `node temp/ccr13-client/drift-probe.mjs` | exit 0 汇总：上述 20 阴性 exit 1 / 两个 drift 阳性 exit 0，`drift-probe-results.json` / `final-drift-probe.log` |
| `node temp/ccr13-client/postcommit-generate.mjs` | **提交 e84bd82 后**真实调用 `node packages/contract-client/scripts/generate.mjs` 两次，均 exit 0；每次全树 git status 空；244 件文件集合一致并以 Buffer.equals 逐文件字节比较一致，`postcommit-generate.log` / `postcommit-generate-results.json` |
| `pnpm --filter @jdlens/contract-client run check:determinism` | **提交 e84bd82 后** exit 0，自身另跑两次生成、244 件 Buffer 比较一致、生成 diff HEAD 为空，`final-client-check-determinism.log` |
| `git diff --check` / `git diff --cached --check` | exit 0 |

上述日志均位于 ignored `temp/ccr13-client/`，不提交。首批红日志末尾还含 pnpm 包装器 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "vitest" not found`；Vitest 已实际启动并逐项失败，不将该包装器提示作为缺实现的唯一证据。初次执行未单列记录退出码数值，红结果据实际 10 / 4 failed 和包装器错误保留，不补造精确数字码。中间 generation / lint 失败属于本任务相关错误，均已修复并重新实跑。未发现受影响包的 unrelated blocker。

## 字节身份与边界

`temp/ccr13-client/before.json` 在改动前记录跟踪文件 SHA256；最后逐文件核对结果：**旧 generated 111 件、contracts 503 件，mismatches = 0**，见 `final-identity-proof.json`。正式 contracts Git tree 仍为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。旧 generated 原有路径在起点至实现 HEAD 的 Git diff 为空；新版产物另置 current 与根新 metadata，不替换旧 barrel / exports。

起点至实现 HEAD 的改动 145 件全部位于两个授权 package，其中新生成文件 133 件。`packages/contracts`、`packages/domain`、`packages/local-data`、`apps`、根 package.json / 配置、pnpm-lock、旧 test 文件、主持 / 历史记录均零 diff。报告另占唯一授权新 docs 文件。实现提交及两次独立生成后工作树 clean；报告提交后再核最终 clean。未操作其他工作树、分支、merge、push、发布或部署。

## NOT RUN 与后续职责

没有运行 root 全仓 `pnpm run check`、Task1 冻结 CLI、实际 backend API13 / provider、浏览器 / E2E、长期 3100 / 4010 服务。mock 没有独立 `test:contract` script；正式新 fixture 契约测试已包含在实际 `test`，不虚报不存在的命令。没有重启已完成 QA / UX / Home，没有开发 Task3，也没有读取或引用 legacy JDLens。

动态事实 / 引用规则、local-data 严格备份与任务事务、组装 UI、真实后端行为待各自任务实现。root 仍须 fresh 规格 → fresh 质量 → 独立高风险负例 / 根门禁并决定是否接受；本文测试、阴性与候选均不替代该独立裁决。
