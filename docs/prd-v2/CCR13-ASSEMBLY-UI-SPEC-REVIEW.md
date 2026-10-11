# CCR-13 Task6：事实组装界面独立规格复核

2026-10-11，独立 reviewer `/root/ccr13_assembly_ui_spec_review`。**CHANGES_REQUIRED；A01 OPEN（撤销删除会覆盖已经成功保存的投递新内容）**。本报告是首候选的一次有限复核，不构成集成 PASS、合并或 AS 全矩阵结论。A01 已交 root 登记并返原作者；本树没有修生产。

## 受测身份与范围

- 独占树：`C:/Users/KAIR/.codex/worktrees/ccr13-assembly-ui-spec/JDLENS-V2`；分支 `codex/review-ccr13-assembly-ui-spec`。
- 独立受测 clean HEAD：`df5bde47b120fdc22b59ebe243f29dbe7b333c80`，四项 Web gate 和五次有限探针均记录此 HEAD。作者最终候选 `5a07eb8574b5a29bab022eec8066f3ed22c0308d`；生产及作者新增自测 `dcb7d612f17f9eeaafbb1d45607c0493db6f8c96`；接受起点 `38e9c6ca0c7914baa813641ae85e1dbda2a8125e`。
- 主仓 `CCR13-ASSEMBLY-UI-SPEC-REVIEW-PROMPT.md` 的 ASSIGNED 派工覆盖本树旧 PREPARED 文案；主仓提示及状态只读。本报告按 root 明确授权独立提交；测试后只有此报告产生受控 tracked diff。
- 已完整阅读 AGENTS、主持 handbook、主仓当前状态、P00 PRD、Frontend TRD、M0 冻结报告、批准决策/CCR13、RESUME-ASSEMBLY-PRD、完整 Task6 implementation prompt、Tasks1–5 最终交付/独立复核、作者 DELIVERY、旧 double 有限适配批准。Tasks1–5 作为已关闭依赖，没有重审其领域/数据矩阵，也没有访问旧 JDLENS。
- 全读 Task6 production、新增测试以及相对接受起点的完整允许 diff。作者的 16 个主题、自测 570/20 页和说明均为输入；下述门禁和 S1–S8 为本 reviewer 独立执行。

## 源码规格复核

入口来自简历库“新建自定义简历”和活动母版“用此母版组装”；独立 `assemble/page.tsx` 仅解安全 source/task 参数。`AssemblyClient` 第一屏直接显示名称、母版、整条卡片、原文生成；七个标准类别与自定义 section、summary、隐藏项均可选，locators 以 category/section 定位。方向折叠、可跳过，仅作为标签；本 Task6 没有调用 AI/fetch 路径。

`AssemblyRunner` 使用正式 domain 与公共 BusinessGateway；稳定 task/result ID、串行草稿 CAS、epoch/AbortSignal 使旧 run 失效，输入更新等待进行中的 commit 回滚后持久化；完成消息在正式完成 task 读取后发出。失败保留输入/validated result，草稿恢复和来源变化提供继续捕获快照或重新载入重选。离开/页面生命周期的拦截代码已读，真实浏览器触发及 bfcache 未在本轮执行。

库以真实 collection 区分母版、Variant、Custom；Custom 复制保留来源与 creationMeta，entity/result ID 新建。既有搜索/过滤/返回状态逻辑被沿用，新增 custom 类型。应用选择以正式 `linkApplicationCustomResume` 生成完整历史快照，2.0→2.1 后 CAS，live Variant/Custom 互斥。旧 JD/面试输入未扩展。Custom 删除快照和依赖解除走既有 gateway；**Undo 的整实体旧值覆盖存在 A01**，不能把原有 CAS 表述作为防丢失证明。

## 边界与作者身份实证

独立脚本 `temp/ccr13-assembly-ui-spec/identity.mjs` native 0，受测前及完成有限探针后均执行。读取 root 只读基线清单，再自行核验物理 SHA、git diff 和 TypeScript AST；没有以路径大类 allowlist 代替内容核查。

