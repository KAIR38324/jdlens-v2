# CCR-13 Task6：事实组装与资产管理界面交付候选

日期：2026-10-11。作者 `/root/resume_assembly_ui_author`。状态：**CANDIDATE，等待 SPEC / QUALITY / root 独立复审**。本文不构成集成 PASS、合并或发布结论。

## 身份与授权

- 独占工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-ui/JDLENS-V2`。
- 独占分支：`codex/resume-assembly-ui`。
- 接受起点：`38e9c6ca0c7914baa813641ae85e1dbda2a8125e`。
- 旧测试 double 有限适配：`e34c3ac67a3f6bd90096f09e6e716d5ccbcc57bd`，仅获批的两个返回表达式。
- 实现及自有测试：`dcb7d612f17f9eeaafbb1d45607c0493db6f8c96`。最终 Web 四 gate 全部受测于此提交，开始/结束 HEAD 相同，工作树均为空。
- 本报告单独提交；最终候选为此实现提交加报告提交，具体最终 HEAD 由交接的 `git rev-parse HEAD` / `candidate.json` 给出。报告提交不改变受测生产或测试。

已完整阅读本树 AGENTS、INTEGRATION-STATE、AI-PROJECT-HOST-HANDBOOK、PRD-V2.0-P00、Frontend TRD、M0 冻结报告、获批决策/CCR13/RESUME-ASSEMBLY-PRD 和 Task1–5 交付/独立结论。实施授权取主仓 ASSIGNED 版本的 `CCR13-ASSEMBLY-UI-IMPLEMENTATION-PROMPT.md`，没有把主仓主持记录合入作者树。路由修改前完整读安装 Next16 的 page、layouts-and-pages、server-and-client-components 指南。没有使用旧 JDLENS，也没有重做前置 Task1–5 深审。

## 已实现用户流程

1. 简历库提供“新建自定义简历”；活动母版卡提供“用此母版组装”。独立 `/app/resumes/assemble` 接受安全 UUID `source` / `task` 参数，正文不进入 URL；首次创建后用稳定 task ID 替换当前地址。无活动母版时提供新建、导入和恢复归档提示。简历库列出未完成、未过期的组装草稿，可回到同一任务。
2. 第一屏直接编辑名称、选母版、选择整条内容并“按原文生成并保存”。工作、项目、教育、技能、证书、奖项、语言、自定义 section 均按来源条目顺序展示；机构/岗位、日期、首条要点、要点数可见，完整要点/关键词/details 可展开。各组全选/清空/计数，summary 单独选择，基本姓名与联系方式由正式组装规则原文复制。默认勾选可见内容，母版隐藏项可主动选择，成品不再沿用隐藏标记。
3. 名称 trim 后 1–200 字、同名允许；只需要至少一个非基本条目。空名称、无来源、空勾选可以保存正式草稿。超长名称保持页面输入并保护离开，不向业务持久化无效字段。切换母版的重置行为有明确说明。
4. 可折叠方向提供常见职能建议及自定义输入，具体岗位、行业可填写。只有完整 `functionCategory` + `role`（行业可选）进入正式 generated 方向；部分输入仅 UI 内存且有明确说明/离开保护。事实生成不会发 HTTP/AI 请求或改写内容，没有伪造 AI 可用按钮。
5. runner 使用正式 Task4 gateway：建立稳定 task/result/snapshot 身份，串行 CAS 写草稿，正式 domain 验证事实结果后原子 commit。保存事务尚未完成时持续显示“尚未完成”，不跳转或宣称资产已保存；失败区保持名称/选择及已验证结果，提供草稿或生成重试。同 run 双击/重试复用结果 ID；新任务同名创建新资产。
6. 输入变更、取消当前生成、离开均使当前 run 失效并通过 AbortSignal 中止尚在进行的提交；草稿更新等待被中止事务结束回滚后再做 CAS，避免新输入丢失。取消保留同一可继续的正式草稿，不制造完成资产。旧 run 不更新新页面状态。刷新、React Strict Mode 和恢复任务保持身份；离开采用既有编辑器的 beforeunload/捕获链接确认方式，并覆盖支持 Navigation API 的浏览器遍历；pagehide 中止保存，pageshow 的 bfcache 恢复重新打开 runner。
7. 来源 revision 变化时明确“继续原快照”或“重新载入并重选”；后一项清空勾选。归档/删除明确报错，草稿快照保留。确认绑定实际最新 revision，commit 仍由正式 gateway 在事务内重检。保存后资产不随母版更新或重载改写。
8. 简历库按实际 `resumes` / `resumeVariants` / `customResumes` collection 分派三类资产，不按 parent FK 推断类型。名称、来源、JD/可选方向、内容概况和更新时间可见。三类搜索/筛选、重命名、复制、预览/编辑/PDF 入口、归档/恢复、删除影响确认和撤销均使用既有 gateway / Task5 页面。Custom 复制取得新 entity/result ID，保留来源 locator、快照、creationMeta 与内容，不伪装为母版。原 query/filter/scroll 返回快照保持，仅本地 filter 类型增加 custom；变更后重新检索。删除 undo 为每个操作保留独立 payload，失败持续显示，避免旧 toast 使用后一删除的 payload。
9. 新建投递的 Custom 与 Variant live 选择互斥；详情可切换/清除简历。Custom 选择会重新读活动资产，经正式 `linkApplicationCustomResume` 创建完整独立 snapshot；既有 2.0 投递升级 2.1 后通过 CAS 保存。详情展示投递时的名称、方向和所有内容，删除后仍可展开历史全文。旧 `linkedAssetSnapshots` 枚举、T19 逻辑保持原样；没有扩 Custom 为旧 JD 匹配或面试输入。
10. 复用纸/墨/朱砂 tokens、输入样式和既有 Dialog；checkbox、details、fieldset/label、disabled、role status/alert 保持键盘/辅助技术语义。窄屏使用换行和文本断词。本文的这些实现说明待 root 真实浏览器视觉与行为检查，作者没有声称三视口浏览器通过。

## 首失败与有限红绿证据

证据目录统一为本树忽略的 `temp/ccr13-assembly-ui-author/`，原日志和 native exit 没有覆盖成绿色。初次 red 的两份测试源码、HEAD 在 `first-red/`。

| 证据 | 真实结果及含义 |
| --- | --- |
| `first-red/runner.log/.exit` | native 1，新 runner 模块尚不存在导致 suite 收集失败，新增断言执行 0；命令参数使已有测试也被运行，原 554 通过。这不是七项行为断言的 red。 |
| `first-red/component.log/.exit` | native 1，AssemblyClient 尚不存在导致收集失败，新增断言执行 0。pnpm wrapper 的末尾错误也原样保留。 |
| `runner-green-1.log/.exit` | native 1，7 项中 6 通过；真实 beforeCommit 暂停后切输入，中止了资产事务，但草稿仍是旧名称。随后修复为立即 abort 后等待事务回滚，再写新草稿。 |
| `runner-green-2.log/.exit` | native 0，同七主题 7/7，非额外案例。 |
| `component-green-1/2.log/.exit` | native 1：自有项目 fixture 没有项目，以及外层 fieldset 与组查询冲突。补齐自有项目 fixture、清楚表达组语义后通过；不冒充全部为业务行为 red。 |
| `own-green-1.log/.exit` | native 1，runner/component 10 通过，资产四主题因自有 Variant fixture 缺正式必填字段而在 setup 失败；未放宽校验。 |
| `assets-green-2.log/.exit` | native 1，两主题通过，另两主题为自有 required-label 精确查询装置问题。 |
| `assets-green-3.log/.exit` | native 0，同四主题 4/4；仅修自有 fixture/查询。 |
| `own-green-4.log/.exit` | native 0，三个自有文件 16/16。后续最终全 Web 570 也包括这同一 16 个主题。 |

自有最终 16 主题：runner 7（空/失败草稿及恢复；原文/方向/零 fetch/同名与幂等；commit 失败重试；暂停保存时 input/cancel/dispose 三种实际事务 abort；来源更新/旧快照/重载/归档），组件 4（隐藏条目/方向/原文；失败离开保护/恢复；部分方向/空选择/仅技能；Strict Mode 唯一草稿与无母版入口），资产/投递 5（三类隔离/搜索/复制；Custom rename/archive/restore/delete snapshot/undo；选择互斥与正式快照；历史全文及缺失/归档拒绝；实际 ApplicationsClient 的既有 2.0→2.1 CAS 与切回 Variant）。反复补跑不会增加主题数。

真实 gateway 在 fake-indexeddb 上运行；commit hooks 在真实保存事务暂停。故障仅明确注入 configure/commit 方法。资产测试只 mock thumbnail；投递客户端路由 mock 明确模拟 searchParams/replace。它们不是实际浏览器、真实 PDF 或 ZIP 验收。作者没有启动任何服务、占用 root 的浏览器端口或运行 browser；Task5 编辑/预览/PDF 适配器作为已接受上游保持原样。

## 唯一旧测试装置例外

主仓 [CCR13-ASSEMBLY-UI-TEST-DOUBLE-ADAPTATION-APPROVAL.md](CCR13-ASSEMBLY-UI-TEST-DOUBLE-ADAPTATION-APPROVAL.md) 及 root 明确授权只修改 `apps/web/app/__tests__/resumes-library.test.tsx` 的 list/get 两个返回表达式。原 double 将所有非 resumes 映射到 Variant，真实三类库读取 customResumes 时被正式 Custom 校验正确拒绝。

- 首有限 red：`legacy-library-first/`，native 1，原 10 项 8 通过/2 失败。原测试 SHA256 `e82c4d5d2fbfd62ec8b1fa27105b9d2078a4c7ec4bb62428267872f708ff63b2`。
- 仅获批三分派后 green：`legacy-library-green/`，native 0，原 10/10；原所有案例、断言、fixture、CAS/删除/undo 内容保持。专门提交 `e34c3ac` 仅 2 插入/2 删除。
- 同源受测生产 red/green SHA 全同：ResumesClient `93493936a76f8e82de1ace9782f15f768292f6df1e5932afafa88ca0f28ddc2e`；custom-resume `b508cc3c34770d5a24e8993e15894045e41131828a27a1d04fb29f59099818f9`；匹配原件留在 first 目录。不修改生产制造绿。此后生产收尾另进入正式实现提交。
- 不声称所有旧测试 SHA 全同：此唯一旧文件例外有独立批准，其余旧测试未改，无 skip、削弱断言、调整超时/配置。

## 最终 Web 四 gate

从仓库根目录串行运行 `pnpm.cmd --filter @jdlens/web run <command>`，受测同一 clean HEAD `dcb7d612f17f9eeaafbb1d45607c0493db6f8c96`。

| 命令 | native exit | 实际进程耗时 | 结果 |
| --- | --- | --- | --- |
| lint | 0 | 5.422s | ESLint |
| typecheck | 0 | 5.905s | TypeScript noEmit |
| test | 0 | 40.853s | 54 文件，570 通过（原 554 + 自有 16），没有 skip |
| build | 0 | 73.667s | 正常 `next build --webpack`，20/20 静态生成，包含动态 assemble 路由 |

`final-web-gates/` 含每一步完整 `.log`、原生 `.exit`、时间/耗时/HEAD/status 的 `.json`；`head.txt` / `head-after.txt` 相同，前后 status 文件为空。20/20 是 Next 输出的静态生成数量，不冒充全部路由数量。未运行 E2E 特殊 build、全仓 check 或 browser；这些由 root 独立集成调度。没有发现本次 Web 门禁外的仓库 blocker。

## 完整允许域与禁区证明

`allowlist-diff.txt`、`identity-before-report.json` 保全从接受起点到实现提交的完整 name-status，unexpected 0、forbidden diff native 0、diff --check 0。具体允许变更：

- 新 assemble 的 page、AssemblyClient、assembly-runner、assembly-source。
- 库 ResumesClient、library-view、正式 Custom 校验 helper。
- 投递的 ApplicationsClient、ApplicationCreateDialog、ApplicationDetailPanel、CustomResumeReference、resume-reference。
- 三份自有 assembly 测试；唯一获批旧 library double；本文单独报告。

没有修改 contracts、contract-client、domain、local-data、API、锁文件、根/应用配置、renderer/shared presentation、模板、纯分页、PDF 引擎、既有 edit/preview/new/import 路由、主持状态、历史报告。实现变更共 15 文件；含旧 double 从起点共 16，加入本文后共 17 个允许文件。最终候选的 name-status/完整 allowlist、禁区、清洁身份再次写入 `candidate.json`，新增报告不影响受测代码。

## 交接与停止

无上游缺口，无待作者执行的许可流程；最终提交后停止写生产。剩余是独立 SPEC→QUALITY→root 的真实浏览器、负例/变异及集成门禁裁决。作者没有合并、push、部署、发布或启动 Task7/8，也没有记录 PASS / REVIEWED。

## R1：Task6-A01 撤销删除的并发编辑保护

2026-10-11，依据主仓 [CCR13-ASSEMBLY-UI-REWORK-PROMPT-R1.md](CCR13-ASSEMBLY-UI-REWORK-PROMPT-R1.md) 的 ASSIGNED 授权执行。root / 独立 SPEC 在原 clean 候选发现真实数据丢失，本附录交付最小修复候选；作者不关闭 A01、不记录 PASS。R1 起点为 `5a07eb8574b5a29bab022eec8066f3ed22c0308d`，仍使用上述独占树与分支，未合入主仓主持记录。

- 生产原子提交：`96d3e7bbcbc0ba0c685d59f0df660c7f2437e934`，仅 ResumesClient 的 Undo 路径及局部可见错误。
- 自有新增测试单独提交：`a0d949bf0942e9784a976b5dbd694adf3709190a`。本次最终 Web 四 gate 全部受测此 clean HEAD；报告另行提交，交接精确候选由 `rework-r1/candidate.json` 给出。
- 证据目录为本树 `temp/ccr13-assembly-ui-author/rework-r1/`。保留原 Task6 全部证据与报告正文，没有覆盖首次失败。

### 同源首次失败与有限回归

新增 `assembly-assets-undo-rework.test.tsx` 只登记两主题：并发成功保存后的整个投递及新 live 简历关联保持；没有后续编辑时普通 Undo 仍恢复资产与关联。测试运行真实 ResumesClient 和共享同一 fake-indexeddb 数据库的两个公开 BusinessGateway；只 mock 缩略图，不声称真实浏览器或 PDF 验收。

`first-red/` 在 HEAD `5a07eb8574b5a29bab022eec8066f3ed22c0308d` 上真实 native 1，1 失败 / 1 通过。首原生产 SHA256 为 `83172988e1eb7ab9a27d03e4846088c9e61a5429808dcef036dba27d01ed66bc`，其 git blob 与起点完全相同（`8ed5da44b03e53785d5a8ea60c5089e81280d8f7`）；新增测试首 SHA256 为 `71c7edaa28ae618846b5a5bfc764e948edbbac36fbe99e368587ac3cb8d2036d`，首 red、定向 green、最终受测源码全同。首源码原件、完整 raw log、native `.exit` 与 HEAD/耗时 `.json` 均已保全。

真实阶段 JSON 展示：投递原 rev1 → 快照解除关联后的 rev2 → peer CAS 保存新公司、备注、岗位、优先级、标签、自定义字段和另一 Custom live 关联的 rev3 → 旧 Undo 以 rev4 静默恢复旧内容/旧关联。首次失败位于完整投递 `toEqual(peerSaved)`，普通 Undo 在首 red 已通过；这不是 fixture 或收集失败。

修复只接受删除操作应产生的固定 revision（撤销 payload 原 revision + 1）来恢复被解除的关联。后续修改、重新建立或删除的关联明确报冲突，保留当前记录；CAS 也始终使用该固定期望，读来的新 meta 不再授权回写旧 body。已先恢复简历资产时，持久可见 alert 如实显示部分完成，并要求在投递详情确认当前简历、必要时手动重新关联。没有后续编辑的普通 Undo 仍恢复原业务内容与关联。

`targeted-green/` 真实 native 0，3 文件 / 17 通过：同一 R1 两主题、原自有资产五主题、原 library 十例。并发阶段 Undo 后投递仍 rev3，完整 `after` 与 `peerSaved` 深度全等，新业务字段和新 live 关联保持；普通 Undo 恢复资产、原关联和原业务内容。绿色生产 SHA256 为 `9305cf99d6b80ae0b71a735f45b9ed8f04dfbf3b328c2d97066c13f8a8eefa02`。原 16 个自有主题不变，反复补跑不增加主题数，R1 仅增加上述两个有限主题。

### R1 固定 clean HEAD 的 Web 四 gate

从仓库根目录串行运行 `pnpm.cmd --filter @jdlens/web run <command>`，完整受测区间 UTC `2026-10-11T15:30:35.3606336Z` 至 `2026-10-11T15:32:21.4963150Z`。

| 命令 | native exit | 实际进程耗时 | 实际结果 |
| --- | --- | --- | --- |
| lint | 0 | 5.367s | ESLint |
| typecheck | 0 | 11.449s | TypeScript noEmit |
| test | 0 | 35.940s | 55 文件，572 通过（原 570 + R1 两主题），无 skip |
| build | 0 | 52.188s | 正常 `next build --webpack`，20/20 静态生成，保留 assemble 动态路由 |

`final-web-gates/` 保存每步完整 raw `.log`、真实 native `.exit`、UTC 起止时间/进程耗时/前后 HEAD/status `.json`。每步前后均为 `a0d949bf0942e9784a976b5dbd694adf3709190a`，status 原采集均为空。空数组管道最初未产生 status 文本文件，后续 artifact 检查因此 exit 1；两个零字节文本快照随后从首/末 gate 原始 `.json` 提取，见 `status-materialization.txt`。门禁和源码没有因此重跑或改变。

### R1 允许域与交接

`identity-before-report.json` 证明 R1 起点至受测提交仅改生产 Undo 与新增测试，unexpected 0、禁区 diff native 0、所有旧测试 diff native 0、diff --check 0。报告仅追加本附录，原正文保持。最终 `candidate.json` 再核唯一三个允许路径：ResumesClient、上述新增测试、本文；最终报告提交与受测 HEAD 的 `apps/web` 源码 diff native 0，clean 精确身份另列。

没有改变旧测试或独立 SPEC 探针/断言，也没有改变 gateway、契约、domain、client、local-data、API、锁、配置、renderer、PDF、组装 runner、其他用户流程或主线状态。未启动服务/browser，未 merge/push/发布或开展 Task7/8。作者至此 STOP，等待独立 SPEC 登记项复核 → fresh QUALITY → root 实际浏览器/门禁裁决；本附录不替代原独立结论，也不自行关闭 Task6-A01。
