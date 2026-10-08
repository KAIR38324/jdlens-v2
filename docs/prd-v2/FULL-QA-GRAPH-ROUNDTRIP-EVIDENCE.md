# 完整关联图删除 / 新浏览器上下文备份恢复候选证据

状态 **CANDIDATE**，由独立测试作者提供，主持人负责主线复跑和裁决。工作树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-graph-roundtrip`，分支 `codex/full-qa-graph-roundtrip`，生产基线 `c5b46d4bafbaa976d0d84b79c0aff0c654feffb9`。日期 2026-10-09；未修改生产、共享契约、原测试、锁文件、追溯矩阵或主持记录。

## 输入和覆盖边界

新文件 `apps/web/e2e/full-qa-graph-roundtrip.spec.ts` 含三条有限真实 Chromium UI 流程；助手 `full-qa-graph-roundtrip-seed.ts` 从冻结合成 Resume/JD fixture 派生母版、JD、完整定向版本及 interview session/question/intro，写入前用冻结生成 validator 校验。**资产与面试记录是 seed，非 API 生成**，本组不抵消尚待关闭的 A09 真实匹配完成链。投递及创建事件、自定义字段定义/取值、删除、撤销、ZIP 导出、检查和恢复由真实 UI 执行，无路由响应拦截。

1. `T12 full master graph: dependency preview and cancel preserve data; explicit cascade and session undo restore all IDs/content`：母版→定向版本→投递→创建事件，以及母版/JD/投递→模拟会话→题库、母版/JD→介绍，共 8 个业务实体。母版删除预览必须显示 6 个依赖 ID（含间接依赖），不可解除的必需 FK 不提供解绑；取消后完整实体图保持原样。用户明确选择共 7 项级联后只保留 JD，核对所有存储计数、无悬空 FK。当前会话 undo 恢复原实体/item/turn/event ID、正文、版本、关系和快照，刷新后保留。undo 本来会产生新 revision/createdAt/updatedAt，因此比较排除这三项持久化时间/版本戳，不声称 undo 字节相等。
2. `T12 variant snapshot detach: cancel preserves graph, real application history remains readable after deletion and refresh`：同一母版→版本→投递→事件图，取消后无改动；用户选择保留快照解绑后只删除版本，投递 FK 置空、deleted 快照保留原名称，母版/JD/事件不变。第二个同源真实 tab 展示投递历史并刷新，原资产库 tab 执行会话 undo；比较原图（历史 tab 自身的选择视图配置不作为业务图内容）。
3. `T26/T30 keyboard application and ZIP export → isolated new browser context zero-write inspection → complete relationship restore without Key`：真实 Tab/Enter/Space/Escape 进入、取消/焦点归还、重开、新增关联投递及导出 ZIP。有限 axe WCAG A/AA 自动扫描投递与有题目的面试区；**不是人工读屏**。UI 保存自定义定义/value 和合成 Key；源 vault 存在 Key，普通 DOM/URL 不含 Key；暂存 task 哨兵不是原始二进制文件持久表证明。逐 ZIP entry 解码断言无 Key/task 哨兵，正文/版本/custom/event/session/intro 完整，manifest 冻结 Schema 合法。`browser.newContext` 建全新隔离存储分区，未复制 storageState/IDB/secret；UI 检查及取消二次确认后所有 business object store 逐行原样。replace 后图与源全部实体（含 meta/自定义定义）精确相等、FK 有效、刷新保留、taskStates 空、目标 vault 无 Key、源 Key 不变、投递和题库 UI 可读。此证据不冒充实际另一浏览器/机器的人工配置测试。

## 执行账

首版测试 `16c6b69d4033fd09488b7dcb795b123f3421bbf6`，准备报告 `7cc86c7ddd9b2d2271c3258a483e67126309b694`；浏览器准备修正与证据附件提交 **`5416844cf0ecce5c8e5790f699b1ee208c6b8baa`**。运行时生产均为上述基线，最后一次实际运行代码等于 `5416844` 的测试内容（运行后才原子提交）。主持人本轮授予独占 3100/4010 时段；现在已经释放。

| 命令（仓库根目录） | 实际结果 |
|---|---|
| `pnpm --filter @jdlens/api exec tsx --test ../../apps/web/e2e/full-qa-graph-roundtrip.node-test.ts` | 冻结 Schema 预检 1/1，exit 0；不是浏览器覆盖 |
| `pnpm --filter @jdlens/web run lint` / `run typecheck` | exit 0 |
| `pnpm --filter @jdlens/web run test` | 41 文件 502/502，exit 0；既有 jsdom 导航/Node localStorage warning，零 skip/expected-fail |
| `pnpm --filter @jdlens/web run build:e2e` | exit 0 |
| `pnpm --filter @jdlens/web run test:e2e -- e2e/full-qa-graph-roundtrip.spec.ts --list` | 三项精确发现，exit 0；不启动 browser/server，不记运行通过 |
| `pnpm --filter @jdlens/local-data exec vitest run src/__tests__/graph-delete.test.ts src/__tests__/backup.test.ts src/__tests__/backup-rollback.test.ts` | 3 文件 40/40，exit 0；只说明下层 CAS/事务阴性回归 |
| `$env:NO_PROXY='127.0.0.1,localhost'; $env:no_proxy=$env:NO_PROXY; pnpm --filter @jdlens/web run test:e2e -- e2e/full-qa-graph-roundtrip.spec.ts` | 有效实跑两次均 **2 绿 / 1 红，exit 1，零 skip/expected-fail**；28.6s / 25.3s。两 T12 通过；第三项全部数据 hard 断言完成，唯一红是投递表 axe target-size；不能将复合第三项计为全绿 |

最新测试修改后 `lint/typecheck` 再次 exit 0。原 Web 单测和 E2E 构建的上述通过是准备期结果；测试修改未涉及生产/配置/构建，不把准备期结果误称最终 main 全仓门禁。

自有准备错误：首次 ZIP 解码使用 `.map(strFromU8)` 把数组 index 误传第二参数，typecheck/build 拒绝（exit 2/1）；已改显式 bytes 回调并重跑通过。首次浏览器三项 exit 1 都停在 seed 准备：`/app/data` 的业务 gateway 按操作延迟初始化，测试的 IDB.open 先建空库，因此业务流程没有执行。已改先访问真实资产库完成应用建库，未加长 timeout/削弱断言；随后两次进入完整流程，准备红不登记产品缺陷。资产卡名根据源码为 heading，预执行静态核对修正 locator。持久事件 metadata 由 gateway 提交时盖戳，嵌入事件仍命令时间；验证 ID/body/occurredAt 一致，没有把两者盖戳时间相同当产品要求。

## 稳定浏览器结果与 B 类候选

两次有效运行均完整通过母版级联删除/取消/撤销/刷新和版本快照解绑/历史刷新/撤销。第三项真实键盘、隔离 context 检查零写/确认取消零写、replace 全实体精确相等/刷新、FK、逐 ZIP entry 哨兵、目标 task/Key 零、源 Key 保留及恢复后投递/题库 UI 的 hard 断言全部完成。软断言仅用于让 a11y 红之后仍执行这些数据断言，依然令整个 test/suite exit 1，没有 expected-fail、skip 或 axe 规则过滤。

唯一违规稳定为 **T30 应用表详情箭头 target-size**（主持人指示按 B 级非核心 a11y 记录；独立主线裁决仍由主持人作出）。selector `button[aria-label="打开详情：图谱合成公司"]`；真实 `1280×720` viewport，按钮 bounding box `x=223, y=355, width=14, height=20`，axe 同时发现安全邻距直径 `22px < 24px`，邻居 `button[title="点击编辑公司"]`。规则 `target-size`、tag `wcag22aa/wcag258`、axe impact `serious`。按钮键盘可达且真实投递成功，无数据或隐私 A 类故障；尺寸过小影响触控/精细定位使用者。面试区相同完整规则扫描 `violations=[]`。未修改生产，交不同作者最小修复；保留原真实断言供红→绿。

最后一次运行的忽略产物 `apps/web/test-results/full-qa-graph-roundtrip-T2-15a9a-ionship-restore-without-Key-chromium/trace.zip` 包含三个具名 JSON 附件，未提交 trace/build/cache：`applications-axe.json`（资源 `649f2bd4d2b9187e1892fbb41485a0c609d436e6`）；`interview-axe.json`（`f1184f75aab4398dd534349de95314de46c2a18d`）；`graph-restore-completed.json`（`0f0b0719135c908a17589daf5777a3e17fdec820`）。已实际解压只读核对；最后附件源计数为母版/JD/版本/投递/事件/题目/session/intro 各 1、viewConfigs 1、activities 0，各完成布尔均 true。这些附件来自对应硬断言之后，未把失败前未到达步骤标通过。

端口释放核对：运行结束后 `Get-NetTCPConnection -State Listen` 对 3100/4010 无结果；按本树命令行过滤 node/Chrome 进程无结果。浏览器 context 在 finally 关闭，Playwright server/worker 退出；本组没有启动 port0 API/Provider child。仅四个自有文件及后续测试证据修正，无生产/冻结契约漂移。

## 原有下层阴性证据及剩余范围

本轮 40 项实跑包括 `graph-delete.test.ts` 的“第二个 dependent revision 冲突：整体回滚，实体与搜索索引保持原样”“delete 模式中途写入抛错：整体回滚（含搜索文档）”“dependent revision 冲突：整体回滚，无快照写入、无 FK 改动”“undo 覆盖快照前状态：可完整重建 dependent（含原 linkedAssetSnapshots）”；`backup.test.ts` 的损坏哈希、未知/非法 schema、缺依赖、未批准合并冲突、确认后数据变化、事务内竞态零写；`backup-rollback.test.ts` 的真实 replace 强制中途失败整体回滚。它们是原有事务层证据，**没有**新增跨 tab undo 冲突浏览器证明，也没有把这些下层断言冒充 T27 UI 损坏/失败回滚完整场景。

未跑：真实付费 Provider、人工读屏、Chrome/Edge/Firefox 等其他浏览器、跨机器备份搬运、原始文件二进制存储（产品不持久化原件）、最终 main 全仓无缓存门禁。不得把本组局部绿结论写作项目完成。