- `apps/`、`packages/`、`pnpm-lock.yaml` 对作者 final 零 diff；相对接受起点精确 16 路径：三个新增 assembly 测试、唯一获批 library double、ApplicationCreateDialog/ApplicationDetailPanel/ApplicationsClient、CustomResumeReference、resume-reference、ResumesClient、custom-resume、library-view、AssemblyClient、assembly-runner、assembly-source、assemble page。其完整路径清单见 `identity-first.json`/`identity-final-source.json`。
- 基线 1304 个已有 source 路径逐个核验，仅六个已有允许文件改变（library 测试、三个 Application 组件、ResumesClient、library-view），另有十个允许新增文件。contracts/client/domain/local-data/API/lock/config 及 renderer/PDF 均无越界生产改动。
- 162 个旧 test/support 中，**唯一获批例外 + 另外 161 个物理 SHA 不变**；27 个 renderer/PDF 路径 SHA 不变。例外仅 `resumes-library.test.tsx` 中 gateway `list/get` 两个 arrow body 返回表达式，独立 AST 验证两项精确批准表达式；表达式外全部字节除 LF/CRLF 外不变，断言/fixture/其余 mock 不变。
- 例外原 SHA256：`e82c4d5d2fbfd62ec8b1fa27105b9d2078a4c7ec4bb62428267872f708ff63b2`；实际新 SHA256：`9dfd5a7c7d3045fdcff8c99bc7f802ccc63d23afcdc872424198110c8648f0cb`。冻结 contracts tree：`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。

## 独立 Web 门禁

在本树 root 串行运行，Node `v25.6.1` / pnpm `10.5.2`；清除 NODE_ENV、E2E/API/MOCK/Playwright 和代理覆盖，CI=1。均为正常命令，未运行 contracts generate，未启动服务。

| 命令 | native exit | 真实结果 | 秒 |
| --- | --- | --- | --- |
| `pnpm.cmd --filter @jdlens/web run lint` | 0 | ESLint 完成 | 7.404 |
| `pnpm.cmd --filter @jdlens/web run typecheck` | 0 | tsc 完成 | 12.082 |
| `pnpm.cmd --filter @jdlens/web run test` | 0 | 54 files / 570 passed | 42.106 |
| `pnpm.cmd --filter @jdlens/web run build` | 0 | 正常 `next build --webpack`，20/20，assemble dynamic route | 78.374 |

每项开始/结束 HEAD 和 status 收据、完整 log/native exit/UTC 时间在 `web-gates/`（lint/typecheck）与 `web-gates-native-safe/`（test/build）。第一次 test 包装因 PowerShell `ErrorActionPreference=Stop` 把 native stderr 警告升级成 shell 中断，原 log 保留，没有最终测试计数/native 完成收据；这不是断言生产失败。仅修 ignored wrapper 的 native stderr 处理后运行 test/build，未修改项目测试或配置、未覆盖首失败日志。

## 一次有限独立行为实证

运行命令：`pnpm.cmd --filter @jdlens/web exec vitest run --config ../../temp/ccr13-assembly-ui-spec/probe.config.mts`。独立 fixture 从 frozen mother 构造；实际 AssemblyClient/Runner/ResumesClient/ApplicationsClient、正式公共 gateway 与 Dexie/fake-indexeddb；只有 Next route hooks 和 ResumeThumbnail 替身。S3 使用真实 commit hooks 在实际写入后暂停/抛错，S8 使用同名 DB 的第二公共 gateway，未替身 graph delete/update。因此真实 gateway 事务证据与 jsdom/thumbnail/路由替身证据可以区分；不宣称原生浏览器或 PDF 验证。

最终第五次执行：8 个固定主题，**7 passed / S8 实际生产失败，native 1**，13.109 秒（Vitest 10.70 秒）。没有 skip、xfail、expected-failure 策略，rerun 不累加为新 case 数。

| 主题 | 精确覆盖及输出 | 结果 |
| --- | --- | --- |
| S1 | 首屏入口字段；7 标准类别+2 custom sections 共 16 条，跨类别/section 同 itemId；隐藏项目/summary/custom 默认及显式选择；全选、原文展开；无方向生成整个 content 与来源深相等，来源零改动，fetch=0 | 通过 |
| S2 | 只填方向不请求/不落结果；选择事实不改写；并行及再次生成同 task/result 仅一资产；新同名 task 不同 result，共两资产；fetch=0 | 通过 |
| S3 | 真实保存事务 post-write 屏障内零 Saved/编辑链接；QuotaExceededError 后零 Custom/搜索残留，输入及 stage=saving/validated result 保留；重试原 IDs 成功一次 | 通过 |
| S4 | 真实 saving 中改名称/selection，中止旧事务；最新 skill 输入落草稿，draft-saved，晚到资产数=0 | 通过 |
| S5 | configure 输入失败 dirty/error 可重试；未填来源草稿恢复相同 IDs；来源更新先提示选择且零资产，捕获快照不变，reload 新 summary 并清空 selection | 通过 |
| S6 | 真实三 collection 列表/入口、类型过滤/搜索，Custom clone/rename/archive/restore；复制新 result/entity ID、完整 provenance/content；母版与 Variant 不变 | 通过 |
| S7 | 实际 ApplicationsClient 将既有 2.0 投递通过正式快照/CAS 升 2.1；完整 snapshot 独立；改资产不改投递历史，切 Variant 清除 Custom；删除历史标记/原文展开 | 通过 |
| S8 | 实际 Custom 快照解除依赖并删除→第二 gateway CAS 保存投递新公司/备注→UI Undo；新内容被旧实体覆盖且没有 alert | **失败，A01** |

首失败保留：`probe-first` 为 React runtime 解析 apparatus 错误（0 assertions）；`probe-second` 为 Vitest mock 路径 apparatus 错误（0）；`probe-third` 为 jsdom URL/fixture apparatus 错误（8 cases 均未到行为断言）。第四次 4 passed/4 failed 中 S8 是首个实际生产失败；S1 误把方向 details 也选作内容 group、S2 错将正式未选 summary 的 `""` 预期为 undefined、S3 测试 await continuation 继承 expired Dexie transaction context，三项均有原 log/source/config 保留。第五次仅精确 group 定位、使用正式 summary 空值、以 Dexie.ignoreTransaction 隔离测试 continuation；实际事务/抛错/回滚/输入/重试断言全部保留，没有调宽断言、改 timeout 或修生产。

完整输入/中间态/输出按 run 分别保存：`probe-fourth.source.tsx`、`probe-fourth.config.mts`、`probe-fourth-results.json`、`probe-fourth.log/.exit/.json` 与第五次对应文件；第四次结果在下一次执行前已独立保留。第一至第三次的 source/config/log/native 收据也保留。`evidence-summary.json` 提供紧凑 A01 输入/输出，`evidence-manifest.json` 提供 SHA256 清单，全部 ignored，不作为 production 提交。

## A01：Undo 静默丢失已成功保存的投递新内容

严重度 A，数据丢失。位置 `apps/web/app/app/resumes/_components/ResumesClient.tsx:370–382`，尤其 `gateway.update(..., { ...entry.entity, meta: current.meta }, current.meta.revision)`。它重新读取当前 revision，却用删除前的**完整旧业务体**更新；CAS 对读取之后的竞态有效，对读取前已经成功的编辑不保护。

首个可执行 S8（第四次 source 的末尾用例）：App `7056b2cf-896e-4685-b953-22d12399c645`；Custom `5a40a3af-49e9-4ba5-8d7e-16cce3cfe014`。精确流程：创建原投递并关联 Custom；在 ResumesClient 点“删除”及“保留资产快照后解除关联并删除”；第二 gateway 调 `update('applications', {...detached, company: 'SPEC独立新公司必须保持', notes: 'SPEC独立新备注必须保持'}, detached.meta.revision)`；确认 status=ok 后点 toast“撤销”。

| 时点 | revision | company | notes | Custom 引用/快照 |
| --- | --- | --- | --- | --- |
| 初始 | 1 | SPEC原公司 | SPEC删除前备注 | live Custom |
| snapshot-delete 完成 | 2 | SPEC原公司 | SPEC删除前备注 | null / deleted=true |
| 第二 gateway 实际 CAS 成功 | 3 | SPEC独立新公司必须保持 | SPEC独立新备注必须保持 | null / deleted=true |
| UI Undo 完成 | 4 | **SPEC原公司** | **SPEC删除前备注** | live Custom / deleted=false |

`alerts=[]`，`notesPreserved=false`，`companyPreserved=false`；原始完整实体与真实 status/revision 在第四次 results 的 S8，assertion 普通失败 `expected 'SPEC删除前备注' to be 'SPEC独立新备注必须保持'`。第五次新 UUID 独立执行同流程得到同样 rev2→3→4 覆盖。公共 gateway/fake-indexeddb 实证确认业务丢失；原生浏览器跨标签执行由 root 负责。

要求作者避免以旧实体覆盖最新业务体。root 已给返工边界：安全定向重关联并保留最新业务字段/新关联，或可见的 partial-Undo conflict 并保持当前记录，均可进入指定复核；**公司/备注原断言须保留，并核验最新完整业务体**。本报告保留首候选失败事实，未提前认可返工。

## 未运行与交接

NOT RUN：root `pnpm run check`、contracts generate/全前置矩阵、真实三视口/键盘/辅助技术/导航生命周期/bfcache、真实浏览器跨标签、PDF/ZIP、API 服务/端到端。Web 没有独立 `test:contract` script；本轮完成明确派工的 Web 四 gate，不代替 root 集成门禁。未新增 B；作者已报告的外围 B 未作为本轮新增阻塞。

只提交本报告，保持 source 与作者首候选同一，提交后 clean STOP。下一轮仅在 root 明确组合精确返工候选后针对 A01 与直接回归复核；本 reviewer 不更新主仓 operational record、不合并、不推送、不启动 Task7。

## R1：A01 独立定向复核（2026-10-11）

**本次登记项及直接回归证据符合；root 最终集成裁决待执行。** 上文首审 CHANGES_REQUIRED/A01 OPEN 是原候选历史，不覆盖首红、不将本附录记作整体 Task6 PASS。遵循主仓 ASSIGNED `CCR13-ASSEMBLY-UI-SPEC-RECHECK-R1-PROMPT.md`、`CCR13-ASSEMBLY-UI-REWORK-PROMPT-R1.md`，完整读作者 R1 DELIVERY、精确三路径 diff、AGENTS/handbook/主仓当前状态及原 SPEC 报告后，仅执行登记项和直接回归。

受测 clean 组合 HEAD `249f524f1255e3d6905095b2a8c30c6cad45dfd3`，仍在本报告的同一独占树/分支；root 显式组合作者 R1 `5afc2da80eefb63877d2c28043c9a6b05d37b6af`，生产修复 `96d3e7bbcbc0ba0c685d59f0df660c7f2437e934`、作者新两主题 `a0d949bf0942e9784a976b5dbd694adf3709190a`。本 reviewer 未修改生产或任何项目测试；原八个独立主题没有重启。

`ResumesClient.tsx:377–406` 改用删除产生的固定 expected revision（原 undo payload revision + 1），读取后发生的 CAS 竞争仍使用该固定值。新 revision、重新建立或已删除的关联被安全拒绝；资产已恢复时持久 alert 明确说明部分完成、关联冲突及手动重新关联。没有以读取到的新 meta 授权旧 body 回写。仅在该删除产生的 revision 未被后续修改时恢复旧业务体。

独立命令 `pnpm.cmd --filter @jdlens/web exec vitest run --config ../../temp/ccr13-assembly-ui-spec/r1/probe.config.mts`，一次 native 0 / **6 passed**，实际 10.468 秒，UTC `2026-10-11T15:46:06.0090311Z` 至 `2026-10-11T15:46:16.4839087Z`。真实 ResumesClient/ToastProvider、两个同名数据库的公共 gateway、Dexie/fake-indexeddb；仅 thumbnail 替身。没有浏览器、PDF、Next route mock 或生产修复。完整首执行源码/config/raw/native/时间/HEAD/status 与所有阶段实体在 `r1/first.source.tsx`、`first.config.mts`、`first.log/.exit/.json`、`results-first.json`。

| 固定定向输入 | 真实结果与保留的断言 |
| --- | --- |
| R1-1 原 S8：快照删除后 peer 成功保存原精确新公司/备注，再 Undo | rev1→2→peer ok rev3，Undo 后仍 rev3；原两字符串断言及**完整 after 深等 peerSaved（含 meta 和 live 引用）**通过。Custom 实际恢复，alert 持续显示“资产已恢复”“撤销关联冲突”“手动重新关联” |
| R1-2 同语义直接分支：peer 改公司/备注/岗位/地点/优先级/标签/customFields/联系人，并关联另一 Custom | 原 Custom 恢复；最新整个投递实体仍与 peerSaved 深等，新 Custom ID `6847b165-e70d-4dcf-9257-bec20047ac10` 保持，Variant=null，仍 rev3，明确 partial-Undo conflict |
| R1-3 无后续编辑的普通 Custom Undo | 投递 rev1→detach rev2→Undo rev3，原完整业务体、历史快照和 live 引用恢复；Custom 原完整业务体恢复，无 alert。只在恢复比较中替换实体 top-level meta 为原 meta，revision 单独断言 |
| R1-4 直接旧 Variant snapshot-delete Undo | 原投递完整业务体/Variant live 关联、Variant 内容恢复，rev2→3；母版完整实体未改变，无 alert |
| R1-5 直接旧母版 cascade-delete Undo | 母版、Variant、Custom、投递四实体有限图实际全删后全恢复，各原完整业务体/ID/关联保持，无 alert；不扩旧 CRUD 矩阵 |
| R1-6 Undo 已读 rev2、调用 update 前 peer 实际 CAS 新全字段到 rev3 | wrapper 只插入真实 peer CAS，再调用真实原 gateway.update；提交 expectedRevision 固定为 2，实际冲突；完整 rev3 winner 深等、原新公司/备注保持，资产恢复与手动关联 alert 可见 |

R1-1/2/6 没有替换 meta 或删字段来比较赢家，也没有只检查 revision；原公司/备注保护断言保留。安全拒绝的等待以持久 alert 和资产恢复结束，不把未重新关联误报为超时。三个普通恢复用例仍断言原完整业务体及正确新 revision。作者 R1 两主题与本 reviewer 六个有限直接输入分开，不累加重复执行为新案例。

独立 Web 四门禁最终全部 native 0，正常 `next build --webpack`，同一受测 clean HEAD。完整收据 UTC `2026-10-11T15:48:26.3560422Z` 至 `2026-10-11T15:50:02.8828532Z`（精确各步以 JSON 为准）。

| 命令（本树根） | native exit | 结果 | 秒 |
| --- | --- | --- | --- |
| `pnpm.cmd --filter @jdlens/web run lint` | 0 | ESLint | 5.050 |
| `pnpm.cmd --filter @jdlens/web run typecheck` | 0 | tsc | 4.141 |
| `pnpm.cmd --filter @jdlens/web run test` | 0 | 55 files / 572 passed | 36.027 |
| `pnpm.cmd --filter @jdlens/web run build` | 0 | 20/20，assemble dynamic | 50.155 |

`r1/web-gates-exact/` 每步含独立开始/结束 HEAD/status、UTC、原 log/native.exit，均为 249f524f clean。首轮 `r1/web-gates/` 四 native 0（5.115/10.820/39.559/54.714 秒）完整保留；因旧 wrapper 仅整体开始及逐步结束身份，补全收据时再次串行执行同四命令，没有改源、改配置或重跑行为探针；不冒称首轮已有每步独立 before 收据。

边界脚本 `r1/identity.mjs` / `boundary.mjs` native 0：R1 对原作者首候选精确三个路径（Undo production、新两主题 test、DELIVERY 追加），本树 source 与 root 配置对作者 R1 零 diff；原三个自有测试/16 主题无 diff。1304 基线 source 逐路径核查仅允许六处已有文件变更及十一新增路径；获批两个旧 double 表达式例外未扩大，另外 161 旧 support、27 renderer/PDF、冻结 tree a289 保持；原 SPEC 报告逐字保持为本附录之前的前缀。

**单一证据元数据例外：** 原首审 manifest 在同步输出时把 `evidence-summary.log` 的已打开空文件记成 SHA `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`；随后真实 log 写入的 SHA 为 `75b7db888b7cf689125c8c3ae7a986c75066c9317d6616bd121519161f338546`。首 manifest/log 原件均不改。独立核该 log 的完整 JSON 与原 `evidence-summary.json` 深等；其他 **68** 个原 manifest artifact SHA 全部保持，原 S8 source/results/log/native 首红保持。`r1/boundary-first.source.mjs`、`boundary-first.log/.exit` 保留该核验首次 native 1；只精确单列这条自输出 manifest 装置例外后的 `boundary-second` native 0，未改生产/探针断言、未重跑门禁或再捕获首证据。当前 R1 证据 SHA 单列于 `r1/evidence-manifest.json`。

NOT RUN 不变：root check、contracts generate/前置全矩阵、真实浏览器/跨标签/三视口/键盘/生命周期、PDF/ZIP、服务/API/Task7。只追加本报告，提交后核 production 对作者及对受测 HEAD 零 diff、仅报告提交、clean 精确身份后 STOP；A01 和 Task6 的最终关闭由 root 裁决。
