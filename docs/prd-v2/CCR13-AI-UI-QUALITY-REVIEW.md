# CCR-13 / Task8：独立 AI 界面质量复核

日期：2026-10-12。复核者：`/root/ccr13_ai_ui_quality_review`，独立于 Task8 原作者、SPEC 与 root。状态：**有限 QUALITY 证据完成 / 未复现 A 类、无新增 B 类；交 root 裁决，复核者不裁决 PASS / REVIEWED**。完成本报告独立提交、核 clean 后 STOP，不合并、不推送、不启动 Task9。

## 身份、依据与写域

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-ai-ui-quality/JDLENS-V2`；独占分支 `codex/review-ccr13-ai-ui-quality`。
- 全部实际受测 HEAD：`ab3928a765d33da8329aebc7ed57242d7c3d1c85`。作者候选：`44babc4700efc3fc3e3a1534a78eed5a3dcb0013`，作者受测源码 `922dcd0ad2dd8e80b3bde3853fc771feed6fd124`。本树 apps/packages/scripts/锁及根配置相对作者零 diff，实际 `git diff --exit-code` 为 0。contracts tree 为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。
- 使用 MAIN 最新 ASSIGNED 的 `CCR13-AI-UI-QUALITY-REVIEW-PROMPT.md`，SHA256 `40cc416bc6272562af917bab02f9a7e7cd39dee8c53333a6e897fffa11006207`；未以本树旧 PREPARED 代替正式指派。按 root 明确授权，SPEC/QUALITY 在不同树同源并行，均 STOP 后由 root 对照裁决。
- 已读 AGENTS、P00 PRD、Frontend TRD、M0 冻结报告/批准决策、RESUME-ASSEMBLY-PRD/CCR13、MAIN Task8 完整实施指令、作者交付报告，以及 MAIN 主持手册/最新 INTEGRATION-STATE。未重启已闭 Tasks1–7 / EC / admission / Toast 深审。
- 本复核只新增本报告与 ignored `temp/ccr13-ai-ui-quality/` 探针、日志、退出码、receipt；生产、旧测试/断言、共享契约/DTO、锁、MAIN/状态与其他树均未修改。报告提交后的精确 HEAD/clean 与 source 零漂移由同目录 `candidate.receipt.json` 记录，不向报告预填未知提交 hash。

三个实际生产文件物理 SHA256：runner `e9be601a90e101e4a924bc3c1fa23f7eb49769bc5032d8ac0bcbb90c2a452d48`；AI helper `217e8e0d526c5a8c76e5f44a2e8f2bd955b4824cd1a4c8be514a8aff1741d909`；组件 `ff204737bf31e70865e134cb911f25ea46dfea19aa7281e74adb4305726b442e`。路径、字节数与无 LinkType/Target 记录在 identity receipts。

## 一次有限源审

| 风险 | 具体源码与判断 | 独立证据 |
| --- | --- | --- |
| 发送前固定身份 | `apps/web/app/app/resumes/assemble/_lib/assembly-runner.ts:213` 捕获 provider/client；`:223` 固定 requestId/targets，`:225` 正式 startAssemblyRequest 完成后才发请求。`packages/contract-client/src/client.ts:400` 在 auth await 前 clone/校验 body；各 await 后检查 AbortSignal。 | fetch 进入时已持久化相同 requestId；work source3→snapshot0 正控。 |
| 旧 run/事务不能排队后先落库 | runner `:73` 同步 abort 后加 epoch；`:78` update 先失效，`:144` launch 将已中止 commit barrier 与 Provider IO 分开；`:174` 将同一 signal 送 commit，仅实际 completed 后 Saved。gateway `packages/local-data/src/gateways/business.ts:982` 接 AbortSignal 并 abort TX，`:1035` 在三表写完后仍可回滚。 | token/fetch/body/验证迟到阴性、三种真实保存暂停阴性。 |
| 来源与当轮确认 | runner `:102` source-check epoch 捕获、`:109` 对存在/归档/revision 检查；gateway `:1015` 在提交 TX 重新读来源。UI 来源/选择/方向更新均调用 update，配置事件和选择配置调用 invalidateRun。 | held fetch 换来源，换方向再切回原方向仍零旧提交；既有组件直接回归。 |
| retry 与新 AI 区分 | runner `:266` saving validatedResult 仅重试 commit；launch completed 返回已保存状态。gateway `:1003` completed 分支核稳定身份并返回现有资产，不写原 validatedResult。UI `AssemblyClient.tsx:168` 明确“重试保存已验证草稿”与重新方向生成。 | 真实 TX quota 失败、重新 open→retrySave 同 request/result，人工改名/改正文后重复 completed commit/重试/重开/生成均不覆盖。 |
| 建议不改勾选 | helper `assembly-ai.ts:72` 正式 Schema/四字段身份、唯一 scoped locator、同卡路径/item/source/quote/range admission；runner `:245` 仅展示，`:260` 显式采用才 update。组件 `AssemblyClient.tsx:183` 展示说明/原文证据与两个独立按钮。 | 合法建议、忽略、显式采用正控，以及未知定位/跨卡证据阴性。 |
| 秘密与完整结果 | helper `:17` request client 关闭于 masked config，Key 前后核同一配置，仅 auth callback 读取；`:99` 对 Provider 故障用固定诊断。runner `:235` 只把完整 data 交正式验证，不持久化 raw envelope；母版无写入口。`business.ts:1565` 业务备份只读正式实体集合，不含 taskStates/secrets。 | 独立 auth-await 零 fetch；现有 Key4 原断言实跑。完整 Schema 合法但后项新增职责由真实 domain 整批拒绝。备份矩阵没有重复执行。 |

source-review 中的既有上游保护只作本次接线核证，不重新裁决其 Task1–7 实现。没有发现需要越界生产修复的缺口。

## 独立有限 22 个探针

自有探针：`temp/ccr13-ai-ui-quality/quality.test.ts`，最终物理 SHA256 `35bf6371b432aca6c16602f4ac1c872977fa6971989f0ac6164daa86abf2b174`。外部 transport **合成 fetch/完整 JSON/故障**，Key 是临时合成 token；实际使用公开 AssemblyRunner、generated client/validator、真实 domain 与 BusinessGateway/Dexie，IndexedDB 为 fake-indexeddb。没有 stub runner、domain、校验或实际 commit。仅利用正式 gateway hook 安排有限暂停/故障。native readonly 观察同一合成 DB 的 customResumes/searchDocuments/taskStates 原始行；生产/UI没有直接读表。

共同输入为冻结匿名夹具衍生的四工作卡；只选 `/work/3`，其两原文 bullet 为“对接企业客户需求；使用 TypeScript 维护批处理。”与“记录维护日志。”，名称“质量探针版本”。按案例核名称/选择或当前新输入；各阴性核零 Saved 状态/通知、无 Custom 行、无物理搜索索引行、task 无 completed/commit、母版逐字节对象保持。独立输出 `probe-results.json` 记录本次 task/result/request 身份与状态，未输出 token。

| 有限主题 | cases | 实际输入 / 输出 |
| --- | ---: | --- |
| 合法技术/销售 rewrite 与重复点击 | 2 | 只改第一 bullet 的既定合法表达；一次 fetch、一份 direction-ai Custom，source3→snapshot0→target0，第二 bullet 保留原文，母版零写。 |
| 建议正控及 admission 阴性 | 3 | 全 snapshot 建议 work1；获取/忽略保持原勾选，显式采用才选择 work1。未知 itemId、跨 work0 的证据均失败且原勾选保持。 |
| held fetch 后换卡/方向/来源/切回/取消/新 run | 6 | transport 忽略 signal 并迟到返回；每次 signal 已 aborted，旧返回不能改变当前 task/UI，也不能保存。销售方向再切回技术不复活旧身份。 |
| held auth 后取消/换方向 | 2 | token 返回之前失效；generated client 的真实 abort 边界使 fetch=0，资产=0。 |
| held body JSON read 后改方向 | 1 | HTTP 响应已回但 json await 未回；迟到完整 JSON 不进入旧结果验证/保存。 |
| 已验证 gateway result 迟到后改名称 | 1 | 真实 validateAssemblyTask 已建立 saving 草稿，返回前暂停；update 同步 abort，新名称最终保留，旧结果零资产/Saved。 |
| 三表写完 beforeCommit 暂停后取消/dispose/换方向 | 3 | 同一 Signal 已同步 abort；**暂停钩子尚未 release，真实 TX scope 已结束**，独立 native readonly 观察确认 asset/index 行不存在，task 无 completed/commit，零成功资产广播。随后释放钩子。 |
| 合法首项 + 严重新职责后项 | 1 | 两 proposal 均结构合法、证据路径/原文正确；后项把记录日志改为“负责合同签约审批。”。真实 domain 拒绝整份，没有保存首项或 validatedResult，名称/勾选保留。 |
| 截断/网络失败 | 2 | 不完整 JSON 与 synthetic TypeError；失败区域有状态、原输入保持、method 仍 direction-ai，不自动假装 facts 成功。 |
| 真实 TX quota / 恢复保存 / 成功后人工编辑保护 | 1 | 在三表写后 throw QuotaExceededError→全回滚；open 相同 task 后 retrySave 使用同 request/result，fetch 总计1。之后改名称和正文到 revision2；原完成身份重复 commit、retry、generate、再次 open 均保持完整人工编辑且只一份资产。 |

这 22 个案例是本复核独立创建的有限证据，重跑不另计主题数。作者自有39项不能替代它们。定向现有测试22项另列为回归，不能相加冒称44个独立新案例。

## 实跑命令、首失败与原件

全部从本树根运行，实际受测 HEAD 均为上述 ab3928a，执行前后 tracked status 空；native exit、UTC 起止、HEAD/status、完整 raw log SHA 均保全。依赖仅 offline frozen install，锁零漂移。

| 命令 | native / 结果 | raw log SHA256 |
| --- | --- | --- |
| `pnpm install --offline --frozen-lockfile` | 0；50.888s process elapsed | `7c7f43b9c440be2bdf817b99bbab23bd156b3fb8fb1fc4fe7d256729b7e865bd` |
| `pnpm --filter @jdlens/web exec vitest run --config ../../temp/ccr13-ai-ui-quality/vitest.config.mjs --root ../../temp/ccr13-ai-ui-quality` | 首 attempt1 native1：18绿/4装置红；attempt2 native0：22绿；final native0：22绿，最终8.268s process elapsed / Vitest6.00s | final `c4d360db877d7bc2b3ce04786ff19c14183e415b6cd669b209e4f97721115c58` |
| `pnpm --filter @jdlens/web exec vitest run app/__tests__/assembly-runner.test.ts app/__tests__/assembly-ui.test.tsx app/__tests__/assembly-ai-ui.test.tsx app/__tests__/assembly-ai-key.test.ts` | 0；4 files / 22 passed，12.273s process elapsed | `77e1fc18053e60271d6dbe3398a3a87a956126a7ca7559d51a6f3981df270052` |
| `pnpm --filter @jdlens/web run typecheck` | 0；11.938s process elapsed | `74f1d4c4c34dbcbb4622553857bdb1030c067bf4b4709f5d0874e5ddb80b10f0` |

首 attempt1 的三个 TX 红是独立装置在 hook 的 Dexie ambient transaction zone 中读取已 abort 的事务，报 TransactionInactiveError；改为 `Dexie.ignoreTransaction` 的独立观察上下文后同断言绿，没有调整生产/预期/timeout。第四红是自有装置误写 update 成功枚举 `updated`，公开正式值为 `ok`；仅纠正装置。首 source/results/log/exit/receipt 保留，log SHA `afa3fd190842372ae17a1e98984fe519de2042f0c8b8a522aaf996ecaff7321b`；这不是产品 A 或回归红。attempt2 SHA `3f909aed6e457101ce3fa37ac913cae544ae4a668af92b5df10feb35eb7eb0d5` 也保留。最终只加强原始索引行断言，因为公开 search 会过滤孤立索引，不能单凭 search=[]证明物理零索引；没有扩大案例或领域。

现有定向测试含已有 Node `--localstorage-file` warning，native0且没有 unexpected、skip、flaky 或 unhandled；不宣称无 warning。首失败 pnpm 包装尾部 `Command "vitest" not found` 与前方实际 Vitest 已执行共存，按实际断言/退出码判断，未把包装文案当缺工具。所有原件清单与 SHA/size 位于 `temp/ccr13-ai-ui-quality/artifacts-manifest.json`，final probe receipt 给出最终探针 SHA；最早 identity receipt 捕获的是加强前自有 probe，最终 identity 单列，生产三 SHA 恒定。

## A/B 登记、未执行与停止点

- **A 类登记：0。** 上述有限关键风险未复现数据丢失/旧 run 保存/成功编辑覆盖/严重事实接受/契约与责任漂移。没有生产返修清单。
- **新增 B 类登记：0。** 既有 warning 与已关闭前置质量观察不扩为本次返修；不做新词表/fuzz。
- **NOT RUN：** 完整 Web lint/test/build 四门禁（独立 SPEC 负责）；contracts generate/完整契约、全仓 `pnpm run check`（root 负责）；实际 API13 端口/真实 HTTP/浏览器/原生 IndexedDB/三视口/键盘/axe/reduced-motion、完整 AS01–20/旧181与T19/T28/PDF/多标签备份矩阵（root/Task9）；真实厂商/真实Key/付费Provider、Docker/Linux/部署/最终视频。未启动服务或 browser。没有从本轮 Node probe 推定这些已通过。
- SPEC 与 QUALITY 按 root 正式授权互不依赖并行；本报告不代替 SPEC 结论，不基于其未完成工作裁决。两份独立报告的对照与集成验收由 root 完成。

提交只包含本报告，源码与作者完全相等；最终 native `git diff --check`、单文件提交/clean/精确 HEAD receipts 完成后停止写入。root 接管审查结论及后续有限主线行为/门禁，不因本报告自动合并。
