# CCR-13 Task7 真实方向 API 交付候选

状态：**CANDIDATE / 作者完成自有验证，待独立 SPEC、QUALITY 与 root 裁决**。本报告不裁决 PASS / REVIEWED，不合并、不推送、不部署、不启动 Task8。API 返回的普通表达仍须与 root 正在独立处理的 EC-A01 上游修复组合验收；本树未导入该尚未接受的代码。

## 精确树、提交与受测版本

- 唯一树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-api/JDLENS-V2`；分支：`codex/resume-assembly-api`。
- 源码起点：`269075de15a5a646143dcdbcd57bf17be498d233`。
- 类型依赖接线：`bec2a33b44470ea3947b400af12996faa474c56a`，`build(api): link frozen generated contract client types`。
- 容器接线：`cf77a6167aa7f92810d4083ec8ea2b7aa8a6c204`，`build(api): include frozen contract types in container stage`。
- API13 生产实现：`d73e7ffcee751121b79fb9c78e88904627c3223a`；自有场景/评测：`9c97ef1b9b51f5671234ce745b838a881e0d6979`。
- root 特别授权的共享并发修正：生产 `25dfbedfa5bfbdf098eb22a5e26cc9419418f663`；新自有测试 `877bbc42130c6c58d75fd32487a60b02ea044e20`。
- **最终完整 API 门禁受测 HEAD：`877bbc42130c6c58d75fd32487a60b02ea044e20`，运行前后 clean**。报告另作独立 Conventional Commit；之后生产、测试与构建配置均不改变。最终报告提交 SHA 由交接消息给出，避免报告自引用。

已读 AGENTS、P00 PRD、Backend TRD、M0 冻结/批准决策、组装 PRD/CCR13、正式 2.1 manifest/OpenAPI/Schema/fixtures、Task2/3 交付、只读 main 主持手册/状态及正式派工。只从 V2 实施，没有读取旧 JDLENS。

## 交付行为

真实 Fastify `POST /api/v2/ai/resumes:compose`，literal colon 注册为 `::compose`，支持 `selection-suggestions` 与 `rewrite` 的完整 JSON。Accept 提供时必须为正式 `application/json`；SSE Accept 在 Provider 前返回 VALIDATION_SCHEMA，不提供 SSE、partial 或整份自由文本。两 mode 的结果身份、mode、inputRevision、task/result/snapshot IDs 与请求一致。X-Request-Id 和信封相同。

API13 使用独立 `ContractValidator("2.1.0")`，目录从正式 manifest 取得；旧 validator 默认 2.0，不在同一 Ajv 注册两版同 `$id`。API13 成功、输入错误、Provider 错误、框架 JSON/media/body-limit 错误、admission/rate-limit、shutdown、方法不匹配及预检拒绝使用 2.1。CORS 暴露两个既有自定义 header；旧 API01–12、health const/header、旧 SSE 格式保留 2.0。

输入先严格 Schema 校验并复制；rewrite snapshot 必须是所选卡片闭集，未选 summary 为空。locator 按 category/custom sectionId/itemId 作用域验证，不引入母版全局 itemId 唯一规则。binding/allowedTarget 身份唯一，source/snapshot/target 的 leaf suffix 一致，originalText 逐字匹配。只开放 summary 与已有 bullet 字符串；标题、机构、岗位、学校、日期、details、keywords 不能成为目标。

EvidenceRef 针对请求 snapshot 检查 entityId、itemId、所属条目/section、own-property RFC6901 path、quote、Unicode code point 半开 range 与 unit。真实正控使用母版 `/work/3` 对应 snapshot `/work/0`；用 source 数组索引作证据会拒绝。同 itemId 在 work 和不同 custom section 合法；跨 section 错绑即使 quote 碰巧相同也拒绝。后端验证请求声明的 source revision 与映射一致性；未发送的完整母版及实时 revision 真实性仍由捕获母版的本地领域/事务负责，后端不声称访问或核验当前业务库。

所有 proposals 在返回成功前全部验证；任一事实、目标、证据、重复或身份错误返回整体 PROVIDER_RESPONSE_INVALID，不删除坏项后返回可自动保存成功。E1/E2 正式 proposal、E3 独立 missingQuestions、E4 仅 rejected count；省略可选 target 必须有 PARTIAL_RESULT 保留原文说明。复用原已审 M3 事实 ledger 和招聘结果规则的窄导出，配完整分句闭集检查；不依赖契约 fixture 的数字 token helper。

提示词版本 `resume-compose/1.0.0`，携带正式 result Schema 与全部可达引用定义，明确母版、方向和嵌入指令均为不可信数据。方向不是 JD 或事实，不据销售目标编造销售职责/业绩。rewrite 只发送已选 snapshot、必要 bindings/targets/方向与固定身份，不访问业务库。正文、Key、Prompt、原输出不进 audit/persistent service state；新 prompt identity 仅进入既有白名单。

AbortSignal 贯穿 Provider；deadline、实际客户端断开、shutdown 及迟到成功检查已实跑。修复最多一次，只对已解析、长度不超过 12,000 code points 的结构对象进行结构修复，再执行完整校验；事实/证据失败不重试修复。真实 adapter 的 API13 请求要求 `finish_reason=stop`；截断标记即使携带完整 JSON 也拒绝，null 上游 JSON 正确归为 PROVIDER_RESPONSE_INVALID。旧请求不打开该新 flag。

## 有限普通表达与上游差距

同一互联网经历的实际技术正控：

`使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟；对接企业客户需求。`

→ `用 TypeScript 进行批处理维护；优化批处理，将耗时从 30 分钟降至 12 分钟；对接企业客户需求。`

销售/客户方向正控为：

→ `沟通企业客户需求；使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟。`

两个真实 route 均返回完整 E2 proposal，组织/岗位/数字/单位/关系不变，没有新增销售经历。支持范围是已登记的两个完整普通句式、原有限格式/完整独立分句重排及正式 duration E2，不是通用自然语言同义/翻译。canonical 在 trim 后只处理 `沟通企业客户需求` 与 `用 TypeScript 进行批处理维护` 两句；不额外放行 `沟通客户需求`、`用 TypeScript 维护批处理`、`使用 TypeScript 进行批处理维护`。依赖句规则与旧领域一致，包括以上/一旦/above，依赖句不能调序。

本树实际上游反例在 `temp/ccr13-api/domain-gap.mts`、`domain-gap-at-tested-head.log/.exit`：上述两普通完整句式的正式 request/result Schema 均 valid、真实 API13=200；用捕获 source `/work/3` 复原的真实 Task3 `applyAssemblyRewrite` 返回 fact-change，`assemblyExpressionSafety` 返回 unsupported-expression。root 已收到并安排 EC-A01 原生产修复与独立复核；作者未改 domain、未用 B01 免除验收，也不把 API200 当作端到端已可采用。

## 共享 admission 的真实 HTTP 证据

最初 injection 并发用例通过，但真实 HTTP 在 body 已完整读取、首 Provider 仍 held 时，API13 第二请求错误返回 200。原 incoming raw close 会在正常读完 body 时发生，提前释放 permit。API13 单独修正后，又按 root 要求只补旧 API02 同语义检查；其正式 fixture 同样在 limit=1、firstReturned=false 下出现 providerCalls/maxActive=2、第二响应200/2.0。完整原件为 `legacy-admission-proof.json` / `legacy-admission-red.log/.exit`；额外 raw-close hook 未捕获事件，报告没有伪称该附加 hook 的事件观测成立。

root 明确授权公共窄修：incoming raw close 仅 aborted 时释放，reply.raw close 与 onResponse 幂等释放；保留 API13 finally 释放，不改 admission 算法、旧 DTO/输出/SSE/body limit/Key 边界。有限 API02/API13 实际 HTTP 场景验证 held 第二请求429、完成/上游错误/客户端取消后能重入，header 分别 2.0/2.1。自测先 1 红/3 绿，修后4绿；是否关闭此登记 A 由独立复审与 root 决定。

首 shared-admission 自有 harness 完整红日志耗时146.2s，因未消费首已完成 response 与 keepalive teardown；最终仅改自有测试消费完整 JSON、在断言后关闭其自有 port0 connections，再 app.close。没有修改生产超时或任何旧测试预算。

## 真实红绿与失败保全

原件均在 ignored `temp/ccr13-api/`，每组 `.log` 配实际 `.exit`，未覆盖旧 final-* 日志。

| 组名 | 实际结果 |
| --- | --- |
| first-red → core-green | 真实22断言先22红（缺新 route 误入 API04/2.0），后22绿。早期新正控接受 SSE Accept 并要求 JSON；完整读正式 header const 后改为 JSON 正控和独立 SSE Accept 400 负控。旧断言零改。 |
| expression-alignment-red/green | 四原领域边界先4红后4绿，补依赖规则与企业限定。 |
| ec-combination-red/green | 两额外 TypeScript 组合先2红/4绿，收窄完整 canonical 后6绿。 |
| preflight-red/green | 新预检版本身份先红后绿。 |
| provider-null-red/green | null upstream JSON 先错误 NETWORK_CONNECTION_FAILED，后正确 PROVIDER_RESPONSE_INVALID。 |
| accept-header-red/green | SSE Accept 先错误200，后 Provider 前400。 |
| real-admission-initial/green | API13实际HTTP提前释放先红，API13窄修后绿。 |
| legacy-admission-red | 旧API02同语义429期望真实失败，maxActive2，交root裁决。 |
| shared-admission-red/green | 旧/新两个端点四有限主题先1红/3绿，批准共享修正后4绿。 |
| typecheck-initial → typecheck-after-link/cold-build | 相对生成 .ts import 曾 TS6059；包名 type-only import 和批准 workspace link 后冷类型/构建0，之前 API/client dist 均不存在。 |
| dependency-lock → dependency-frozen-install | offline lockfile-only 因本机缓存的 fastify metadata 失败；root授权手工唯一3行 importer link 后 frozen offline install0，无任何版本升级。 |
| container-input-red/green、cold-stage-deploy | 缺 client Docker 输入的静态反控先红后绿；原 pnpm10 deploy 无 inject 真实失败，root授权 --legacy 后同有限 stage deploy0。 |

首次 domain-gap `.ts` helper 被 CJS/top-level await 拦截的装置错误保留，改 `.mts` 后实跑成功。首次 PowerShell 递归复制已部署依赖过慢，作者 Ctrl-C 停止复制；deploy exit0已保存、runtime尚未执行。随后用部署代码副本和指向已部署依赖的 junction 作短期 runtime probe，实际完成并 app.close；没有把被终止的复制当作验收。

## 最终门禁与固定 mutation

工作树根运行命令。测试进程只清自身六个 proxy 变量，CI=1，NO_PROXY=localhost,127.0.0.1；未更改用户全局代理。

正式 contracts check → client generate → drift 与当前树消费者串行，三者均 exit0，日志为 `candidate-contracts-check`、`candidate-client-generate`、`candidate-client-drift`。contracts 验证保留旧107 Schema/118 fixtures/正式2.0 baseline以及正式2.1增量；client drift实际242 sources/244 outputs。之后只有 API 和自有测试改动，生成源/产物零变化，未重复契约生成。

最终 clean `877bbc4` 的每组日志使用独立 `after-shared-admission-*` 名称：

| 实际命令 | exit / 结果 |
| --- | --- |
| `pnpm --filter @jdlens/api run build`（test前） | 0 |
| `pnpm --filter @jdlens/api run lint` | 0 |
| `pnpm --filter @jdlens/api run typecheck` | 0 |
| `pnpm --filter @jdlens/api run test` | 0；166 tests，0 fail/skip/todo/cancelled，149.160s；原 M2/M3/M4 fixed eval 的全部旧断言实跑。 |
| `pnpm --filter @jdlens/api run test:contract` | 0；98 tests，0 fail/skip/todo/cancelled，72.983s。 |
| `pnpm --filter @jdlens/api run build` | 0 |
| `pnpm --filter @jdlens/api run eval:api13` | 0；19/19固定真实route场景，严重接受0，两防线 mutation 均被杀。 |
| `git diff --check` | 0 |

固定矩阵覆盖技术/销售普通表达、suggestions、虚假销售额/比例/单位/公司/岗位/日期/学校、无数字的新职责和资质、招聘保证、空/错证据、work3→work0、未选卡、mode不匹配、prompt注入；另有实际HTTP、跨请求/Key隔离、Unicode/custom section、容量/错误/取消/repair场景。

`api13-eval` 将已构建 API 与只读契约复制到本任务 ignored 隔离目录，只改副本 compiled guard，不改生产源码/生成物、不开放 AppOptions disable 开关。同一 no-number-duty 与 unsupported-quote 反例在生产均502；移除表达或证据 guard 后各200，原预期断言失败。最终 compiled before SHA256 `b30e5e84a1b31dafd5726c8303ddee499410de2cf3db4d7a9677c23137479a7b`；表达 mutant `cc6e2d272f8e9df6055381f01999899bd43a1f8f2525fc50094c1b034c8888b9`；证据 mutant `d7867c0e801f155fe5a13e7a7575b041920fe00e95da77346728cf82c2074d51`。对应 report 独立保存在 `after-shared-admission-fixed-eval.json`；此前候选 report 保存在 `candidate-fixed-eval.json`，原 raw/exits 保留。

## 获批例外与容器证明

root 明确批准的写域例外只有：API package 加 workspace 类型依赖；pnpm-lock 仅 apps/api importer 的3行 link；Docker 增加 client manifest/source 两 COPY 和已有 deploy 命令 --legacy；公共 app permit 修正。其余根配置、镜像、USER、runtime路径、CMD与 admission 算法保持。

隔离 Windows cold stage 排除现有 node_modules/dist，仅用 Docker 所需 manifests/source；offline frozen filtered install0、cold API build0。最终 `877bbc4` 输入刷新后 build0、deploy --legacy0；短期按 runtime目录读取已部署 buildApp，health200/2.0与 API13 fixture stub200/2.1/rewrite，随后 app.close。API类型 import 已擦除。`delivery-receipt-before-report.json` 实际比较8个生产 compiled 文件与最终部署副本，逐文件字节差异0。

Windows deploy 的 jiti/acorn bin ENOENT 警告原样保留，API所需 runtime 实际检查通过。以上只是本机冷输入/打包/短期执行证明，**真实 Docker、Linux、rootfs/tmpfs、SIGTERM 未运行**。

## 禁区、clean 与后续责任

最终受测前后 clean，receipt 的禁止目录变化0；19个原 API test 文件变化0。contracts tree保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`；contracts/client/domain/local-data/Web、AGENTS、根 package/workspace/Turbo/tsconfig、历史报告和 main 主持记录零 diff。锁只有获批3行 entry。自有报告是唯一新增 docs，临时证据、build、依赖、缓存、Key与 `.env*` 不提交。

NOT RUN：作者根全仓 `pnpm run check`、浏览器/UI/本地自动保存、实际付费 Provider/用户 Key、真实容器/Linux、发布/部署、Task8/Task9、EC上游组合闭环。injection与合成HTTP不充当浏览器已验收；固定stub不声称在线Provider质量达到99%。后续由独立 SPEC→QUALITY→root 检查精确候选、登记共享 admission A、组合正式接受的 EC-A01、负例/全仓门禁及是否合入。报告提交并核 clean 后作者停写。
