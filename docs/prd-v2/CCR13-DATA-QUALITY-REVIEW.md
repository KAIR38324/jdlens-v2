# CCR-13 Task4 独立事务与恢复质量复核

日期：2026-10-11。审查者 `/root/ccr13_data_quality_review`，独立于生产作者和 SPEC。

**有限意见：本次八个高风险主题未发现可复现的新 A 类缺陷，新 B 项为 0。必要两包八项门禁实际全 0。** 这是质量证据，不是集成 PASS / REVIEWED；仅 root 裁决、组合、主线验收与合并，不启动 Task5。

## 身份、依据与边界

- 独占树 `C:/Users/KAIR/.codex/worktrees/ccr13-data-quality/JDLENS-V2`，分支 `codex/review-ccr13-data-quality`。
- 探针、八 gate、身份检查的精确受测 HEAD：`43710fe0deadf3d3e61dc8a53375327a2fa1bdc2`，各命令前后 clean；apps/packages/scripts/锁/根配置对作者返修候选 `bdc284de0d47b0dee27c1cf17d4512b45f0f5b83` 零 diff。冻结 contracts tree `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。
- 全文读取 AGENTS、主持手册、INTEGRATION-STATE、QUALITY/完整 Task4 实施提示词、批准组装 PRD/CCR13、作者 DATA-DELIVERY、最终 SPEC 首审与 R1、六旧断言批准和五 Web 精确返修记录；原 PRD 的 F13/实体/可靠性/责任与 §22、Frontend TRD 本地事务/恢复/CCR13 和 M0 冻结/批准决策为权威背景。真实派工覆盖模板 PREPARED。
- 一次有限源审聚焦 `gateways/business.ts` 的保存、取消注册、输入变化、clear 与 restore，及 db/validation、domain/local backup 的版本、原签名和闭集；未重开 Tasks1–3 的冻结、transport、事实词表或已关闭规格矩阵。
- tracked 自主写入仅本文，脚本、合成输入、ZIP、日志在 ignored `temp/ccr13-data-quality/`。不修生产、不改旧测试/断言/contracts/client/锁/运营记录；不写其他树、不去旧 JDLENS、不 merge/push/启动服务/browser。

## 有限源审结论

| 路径与行 | 与本次高风险主题相关的判断 |
| --- | --- |
| `packages/local-data/src/gateways/business.ts:982` | 保存先 clone 非持久参数，`:1003` 同一真实 rw TX 覆盖 resumes/customResumes/searchDocuments/taskStates；事务内严格 task payload、稳定 result/snapshot/input/request、CAS 与 saving/validatedResult 校验。 |
| `:1007` | completed 分支验证 commit/资产的稳定身份后返回原 ID，未重新写已成功资产；不会因旧 expectedUpdatedAt 覆盖后续人工编辑。 |
| `:1018` | 保存事务内读取来源存在、归档、用户确认 revision 及显式来源决策，不靠事务外缓存。IDB rw 锁会串行化其他连接的来源写入；本次 Q5 另外在保存 TX 内实际变更 source，证明后续读与拒绝防线。 |
| `:1030`、`:1032`、`:1034` | asset add、搜索 put、completed task put 在同一 TX；抛错保留事务前 saving payload 和 validatedResult。 |
| `:301`、`:999`、`:1042` | 非持久保存 registry、AbortSignal 的 tx.abort、waitFor 外层 race 及 finally listener/registry 清理；Q2 观察真实同 listener 移除和成功 retry。私有 Map 未当作公开可观测 API，registry 删除由源审与恢复运行共同支持。 |
| `:878`、`:818` | configure/clear 在排队下一数据事务前中止活动保存，避免旧资产先提交；Q3/Q4 实际暂停在 asset add 后验证。 |
| `packages/local-data/src/backup.ts:230`、`:242`、`:275`、`:282` | 精确包版本和 raw 声明分派、文件/count/hash闭集、原包 checksum/实体/图先验；仅所有检查成功后补 Custom 空数组，失败保持 raw manifest。 |
| `gateways/business.ts:1593`、`:1685`、`:1711` | replace 清表、重写业务/索引、task 清理、完整性检查和最后 meta 写在一个十四表 TX；成功广播位于提交后。Q8 注入最后 meta 写步骤，已写世界与原世界全部回滚。 |

Task3 的事实 guard、V1/普通往返/合法可选缺省和 phantom 矩阵已由 SPEC/root 负责，本次没有重复其深审，也不把作者/root 结果记成本树实跑。

## 八个独立主题及真实结果

探针从公开 `packages/local-data/src/index.ts` 导入 gateway/inspect/restore/pack，保留默认正式 validator。使用真实 Dexie + fake-indexeddb，多 gateway 同库；raw Dexie 仅用于独立原行观察和明确数据库步骤注入。未 mock gateway/helper 返回值。独立 canonical/hash/十一业务与十四表列表写在自有 harness，未复制作者新测试或 helper。

每个 `before/after` 保存十四表原始行的 structuredClone，包括镜像 meta 字段；暂停点另保存 TX active/db/mode/storeNames 与实际已写 asset/task/index。exact IDs、正文、revision、commit、meta 及原始入口输出均在 results，不只比较 counts。全部输入为正式合成 fixture 或自有合成任务，无个人数据/Key。

| 主题 | 注入 / 实际入口与观察 | 结果 |
| --- | --- | --- |
| Q1 资产后索引配额故障 | 专用公开 commit，在实际 `searchDocuments.put` 步骤注入 `QuotaExceededError`；同 TX 实读 custom 行已经 1、task 仍 saving、索引未完成。 | 实际 Promise 拒绝；十四表逐行等于 before，零资产/孤立索引/completed，saving task/validatedResult 原对象相等；移除注入后同身份 retry→created。 |
| Q2 保存中 Signal abort | afterAssetWrite 公共暂停点在实际 asset add 后阻塞；记录真实 readwrite TX / asset 1 / task saving，保持原 5000ms test 预算。调用真实 controller.abort，原 gate 尚未 release。 | Promise `AbortError` 拒绝，实际 0.5571ms，独立要求小于1000ms；十四表相等、零资产/索引/completed。真实 signal add/remove 各1且同函数。release 后再查零迟到写；同 saving 身份 retry→created。 |
| Q3 选择/inputRevision变化 | 同保存暂停点，第二个公开 gateway 配置选择从 work 改 skills，并取消 summary，配置事务排队前触发 registry abort。 | 旧 Promise AbortError、旧资产回滚；新 draft inputRevision+1、新 snapshot、稳定 resultId，validatedResult 清除，skills 选择保留。除当前任务更新外各表与 before 相等；release 后世界相等；新选择 validate/commit→created。 |
| Q4 clear 与迟到保存 | 同保存暂停点，第二个公开 gateway.clearAll。 | 保存拒绝；十四表全部空。旧 pause release 后仍空，旧 commit 身份重试明确拒绝，零资产复活。 |
| Q5 来源在 TX 内更新/删除 | 在保存 TX 的真实 task get 返回后、生产 source get 前，以同一个 `Dexie.currentTransaction.table('resumes')` 实际 put 新 revision/正文，或 delete。记录 active=true、四表 scope、source 原行/改后行。两值属于一个有限主题。 | 生产 source 检查均 `AssemblyTaskError: Source changed, disappeared or was archived; confirm or reload`，零asset/index/completed；含注入 source 写本身的十四表全部回滚，原 saving 草稿保持。明确是事务内 mutation 阴性，不冒称原生跨标签同时写入。 |
| Q6 并行与后编辑 | 两个真实 gateway 同时 commit 同 task；成功后公开 CAS update 修改名称/正文，随后旧提交身份重复。 | created/completed 各1、同 resultId、仅一资产；人工修改 revision2、正文/名称/搜索和 completed task 逐行保持，旧回调仅返回 completed。 |
| Q7 损坏原 raw 2.0 | 直接读取正式 `backup-original-2.0.json`，独立核原 checksum/十 file hashes；改母版名称及匹配 file hash，保留旧 checksum，独立打包原十文件，无 Custom。 | inspect 明确 checksum mismatch；失败 manifest 没补 Custom、原 checksum 保持；replace 抛 BackupInspectionError，十四表相等。未把重签损坏包或 normalized 输入当正控。 |
| Q8 replace 中途 post-write故障 | public restoreBackupZip 真实检查有效新包后，清表并写 incoming revision13母版/索引，已删除 resident Custom/两任务；在实际 `meta.put(searchIndexVersion)` 写步骤抛明确 Error。注入时实际十四表 TX active，incoming 已写。 | Promise 拒绝；原 resident母版、已完成Custom、saving与completed task、搜索、meta逐行恢复，所有十四表 before/after相等；其他原本空业务表仍空。未用 helper 假返回代替实际清表/重写。 |

八个主题最终全部获得上述独立证据；Q5 两值、retry/late记录不加算题数。源源码 `probe-first-source.mjs`/`probe-rerun-source.mjs`，结果对应 `probe-first-results.json`/`probe-rerun-results.json`。

## 首失败保全与有限 harness 修正

1. 首执行 `pnpm.cmd --filter @jdlens/local-data run test --config ../../temp/ccr13-data-quality/vitest.config.mjs`：actual exit1，8题5通过3失败。Q1/Q5/Q8 的 injected 字段不存在、实际正常提交，原因是我仅 patch raw 连接的 Dexie Table 子类 prototype，未触到 gateway 连接。Q2/Q3/Q4/Q6/Q7 首轮真实通过。首 source/log/results/command/exit 均保全，这三项未注入不能登记为生产 A。
2. 只修自有 `methodOwner`，沿 prototype 查实际方法拥有者，仍在 finally 恢复原方法；不改 case/断言/预算。首次三题筛选 `-t Q1|Q5|Q8` 被 Windows pnpm.cmd 当管道：`.exit` actual255、外层 PowerShell exit1，Q5 被当外部命令，测试未执行。原 `probe-fixed.log/.exit`、runner source/command 保全，不计产品 red 或第二批案例。
3. 仅将筛选写成无管道 `-t Q[158]`，新输出 `probe-rerun*`：actual exit0，3通过、5由筛选排除。没有重跑五个已通过主题，无新增 skip/弱断言/timeout扩展。注入均记录 active / 已写世界，最终仍是八个独立主题。

PS runner 使用 Continue 接收 native stderr，立刻保存真实 LASTEXITCODE；warning 不代替退出码。原件未覆盖。安装沿用 root 已完成本树 frozen offline 实际0，不改依赖/锁。

## 本树实际八 gate 与身份

从根串行运行 `pnpm.cmd --filter @jdlens/<package> run <gate>`，每项实际命令、精确前后 HEAD/status/elapsed/exit 在 `gate-results.json`，原日志和退出在 `<package>-<gate>.log/.exit`。

| 包 | lint | typecheck | test | build |
| --- | --- | --- | --- | --- |
| domain | 0 / 5.005s | 0 / 2.095s | 0 / 10.695s；273/273、14文件 | 0 / 2.112s |
| local-data | 0 / 3.027s | 0 / 2.793s | 0 / 13.946s；209/209、24文件 | 0 / 2.902s |

包测试无 fail/skip；两包没有独立 test:contract script。全部是本树实跑，root 全仓/contracts 与 SPEC Web 门禁仅作为上游状态，不挪为本树结果。

`node temp/ccr13-data-quality/identity.mjs temp/ccr13-data-quality/identity-complete.json` 实际 exit0。45个 SHA/字节比较均符合：六旧与五Web已批 SHA、其余原 domain/local tests/support、Task3模块/测试、锁、V1 literal；生产对精确候选零diff，contracts tree保持a289。脚本 Git maxBuffer明确64MiB，无字体/数组汇总故障。`git diff --check` 实际0。

关键 ignored 原件 SHA-256（完整文件清单/大小/哈希见 identity-complete.json；最终报告提交后另保存 identity-final）：

| 原件 | SHA-256 |
| --- | --- |
| probe-first-source.mjs | `6c8e469eb26e8dfb4f9e1a80ec83e9d50628c5e8858a8fa38320e77cb8445ceb` |
| probe-first.log | `e5f4d6f9dcaef4c65975e2207cf3cc0d58bf8f395c4a6798dacfe3c1edc1e1b4` |
| probe-first-results.json | `a84bcbaa3d4008712734805b6db1cdbe3985f37ed2b1e710d0444f32823f2923` |
| probe-rerun-source.mjs | `af8db44422b0875043b4f8222c504618afeab9f595b99f8c1dbe0799d14c25ca` |
| probe-rerun.log | `2dbe9fcc417eb3c35e6843b1fce2ab7eb9c06a8000d668f26511a5609c5e0ec5` |
| probe-rerun-results.json | `776357c89a2c90fbf4cfe262b50dfb353091ae8486f2c8fa0197b687eb6cdd7b` |
| gate-results.json | `1136d66d164bb8d291a46a8afd038ce52a3b4d6de3a8e9d12196448e0062e9af` |

## NOT RUN 与停止点

本树没有运行 contracts/check/generator、root全仓/TURBO_FORCE、Web四gate、SPEC已关闭V1/普通往返/可选缺省phantom矩阵、Task1–3深审、浏览器/原生多realm IndexedDB/跨标签、实际服务/API13/Provider/Key/个人数据、UI/AS01–20/axe/三视口/PDF/Task5。fake-indexeddb 的真正事务和同realm多gateway不是这些后续验收的替代。

仅本文本地 Conventional 报告提交后核最终 HEAD/clean/生产零diff，交 root 并 STOP。不得由本报告直接宣称 Task4 集成 PASS 或发布可用。
