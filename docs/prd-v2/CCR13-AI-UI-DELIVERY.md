# CCR-13 Task8：可选 AI 界面交付候选

日期：2026-10-12。作者 `/root/resume_assembly_ai_ui_author`。状态：**CANDIDATE / clean 交付后 STOP，等待独立 SPEC、QUALITY 与 root 复核**。本文只记录实现与实跑证据，不裁决 PASS / REVIEWED，不启动 Task9。

## 精确身份与边界

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-ai-ui/JDLENS-V2`。
- 独占分支：`codex/resume-assembly-ai-ui`；clean 起点 `b289b303ea41f2e8376380b80cca04d1461e683c`。
- 生产提交：`fac601ebbcddf02ce96362566d57df25a55d4dde`，`feat(web): add optional direction AI resume assembly`。
- 自有测试与四 gate 的精确受测 HEAD：`922dcd0ad2dd8e80b3bde3853fc771feed6fd124`，`test(web): verify assembly AI lifecycle and isolation`。
- 本报告另作 Conventional 文档提交；最终候选完整 HEAD 由交接与 `candidate.json` 给出，生产/测试相对受测 HEAD 零 diff。

正式任务依据主仓 ASSIGNED 的 `CCR13-AI-UI-IMPLEMENTATION-PROMPT.md`，没有把作者树历史 PREPARED 提示词或主持文档改写为当前状态。使用 P00 PRD、Frontend TRD、冻结报告、获批决策、组装 PRD/CCR13 与正式生成/current DTO。Task1–7 已接受；本任务没有重启 EC、admission、Toast 或其他已关闭审查。

只改三个生产文件：assemble 的 `AssemblyClient.tsx`、`assembly-runner.ts`，新增 `assembly-ai.ts`。新增三个自有测试：`assembly-ai-runner.test.ts`、`assembly-ai-ui.test.tsx`、`assembly-ai-key.test.ts`。加本文共七条允许路径。API、contracts、client、domain、local-data、其他 UI、旧测试/断言、锁、配置、路由 page 与主持记录全部零 diff；没有操作其他工作树、main、merge、push、服务、browser、部署或付费 Provider。

## 实际接线与用户行为

1. 原第一屏名称/来源/整卡选择及“按原文生成并保存”保持。方向与 AI 各自为可展开区域；填写方向、展开区域、跳过 AI 都不发请求。事实按钮明确把任务 method 切回 `facts`，丢弃旧 AI exchange 后走正式验证/自动保存，不把失败的 AI 自动伪装成原文成功。
2. “获取内容建议”发送完整本次捕获母版的合法 snapshot、source 和 availableItems。生成建议只在瞬时 UI 显示。正式 Schema、任务/result/inputRevision/snapshot 身份、唯一 scoped locator、RFC6901 path、同卡 evidence item/source/quote/Unicode range 全部核对后才提供采用按钮。未操作前 checkbox 零变化；忽略关闭不改选。“采用选择建议”明确替换当前卡片勾选，summary 保持，可继续调整。展示真实卡片名称、理由和原文证据，不要求用户理解 UUID。
3. “按方向生成并保存”在本次点击捕获 provider/config/model/client，run 分配 AbortController 与 requestId。`prepareAssemblyRewrite` 只构造已选原文 snapshot 与预固定 allowedTargets / source→snapshot→target mapping。正式 `startAssemblyRequest` 先持久化并重核请求身份，再调用 API13 complete JSON。成功 envelope 的 requestId/provider/model 也需匹配。
4. 完整 response 交给既有 `validateAssemblyTask`，由真实 domain 整份校验原文、证据、mapping 和事实；只有 validatedResult 才进入 `commitAssemblyTask`。同一 resultId 原子提交资产、搜索、completed task。只在实际事务完成并读取 completed 后显示已保存，不强制预览/逐项审核；原 JD 工作台逐提案审核未改。E3 问题与 warnings 显示为不加入简历的提示，未改写的可选字段明确保留原文。
5. 输入选择/方向/名称/母版变化、取消、离开、下一 AI run 和配置变化立即使旧 epoch 失效并 abort。保存事务接同一个 signal，下一 CAS 只等已经中止的保存回滚，不等忽略 AbortSignal 的 Provider。旧 response 不能创建资产或显示 Saved；正常生成中表单仍可编辑。重复相同 run 点击共享正在进行的 Promise，成功任务不再生成第二资产。
6. AI 错误、429、断网、截断/错 mode、事实拒绝保留名称/方向/选择，错误区域持续存在，提供明确 AI 重试与主动原文入口。Provider 原始正文/异常 stack 不进入 UI。已验证 saving 草稿的“重试保存已验证草稿”只提交同一 requestId/resultId，不重跑 AI；“按方向生成并保存”是另一明确新请求。恢复 generating/validating 显示中断，恢复 saving 显示保存重试，均不自动调用 Provider。completed 恢复不覆盖后来人工编辑的资产。
7. 来源更新提示继续捕获快照或重载重选，确认当前 revision 后事务内再次检查。来源删除/归档明确提示并保留输入。旧来源 availability check 迟到不污染用户已选新母版；来源失效清除旧建议。采用建议/重载的异步保存不再整页 hydrate，避免覆盖期间新输入。
8. `assembly-ai.ts` 只调用既有秘密区入口。每次捕获配置创建正式 client 的请求级 auth callback；Key 读取前后检查同一 masked config ID/updatedAt/model/provider/baseUrl，缺 Key 不 fallback 到另一配置。Key 只作为 client 的临时 Authorization 值，不进入 provider DTO、任务、URL、正文或业务备份。配置事件同步 invalidate；等 Key 时 config 改变或 signal abort 后零 HTTP。

没有共享 DTO 副本、第二任务表、私有持久 capability、AI 回写母版或自定义版本冒充母版。建议、提示、retryMode 是路由级 UI 协调状态；持久值仍只由 generated ResumeAssemblyTask 和 gateway 管理。表达能力沿用已接受的保守完整分句 grammar，不宣称通用同义词改写或翻译保证。

## 有限真实测试与红绿记录

新增 **39** 项：runner 28、真实组件 7、请求级 Key 4。原 facts runner 7 + 组件 4 直接回归均不改断言；定向总数 **50**。完整 Web 中旧 582 + 新 39 = 621，没有把重跑计为新增主题。

测试使用真实 generated client / strict validator、真实 domain、公开 BusinessGateway / SecretsGateway；外部 Provider 只在 fetch 层返回完整合成结果或故障，真实组件不 stub runner。事务测试在 fake-indexeddb 的真实 Dexie TX 使用已有 beforeCommit hook 暂停并实际 abort，检查资产/索引/completed 均未落入。Key 测试使用独立秘密数据库与临时合成 Key。它们不是真实端口 HTTP、原生浏览器 IndexedDB 或厂商验收。

`temp/ccr13-ai-ui/` 保全完整日志与对应 native `.exit`，失败未覆盖：

| 日志 stem | native / 实际结果 | 含义 |
| --- | --- | --- |
| `red-runner` | 1；19 failed | 原 runner 没有建议/方向生成/保存重试方法，真实用例失败。 |
| `red-ui` | 1；4 failed | 原真实组件没有两 AI 按钮及所需流程。 |
| `green-runner-attempt1` | 1；5 failed / 21 passed | 自有 proposal fixture 错用了旧字段导致 4 新失败（含未进入暂停点的 timeout）；另原 captured-source 断言抓到初版 launch 清空确认 revision。原件/类型诊断保留，修 generated mapping/evidenceLevel 和生产确认保留，不改旧断言。 |
| `green-runner-attempt2` | 0；26 passed | 当时新 19 + 原 7。 |
| `green-component-attempt1/2` | 各 1；3 failed / 31 passed | 自有装置未展开 details、采用后查询已移除说明、React 尚未 render 即查询；并复现 launch flush 后错误 dirty 标记导致错误重试入口错分。只修自有操作时序和生产 dirty 收口。 |
| `green-component-attempt3` | 0；34 passed | 当时新 UI 4 + runner 19 + 原 11。 |
| `red-evidence-notices` → `green-evidence-notices` | 1；2 failed / 4 passed → 0；6 passed | 缺 range 原文显示与未改写字段提示；实际组件红绿。 |
| `supplemental-attempt1` | 1；7 failed / 22 passed | 自有 fixture 目录错 4、search 参数错 2、误用 delete API 1；均装置失败，不算生产漏洞。修为正式文件路径/公开 API，原件保留。 |
| `red-stale-ui-source` → `green-stale-ui-source` | 1；2 failed / 31 passed → 0；33 passed | 采用完成 hydrate 覆盖新输入、来源更新仍显示旧建议；真实红绿与当时生产/test 原件在 `red-stale-sources/`。 |
| `red-source-diagnostic` | 1；1 failed / 26 passed | AI 前来源归档误显示通用错误，后修为明确来源提示。首源/test 原件保留。 |
| `red-late-source-check` | 1；1 failed / 27 passed | 旧来源 availability check 迟到污染新来源状态，后按 epoch/source 身份保护。首源/test 原件保留。 |
| `targeted-final` | 0；50 passed | 最终 39 新项 + 原 11，包含技术/销售合法表达、work3→snapshot0、未知建议/错引用/错 mode、严重后项虚构整批拒绝、迟到/新 run、实际保存中 input/cancel/dispose、stable ID retry/recovery、来源更新/删除/归档和母版零写。 |
| `baseline-red-replay` → `baseline-replay-green` | 1；35 failed → 0；35 passed | 用 Git 精确 b289 原 runner/组件与同一最终 runner28/UI7断言重放；首源、当前 source/test SHA、HEAD/status/native receipt 封存，随后逐字节恢复 green，对 922 源零 diff。同主题对照，不加主题数。 |

初始红日志/退出码真实保留；初始未另封存自有 test 首版字节，不把后来的 baseline replay 冒称当时首版原件。baseline replay 是封存可复现的同断言红绿补证。Key4 是最终追加请求级边界正反控，没把 fixture ENOENT 冒称业务红。

类型检查中还保留 `typecheck-attempt1`（自有旧字段、生成 nonempty tuple构造）、`typecheck-precommit`（卡片 category union flatMap推断）失败；修用正式类型与兼容 union 的查找，没有手写 DTO 或放宽类型/validator。pnpm recursive exec 失败尾部有 `Command "vitest" not found` 包装提示，实际 Vitest 已执行；判断依前面的真实案例栈和 native exit。没有 skip/xfail/todo、旧断言或超时预算改动。

## 精确 clean HEAD 的 Web 四 gate

全部从上述工作树根串行运行 `pnpm --filter @jdlens/web run <gate>`，每步前后同一 `922dcd0ad2dd8e80b3bde3853fc771feed6fd124`，原 status 均空。`final-*.log/.exit/.receipt.json` 含完整输出、真实 native exit、UTC 起止/耗时、HEAD/status和log SHA。

| gate | native | 实际进程耗时 | 结果 |
| --- | --- | --- | --- |
| lint | 0 | 5.879s | ESLint |
| typecheck | 0 | 6.746s | TypeScript noEmit |
| test | 0 | 47.132s | 59 files / 621 passed，无 unexpected、skip 或 unhandled |
| build | 0 | 97.459s | 正常 next build --webpack，20/20 静态生成，assemble 动态路由保留 |

`NEXT_PUBLIC_JDLENS_API_BASE`、`NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED` 都未设置，应用没有 `.env` 文件；见 `normal-build-environment.json`。没有 E2E 特殊 build 或 mock 开关。既有 JSDOM navigation 未实现、Node localstorage/deprecation 提示原样保留，不宣称日志完全无 warning。offline frozen install 实际 native0，lock零变。Web无独立 `test:contract` script，generated JSON契约验证已在自有runner/Key测试真实执行，不虚报不存在的命令。

## 身份证据与交接

`precommit.sources.json` / `tested-head.sources.json` / `restored-after-replay.sources.json` / 最终 `candidate.sources.json` 记录实际文件的绝对路径、物理SHA256、长度、LinkType/Target、Git目录与唯一树身份，以及允许清单、禁区diff/untracked与只读包tree；报告前1874件，报告后1875件。contracts tree始终 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，其他上游包tree亦保持。最终 `candidate.json`、`artifacts-manifest.json` 给出精确候选/受测HEAD、七路径diff、对受测源码零diff与全部原件SHA/大小，报告不能替代这些实际 receipts。

NOT RUN：作者未运行 root 全仓 `pnpm run check` / contracts generator或完整contracts gate、实际API13端口 HTTP、真实厂商/Key、browser/E2E/完整AS01–20、三视口/axe/屏幕阅读器、十五模板真实PDF、原生多tab/备份全矩阵、Docker/Linux/部署、最终视频。上述由独立审查/集成与Task9继续，不以组件stub输出来冒称浏览器通过。未发现需要越界修复的上游缺口；没有更改已接受的事实校验。

作者报告提交且核 clean 后 STOP。独立 SPEC → QUALITY → root 的有限真实HTTP/UI、视觉、门禁和main接受尚待；生产作者不替它们裁决。
