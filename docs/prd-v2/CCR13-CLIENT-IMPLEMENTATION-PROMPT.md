# CCR-13 / Task2：生成客户端与Mock增量接线（准备稿）

日期：2026-10-10。状态：**Task1已通过主线验收；Task2正式分配新作者**。唯一工作树 `C:/Users/KAIR/.codex/worktrees/resume-assembly-client/JDLENS-V2`，唯一分支 `codex/resume-assembly-client`，起点 `bf5d36ad7b15b03208f47ea858cd0d411692b2b2`。root已明确授权作者在此树stage/本地Conventional提交、串行生成与受影响包门禁；不操作其他树/分支，不merge/push/发布/部署。原旧作者均停写，本任务另派fresh author。

## 边界与上下文

本任务只消费批准的新契约，不设计第二套DTO或改契约。新增JSON API-13是可选方向建议/表达，原API01–12与health仍使用2.0响应身份。新版客户端须保留旧公开行为，显式增加2.1能力，不能按“2.x都兼容”接受未知版本。

允许写：packages/contract-client的生成链/产物/类型出口/validator/client及必要错误适配和新tests；packages/mock-server的版本化契约/fixture/JSON API13接线和新tests；自有CCR13-CLIENT-DELIVERY.md。禁止写contracts、domain/local-data/apps、旧测试原断言、锁、根配置、main/主持记录/历史交付。其他作者在各自树工作，不得回滚/覆盖他们变更。

## 完整任务与门槛

1. 必读AGENTS、PRD/对应TRD/冻结报告、批准CCR-13、Task1精确交付与root审查；从最终已验证main独立树开始。以实际版本manifest定位legacy/current源与operation版本，禁止自行猜新目录。
2. 现有入口packages/contract-client/scripts/generate.mjs实际读旧schemas/v2、hardcoded banner/META2.0；扩成受控多版本生成。保留src/generated旧产物字节身份和旧./generated类型出口，另生成2.1类型/barrel/runtime bundle/META，并增加明确package子路径如./generated/current（最终名称在交付固定）。不能手写CustomResume/AssemblyTask/请求/结果/变更后的Application/Backup DTO。
3. 现公开validator的SCHEMA_TITLES固定107、原getValidator/getFrozenSchema/validateSchema/assertValid保持legacy2.0语义；新增显式current2.1入口或version选项。两版Ajv独立，未知版本/标题失败，getFrozenSchema仍返回深拷贝，严格未知字段/枚举/条件不删除。local-data后续能够按备份包版本选严格validator，新Custom/Application增量可校验。
4. 原CONTRACT_VERSION=2.0及旧HTTP API方法/SSE/schema结果保持。新增composeResume JSON调用，接受AbortSignal，mode严格判别且结果mode须与本次请求一致，验证2.1请求/结果并要求API13响应header=2.1；原操作仍要求2.0。支持caller传入预先固定的requestId（使用既有transport选项或有限增补），供后续AssemblyTask绑定HTTP身份，不在发送后另造第二请求身份。旧server上的新增能力明确失败/提示升级，不静默调用API08或伪造JD。错误由既有正式信封/错误目录验证，不另建错误语义。
5. Header Key/正文不写日志/持久化，取消后不返回伪成功。API13完整JSON不进入旧SSE或AiTaskState.capability；WebTask用独立AssemblyTask而非旧AiTaskState变体。
6. Mock增加API13按两mode消费同一正式fixtures/请求validator，响应header按operation正式版本；旧12API/health/SSE/fault原测试原断言仍通过。不要把新mockfixture成功当真实后端已实现。
7. 先写有限真实红→绿测试：旧107 registry/原旧操作仍正常、新生成类型与严格validator、同$id两版互不污染、模式/结果错配/越界schema、2.0旧header拒绝用于API13、未知header拒绝、Abort、新Key零日志；请求/结果目标与事实的动态匹配由后续domain/API任务实现，不能假称Schema解决全部动态引用。
8. 扩check:drift/check:determinism覆盖legacy+current的文件集合/内容/META版本；改新源/删生成产物必须使drift真实失败，恢复后通过。Conventional Commit生成产物后，真正跑两次generate字节一致及git零diff，不能将未提交生成的预期dirty当determinism通过。
9. 串行运行client lint/typecheck/test/build、check:drift/check:determinism，以及mock lint/typecheck/test/contract/build，命令以各package真实scripts为准。主pnpm从根运行；必要时冻结offline安装，不改锁/无关依赖，不跑其他树/长期服务/浏览器。生成脚本与消费者门禁串行。
10. 源码/生成与自有报告分开Conventional Commit；报告精确HEAD、出口/validator/operation版本策略、所有实际命令/失败/最终结果、legacy文件身份、允许/禁区检查。停clean候选，root独立规格→质量→高风险负例/根门禁后裁决；不自裁PASS、merge/push/发布/部署或启动Task3。

本任务完成后才能从生成类型开发领域/本地数据/组装UI。首版不扩展自定义版作为面试或旧JD改写输入。
