# CCR-13 Task6：事实组装界面独立质量复核

2026-10-12（Asia/Shanghai），fresh reviewer `/root/ccr13_assembly_ui_quality_review`。**三个有限主题的独立证据符合，新增 A/B 各 0；root 最终集成裁决待执行。** 本报告不裁决 Task6 PASS，不关闭原 SPEC A01，不代替 root 浏览器、全仓门禁或实际 main 验收。

## 身份、输入与限制

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-assembly-ui-quality/JDLENS-V2`；分支 `codex/review-ccr13-assembly-ui-quality`。
- 独立受测 HEAD：`e292d4bffd03b8ac607fbf068b37b71c23fbaac5`，所有行为探针及 Web lint/typecheck 开始、结束 HEAD 相同且 status 为空。
- 作者最终 R1：`5afc2da80eefb63877d2c28043c9a6b05d37b6af`；生产修复 `96d3e7bbcbc0ba0c685d59f0df660c7f2437e934`；作者新测试 `a0d949bf0942e9784a976b5dbd694adf3709190a`；SPEC 最终报告 `c5a90be56682704e6162e3bbd732f80c2c323251`。root 显式组合后交付本树；本 reviewer 没有 merge。
- 完整读取主仓 ASSIGNED `CCR13-ASSEMBLY-UI-QUALITY-REVIEW-PROMPT.md`、当前 INTEGRATION-STATE、AGENTS、主持 handbook、批准 RESUME-ASSEMBLY-PRD/CCR13、Frontend TRD、M0 冻结报告、完整 Task6 prompt、作者 DELIVERY（含 R1）、SPEC 原首审与末 R1、旧 double 有限适配批准；P00 的责任边界及已批准 §22 作为权威。没有访问旧 JDLENS。
- 独立于生产与 SPEC 测试作者。Tasks1–5、SPEC 原八主题及 A01 六个直接主题均未重启。只写 ignored 自有探针及本报告，不修改生产、任何项目测试、契约/client/domain/local-data/API、锁/配置、main/主持状态；不启动服务/browser，不实施生产修复或 Task7。

## 一次有限源码审查

阅读 Task6 全部生产增量及 R1 diff；作者测试与 SPEC 结论是输入，以下行为为本 reviewer 自行执行。

- `assembly-runner.ts:63–86`：输入修改立即 abort/增加 epoch；保存中更新等待旧 run 释放回滚后才写串行 CAS 草稿。`129–161`：重复生成共享同一 promise，失败重试保留 validated result；只有真实 commit 返回、再读到 completed task 且 run 仍有效，才发 saved。`168–169`：取消保留草稿身份；dispose 失效、abort、清订阅。
- `AssemblyClient.tsx:39–44,83–110`：dirty、saving、部分方向与无效名称保护离开；确认链接离开、pagehide 和卸载调用 dispose。`115–120,133–147`：不完整方向只留 UI，完整方向才入正式任务；保存状态、持久错误/重试、生成按钮禁用与取消入口明确。真实浏览器生命周期/bfcache 没有在本轮运行。
- `assembly-runner.ts:97–126`：来源更新须明确继续捕获快照或重新载入重选，删除/归档拒绝；无隐式母版写入。正式 public gateway `business.ts:982–1043` 的 commit 事务检查来源/input 身份，写 Custom、索引、completed task；本轮 post-write 屏障在 `1035`，实际 abort 在 `990` 中止事务并释放等待。
- `ResumesClient.tsx:40,123–137,238–262`：三类按真实 collection 分派，Custom 正式校验，复制新 entity/result ID 并保留 provenance；R1 `377–406` 固定删除产生的 expected revision，不以最新 meta 授权旧 body 回写。这里只有限源审，没有重跑 Undo 六主题。
- `resume-reference.ts:13–25`、`ApplicationsClient.tsx:686–719`：真实集合重新读取、互斥引用、完整 Custom 历史快照、正式版本升级和 CAS；没有把 Custom 扩为旧 JD/面试母版。新增 URL 只有 task/source UUID；新增代码未读取秘密区、拼 Key/正文 URL 或新增日志/广播载荷。草稿/事务经 gateway，组件没有直接 Dexie 写业务表。

## 三个有限独立阴性主题

实际 AssemblyClient/Runner、公开 BusinessGateway、Dexie/fake-indexeddb；正式 commit 的 `beforeCommit` hook 在真实事务写入后暂停/抛错。通过 `Dexie.currentTransaction` 仅观察测试屏障内三类行；public gateway 查询和后编辑用 `Dexie.ignoreTransaction` 隔离测试 continuation。没有 mock 成功事务、内部取消 flag、domain 组装或共享数据层。AssemblyClient 使用真实组件；确认离开用真实捕获链接处理器和 `window.confirm` 替身，测试在 document bubble 阶段阻止 jsdom 实际导航。没有 Next hooks/thumbnail 替身，也不冒称原生浏览器导航。

| 主题与固定输入 | 实际输出及保留的断言 |
| --- | --- |
| Q1：保存 post-write 暂停，组件“取消当前生成”与确认“返回简历库”两个直接分支；名称 `QUALITY cancel` / `QUALITY leave` | 屏障内实际各 1 Custom、对应 `customResumes:<resultId>` 搜索行、completed task；UI 为“尚未完成”，Saved/编辑入口都没有。两分支 signal 实际 aborted，真实 commit 拒绝，屏障释放前后 Custom=0、搜索命中=[]、task 非 completed、UI 零 Saved，母版整实体深等。取消后 task=draft，离开后保留 saving/validated draft；没有将该 saving 草稿误报为完成资产。 |
| Q2：`QUALITY Retry Stable`、仅技能，第一次实际 post-write `QuotaExceededError("QUALITY post-write quota")`；同 run 重试后延迟已完成提交的返回，再 dispose 旧 runner、恢复 fresh runner 并成功编辑资产 | 首故障 rollback：零资产/索引、task=saving、无 commit、validated result 保留、可见 runner failed。两次提交 task/result/snapshot/inputRevision 深等，重复点击共享 promise，真实 retry completed/资产 rev1。返回仍暂停时旧状态=saving；fresh 恢复 saved，公开 gateway 后编辑成功 rev2。释放旧返回后完整资产（含 meta）深等 rev2 winner，旧订阅零 saved，fresh 再 generate 没有第三次 commit，资产仅 1，母版零写。 |
| Q3：无来源草稿 `QUALITY 同名事实`，只有具体岗位 `QUALITY incomplete role`；卸载、同 task 重新挂载，然后两同名任务仅技能原文生成，第一份有完整销售方向、第二份无方向 | 未完成 draft 不存 source/direction，beforeunload 被保护；恢复 name/task/result 与完整持久草稿深等，部分 UI 方向为空且原文说明已明确 ephemeral，生成禁用、零资产/零 Saved。随后两个不同 task/result 实际生成两份同名 Custom；每份整个 content 深等其 selected 原文 snapshot，skills 深等母版原项，work=[]，facts method，方向只在第一份，fetch=0；母版整实体深等。 |

具体独立身份：Q1 cancel task/result `9c0fc7cc-5a78-4393-8e28-b0d2b7882671` / `306467d9-f19a-40a2-bce6-b79173ccc61d`；leave `01bc2e59-e420-46f0-8eb5-bc40404a09e9` / `d05af06e-319c-45be-9180-353bc2a59566`。Q2 `233e45af-b5cb-4534-9105-6775b9675126` / `7d139ce8-6357-4515-b3e8-9e9e1e5efdfd`，snapshot `a37361ae-57b9-4a4a-ae58-b6d531f4d183`。Q3 task/result 第一组 `eb0dbe7b-3eb5-4f99-8072-a62ea516d1df` / `df5493ed-d715-4af9-a786-18cec63722ff`，第二组 `7b73e0c4-096c-44fc-82ef-33cbb935092f` / `6012534a-b996-4e9e-9897-eda2128507e6`。

首运行与装置错误没有覆盖：

1. `probe-first` native **1，Q2/Q3 通过、Q1 在取消前装置断言失败**。探针错误地读 SearchDocumentRow.collection，正式原类型使用 entityKey；当时实际 Custom/completed task 断言已通过，原完整索引行仍在 results。仅修 Q1 索引断言为精确 `customResumes:<resultId>`，保留其余断言。
2. `probe-q1-corrected` native **0，1 passed / 2 filtered（Vitest 输出为 skipped）**。通过 `--testNamePattern Q1` 只补跑 Q1 两分支；Q2/Q3 沿用首运行的通过证据，没有重复算例。没有使用 `it.skip`、xfail、弱化断言、修改 timeout/生产配置，不能把这次输出写成三例一次全绿。
3. 身份核首 native **1**：自有 git helper `.trim()` 丢掉 `git show` 的一个末 LF，使两 arrow body 之外的文本比对失败；此前 161 support/27 renderer 物理 SHA 和六允许旧源检查已通过。保留 `identity-first.source.mjs/.log/.native.exit`，仅改读取 `git show` 保留末字节后同一身份核 native **0**。首 log/native 文件 UTC last-write 为 `2026-10-11T16:08:08Z`；首脚本先断言固定 HEAD/status，但异常前未输出独立 JSON 起止收据，不伪造缺失的首 duration。修正运行完整 UTC/head/status 在 identity.json。

## 实跑命令、时间与证据

所有命令在本独占树根运行。ignored evidence 根为 `temp/ccr13-assembly-ui-quality/`；每行为执行有首 source/config、完整 raw log、native exit、逐步前后 HEAD/status 与 UTC receipt、阶段完整实体 JSON。作者 572/20 及 SPEC 门禁只作为输入，不计为本 reviewer 独立执行。

| 命令 | native exit / 实际结果 | UTC / 进程秒 |
| --- | --- | --- |
| `pnpm.cmd --filter @jdlens/web exec vitest run --config ../../temp/ccr13-assembly-ui-quality/probe.config.mts` | 1；Q2/Q3 通过，Q1 apparatus 失败 | `2026-10-11T16:03:22.6085462Z` → `16:03:32.5540308Z`；9.683s |
| 上述命令加 `--testNamePattern Q1` | 0；1 passed、2 filtered；Q1 两直接分支通过 | `2026-10-11T16:05:01.5164167Z` → `16:05:11.8555942Z`；10.058s |
| `pnpm.cmd --filter @jdlens/web run lint` | 0；ESLint | `2026-10-11T16:05:59.7762344Z` → `16:06:06.9887276Z`；6.938s |
| `pnpm.cmd --filter @jdlens/web run typecheck` | 0；tsc noEmit | `2026-10-11T16:06:45.3901599Z` → `16:06:56.3749592Z`；10.715s |
| `node temp/ccr13-assembly-ui-quality/identity.mjs`（修正后） | 0；边界与 SHA/AST | identity.json `16:08:39.854Z` → `16:08:40.891Z`；UTC 日期同上 |

探针原路径为 `apps/web/temp/ccr13-assembly-ui-quality/probe.test.tsx`。执行结束后将该 ignored 文件原样移至 evidence 根的 `probe-final.source.tsx`，避免将审查装置纳入 Web 正式 lint/typecheck 输入。复现时复制该 final source 回原路径，再运行上述 config；config 首/修正 SHA 相同。没有修改 tsconfig 或 eslint 配置。`run.ps1` 保存原生命令结果，不把 native stderr warning 提升成 shell 中断。

关键 SHA256：

- 首 source `4a65ea2aac6a701010491e2bb305726dffe042dce63b496f63e1268f4ddee2ea`；首 config `c02164bde0b02f84fdf591ac96a5400c2c88c999aa3c476332bf7511f3492531`；首 log `d4c56999ff11dd9a24c9d370fce5d13c133cbd8e4710687ceb7d9a7c6a10d16f`；首完整 results `a3e55e8edb372865dc8f239f8e8eed86dfc30fa593fcd02a519fc44f8a706e21`。
- Q1 修正 source `4b06a547d9e72a041f9e38bd0936b658bcd04266d3e2d6eb57be05f3718c8a46`；修正完整 results `33f6872af00e3e6ba0ff660ccecbf2e8b66b4a8566e2c6f28cd11cde3ece4f7a`。
- 身份首失败 raw log `ca1da103b8129769ca8ab8b31165490897b5a5feee7b37adf1ec21a54afbca56`；修正 identity.json `9f3ccb0ccf3512aa9f6d013292a5d9563a2c60f428541f1fa4654799bdeb2908`。

所有输出完成后一次生成 `evidence-manifest.json`，只 hash 已关闭的 artifact，不包含 manifest 或正在输出的 logger；首错误/原结果不覆盖。报告提交后的 exact HEAD/clean/only-report/source-zero-diff 收据另为 `final-receipt.json`，一并进入最终 manifest。

## 独立边界核与未运行

读取 root 只读 baseline 清单，再独立重算物理 SHA、git diff 与 TypeScript AST：1304 既有 source 中 1298 保持，六已有允许文件差异完全匹配 Task6；对作者 final 的 apps/packages/scripts/锁/root 配置零 diff，工作源零 diff。旧 162 test/support 中只单列获批 library 例外，**另外 161 SHA 全同**；27 renderer/PDF/template 路径物理 SHA 全同；冻结 contracts tree `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。

library 原物理 SHA `e82c4d5d2fbfd62ec8b1fa27105b9d2078a4c7ec4bb62428267872f708ff63b2`，当前 `9dfd5a7c7d3045fdcff8c99bc7f802ccc63d23afcdc872424198110c8648f0cb`。独立 AST 只接受批准 list/get 两个 arrow body 三集合分派表达式；表达式外全部字节（仅统一 LF/CRLF）相同，所有原断言/fixtures/其余 mock 未改。不将唯一获批例外写成“全部旧测试 SHA 相同”。

NOT RUN：完整 Web test/build、root check/contracts generate、旧前置矩阵、SPEC Undo 六主题、真实 browser/跨 tab/三视口/键盘/axe/Navigation API/bfcache/刷新、真实 PDF/ZIP、服务/Provider/付费 Key、Task7–9/完整 AS-01–20。Web 无独立 test:contract script。本轮只完成派工的阴性主题及 lint/typecheck；完整门禁和真实用户界面由 root 负责。

只提交本报告的 Conventional 本地提交；提交后源对作者及受测 HEAD 零 diff、only-report、clean 精确身份后 STOP。新 A/B=0 仅表示本次有限审查未发现新增问题，不等于整个新功能完成或 main 已接受。
