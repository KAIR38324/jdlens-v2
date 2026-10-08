# T27 / T29 真实离线与晚写恢复回滚候选证据

日期 2026-10-09。状态 **CANDIDATE**，独立测试作者交付，主持人负责独立复现、缺陷分级、不同作者生产修复、主线合并及最终验收。本报告不裁决 PASS / REVIEWED。

## 身份和边界

独占工作树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-offline-restore`，分支 `codex/full-qa-offline-restore`，指定生产基线 `1b66b51dc5d15e9c8bb999203c8cacfc52e8b0e0`（主线加独立原 graph 夹具）。最终有效两轮浏览器及最终 lint/type/node 实际测试 HEAD 均为 **`397c7c8f6940f53b7da8822ddf0002d32eaa541c`**；之后只有本报告提交。依赖由主持人建树时完成 frozen/offline install exit 0。

作者读取 AGENTS、全 QA handoff、追溯矩阵、PRD F13/F14/NFR02、Frontend TRD §5.5/6.13/6.14 与 M0 冻结报告。只新增 `full-qa-offline-restore-helper.ts`、`full-qa-offline-restore.node-test.ts`、`full-qa-offline-restore.spec.ts` 和本报告；原 graph/helper/测试均只读。生产、API、共享包/契约、config、lock、矩阵与主线主持记录没有改动。未运行原 graph 中已知 B01 axe 红作为新问题。

## 两个有限真实 UI 组合

**T29**：复用原 graph factory 派生冻结 Schema 合法母版/变体/JD，新增四个合法合成投递及创建事件，题目/session/intro 与其保持真实 FK。初始图由 seed 写入，不冒充 API 生成；搜索索引通过真实资产库搜索建立。真实设置 UI 保存合成 Provider/Key（不会实际调用）；在线 JD 分析与填写 URL 后抓取按钮均 enabled，排除仅缺 Key 导致的禁用。硬 poll 确认真实 `/sw.js` controller 已 activated；在线逐导航和四视图预热，硬 poll CacheStorage 证明各导航已缓存，不 skip。

`context.setOffline(true)` 后通过 UI 搜索“离线目标”并选已投递过滤，表格/看板/日历核对同两条 ID/公司、另两条不存在，统计同过滤样本量 2。真实行内状态命令使一个投递 applied→interview、revision +1、只增加一个独立 status_changed event。离线 JD 分析按钮应 disabled 的断言保留；其当前 enabled 时实际点一次，要求真实 OFFLINE 分类消息，所有 API-01–12 请求尝试仍为零，taskStates 不增加。URL 抓取离线 disabled 且粘贴兜底提示明确。离线 reload 保留投递/event；联网后两入口重新 enabled，再 reload 后 **所有 13 个业务 object store 原始行深相等**，含 meta/searchDocuments/taskStates，零 API-01–12 尝试、不回滚、不重复 event/task。正常 health 探测允许，不计作业务 API 尝试。

按钮 disabled 使用 soft assertion 仅为让后续全部数据硬断言执行，仍令整个 T29 和 suite exit 1。没有 expected-fail、skip、改变 timeout、重试或过滤规则。

**T27**：真实 UI 导出 ZIP，生产纯 pack/inspect 与冻结 validator 预检完整图绿；移除 JD 后重新打包，重新计算每个实体文件 SHA-256、计数、manifest checksum 及 dependencyCheck。node 与浏览器 Node-side inspector 证明其问题全部为 `dependency:`，无 hash/schema/checksum/ZIP 错误。真实 UI 检查显示依赖错误、不给确认恢复，整个库逐行零写。

导出后用真实编辑器成功保存不同本地摘要，以识别恢复 stale 文本的半写风险；保留非空真实搜索索引，加入合法内部 taskStates/meta 合成回滚哨兵。有效包真实 UI 检查零写，选择 replace 和二次确认后，在浏览器 **原生 `IDBObjectStore.prototype.put` 的 applicationEvents 实际写点**一次抛 QuotaExceededError。探针必须证明 readwrite 事务、旧业务/索引/task 的 clear 已执行，母版/变体/JD/四投递和搜索索引的前序 put 已执行，失败 event ID 属于导出包。原型在抛错前恢复，不使用生产 callback 代替真实 IDB 写点。UI 明确恢复失败/事务回滚；旧全部实体/FK/索引/task/meta 原始行保持深相等，刷新仍一致。活动与视图配置本夹具为空，未冒称其存在非空历史记录。

## 执行账与失败分类

| 命令（根目录） | 实际结果 |
|---|---|
| `pnpm --filter @jdlens/web run lint` / `run typecheck` | 准备期及最后 `397c7c8` 复跑均 exit 0；类型准备误把 EntityCollection 接口直接传字典参数，首次 typecheck exit 2，已在自有 helper 用 spread 修正 |
| `pnpm --filter @jdlens/web run test` | 准备期 43 文件 **517/517**，exit 0；后续只改自有 E2E locator，不声称此结果为最终 main 全仓门禁 |
| `pnpm run contracts:check` | exit 0，冻结 2.0.0、12 APIs/107 schemas/118 fixtures、breaking check 通过，生成无 tracked 漂移 |
| `pnpm --filter @jdlens/api exec tsx --test ../../apps/web/e2e/full-qa-offline-restore.node-test.ts` | 准备及最后 `397c7c8` **1/1** exit 0；真实 pack/inspect、每个 file SHA/count、manifest checksum 正确；缺 JD 仅 dependency 红 |
| `pnpm --filter @jdlens/web run build:e2e` | exit 0；只准备专用 Next production E2E build，没有改构建配置 |
| `pnpm --filter @jdlens/web run test:e2e -- e2e/full-qa-offline-restore.spec.ts --list` | 精确发现 2 条，exit 0，不记实际运行通过 |
| 同上不含 `--list`，加 `--trace on`，首次 `f3f7ec6` | T29 在在线 seed 的搜索准备 locator 错将 searchbox 当 textbox，60 s timeout，未到离线；主动中止后 exit 1，T27 未有效完成。是测试作者准备错误，不登记产品缺陷 |
| 相同真实两项命令，`15dd1c6` | **1 绿 / 1 红，exit 1**；T27 6.9 s 绿；T29 已进入断网，却用 check() 点击 sr-only checkbox，被可见 label 截住而 timeout。改为真实点击可见状态 label，并保留 checked 硬断言，不 force 点击、不增 timeout |
| 相同两项命令，`87ddbaa` | **1 绿 / 1 红，exit 1，37.6 s**；T27 6.3 s 绿；T29 四视图/event 已完成，offline enabled 软红，随后诊断 locator 漏掉 UI“可以重试”后缀造成额外硬红。此轮后续联网深对照尚未到达，不称完整有效 |
| 相同两项命令，`397c7c8`，完整有效第 1 轮 | **1 绿 / 1 红，exit 1，29.0 s**；T27 5.8 s 绿；T29 10.9 s，唯一红为带 Key 的离线 JD 分析按钮 enabled；后续所有硬断言及末尾附件完成 |
| 原代码/断言不改，`397c7c8`，完整有效第 2 轮 | **1 绿 / 1 红，exit 1，24.9 s**；T27 5.4 s 绿；T29 9.0 s，唯一相同 disabled 红；全部硬断言及末尾附件再次完成，0 skip/expected-fail |

每轮浏览器均 CI=true，清 HTTP_PROXY/HTTPS_PROXY/ALL_PROXY，NO_PROXY/no_proxy=`127.0.0.1,localhost`，原配置 1 worker、retries 0、60 s。3100/4010 经主持人授予，运行结束或中止后均核对并释放。当前 Listen 无 3100/4010，按本树命令行筛选 node/Chrome 无结果；已把时段交回主持人。

首次主动中止遗留未封装 trace JS 被完整 Web lint 扫入，报 2653 errors / exit 1；不是源码 lint 问题。一次仅清理本树明确临时 trace 目录的请求被工具自动审批拒绝（仅提供 `blocked by policy`），没有绕过删除限制。先单独检查三个自有源码 lint，再由下一轮正常 Playwright 产物管理收尾；之后完整 Web lint/typecheck 连续 exit 0。未改 eslint config/ignore。正常 jsdom 导航/Node localStorage，以及浏览器 FORCE_COLOR/standalone 启动 warning 未掩盖。

## 稳定产品候选与实证附件

主持人根据零请求/任务不变/完整持久化证据拟按 **B02 离线 AI 按钮交互不符**治理，仍须主持人独立复现和裁决。PRD F14 的“AI 禁用并显示联网要求”中 disabled 交互不符稳定两次；点击后实际底层 OFFLINE 拒绝与零写/零上传有效，未发现本组 A 类数据损坏或偷传。测试作者没有生产修复权限，不自主将该例转绿。

最后完整有效两条 trace 已只读解码，附件在硬断言全部完成之后：

- T29 `offline-completed.json`，资源 `63afa60d2ed94fce2f4129fbe1fe311d3a8abefc`：真实 SW、同两筛选 ID/另两排除、单新状态 event、刷新/联网全库精确不变均 true；apiAttempts=[]、tasksUnchanged=true；投递 4、event 5，母版/变体/JD/题目/intro/session 各 1，activities/viewConfigs 0。
- T27 `late-event-rollback-completed.json`，资源 `9c0a25a5137bb7a3fbe21551b6ec0eca91ea72d9`：8 项问题全部 dependency；真实注入 applicationEvents/readwrite，clear 含全部 10 类业务+索引/task；前序 put 含母版/变体/JD/四投递与对应索引；全部 13 object stores 精确回滚/刷新=true，task/meta 哨兵和非空索引保持。投递/event 各 4，其他主要关联实体各 1。

最后有效运行忽略产物是 `apps/web/test-results/full-qa-offline-restore-T2-34791-ts-and-reconnect-invariance-chromium/trace.zip` 与 `full-qa-offline-restore-T2-0f07e-full-replace-and-all-stores-chromium/trace.zip`。已非破坏复制到本树 `temp/full-qa-offline-restore/effective-run-2/offline.trace.zip` / `rollback.trace.zip`，并保存 offline error-context，防后续正常测试清掉。SHA-256 分别为 `E6D13759FDEB30F612DC686E0EC52A54D1CD4AEABEB2FD0B1494304686178077` / `F909073CECB98CF220D21BFC5D32BC5D7FDA98C09329C111A5BBD193BDF8A25B`。未提交 trace/cache/build 输出。**第一完整有效轮的单独 trace 被下一轮 Playwright 默认产物清理覆盖，只保留其原控制台结果；不声称两轮物理 trace 都留存。**最后一轮 trace 完整可复核，主持人独立复跑可补独立 trace。

## 未跑与交付停止点

本轮有限补 T27 缺依赖/完整晚写失败回滚、T29 四视图/网络拒绝/重连；不扩展 merge 冲突 UI、其他无效包词表、不同 AI 页面按钮、浏览器 PDF 离线（已有独立例）、人工触控/读屏或其他浏览器。没有真实外部模型/真实 Key/真实站点；起始业务图是合成 seed，不替代真实 API 浏览器生成链。没有最终 main FORCE 五阶段/完整 E2E、部署、push 或发布声明。

禁区 `git diff --exit-code <base> -- apps/api packages pnpm-lock.yaml apps/web/app apps/web/playwright.config.ts docs/prd-v2/INTEGRATION-STATE.md docs/prd-v2/FULL-QA-TRACEABILITY-MATRIX.md` exit 0，原测试/graph/helper 零改；git diff/check 无 whitespace error。报告 Conventional Commit 后工作树 clean，全部写入所有权结束，待主持人独立复审和 B02 的不同生产作者修复；不得用局部数据硬绿消除本例整体红。
