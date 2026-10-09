# JDLens V2 集成状态与恢复记录

> 最后更新：2026-10-09（Asia/Shanghai）
> 本轮继续：2026-10-09（Asia/Shanghai），最新执行状态见日志末段。
> 维护者：JDLens V2 集成负责人  
> 用途：这是会话压缩、窗口切换或模型更换后的**单一项目恢复入口**。它记录事实状态，但不覆盖 PRD、批准的决策日志或冻结契约。

## 0. 主持人身份与不可丢失行为

- 新主持人或替代模型必须先阅读 `AI-PROJECT-HOST-HANDBOOK.md`；它定义稳定的主持、恢复、审核、合并与沟通规则，本文继续作为动态项目状态的唯一入口。
- **2026-09-29 主持人交接**：用户已明确任命新的 GPT 会话接任 JDLens V2 项目主持人 / Director / 集成总负责人；此前 GPT 5.6 Sol 的主持职责结束。新主持人身份跨上下文压缩、窗口恢复、长时间暂停和模型替换持续有效，只有用户明确改派才会变化。
- **临时任命已结束（2026-09-10）**：用户于 2026-09-04 将项目主持人 / 集成总负责人临时改派给 Kimi K3，2026-09-10 明确收回并交还 **GPT** 主持。Kimi K3 任期内完成 Backend M5 R1 复审与合并、Frontend M2 R1 复审与合并、Frontend M3/M4 远端+本地开发通道与两轮首轮深审及合并（详见 §12）。交接快照见 `docs/prd-v2/HANDOVER-2026-09-10-KimiK3-to-GPT.md`。该变动只改变角色持有人，不改变本文、`AI-PROJECT-HOST-HANDBOOK.md`、权威顺序、审核门槛或 Git 纪律。
- **历史利益冲突已关闭**：Frontend M2 与 Frontend M5 的功能实现和独立复审均由不同会话隔离完成，候选已复审并合入 `main`。该例不改变后续发布验收仍须独立取证、不得由交付摘要代替集成裁决的规则。
- 当前新任 GPT 主持人负责计划、工作树编排、独立复审、集成，以及发布前路线、用户 UAT、跨栈/迁移/浏览器/无障碍/性能/安全/部署验收与发布门槛裁决；RS3 原功能所有者 Kimi K3 因额度耗尽暂停。用户随后将 RS3 续作独占权从交接对话中的 Codex 改派给新建的 **GPT-6 Sol 专用功能对话**；原交接对话不再写 RS3，主持人不在该功能树实施。后端功能历史归属 GPT 5.6 Terra。**专项历史例外：用户于 2026-09-18 将 RS2 前端实现临时改派 Terra，Sol 独立复审；该例外不授权 Terra 同时修改后端。**
- 主持人负责路线编排、工作树和责任边界、候选独立复审、返修裁决、合并决策、下一里程碑启动与本文件维护。Kimi、Terra 或其他功能模型的自报结论均只是候选证据，不能替代主持人的集成裁决。
- 压缩或记忆不确定后，先停止写操作，完整读取 `AGENTS.md` 与本文，再核对 `main` 和全部 worktree 的 HEAD、status、branch；以实时 Git 和已验证报告修正摘要，不按摘要直接继续。
- 未提交改动只表示“进行中”；功能模型说 PASS 只表示“等待复审”；工程门禁全绿不等于产品/安全验收通过；未记录到本文并提交的关键状态不视为可靠交接完成。
- 主持人不得擅自修改活跃功能模型的工作树，不得因压缩重复已完成工作，不得在前置里程碑未集成通过时启动后续里程碑，也不得未经用户授权 push 或扩大外部影响。
- 对用户给出下一动作时使用直白格式：明确“谁、在哪个目录、发送什么、完成后停在哪里”，并说明当前禁止动作。

## 1. 恢复协议

任何接手集成负责人的模型必须按顺序执行：

1. 进入 `C:\Users\KAIR\Desktop\JDLENS-V2`，确认当前分支是 `main`。
2. 完整阅读 `AGENTS.md` 和本文。
3. 按需阅读 PRD、对应 TRD、冻结报告、决策日志和当前里程碑交付报告。
4. 运行 `git status --short`、`git worktree list`、`git branch -vv`，以实时 Git 状态校验本文。
5. 不因聊天摘要与本文冲突而直接修改仓库；先以 Git、测试结果和交付报告取证。
6. 集成、复审、建新工作树、关闭里程碑或发现阻塞后，更新本文并提交到 `main`。

权威顺序：

`PRD > 已批准决策日志 > 冻结共享契约 > TRD > 已验证实现 > 本状态文件 > 聊天摘要`

## 2. 仓库身份

### 2.1 V2 权威仓库

- 路径：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 分支：`main`
- 最近专项集成代码点：`7eacf2b`（A01–A10及B01/B02均已独立复审、合并、主线回归关闭；最终受测主线`fc07557`，冻结检查及五阶段0cached、完整Chromium171普通通过+T21a一个预期失败、0skip/0unexpected已完成；最后Chrome/Edge离线增量4/4、真实MV3两probe及正常production build也通过；本地合成试用门槛完成，公开发布仍待真实环境验收）
- 当前 HEAD：以 `git rev-parse HEAD` 为准；状态记录提交会位于上述代码基线之后
- 远端：`origin -> https://github.com/KAIR38324/jdlens-v2.git`（**私有**，2026-09-04 经用户授权由主持人用 gh 创建；仅推送 `main`，用于网页端 Kimi 远端 agent 开发 Frontend M3+；禁止推送功能分支以外的内容前须经授权，旧仓库 `jd_lens` 与 V2 无关且禁止参考）
- 当前状态：干净
- 冻结契约版本：`2.0.0`
- 冻结规模：12 APIs、107 Schemas、118 fixtures

### 2.2 禁止作为 V2 实现来源的旧/救援仓库

- 路径：`C:\Users\KAIR\Desktop\JDLENS`
- 分支：`codex/rescue-mixed-20260815`
- HEAD：`2726463`
- 远端：`origin -> https://github.com/KAIR38324/jd_lens.git`
- 规则：这是旧项目/救援仓库。V2 模型不得读取、参考、复制、包装、迁移或复用其中的业务代码、组件、路由、Prompt、Schema、错误处理或视觉。

## 3. 当前工作树与所有权

2026-10-09 经用户授权，桌面23个已完成开发/修复/复审工作树已移除。清理完成时为 **12棵（主仓 + `.codex/worktrees` 内11棵）**；随后用户启动 UX 专项目标，新增两个作者树及一个隔离复审树，目前 **15棵**，新所有权见末段 UX 专项日志。三个历史dirty证据树原样保留。以下表格为清理后历史核验结果，旧桌面目录不得按历史日志重新续写。

移除清单、原分支/HEAD和恢复方式见 `WORKTREE-CLEANUP-2026-10-09.md`。所有原分支和tag仍保留；ignored测试证据与Git bundle已归档到主仓 `temp/worktree-cleanup-20261009/`，未提交缓存或证据原件。

| 路径 | 分支 | HEAD | 当前状态 |
|---|---|---|---|
| `C:/Users/KAIR/Desktop/JDLENS-V2` | `main` | `95f31a2` | 清理核验基线；文档提交后HEAD以Git为准；本地试用版本 |
| `C:/Users/KAIR/.codex/worktrees/pre-uat-luna-api/JDLENS-V2` | `codex/pre-uat-luna-api` | `935010d` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/pre-uat-luna-suite/JDLENS-V2` | `codex/pre-uat-luna-suite` | `0a0b3a4` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/pre-uat-luna-workflow/JDLENS-V2` | `codex/pre-uat-luna-workflow` | `651f729` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/pre-uat-qa/JDLENS-V2` | `codex/pre-uat-qa` | `e6020c9` | 只读历史证据；原有未提交内容保全 |
| `C:/Users/KAIR/.codex/worktrees/qa1-a01-unsaved-leave/JDLENS-V2` | `codex/qa1-a01-unsaved-leave` | `720d08f` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/qa1-a02-api04-uuid-facts/JDLENS-V2` | `codex/qa1-a02-api04-uuid-facts` | `e26cd89` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/qa1-a03-interview-partial-recovery/JDLENS-V2` | `codex/qa1-a03-interview-partial-recovery` | `834e674` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/qa1-a04-application-history/JDLENS-V2` | `codex/qa1-a04-application-history` | `1a8df51` | 已完成的只读历史工作树；干净；无活跃功能写权 |
| `C:/Users/KAIR/.codex/worktrees/rs3-review/JDLENS-V2` | `HEAD` | `341dac0` | 只读历史证据；原有未提交内容保全 |
| `C:/Users/KAIR/.codex/worktrees/uat-a01-review/JDLENS-V2` | `HEAD` | `56da57f` | 只读历史证据；原有未提交内容保全 |
| `C:/Users/KAIR/.codex/worktrees/uat-a01-sse-cors/JDLENS-V2` | `codex/uat-a01-sse-cors` | `56da57f` | 已完成的只读历史工作树；干净；无活跃功能写权 |

所有权规则：

- 一名功能作者只拥有一个分支和一个工作树；后续新任务使用新的独立工作树。
- 主仓由当前项目主持人/集成负责人独占维护；本次只更新清理与集成文档，不授权新功能扩展、push、部署或发布。
- 功能模型不得切换分支、操作main、创建额外工作树、push或合并；交付后只提交候选和报告，由集成负责人独立裁决。
- 历史树只读，不据旧候选或旧权限自动恢复开发。
- 原测试作者与生产修复作者分离，仅集成负责人独立复审并在main记录PASS/合并。
- 并行分支若同时改pnpm-lock.yaml，第二个合并由集成负责人依据组合manifest重新生成验证，不盲选任一侧版本。
- 今后新增过程工作树优先放在 `.codex/worktrees`，避免再次堆积桌面。

## 4. 里程碑状态

| 工作项 | 状态 | 集成结论与证据 |
|---|---|---|
| Contract M0 | **PASS / FROZEN + CCR-12 ERRATUM** | `2.0.0`；12 APIs、107 Schemas、118 fixtures；API-09/11/12 EvidenceRef fixture 来源绑定已作非破坏性勘误，见 `M4-Contract-Decision-CCR12-Evidence.md` |
| Frontend M0 | **PASS / MERGED** | `codex/frontend-m0` 已快进合入 `main`；收口 HEAD `e58b488`；见 `M0-Frontend-Delivery-Report.md` |
| Backend M1 | **PASS / MERGED** | API-02、Provider/Prompt、SSE/取消、安全与隐私基线已进入 `main`；报告在 `82b9d54` 关闭为 PASS |
| Frontend M1 | **PASS / MERGED / FEATURE-COMPLETE** | R4 候选 `6e52db1` 关闭最后两项数据丢失竞态，并以 merge commit `9d06892` 合入 `main`；合并后冻结契约、强制无缓存根门禁和定向 Playwright 全绿。见 `M1-Frontend-Integration-Review-R5.md` |
| Backend M2 | **PASS / MERGED** | 候选 `60bc63b` 已通过五审并以 merge commit `2569d04` 合入 `main`；合并后冻结契约检查与强制无缓存根门禁再次全绿 |
| Frontend M2 | **PASS / MERGED / FEATURE-COMPLETE** | R1 候选 `af522e2` 定向复审确认 M2-FE-A01～A04 全部关闭，以 merge commit `c667793` 合入 `main`；合并后冻结契约、强制无缓存根门禁（全部 0 cached）与全量 Playwright 59/59 通过，工作区干净。见 `M2-Frontend-Integration-Review-R2.md` |
| Backend M3 | **PASS / MERGED / FEATURE-COMPLETE** | 候选 `076b853` 已关闭三项登记 A 类事实安全阻塞，并以 merge commit `42d3206` 合入 `main`；合并后冻结契约与强制无缓存根门禁再次全绿。见 `M3-Backend-Integration-Review-R5.md` |
| Backend M4 | **PASS / MERGED / FEATURE-COMPLETE** | 候选 `4b8aa77` 已关闭最后的 M4-A03-E1，并以 merge commit `0faed6f` 合入 `main`；合并后定向测试、eval、冻结契约及强制无缓存根门禁全部通过。见 `M4-Backend-Integration-Review-R3.md` |
| Backend M5 | **PASS / MERGED / FEATURE-COMPLETE** | R1 候选 `f658f80` 定向复审确认 M5-A01～A04 全部关闭（独立探针实测），以 merge commit `cb564cf` 合入 `main`；合并后冻结契约、91/91 tests、49/49 contract tests 与强制无缓存根门禁全部通过。Docker 容器 smoke 因本机无 Docker 未执行，保留为 `RELEASE-READY` 发布门槛。见 `M5-Backend-Integration-Review-R2.md` |
| Frontend M3 | **PASS / MERGED / FEATURE-COMPLETE** | 远端候选 `a82080d` 首轮深审零 A 类（见 `M3-Frontend-Integration-Review.md`），以 merge commit `6d3503b` 合入 `main`；主持人顺手以集成修复 `149dc0c` 关闭 M3-FE-B2（pdftotext `-enc UTF-8`），合并后真实 main 冻结契约 PASS、强制无缓存根门禁全绿（0 cached）、全量 Playwright **75/75**。剩余 B1/B3/B4 + C1～C7 留 §8.3 |
| Frontend M4 | **PASS / MERGED / FEATURE-COMPLETE** | 本地候选 `6a3af07` 首轮深审零 A 类（见 `M4-Frontend-Integration-Review.md`），以 merge commit `677eb18` 合入 `main`；集成修复 `b53066d` 对齐报告性能数字。合并后真实 main 冻结契约 PASS、强制无缓存根门禁五段全绿（0 cached）、全量 Playwright **94/94**。M4-FE-B1 + C1～C7 + 三条 DR 候选留 §8.3 |
| Frontend M5 | **PASS / MERGED / FEATURE-COMPLETE** | R3 候选 `2adf937` 以明确结果白名单与取消互斥关闭最后的 M5-FE-A02-E1；独立定向复审 `CLEAN / PASS`。以 merge commit `051cdec` 合入 `main`；合并后冻结契约、真实 API smoke、强制无缓存根门禁、Web standalone 与 Playwright **101/101** 全部通过。见 `M5-Frontend-Integration-Review-R4.md` |
| Resume Studio D1 | **DESIGN GATE PASS / USER VISUAL APPROVED / MERGED** | 用户看过联系表与压力场景后明确同意审美方向；主持人核对 43 张正式证据图、15 模板四数据集完整性、禁区零改动，整合时剔除候选中的越界/临时调试产物，不改 Kimi 原工作树；以 merge commit `81bc603` 本地合入 main。合并后冻结契约和 `TURBO_FORCE=true pnpm run check` 全绿（全部 0 cached）。D1 是设计批准，生产实现仍按 RS1～RS4 分阶段交付、Sol 独立复审；当前 RS2 Terra 专项例外不改变 D1 审美归属或 RS3 Kimi 归属。UAT-A01 后端阻塞未因此关闭。 |
| Resume Studio RS1 | **PASS / REVIEWED / MERGED / FEATURE-COMPLETE** | R1 候选 `7b3b8d3` 关闭 A01/A02，以 merge commit `4863527` 本地合入 main；合并后冻结契约、强制无缓存根门禁（0 cached）、RS1 Chromium 15/15 及主工作区清洁均通过。加载期短暂版式闪动记为非阻断 RS1-B01。见 `RS1-Resume-Studio-Integration-Review-R2.md`。RS2 已准备，RS3 尚未启动；UAT-A01 后端阻塞仍独立存在。 |
| Resume Studio RS2 | **PASS / REVIEWED / USER VISUAL APPROVED / MERGED / FEATURE-COMPLETE** | 用户于 2026-09-21 确认 UX R2 手感，主持人将 Terra 候选 `7ad5002` 以 merge commit `9eb226a` 本地合入 main。合并后冻结契约 12/107/118、`TURBO_FORCE=true pnpm run check` 全阶段成功且 0 cached、RS1/RS2/视觉无障碍 Chromium 27/27、`git diff --check` 与主工作区清洁全部通过。见 `RS2-Resume-Studio-Integration-Review-R3.md`。RS3 可从该已验证基线启动；UAT-A01 后端阻塞仍独立待办。 |
| Resume Studio RS3 | **PASS / REVIEWED / USER VISUAL APPROVED / MERGED / FEATURE-COMPLETE** | 用户于 2026-09-30 确认正式生产视觉；Sol 最终候选 `341dac0` 关闭 A01/B01/B02，以 merge commit `6d61d43` 本地合入 main。first-parent diff 仅 Web 与 RS3 自有报告。合并后真实 main 冻结契约 12/107/118、强制无缓存根门禁五阶段零缓存、`build:e2e` 和 RS1/RS2/RS3/视觉无障碍 Chromium 35/35 全部通过；主工作区干净。见 `RS3-Resume-Studio-Integration-Review-R2.md`。RS4 尚未启动；未 push、部署或发布。 |
| UAT-A01 跨域 SSE CORS | **PASS / REVIEWED / MERGED / CLOSED** | 原修复 `9533ebc` 以 `88f4011` 合入；E1 定向返修 `56da57f` 以 `b76d8cc` 合入。主持人独立真实 JD 页面与双 Origin 浏览器反例通过，允许来源 JS 可读契约版本并呈现 `PROVIDER_UNAVAILABLE`，拒绝来源仍被拦截。真实 main 冻结契约、强制零缓存根门禁五阶段和 real API smoke 通过。见 `UAT-A01-Backend-Integration-Review.md`。 |
| 试用前 Luna / 全项目QA | **PASS / REVIEWED / LOCAL TRIAL READY** | 最终main fc07557冻结2.0.0/337文件零变、五阶段零缓存、完整172项＝171普通通过+T21a一个预期失败，0skip/0unexpected/0flaky；真HTTP7组合/27调用及smoke10、官方prod audit0。T21a与ARCH-SSE-01仍为明确B纵深风险，未伪计普通PASS。最后Chrome/Edge离线4/4、真实MV3两probe及production build均exit0，中文报告和32T/14F/12NFR矩阵已交付；非公开发布通过。 |

RS3 的独立技术复审、用户视觉确认与真实 `main` 合并后复测均已完成；UAT-A01 已关闭，QA1-A01 的已登记两条离开路径已关闭。本轮Luna缺口补测、独立A类修复/复审、主线全量/真实API/跨浏览器回归与中文交付均完成，可按验收报告开始本地合成数据试用；`FEATURE-COMPLETE` 仍不等于 `RELEASE-READY`。

## 5. 已验证的基线

### 5.1 Frontend M0 合并后主分支

在 `main@e58b488` 上执行并通过：

- `pnpm --filter @jdlens/contracts run check`
- `TURBO_FORCE=true pnpm run check`
- lint：8/8，0 cached
- typecheck：14/14，0 cached
- test：14/14，0 cached
- test:contract：8/8，0 cached
- build：7/7，0 cached
- `git diff --check`
- 生成的 `schemas-bundle.json` 存在
- 工作区干净

`82b9d54` 相比该已验证代码基线只更新 `M1-Backend-Delivery-Report.md` 的验收结论，没有修改业务代码或契约。

### 5.2 Backend M2 工作树起点

在 `codex/backend-m2@82b9d54` 上执行并通过：

- 契约检查：12 APIs、107 Schemas、118 fixtures、breaking check PASS
- `apps/api` lint PASS
- `apps/api` typecheck PASS
- `apps/api` test 13/13 PASS
- `apps/api` test:contract 10/10 PASS
- `apps/api` build PASS
- 工作区干净

### 5.3 已关闭的关键缺陷

- contract-client 生成链已移除动态时间戳并具备字节级确定性验证。
- local-data 已封闭 raw Dexie/secrets 公共逃逸口。
- 数据迁移已使用事务外预检查点 + 事务内原子升级的两阶段恢复协议。
- Turbo `typecheck/test/test:contract` 已依赖同包 `build`，消除生成目录并发删除竞态。
- `turbo.json` outputs 已追踪真实 `src/generated/**`。

### 5.4 Backend M2 首轮集成复审

`codex/backend-m2@010d92f` 的提交范围符合所有权边界，工作树干净，且以下现有检查通过：

- 冻结契约检查：12 APIs、107 Schemas、118 fixtures、breaking check PASS
- `apps/api` test：41/41 PASS
- `apps/api` test:contract：19/19 PASS，API-02 无回归
- `packages/contracts/**`、`apps/web/**` 和共享包零改动

现有测试通过不等于集成通过。独立读取和变异验证确认以下阻塞项：

1. API-05 将 200,001 字符正文静默截断为 200,000 字符后返回成功，违反“超限失败，不截断成成功”。
2. API-05 的 301 字符标题进入响应契约校验后变成 `500 INTERNAL_ERROR`，没有确定性边界处理。
3. `allowDevelopmentLoopbackHttp` 实际放行任意 HTTP 公网主机、IP literal 和非标准端口，并非仅放行开发环回地址。
4. PDF 主动内容防护仅依赖原始字节正则；合法 PDF Name hex escaping（如 `/Java#53cript`、`/Embedded#46ile`、`/Laun#63h`）可绕过。
5. AI 第二次“结构修复”调用没有携带第一次无效输出或校验错误，实质是盲目重试，不是可验证的结构修复。
6. API-04/API-06 eval manifests 没有接入可执行评测或固定 cases，不能支撑交付报告中的评测完成声明。

裁决：`CHANGES_REQUIRED`。不得合并、push 或启动 M3；由 Terra 在原工作树修复并补充真实回归证据后重新复审。

### 5.5 Backend M2 返修二审

Terra 在 `codex/backend-m2@41d8e8d` 完成 5 个返修提交。独立复跑确认：

- 冻结契约检查 PASS；API test 49/49；test:contract 23/23；离线 eval 15/15
- API-05 正文 200,000/200,001 和标题 300/301 的真实路由边界已修复
- 开发 HTTP 已限定为所有解析结果均为 loopback，公网、私网、混合 DNS 和重定向逃逸被拒绝
- 第二次结构修复调用已携带有界不可信原输出与结构化校验摘要，并保持一次重试和事实后置校验

二审仍发现两项阻塞：

1. **PDF compressed object-stream 绕过**：构造合法 PDF 1.7，将 Catalog 与 `/Launch` action 放入 Flate 压缩的 `/ObjStm`。PDF.js 正常解析 1 页并提取正文，但 `getOpenAction()`、`getJSActions()`、`getAttachments()`、page actions 和原始 Name 扫描均无信号，`parseResumeFile` 最终接受文件。现有测试只覆盖间接对象，没有覆盖压缩对象流。
2. **固定 eval 覆盖不足**：15 个 case 只复用 API-04/API-06 各自的单一冻结成功请求。未覆盖 TRD §13.2 要求的中文技术、中文校招、英文、混合简历，短/重复/不匹配 JD，截断、拒答，以及数字/日期/公司/学校变化；9/9 仅表示当前窄离线 mock 集合通过，不能关闭固定评测 DoD。

裁决继续为 `CHANGES_REQUIRED`。现有 49/49、23/23 和 15/15 不能覆盖上述反例，不得合并。

### 5.6 Backend M2 第二轮返修三审

Terra 在 `codex/backend-m2@4a63b90` 增加普通 Flate `/ObjStm` 扫描与 33 项离线 eval。独立复跑确认契约检查、API test 50/50、test:contract 23/23、eval 33/33 均通过，工作树干净且禁止目录零改动；但三审仍复现两类阻塞：

1. **PDF Name 转义继续绕过对象流识别**：将合法 object-stream fixture 的类型等价写为 `/Type /Obj#53tm`。PDF.js 正常解析 1 页并提取正文；`scanPdfObjectGraph` 却报告 `objectStreamCount: 0`、`compressedObjectCount: 0`、`activeNames: []`，最终接受压缩对象中的 `/Launch`。实现只对 action 名做 `#hh` 解码，却用原始正则识别 `/Type /ObjStm`，仍不是完整 PDF lexical/object 语义扫描。
2. **eval 标签与实际载荷不一致**：resume 的 company/school/date/number 四项全部只修改 `fullName`；JD 的 number/experience/education/language 四项全部只修改 title；`jd-short`、`jd-duplicate` 仍生成相同结构的完整 JD；`facts:insufficient` 仍含完整公司/学校/日期/数字/技能；prompt-injection case 没有向输入加入注入文本。33/33 只证明这些标签化用例通过，不能证明对应 TRD 场景。

裁决继续为 `CHANGES_REQUIRED`。不得以现有绿色门禁或 case 数量替代语义覆盖。

### 5.7 Backend M2 第三轮返修四审

Terra 在 `codex/backend-m2@8043161` 引入 PDF Name lexer、13 类 xref-stream fixtures、字段级 eval mutation 和元测试。独立复跑契约检查、API test 51/51、test:contract 23/23、eval 33/33 均通过；但新的真实反例证明扫描架构仍不安全：

- 在恶意 ObjStm 之前加入一个合法、未引用、`/Length 1` 且内容为单个 `(` 的普通 stream。PDF.js 正常解析 1 页并提取正文，但 `lexPdf(source)` 将后续文件视为未闭合 literal string，`scanPdfObjectGraph` 只见 5 个直接对象、0 个对象流、0 个压缩对象，最终接受压缩 `/Launch`。
- 根因是 lexer 对整份原始文件运行，没有按 stream dictionary 的 Length/xref 跳过二进制 payload。继续增加 Name 或字符特例无法建立可靠对象边界。
- eval mutation 已落到目标字段，但 `scenarioMutationTarget()` 仍由 case id 推导；元测试只断言这个推导结果，没有执行 before/after JSON diff 来证明实际 changed paths，也只检查存在 injection 类别而未断言注入载荷。

裁决继续为 `CHANGES_REQUIRED`。下一轮不得继续扩展“整文件文本 lexer”；必须采用尊重 stream/xref 的成熟对象解析或等价架构，并让 eval 元测试验证实际变异结果。

### 5.8 Backend M2 架构返修五审

Terra 在 `codex/backend-m2@60bc63b` 使用 `pdf-lib@1.17.1` 的 xref/object-stream 对象模型替换整文件 lexer，并让 eval 场景显式声明 mutation target、expected changed paths 与 input traits。集成负责人独立验证：

- 分支、提交范围与工作区干净；冻结契约、前端及禁止共享包相对 `82b9d54` 零改动；`git diff --check` 通过。
- 独立重放 escaped ObjStm、stream-desync-before-ObjStm、恶意最后 ObjStm：均枚举到压缩 Catalog 与 Launch action，并返回 `SECURITY_MALICIOUS_DOCUMENT`；良性二进制 stream + ObjStm 正常导入。
- 契约检查通过（12 APIs、107 Schemas、118 fixtures）；API lint/typecheck/build 通过；API test 53/53、test:contract 23/23、eval 33/33 通过。
- eval 的 company/school/date/number/experience/education/language 实际 changed paths 与声明一致；短、重复、事实不足、中英混合和 prompt injection 均由真实输入断言覆盖。
- 连续两次 `eval:m2` 报告 SHA-256 均为 `54B87E8E6AD32C29EC9B3361C61ABDB2FEC9578535FF7D012592C926C35CCF17`，无产物漂移。
- `TURBO_FORCE=true pnpm run check` 通过：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`；结束后工作区仍干净。

裁决：`PASS / REVIEWED`。Backend M2 无需继续返修；尚未合并、push 或启动 M3，等待用户选择本地合并、PR、保留或丢弃分支。

### 5.9 Backend M3 启动基线

在 `codex/backend-m3@386b36c` 的独立工作树执行并通过：

- 冻结契约检查：12 APIs、107 Schemas、118 fixtures、breaking check PASS。
- `apps/api` lint、typecheck、build PASS。
- `apps/api` test：53/53 PASS。
- `apps/api` test:contract：23/23 PASS。
- `git diff --check` PASS，`git status --short` 无输出。

本轮范围固定为 API-07/API-08、EvidenceRef 与 E1–E4 事实验证、immutable/normalization、SSE、Prompt 和固定评测；禁止延伸至 API-09–12、前端、冻结契约或共享包。

### 5.10 Frontend M1 首轮集成复审

接收 `codex/frontend-m1@0990b4f` 后，集成负责人独立确认：

- 九个原子提交、起点 `82b9d54` 和责任范围与交付摘要一致；`packages/contracts/**`、`apps/api/**` 零改动。
- `TURBO_FORCE=true pnpm run check` 通过，全部 0 cached；Playwright 19/19 通过；基础视觉、响应式和 axe 自动检查无阻断。
- 真实 Chromium 在母版名称输入后立即刷新，重载值从 `复审-即时刷新-不应丢失` 变回空字符串；现有测试用 800 ms sleep 绕过 600 ms debounce 风险窗口。
- 向 API-02 注入契约合法的 E3 候选与 `missingQuestions` 后，页面丢弃问题、显示“采用”，并可把 `主导百人团队并创造一亿元营收。` 直接写入个人总结，违反 E3 只能追问的事实硬边界。
- AI 面板通过全局最新 `aiTask` 推断本次 taskId，存在并发任务错提交；备份使用主线程 `zipSync/unzipSync` 且无解压预算；替换恢复的事务后索引/完整性失败不回滚旧数据。
- E2E 的视觉证据步骤会覆盖七张已跟踪 PNG，却没有视觉基线比较。复审结束时已只恢复这些由复审命令产生的截图变化，候选工作树重新干净。
- 与最新 `main` 的只读试合并仅在 `pnpm-lock.yaml` 冲突，待候选通过后由集成负责人重新生成解决。

裁决：`CHANGES_REQUIRED`。不得合并或启动 Frontend M2；Kimi 必须在原分支完成 B-01 至 B-05 和 Q-01，详见 `M1-Frontend-Integration-Review.md`。

### 5.11 Backend M3 候选观测（未复审）

在 Frontend M1 复审收尾时只读核对并行工作树，发现 `codex/backend-m3` 已推进至 `eb85366`，包含四个 M3 提交：API-07/08 服务、Prompt/离线评测、事实安全/流测试和交付文档。工作树干净，变更集中在 `apps/api/**` 与两份 M3 报告；未观察到冻结契约、前端或共享包修改。

这只是候选存在性记录，不采信其报告结论，也没有完成高风险 EvidenceRef、E1–E4、immutable/normalization、SSE 或 eval 的独立反例复审。Backend M3 当前仍不得合并、push 或启动 M4。

### 5.12 Backend M3 首轮集成复审

集成负责人对 `codex/backend-m3@eb85366` 完成独立复审：

- 契约检查、API lint/typecheck/build、API test 59/59、test:contract 28/28 通过；`TURBO_FORCE=true pnpm run check` 全部 0 cached 通过；冻结契约和禁止目录零改动。
- 五 Provider JSON/SSE、单一终态、timeout 正常；真实 HTTP 客户端在 SSE 首包后断开，上游 Provider AbortSignal 确实中止。
- API-07 demonstrated 接受 `quote:""`、数组字段 `itemId:null`；partial 状态还会原样输出不存在于 Resume 的伪造 quote。
- API-08 接受 `30→12` 被改写为 `12→30`、删除公司与全部数字，以及 normalization-only 的 `+20%→-20%`，均返回 200 并保留 proposal。
- API-07 接受 `录用概率 99%，你一定会被录用` 与 `保证录用`，即使 `noHiringProbability:true`，说明 Schema 标志没有形成语义防线。
- M3 eval 未实际应用 mutation；actualChangedPaths 复制 expected，severeFactErrors 固定为 0，多项语言/短文本/重复/事实不足 trait 只是标签，status 200 即判 PASS。
- 所有类型的丢弃项都增加 `rejectedE4Count`，且被丢弃 target 没有加入 `missingScopes`，破坏 E4 计数和部分失败恢复语义。

裁决：`CHANGES_REQUIRED`。不得合并或启动 Backend M4；Terra 必须在原分支完成 B-01 至 B-06，详见 `M3-Backend-Integration-Review.md`。

### 5.13 Backend M3 返修二审

Terra 在 `codex/backend-m3@e589eb9` 完成 B-01～B-06 首轮返修。集成负责人和独立深度审查代理分别复核并交叉确认：

- 提交范围、冻结契约、前端和共享包边界正确；API test 66/66、test:contract 35/35、eval 20/20 和强制无缓存根门禁全部通过，候选工作树干净。
- B-01 EvidenceRef、B-03 normalization-only、B-06 rejectedE4Count/missingScopes 已实质关闭。
- API-08 仍接受 `30 分钟降至 12 分钟` → `30 分钟增至 12 分钟`，因为事实层只比较 span 值与顺序，没有比较指标关系和方向。
- API-08 仍接受 `星河计划` → `银河计划` 及 `kubernetes/postgres` → `nomad/mysql`，无后缀中文专名和全小写英文技术名未进入保护集合。
- API-07 仍接受 `拿到 offer 的可能性很高` 和 `very likely to be hired`；递归扫描正确，但有限 deny-list 未覆盖常见倾向性表达。
- eval 已走真实路由，但输出断言、SSE data、trait fail-closed、注入反例和 severe error 场景仍不足，生产路由接受上述严重错误时仍报告 20/20、`severeFactErrors=0`。

二审裁决继续为 `CHANGES_REQUIRED`。不得合并或启动 Backend M4；下一轮必须修复事实关系、request-scoped 专名保护、招聘结论组合语义，并把所有真实反例纳入会失败的固定 eval。详见 `M3-Backend-Integration-Review-R2.md` 和 `M3-Backend-Code-Review-R2.md`。

### 5.14 Frontend M1 返修二审

Kimi 在 `codex/frontend-m1@fc4ea19` 完成七个返修提交。集成负责人和独立深度审查代理交叉确认：

- 候选范围和禁止目录边界正确；`packages/contracts/**`、`apps/api/**` 零改动，工作区干净。
- B-03 的 per-run taskId、B-05 的单事务回滚和 Q-01 的普通截图隔离实质关闭。
- `local-data` 73/73、`web` 67/67 通过；强制无缓存根门禁通过：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- ZIP 预算扫描实际信任 local headers。把 local uncompressed size 伪造成 1，而中央目录保留 2 MiB 后，1 KiB 单条目/累计预算仍解出完整 2 MiB，B-04 继续阻塞。
- 冻结 Schema 合法的 `quote:null, range:null` 空 EvidenceRef 仍使 E1/E2 显示采用入口，B-02 继续阻塞。
- 两次文件选择异步交错时可能显示 A 的 inspection，却在 replace 模式恢复 B；向导 taskStates 也仍以无 CAS 的完整快照在多标签页静默互相覆盖。

二审裁决：`CHANGES_REQUIRED`。不得合并或启动 Frontend M2；下一轮必须关闭 ZIP 权威目录/实际输出预算、EvidenceRef 语义验证、选择代际/digest 绑定和跨标签页 CAS。详见 `M1-Frontend-Integration-Review-R2.md` 与 `M1-Frontend-Code-Review-R2.md`。

### 5.15 Backend M3 返修三审

Terra 在 `codex/backend-m3@13f6ae9` 完成第二轮返修。集成负责人和独立深度审查代理交叉确认：

- R2 的五个固定反例、unknown trait、SSE completed data、真实注入输出和三个 mutation controls 已有效关闭。
- API test 69/69、test:contract 37/37 通过；强制无缓存根门禁通过：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- 强制重建后，真实 API-08 仍接受 `缩短→延长`、`减半→翻倍`、`ms→s`、`Acme→Globex`、`飞书→钉钉`、`Datadog→NewRelic` 等严重事实变化。
- 真实 API-07 仍接受 `录用希望很大`、`终面通过率 80%`、`strong likelihood of an offer`、`high confidence ... receive an offer` 等招聘结果概率。
- 当前规则同时误杀保留专名的合法 E2 重排、事实等价 metric 同义表达和“面试中有机会提问”类正常建议。
- 现有 eval 仍报告 25/25、`severeFactErrors=0`，说明场景继续与实现词表同构，不能发现生产路由的上述缺陷。

三审裁决：`CHANGES_REQUIRED`。不得合并或启动 Backend M4；下一轮必须用开放式事实关系/单位绑定、结构化实体与别名对齐、招聘结果概念关系检测替代继续追加固定短语，并同时约束误杀。详见 `M3-Backend-Integration-Review-R3.md` 与 `M3-Backend-Code-Review-R3.md`。

### 5.16 Frontend M1 返修三审

Kimi 在 `codex/frontend-m1@ce63bf5` 完成八个返修提交。集成负责人和独立深度审查代理交叉确认：

- EOCD/ZIP64 权威目录、实际解压计数、selection generation/digest、AI task 持久化边界和 gateway 单次 CAS 均有实质修复。
- 契约检查、local-data 93/93、web 86/86、定向双标签 Playwright 和强制无缓存根门禁均通过；禁止目录零改动且候选工作区干净。
- 半填草稿真实写入后 `loadResumableDrafts()` 返回 0；现有 E2E 通过预先填写姓名规避冻结最终态 minLength，不能关闭 P0 恢复要求。
- chooser 旧 payload 与点击时最新 stamp 被错误配对，首次 CAS 可成功覆盖另一标签页的新内容；完成路径还调用无条件 `saveDraft()` 绕过 CAS。
- 备份审批只绑定 collection。确认后新增或 revision 变化的冲突会复用旧决议并在恢复中被覆盖，真实 gateway 反例得到 `restoreOverwritten:2`。
- 向导 EvidenceRef 未匹配 entityType，`jd` 引用在 resume 上下文仍返回 `adoptable`；ZIP closed-set、Worker 错误分型和 invalid package 冲突规划仍有质量缺口。

三审裁决：`CHANGES_REQUIRED`。不得合并或启动 Frontend M2；下一轮必须将备份批准绑定到实体/revision 并在写事务内复核，完成端到端向导 CAS，使用独立本地表单 envelope 恢复半填状态，并补 entityType 与 closed-set 边界。详见 `M1-Frontend-Integration-Review-R3.md` 与 `M1-Frontend-Code-Review-R3.md`。

### 5.17 Backend M3 第三轮返修四审

Terra 在 `codex/backend-m3@e72d127` 交付单提交 R3 返修。集成负责人和独立深度审查代理交叉确认：

- 冻结契约、前端、共享包和 lockfile 相对 `13f6ae9` 零改动；候选工作区干净。
- 契约检查、API lint/typecheck/build、API test 70/70、test:contract 38/38、eval 42/42 和强制无缓存根门禁全部通过；两次 eval 报告哈希一致。
- 已关闭 R3 指定的开放单位、单 claim 方向、若干普通实体和招聘表达固定样例；生产 `AppOptions` 不再暴露 safety policy。
- API-08 仍接受相邻 `收入提升 20%，成本降低 10%` 的双方向互换，也接受关系词与数字相距超过 48 字的 `reduced→increased`；JSON/SSE 均保留 proposal。
- API-08 仍接受无 cue 的 `负责飞书迁移→负责钉钉迁移`、长中文实体前缀替换和第一个 lowercase 技术名替换；同时把普通句首 `Led→Managed` 误判为实体变化。
- API-07 的整句建议豁免可让“正常建议 + 录用概率”组合通过，`被团队选中的希望很大` 与 `strongly positioned for selection` 也未被识别；JSON/SSE 均复现。
- `buildM3SafetyTestApp` 与可关闭 policy 的服务构造入口仍进入生产构建；42 场景 eval 未覆盖上述反例，`structureContractPasses` 也只是 HTTP 200 计数。

四审裁决：`CHANGES_REQUIRED`。不得合并或启动 Backend M4；下一轮必须以 claim 级量值绑定、保守的 source→candidate 实体差异分类和 clause 级招聘结果检测替代固定窗口/整句豁免，并将 safety-disable 路径移出生产构建。详见 `M3-Backend-Integration-Review-R4.md`、`M3-Backend-Code-Review-R4.md` 与 `M3-Backend-Rework-Prompt-R4.md`。

### 5.18 Backend M3 第四轮返修五审（收口）

Terra 在 `codex/backend-m3@076b853` 交付单提交 R4 返修。集成负责人依据第 8 节审核预算，仅复核已登记的三项 A 类阻塞及其直接回归面：

- 多 claim 双方向互换与长距离 `reduced→increased` 在生产 JSON/SSE 路由均被拒绝；合法 claim 重排仍可采用。
- 无 cue 中文产品、长中文实体前缀和首个 lowercase 技术名替换均被拒绝；无法证明的实体替换 fail closed。
- 中文/英文“正常建议 + 招聘结果概率/倾向”复合文本以及数组分项绕过均返回 `PARSE_AI_OUTPUT_INVALID`；单独的正常建议仍通过。
- safety policy 与测试 factory 已从生产配置/导出面移除；冻结契约、前端、共享包和 lockfile 相对 `e72d127` 零改动。
- 契约检查、API lint/typecheck/build、API test 71/71、test:contract 39/39、eval 56/56 和强制无缓存根门禁全部通过；eval 两次 SHA-256 均为 `252CD30763732BCC4F49668998A4273E2BFA759202EFFB231806CD696218054F`。

五审裁决：`PASS / FEATURE-COMPLETE / REVIEWED`。Backend M3 不再返修，也不再扩展开放式攻击面；合法英文 E2 低影响误杀与扩展语料进入 M5 Hardening Backlog。详见 `M3-Backend-Integration-Review-R5.md`。

用户随后授权本地合并。集成负责人将 `codex/backend-m3@076b853` 无冲突合入 `main`，merge commit 为 `42d3206`。合并后的真实主分支再次通过冻结契约检查与 `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached；工作区干净。Backend M3 状态因此提升为 `PASS / MERGED / FEATURE-COMPLETE`，Backend M4 仍未启动。

## 6. 当前并行任务的硬边界

### 6.1 Kimi：Frontend M1（已完成并合并）

范围：

- F01 Landing 与首次使用
- F02 七步母版向导和 API-02 候选审核
- F04 简历资产库
- F05 编辑器、预览和 PDF 基础
- F06 两个代表模板
- 本地 ZIP 备份/恢复
- searchDocuments、storage event 降级、相关 taskStates
- 视觉、响应式、a11y、Playwright 和交付证据

禁止：文件导入实现、完整六模板、JD、匹配、投递、面试、扩展、M2+、冻结契约、后端。

预期报告：`docs/prd-v2/M1-Frontend-Delivery-Report.md`

### 6.2 Terra：Backend M2（已完成并合并）

范围：

- API-01 Provider 连接测试
- API-03 PDF/DOCX 安全解析
- API-04 简历结构化
- API-05 JD URL 抓取与 SSRF 防护
- API-06 JD 分析
- Kimi、DeepSeek、Qwen、GLM、Custom 五 Provider
- 对应 Prompt、事实安全、错误、SSE、取消、清理、隐私和安全测试

禁止：API-07 至 API-12、M3+、冻结契约、前端、数据库、账号、session、队列、Key 池或业务历史。

预期报告：`docs/prd-v2/M2-Backend-Delivery-Report.md`

### 6.3 Terra：Backend M4（已完成并合并）

范围：

- API-09 面试题候选生成
- API-10 事实安全自我介绍
- API-11 无服务端 session 的文字模拟面试下一轮
- API-12 有证据的完整/部分面试报告
- 四项能力的版本化 Prompt、EvidenceRef/事实/评分验证、SSE、取消、超时和确定性 `eval:m4`
- A01、A02、A04 与 A03-E1 均已关闭；候选 `4b8aa77` 已通过最终定向复审并以 `0faed6f` 合入 `main`。

允许写入：无。该工作树现为只读历史。

禁止：继续开发、启动 Backend M5、修改冻结契约、前端、共享包或执行 merge/push。

预期报告：`docs/prd-v2/M4-Backend-Delivery-Report.md`、`docs/prd-v2/M4-Backend-Interview-Safety-Report.md`

### 6.4 Frontend M2（首审阻塞；Kimi 临时主持期间暂停）

范围：

- F03 PDF/DOCX 导入、API-03/04、校对、未归类片段、取消和建档
- F06 在 M1 两模板基础上完成六类模板及质量矩阵
- F07 JD 粘贴/URL/手工、API-05/06、证据、重复处理、关联管理
- F12 五 Provider 设置、API-01 最小连接测试、Key 本地隔离与诊断
- M1 回归、Mock/契约、E2E、三视口视觉、PDF/a11y 诚实证据

原允许写域为 `apps/web/**`、本阶段必要的 `packages/domain/**`、`packages/local-data/**`、`packages/ui/**`、`packages/mock-server/**`、受冻结契约约束的 `packages/contract-client/**`，以及 M2 前端报告/ADR。自 2026-09-04 临时主持权转移起全部冻结为只读，直至用户另行指定无冲突的功能所有者，或主持权再次改派。

禁止：`packages/contracts/**`、`apps/api/**`、浏览器扩展、匹配/定向改写、投递、面试、Frontend M3+、账号/云同步/服务端业务状态，以及任何旧 `JDLENS` 代码参考。

预期报告：`docs/prd-v2/M2-Frontend-Delivery-Report.md`

首审裁决：`CHANGES_REQUIRED`。返修范围锁定为 M2-FE-A01～A04：导入片段单一归并、BYO Key 按路由最小披露、数组/对象编辑后的 API-06 重分析、JD 关联解绑/删除图级原子性。五个未进入冻结 API-06 的字段只作为后续 Decision Request 候选，不阻塞当前收口。详见 `M2-Frontend-Integration-Review.md` 与 `M2-Frontend-Rework-Prompt-R1.md`。

R1 定向复审（2026-09-04，临时主持人会话独立复审）：原 Kimi K3 会话交付干净 R1 候选 `af522e2`（`6ae495b` 代码返修 + `af522e2` 报告证据），主持人设计的独立探针与对抗变体确认 M2-FE-A01～A04 全部关闭，工程门禁与 59/59 Playwright 无回归，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`。详见 `M2-Frontend-Integration-Review-R2.md`。

用户授权本地合并后，候选以 merge commit `c667793` 无冲突合入最新 `main`；两侧均未改 `pnpm-lock.yaml`，无需重新生成。合并后的真实 `main` 通过冻结契约检查、`TURBO_FORCE=true pnpm run check`（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached）与全量 Playwright 59/59；E2E 结束后已跟踪文件零改动（截图隔离生效）。Frontend M2 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`，Frontend M3 前置解除但未启动。

### 6.5 Terra：Backend M5（R1 候选待定向复审）

范围：

- API-01 至 API-12 的发布级资源治理、限流、AI 并发准入、取消/超时/背压与优雅停机
- CORS 显式 allowlist、live/ready、日志白名单、匿名低基数指标和 Key/正文零泄漏
- API 容器、Compose/反向代理材料、非 root、只读 rootfs、`/tmp/jdlens` tmpfs 和 SIGTERM smoke
- production dependency 安全扫描、确定性容量/性能证据和后端运维文档
- Backend M3/M4 已登记 Hardening Backlog 的关闭、风险接受或 Decision Request

允许写入：`apps/api/**`、后端部署/容器/运维配置与脚本、M5 后端报告，以及确有必要的 manifest/`pnpm-lock.yaml`；若并行分支均改锁文件，集成时重新生成。

禁止：`packages/contracts/**`、`apps/web/**`、所有前端/共享包、其他工作树、账号/数据库/session/持久队列/Key 池/公共 Key、默认外部遥测、跨栈 UAT 或发布通过声明。

预期报告：`docs/prd-v2/M5-Backend-Delivery-Report.md`、`docs/prd-v2/M5-Backend-Hardening-Report.md`

首审裁决：`CHANGES_REQUIRED`。返修范围锁定为 M5-A01～A04：隐私安全且真实接通的日志/指标、Compose 代理后的正确客户端限流身份、当前窗口 bucket 的真实硬上限、API-03 10 MiB 文件与 JSON 2 MiB 的代理分路上限。Docker 本机不可用继续作为明确待验项，不另行扩大审查。详见 `M5-Backend-Integration-Review.md` 与 `M5-Backend-Rework-Prompt-R1.md`。

R1 定向复审（2026-09-04，临时主持人 Kimi 会话）：候选 `f658f80` 的四项独立探针全部通过，工程门禁与三组 eval 无回归，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，并以 merge commit `cb564cf` 合入 `main`；合并后主分支门禁再次全绿。Docker 容器 smoke 保留为发布门槛。详见 `M5-Backend-Integration-Review-R2.md`。该工作树现为只读历史，Terra 停止继续开发。

## 7. 冻结契约不变量

- `packages/contracts/**` 只有获得批准的 CCR 才能修改。
- 前后端共享 DTO 只能从冻结契约生成，禁止手写语义重复类型。
- 后端保持无状态，不保存用户业务数据、文件正文或 Key。
- AI partial/candidate 在用户确认前不是事实实体。
- 错误码、HTTP 信封、SSE 事件、不变量和 fixtures 不得私有分叉。
- 发现契约阻塞时，功能模型只能提交 CCR/Decision Request 草案，不能自行修改契约。

## 8. 集成与复审协议

每个功能模型返回交付摘要后，集成负责人必须：

1. 验证分支、HEAD、工作区和提交范围。
2. 不信任交付方脚本的结论，独立读取关键实现和测试。
3. 验证 `packages/contracts` 零漂移及责任边界。
4. 运行包级检查、契约检查和强制无缓存根检查。
5. 针对高风险能力运行与本轮范围相称的阴性/变异或浏览器实证，而非只采信报告；遵守下述分级与审核预算，不做无限开放式扩展。
6. 只有 A 类里程碑阻塞项才能要求原功能模型在原分支返修；B 类问题进入 M5 Hardening Backlog，不得阻止当前里程碑合并。
7. 达到“功能完成”门槛后可裁决 `PASS / FEATURE-COMPLETE`；存在 B 类积压不影响本地合并，但公开发布前必须达到 `PASS / RELEASE-READY`。
8. 合并后在真实 `main` 再跑完整检查。
9. 更新本文中的 HEAD、里程碑状态、证据、风险和下一步，然后提交。

并行分支没有固定合并顺序。先达到独立 PASS 的分支可先集成；第二个分支必须针对最新 `main` 处理真实冲突，特别是 `pnpm-lock.yaml`，然后重新运行全仓检查。

### 8.1 缺陷分级与合并门槛（2026-09-01 起生效）

**A 类：里程碑阻塞项。** 只有具备可执行证据并实际落入以下类别的问题，才能阻止当前里程碑合并：

1. 用户数据丢失、静默覆盖、不可恢复损坏或错误归属；
2. 安全、隐私、Key/正文泄露、可利用的生产攻击面；
3. 冻结 OpenAPI、JSON Schema、错误码、SSE 或责任边界漂移；
4. PRD 当前里程碑的核心 happy path 不可用、无法恢复或验收条件实质失败；
5. 严重事实篡改、虚构或招聘结果保证被系统接受为可采用结果；
6. 受影响包或根质量门禁出现构建、类型、核心测试、契约测试失败。

**B 类：M5 发布加固项。** 以下问题默认不阻止当前里程碑达到 `PASS / FEATURE-COMPLETE`：

- 低概率或低影响误杀、额外同义词/边缘语料覆盖；
- 不改变产品行为的测试、报告、统计字段命名或证据呈现精度；
- 已证明生产入口不可达的测试辅助导出与代码组织清理；
- 非核心错误提示细分、次要可维护性和非阻断性能优化；
- 不影响核心流程的视觉微调、人工兼容性、a11y 或额外浏览器证据；
- 已有安全边界之外的纵深防御增强。

B 类问题没有被删除或移出 V2.0 P0，只是延后至 M5 公开发布前统一清零。任何降级必须记录理由；若新证据证明其实际造成 A 类影响，立即升级为 A 类。

### 8.2 审核预算与停止规则

- 每个里程碑原则上进行一次完整深审和一次针对性返修复审。
- 首次深审必须给出有限、可执行、可复现的 A 类阻塞清单，同时记录 B 类积压。
- 后续复审只验证已登记 A 类及其直接回归面，不再以无限新词表、无限 fuzz 或与修复无关的开放式攻击面扩大返修范围。
- 后续新发现只有在具有真实路由/浏览器/数据层复现，并明确属于 A 类时，才能新增阻塞；否则进入 M5 Hardening Backlog。
- 审核预算不能把仍可复现的 A 类问题自动降级；但也不能用 B 类问题延迟合并或启动下一阶段。
- 早期报告或返修提示词若把 B 类事项写成完成门槛，以本节较新的治理规则为准：可以修，但不得因其未修而否决 `FEATURE-COMPLETE`。

### 8.3 M5 Hardening 历史发现与当前剩余边界

- Resume Studio RS1-B01（新增、非阻断）：字体/自动密度尚未稳定的加载期可能短暂显示越界纸张且导出按钮可点；稳定后原五组反例均无裁切，应用内 PDF 页数直接对照一致。发布前可用排版中状态暂缓打印/导出，并使纵向保护对准纸张有效版心。此项不得反向阻塞已关闭的 RS1 A01/A02。
- Backend M3：合法英文 E2 的低影响误杀；更多实现词表之外的扩展语料。R4 已完成独立 Schema 统计并移除生产测试 factory/安全关闭导出，二者不再属于积压。
- Frontend M1：ZIP closed-set 的非攻击性额外条目处理；Worker 错误细分；invalid package 冲突规划精度；真实 PDF 产物的跨浏览器人工验证；屏幕阅读器人工验证和非阻断视觉细节。
- Backend M4：API-09 question/rationale 与 JD 引用之间的更细粒度语义支撑验证；首审未证明为核心路径故障，留到 M5 纵深加固。
- Frontend M2：冻结 API-06 未覆盖 location、employmentType、seniority、department、salaryRange 的 AI 生成能力，作为后续 Decision Request 候选；旧数据 `sourceUrlHash` 回填完整性、真实 PDF 跨浏览器人工打印、NVDA/VoiceOver 人工验证和非阻断视觉细节留到 Hardening/UAT。
- Contract/M0 观察项：`ExperienceYearsRange` 反区间补强、流程类本地 Schema fixture 完整性、`AiTaskState` unknown 值兼容策略，以及其他已记录但未形成生产故障的观察项。
- Frontend M4：M4-FE-B1 JD/Resume 删除对话框未暴露 snapshot 选项（"保留投递+快照兜底"UI 不可达；M2 既有代码，M4 使其用户可触，M5 前接线）。C 类：报告性能数字与 perf.json 不一致（合并时集成修复对齐）、failed 任务打捞草稿刷新后入口丢失（数据仍在 IndexedDB）、API-09 逐题入库非原子（重试可能重复草稿）、API-11/12 outputLanguage 硬编码 zh-CN、看板菜单 Escape/方向键 a11y、data-backup 时序 flake（releaseA）、local-data 并发加载 flake（观察）。DR 候选：状态枚举 10+6（提示词笔误，契约即 8 枚举，如需走 CCR）、API-11 作弊告警专用字段（现经契约内 warnings[] 透出）、API-12 非流式 fixture/客户端消费缺口。
- Backend M5 发布门槛（非 B 类积压，属 `RELEASE-READY` 前置）：本机无 Docker，镜像构建、非 root、只读 rootfs、tmpfs、Compose 启动、SSE 与 SIGTERM 容器 smoke 均未执行；发布前必须在有 Docker 的环境实跑 `docker compose build api`、`docker compose up --wait` 及健康/限流/关停探针。
- Frontend M3：M3-FE-B1 提交路径 skippedIds 不向用户透出（toast 无条件称成功，domain 注释自承"必须如实展示"）；~~M3-FE-B2~~ 已由集成修复 `149dc0c` 关闭（pdftotext 强制 `-enc UTF-8`，本机全量 E2E 75/75 复跑确认）；M3-FE-B3 视觉矩阵 en/mixed 维度因冻结 fixture 正文为中文而名不副实，需随 API-06/语料 DR 或如实降级说明；M3-FE-B4 性能预算（100/250ms）仅记录制、E2E 硬断言为宽松上限且 PDF warm P95 样本量 4。C 类卫生：filename.ts 字面 NUL 字节改 `\x00` 转义、writer.ts 子集标签惯例、match 过期任务 purge、runMatchRewrite lib 层守卫、CAS toast 措辞与 payload 校验、MANIFEST 逐文件条目。DR-M3-01 与 Frontend M2 的 API-06 五字段缺口 DR 候选去重合并（修正措辞：JD 实体 schema 已有五字段，缺口在 API-06 分析产出）。
- 本节长列表保留历史发现。M5已实际处理的前端B/C（skippedIds、快照入口、面试failed恢复/批量原子/语言/菜单、备份分类、hash回填、性能硬预算）不再作为当前未修事项；当前Q/C对应测试重新全绿。剩余B/Decision Request/人工环境边界以最终验收报告逐项裁决为准。`M5-Frontend-Hardening-Report.md`和`M5-Backend-Hardening-Report.md`的历史候选已随原M5独立集成关闭，不误读为新待审。
- 积压由集成负责人在每次合并后去重、补证据和标注 owner；M5 发布验收前逐项关闭、接受明确风险或提交 Decision Request，不得静默遗忘。

## 9. 已知运维事实与风险

- V2 仓库远端 `origin`（私有仓库 `KAIR38324/jdlens-v2`）于 2026-09-04 经用户授权建立。用户于 2026-09-14 明确授权同步最新 `main`；主持人已将远端从 `0bf67f9` 推进至本地设计准备基线 `8196986`，并将本条状态记录随后的提交一并同步。设计分支和历史功能分支均未推送。后续再次 push、部署或发布仍需用户明确授权。
- `JDLENS-V2-frontend`、`JDLENS-V2-backend` 和 `JDLENS-V2-backend-m2` 曾是Windows删除失败后的非Git残余目录；2026-10-09实时桌面盘点已无这三个目录，不再作为待清理项。
- 不得误用已关闭的历史分支。桌面23棵历史工作树已于2026-10-09经用户授权清理，原branch/HEAD与ignored证据已保全；恢复方式见清理报告。
- 旧救援仓库 `JDLENS` 有 GitHub remote，但不能因此把它当作 V2 发布仓库。
- Backend M2、Backend M3 与 Frontend M1 均已合并；Frontend M1 合并时已根据组合后的 package manifests 重新生成锁文件并验证，不是选择任一侧旧锁文件。
- Backend M5 与 Frontend M2 已于 2026-09-04 合并（`cb564cf`、`c667793`）；两分支均未改 `pnpm-lock.yaml`，合并无冲突。2026-09-10 Git 实况显示这些历史工作树已不再登记，仅 Frontend M4 历史工作树仍保留；未经用户授权不删除。
- 本机 shell 默认携带 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY=127.0.0.1:7897`，会劫持 Playwright webServer 的 loopback 就绪探测（报 "3100 is already used" 假象）；跑 E2E 前必须清除全部代理环境变量（含 ALL_PROXY）。playwright.config.ts 内的 NO_PROXY 只覆盖被启动的服务进程，不覆盖 Playwright 自身的探测请求。
- API-03 文件解析和 API-05 SSRF 的独立专项复审已在 Backend M2 五审中完成并通过。

## 10. 历史队列与当前下一步

当前本地全项目试用技术门槛已完成，下一步由用户按FULL-QA-TRIAL-ACCEPTANCE-REPORT.md进行合成数据人工试用。公开发布/真实厂商/容器/人工权限与读屏等另行验收及授权。以下保留旧任务队列作历史，不依据旧未勾选项自动重启功能里程碑。

- [x] 接收并记录 Kimi 的 Frontend M1 首轮摘要和报告（候选 `0990b4f`）。
- [x] 完成 Frontend M1 首轮独立复审；裁决为 `CHANGES_REQUIRED`。
- [x] Kimi 在原分支完成首轮返修并重新交付候选 `fc4ea19`。
- [x] 对 Frontend M1 返修执行二审；裁决仍为 `CHANGES_REQUIRED`。
- [x] Kimi 修复 R2 主清单并重新交付候选 `ce63bf5`。
- [x] 对 Frontend M1 执行三审；裁决仍为 `CHANGES_REQUIRED`。
- [x] Kimi 修复备份审批 TOCTOU、向导恢复/完成 CAS、半填草稿恢复和 EvidenceRef entityType，交付候选 `437cd03`。
- [x] 对 Frontend M1 执行四审；主体修复与全部门禁通过，但复现损坏草稿 stale delete 和创建等待期写入两项 A 类竞态。
- [x] Kimi 只修复 F-R4-B01/B02 并交付候选 `6e52db1`；定向复审结论为 `PASS / FEATURE-COMPLETE`。
- [x] 固化 Backend M3 API-07/08 执行提示词与责任边界。
- [x] 创建并验证 `codex/backend-m3` 独立工作树，将提示词交付 Terra。
- [x] 只读记录 Backend M3 候选 `eb85366` 与两份报告，确认工作树干净和责任范围表面无漂移。
- [x] 完成 Backend M3 首轮独立复审；裁决为 `CHANGES_REQUIRED`。
- [x] Terra 在原分支完成 B-01～B-06 首轮返修并交付候选 `e589eb9`。
- [x] 对 Backend M3 返修执行二审；裁决仍为 `CHANGES_REQUIRED`。
- [x] Terra 修复 R2 固定反例并重新交付候选 `13f6ae9`。
- [x] 对 Backend M3 第二轮返修执行三审；裁决仍为 `CHANGES_REQUIRED`。
- [x] Terra 修复 R3 固定关系/单位、普通专名、招聘结果表达、合法正例与 eval 控制并交付候选 `e72d127`。
- [x] 对 Backend M3 第三轮返修执行四审；裁决仍为 `CHANGES_REQUIRED`。
- [x] Terra 只以 A 类门槛修复多 claim/长距离量值绑定、无 cue/截断实体和复合招聘结果文本并交付候选 `076b853`。
- [x] 对 Backend M3 第四轮返修执行五审；裁决为 `PASS / FEATURE-COMPLETE / REVIEWED`。
- [x] Backend M3 候选 `076b853` 已以 merge commit `42d3206` 本地合入 `main`；真实主分支冻结契约与强制无缓存根门禁全部通过。
- [x] 接收并记录 Terra 的 Backend M2 首轮摘要和报告（HEAD `010d92f`）。
- [x] 完成 Backend M2 首轮独立复审；结论为 `CHANGES_REQUIRED`。
- [x] Terra 完成首轮返修；API-05 边界、开发环回策略和结构修复上下文已通过二审。
- [x] 完成 Backend M2 返修二审；压缩 PDF object stream 绕过与 eval 覆盖不足仍阻塞。
- [x] Terra 完成第二轮返修并接受三审；普通 `/ObjStm` 被识别，但 Name 转义和伪场景 eval 仍阻塞。
- [x] Terra 在原分支使用 PDF 对象模型封堵 `/Obj#53tm`、转义 key、注释空白和 stream-desync 变体，并补充真实反例。
- [x] 将每个 eval 类别落实为真实独立输入与对应字段变异，增加防止类别/载荷漂移的元测试。
- [x] Terra 完成 Backend M2 最终返修、报告、全门禁与原子提交，并清理工作区后交付。
- [x] 完成 Backend M2 第三轮返修四审；stream payload 可打乱整文件 lexer，继续阻塞。
- [x] 用成熟、xref/stream-aware 的 PDF 对象模型替换自制整文件扫描。
- [x] eval 场景显式声明 mutation target/traits，并通过真实 before/after diff 与输入断言验证。
- [x] 对 Backend M2 架构返修执行五审；结论 `PASS / REVIEWED`。
- [x] 用户授权集成负责人决定 Backend M2 收尾方式；选择本地合并。
- [x] Backend M2 已合入 `main@2569d04`，并在真实主分支重跑冻结契约与强制无缓存全仓检查。
- [x] Frontend M1 已合入 `main@9d06892`；组合锁文件重新生成，合并后冻结契约、强制无缓存根门禁和定向 Playwright 通过。
- [x] 从已验证 `main@7d181fb` 创建 `codex/frontend-m2` / `JDLENS-V2-frontend-m2`，安装冻结依赖、验证起点并生成 `M2-Frontend-Execution-Prompt.md`。
- [x] 用户已将 Frontend M2 交给 Kimi K3；只读观测到 `codex/frontend-m2@acfab74` 工作区干净且已有 9 个提交，但尚未正式交付或复审。
- [x] 从已验证 `main@b98ca26` 创建 `codex/backend-m4` / `JDLENS-V2-backend-m4`，安装冻结依赖并固化执行提示词。
- [x] 用户在新的 Terra 窗口粘贴 `M4-Backend-Execution-Prompt.md`，Terra 已在指定工作树开始 Backend M4。
- [x] 主持人复核 API-12 Decision Request，并发现 API-09/11 同类 fixture 来源问题；批准非破坏性 CCR-12，修正 API-09 为 JD 证据、API-11/12 为 interviewTurn 证据。
- [x] Terra 提交 M4 候选 `8a9a3e2`，已合入 CCR-12 并完成 API-09～12 与 `eval:m4`。
- [x] 对 Backend M4 候选执行一次完整深审；裁决 `CHANGES_REQUIRED`，登记 M4-A01～A04。
- [x] Terra 在原分支提交 R1 候选 `1496747`；A01/A02/A04 与 A03 的代答/招聘结论通过定向复核。
- [x] 主持人复现 A03 同一历史事实反馈在 `evidenceRefs=[]` 时仍返回 200，裁决只剩 M4-A03-E1。
- [x] Terra 按 `M4-Backend-Rework-Prompt-R2.md` 提交 R2 候选 `4b8aa77`；工作树干净，提交范围表面集中于 `apps/api/**` 与 M4 报告/证据。
- [x] 主持人对 `4b8aa77` 完成 M4-A03-E1 最终定向复审和完整门禁；裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，不再扩审。
- [x] 在最新干净 `main` 以 `--no-ff` 合并 Backend M4，merge commit `0faed6f`；合并后冻结契约、M4 定向行为、eval、强制无缓存根门禁和禁区检查全部通过。
- [x] 用户授权启动 Backend M5；从 `main@df59ac2` 创建 `codex/backend-m5` / `JDLENS-V2-backend-m5`，安装冻结依赖并验证后端起点。
- [x] 用户把 `M5-Backend-Execution-Prompt.md` 交给 GPT 5.6 Terra；Terra 在指定工作树交付候选 `361a5df`，工作树干净。
- [x] 主持人完成 Backend M5 首轮独立深审；工程门禁全绿，但登记 M5-A01～A04，裁决 `CHANGES_REQUIRED`。
- [x] 原 GPT 5.6 Terra 已提交 Backend M5 R1 代码 `c781660` 和证据 `f658f80`；候选工作区干净、禁止目录零改动，现停止等待定向复审。
- [x] 对 Kimi 的 Frontend M2 候选 `802765c` 完成一次完整独立深审；工程与 58/58 E2E 门禁通过，但登记 M2-FE-A01～A04，裁决 `CHANGES_REQUIRED`。
- [x] 用户自 2026-09-04 起将项目主持人 / 集成总负责人临时改派给 Kimi K3；上帝文档继续按角色而非固定模型生效，直到用户明确收回或再次改派。
- [x] 用户于 2026-09-04 解除 Frontend M2 冻结：指定原 Kimi K3 会话（M2 作者会话）作为功能所有者执行 `M2-Frontend-Rework-Prompt-R1.md` 锁定返修，临时主持人会话作为独立复审者；交付与复审由不同会话完成。
- [x] 对 Backend M5 R1 候选 `f658f80` 完成 M5-A01～A04 与直接回归的定向复审：四项独立探针全部通过，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`。
- [x] Backend M5 已以 merge commit `cb564cf` 合入 `main`；合并后冻结契约、91/91 tests、49/49 contract tests 与强制无缓存根门禁全部通过，禁区零改动。
- [x] 原 Kimi K3 会话在 `JDLENS-V2-frontend-m2` 完成 M2-FE-A01～A04 返修，交付干净 R1 候选 `af522e2` 后停止。
- [x] 临时主持人会话对 Frontend M2 R1 候选 `af522e2` 完成 M2-FE-A01～A04 与直接回归的定向复审：四项独立探针（含对抗变体）全部通过，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`。
- [x] 用户授权并确定开发方式（本地新会话或远端 Kimi 方案）后，从最新已验证 `main` 创建 Frontend M3 工作树并生成执行提示词。
- [x] 用户决定 Frontend M3+ 由网页端 Kimi 远端 agent 开发；主持人创建私有 origin（`KAIR38324/jdlens-v2`）、推送 main、生成 `M3-Frontend-Execution-Prompt.md`（F09 匹配工作区 + F05 版式检查/PDF）。
- [ ] 用户把 M3 执行提示词粘贴给网页端 Kimi agent（需已在该环境授权其访问并推送私有仓库 `jdlens-v2`）；远端完成并推送 `codex/frontend-m3` 后停止。
- [x] 主持人本地 fetch `codex/frontend-m3`（候选 `a82080d`），建只读复审工作树 `JDLENS-V2-review-m3`，四路并行深审（门禁复跑 / F09 行为 / F05 行为 / 报告对账与纪律）；零 A 类，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告写入 `M3-Frontend-Integration-Review.md`，B/C 类登记 §8.3。等待用户授权本地合并。
- [x] 用户授权合并；`codex/frontend-m3@a82080d` 无冲突合入 `main`，merge commit `6d3503b`。主持人以独立集成修复提交 `149dc0c` 关闭 M3-FE-B2（pdftotext `-enc UTF-8`），真实 main 冻结契约 PASS、强制无缓存根门禁全绿（0 cached）、全量 Playwright 75/75，禁区零改动；复审工作树已删除。远端 PAT 待用户 Revoke。
- [ ] 用户把 `M4-Frontend-Execution-Prompt.md` 派发给远端 agent 启动 Frontend M4（分支起点 = 最新 origin/main，即 `149dc0c`）。**（已作废：用户改定 M4 本地开发，见下条）**
- [x] 用户改定 Frontend M4 为本地开发；主持人从已验证 `main@d227f56` 创建 `codex/frontend-m4` / `JDLENS-V2-frontend-m4`，安装冻结依赖并验证起点基线，生成本地版执行提示词 `M4-Frontend-Execution-Prompt-Local.md`（远端版作废留存）。
- [ ] 用户把本地版 M4 提示词粘贴给本地功能会话开工；交付候选后主持人建只读复审工作树深审。**（已完成前半：本地功能会话已交付；复审已完成，见下行）**
- [x] 本地功能会话交付 Frontend M4 候选 `6a3af07`（6 提交、46 文件、工作树干净）；主持人建只读复审工作树 `JDLENS-V2-review-m4`，四路并行深审零 A 类，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告写入 `M4-Frontend-Integration-Review.md`，B/C 类与三条 DR 候选登记 §8.3。等待用户授权本地合并。
- [x] 用户授权合并；`codex/frontend-m4@6a3af07` 无冲突合入 `main`，merge commit `677eb18`；集成修复 `b53066d` 对齐报告性能数字（C1）。真实 main 冻结契约 PASS、根门禁五段 0 cached 全绿、全量 Playwright 94/94。Frontend M4 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`。
- [x] 用户确认 Frontend M5 采用本地开发；主持人从 `main@0bf67f9` 创建 `codex/frontend-m5` / `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m5`，安装依赖并完成 contracts、强制无缓存根门禁和 Playwright 94/94 起点验证，生成本地执行提示词。
- [x] 用户把 `M5-Frontend-Execution-Prompt-Local.md` 粘贴给本地 Kimi K3；Kimi 交付干净候选 `428008d` 后停止。
- [x] 主持人完成 Frontend M5 首轮独立深审；常规门禁全绿，但 5 个 A 类反例成立，裁决 `CHANGES_REQUIRED`，生成一次性定向返修提示词 R1。
- [x] 用户把 `M5-Frontend-Rework-Prompt-R1.md` 发送给原 Kimi K3；Kimi 在原工作树完成 A01～A05 主体返修并交付 `439f10f`，主持人定向复审后只保留 A02-E1。
- [x] Kimi 按 R2 提示词交付 `353fe31`；主持人确认 expired cancel 主路径关闭，并将同一 A02-E1 缩小为 `busy`/`nonce-mismatch` 结果分类分支。
- [x] Kimi 按 R3 最小提示词交付 `2adf937`；主持人独立复审结果白名单、取消互斥及回归，裁决 `PASS / FEATURE-COMPLETE / REVIEWED`。
- [x] `codex/frontend-m5@2adf937` 已以 merge commit `051cdec` 本地合入 `main`；真实 main 冻结契约、真实 API smoke、强制无缓存根门禁、Web standalone 与 Playwright 101/101 通过。至此前后端全部功能里程碑已合并，项目进入 `FEATURE-COMPLETE`。
- [x] 从 RS3 已验证 `main@38070b2` 建立 `codex/uat-a01-sse-cors` 独立后端返修树，安装冻结依赖，编写锁定范围提示词并创建 GPT-6 Sol 中等思考专用对话；功能模型已开始，尚未交付候选。
- [x] UAT-A01 原候选 `9533ebc` 九路径 HTTP 与 Chromium 双 Origin 正反例通过，已以 `88f4011` 合入；真实 main 零缓存根门禁和真实 API smoke 通过。但随后真实 JD 页面复现 E1，不能据此关闭 A 类。
- [x] UAT-A01-E1：Sol 候选 `56da57f` 独立真实 JD 页面与拒绝 Origin 浏览器反例通过，已以 `b76d8cc` 合入；主线冻结契约、强制零缓存根门禁、real API smoke 通过，A 类关闭。
- [ ] 按用户最新授权由主持人直接派发三名 Luna 子 agent：A `codex/pre-uat-luna-suite` 执行 T01–T12，B `codex/pre-uat-luna-api` 执行 T13–T17/T24–T29/T32，C `codex/pre-uat-luna-workflow` 执行 T18–T23/T30–T31。遵守 `PRE-UAT-Luna-Parallel-Plan.md`：固定端口的浏览器测试 A→B→C 串行，三线候选提交后由主持人整合与全量回归。原 `codex/pre-uat-qa` agent/树已中断保留，不再续写或合并。
- [x] 在独立前端专项工作树关闭 QA1-A01 的普通导航与站内 Link 未保存离开无提示；主持人独立复现旧版两红、候选和真实主线各 8/8 通过，已保存离开无误提示。主线 merge `4a06930`；完整试用前门禁仍待执行。
- [ ] 主持人复审新 Luna 候选、独立复现缺陷并分派独立专项修复；QA1-A01 与其他 A 类关闭后在更新的主线重跑跨域真实 API、直接回归与全量门禁。这些完成前不邀请用户真实试用。
- [x] Kimi K3 在 `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-design` 提交 D1 设计候选 `dabae9b` 后停止；未进入生产代码。
- [x] 用户观看 D1 总览与压力场景并明确批准审美；主持人核对正式证据与禁区、完成本地文档合并 `81bc603`，合并后契约和强制无缓存根门禁通过；RS1～RS4 实现路线已拆分，尚未启动生产实现。
- [x] Kimi 在独占 `JDLENS-V2-resume-studio-rs1` 交付 R1 干净候选 `7b3b8d3`；主持人关闭 A01/A02，并以 `4863527` 本地合入 main。合并后冻结契约、强制根门禁（0 cached）、RS1 Chromium 15/15、工作区清洁均通过。RS1 正式 `PASS / MERGED / FEATURE-COMPLETE`；RS2/RS3 尚未启动，下一阶段须从最新干净 main 新建专属工作树并另行派发给 Kimi。
- [x] 用户明确批准启动 RS2；主持人从最新干净 `main@659f09d` 创建 `codex/resume-studio-rs2` / `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs2`，冻结依赖安装及契约检查通过。初版 Kimi 提示词在派发前因用户专项改派失效。
- [x] 用户确认 RS2 临时交 GPT 5.6 Terra、RS3 仍交 Kimi K3；改派前 RS2 HEAD `659f09d`、status 干净，Terra 版唯一提示词与主持文档已更新，不需要重建或挪动工作树。
- [x] Terra 在独占 RS2 工作树交付干净候选 `868035b`；Sol 独立完成一次深审，契约、强制门禁、RS1/RS2 正向 E2E 全绿，但两条真实浏览器阴性反例属 A 类，裁决 `CHANGES_REQUIRED`。
- [x] Terra 按 R1 提示词交付干净候选 `179231c`；Sol 只复核 A01/A02 和直接回归，原阴性反例均通过，独立契约/强制根门禁与 Chromium 27/27 全绿，裁决 `PASS / REVIEWED / FEATURE-COMPLETE CANDIDATE`。
- [x] 用户确认 RS2 UX R2 手感；主持人将 `7ad5002` 以 `9eb226a` 本地合入 main，合并后冻结契约、强制无缓存根门禁和 RS1/RS2/视觉无障碍 Chromium 27/27 全绿。RS2 正式 `PASS / MERGED / FEATURE-COMPLETE`。
- [x] 用户曾指定交接对话中的 Codex（原主持人）续作 RS3，但未开工；随后明确要求新建 GPT-6 Sol 专用功能对话并将 RS3 独占续作权转交该对话。新任主持人保留 Director / integration owner 权限。
- [x] GPT-6 Sol 在原工作树保留草稿并交付干净 RS3 候选 `65151de`；原三项浏览器红测已关闭，十五套模板的 RS3 Chromium 8/8、交付报告与门禁证据齐备。
- [x] 主持人独立复审 R1：冻结契约、强制根门禁零缓存、RS3 Chromium 8/8 通过，但 PDF 阴性探针 1/1 复现所选模板版式丢失；裁决 `CHANGES_REQUIRED` 并发送定向返修要求，见 `RS3-Resume-Studio-Integration-Review-R1.md`。
- [x] Sol 在原 RS3 功能树关闭 A01、清理 B01/B02，交付干净 R2 候选 `341dac0`；主持人仅复测登记问题及直接回归，独立冻结契约、强制根门禁、定向单测 117/117 与 Chromium 35/35 通过，裁决技术 `PASS / REVIEWED`。
- [x] 用户查看十五套正式生产模板的长文 A4 联系表与代表 PDF，并于 2026-09-30 明确确认“可以合并”。
- [x] 主持人在最新干净 `main` 本地合并 `codex/resume-studio-rs3@341dac0` 为 `6d61d43`；真实主线冻结契约、强制无缓存根门禁、`build:e2e` 及 RS1/RS2/RS3/视觉无障碍 Chromium 35/35 通过，RS3 升级为 `PASS / MERGED`。未 push、部署或发布。
- [ ] RS4 尚未启动；下一阶段须从已验证的最新干净 `main` 创建独立工作树和执行提示词，不复用 RS3 历史功能树。
- [ ] 用户处置不再用于本地 M5 的远端 PAT（历史待办）；`JDLENS-V2-frontend-m4` 等23棵桌面过程树已于2026-10-09经用户授权清理。
- [x] 预生成 `M4-Frontend-Execution-Prompt.md`（F10 投递管理纯本地 + F11 面试准备 API-09~12 对 Mock），登记索引；待 M3 合并、main 前进后派发给远端 agent。
- [ ] `RELEASE-READY` 前置：在有 Docker 的环境执行 Backend M5 容器 smoke（镜像构建、Compose、只读 rootfs、tmpfs、SSE、SIGTERM）。

## 11. 关键文件索引

- 产品经理架构与原理读本：`docs/prd-v2/JDLENS-V2-PRODUCT-MANAGER-GUIDE.md`
- 简历工作台生产实现路线：`docs/plans/2026-09-17-resume-studio-implementation.md`
- Kimi RS1 唯一执行提示词：`docs/prd-v2/RS1-Resume-Studio-Paper-Implementation-Prompt.md`
- Terra RS2 唯一执行提示词：`docs/prd-v2/RS2-Resume-Studio-Editor-Implementation-Prompt.md`
- RS2 独立复审 R1 与 Terra 最小返修提示词：`docs/prd-v2/RS2-Resume-Studio-Integration-Review-R1.md`、`docs/prd-v2/RS2-Resume-Studio-Rework-Prompt-R1.md`
- RS2 R1 最终定向复审：`docs/prd-v2/RS2-Resume-Studio-Integration-Review-R2.md`
- RS2 用户视觉验收定向返修提示词：`docs/prd-v2/RS2-Resume-Studio-UX-Rework-Prompt-R2.md`
- RS2 UX R2 最终定向复审：`docs/prd-v2/RS2-Resume-Studio-Integration-Review-R3.md`
- Kimi RS3 十五套生产模板提示词：`docs/prd-v2/RS3-Resume-Studio-Templates-Implementation-Prompt.md`
- RS3 R1 独立复审与返修范围：`docs/prd-v2/RS3-Resume-Studio-Integration-Review-R1.md`
- RS3 R2 独立定向复审与生产视觉验收材料：`docs/prd-v2/RS3-Resume-Studio-Integration-Review-R2.md`
- UAT-A01 后端 SSE 跨域 CORS 定向返修提示词：`docs/prd-v2/UAT-A01-Backend-SSE-CORS-Rework-Prompt.md`
- UAT-A01 独立复审与主线合并结果：`docs/prd-v2/UAT-A01-Backend-Integration-Review.md`
- UAT-A01-E1 响应头暴露定向返修：`docs/prd-v2/UAT-A01-E1-Expose-Headers-Rework-Prompt.md`
- 用户试用前 Luna 专项测试执行单：`docs/prd-v2/PRE-UAT-QA-Luna-Execution-Prompt.md`
- AI 主持人接管手册：`docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md`
- PRD：`docs/prd-v2/PRD-V2.0-P00.md`
- 前端 TRD：`docs/prd-v2/TRD-Frontend-V2.0.md`
- 后端 TRD：`docs/prd-v2/TRD-Backend-V2.0.md`
- 契约冻结：`docs/prd-v2/M0-Contract-Freeze-Report.md`
- 决策日志：`docs/prd-v2/M0-Contract-Decision-Log.md`
- Frontend M0：`docs/prd-v2/M0-Frontend-Delivery-Report.md`
- Frontend M1 交付：`docs/prd-v2/M1-Frontend-Delivery-Report.md`
- Frontend M1 集成复审：`docs/prd-v2/M1-Frontend-Integration-Review.md`
- Frontend M1 返修二审：`docs/prd-v2/M1-Frontend-Integration-Review-R2.md`
- Frontend M1 独立深度代码审查：`docs/prd-v2/M1-Frontend-Code-Review-R2.md`
- Frontend M1 三轮返修提示词：`docs/prd-v2/M1-Frontend-Rework-Prompt-R2.md`
- Frontend M1 返修三审：`docs/prd-v2/M1-Frontend-Integration-Review-R3.md`
- Frontend M1 三审独立深度代码审查：`docs/prd-v2/M1-Frontend-Code-Review-R3.md`
- Frontend M1 四审前返修提示词：`docs/prd-v2/M1-Frontend-Rework-Prompt-R3.md`
- Frontend M1 返修四审：`docs/prd-v2/M1-Frontend-Integration-Review-R4.md`
- Frontend M1 最后一次定向返修提示词：`docs/prd-v2/M1-Frontend-Rework-Prompt-R4.md`
- Frontend M1 定向复审收口：`docs/prd-v2/M1-Frontend-Integration-Review-R5.md`
- Backend M1：`docs/prd-v2/M1-Backend-Delivery-Report.md`
- Backend M3 首轮集成复审：`docs/prd-v2/M3-Backend-Integration-Review.md`
- Backend M3 返修二审：`docs/prd-v2/M3-Backend-Integration-Review-R2.md`
- Backend M3 独立深度代码审查：`docs/prd-v2/M3-Backend-Code-Review-R2.md`
- Backend M3 返修三审：`docs/prd-v2/M3-Backend-Integration-Review-R3.md`
- Backend M3 三审独立深度代码审查：`docs/prd-v2/M3-Backend-Code-Review-R3.md`
- Backend M3 四审前返修提示词：`docs/prd-v2/M3-Backend-Rework-Prompt-R3.md`
- Backend M3 返修四审：`docs/prd-v2/M3-Backend-Integration-Review-R4.md`
- Backend M3 四审独立深度代码审查：`docs/prd-v2/M3-Backend-Code-Review-R4.md`
- Backend M3 五审前返修提示词：`docs/prd-v2/M3-Backend-Rework-Prompt-R4.md`
- Backend M3 返修五审（收口）：`docs/prd-v2/M3-Backend-Integration-Review-R5.md`
- Backend M4 执行提示词：`docs/prd-v2/M4-Backend-Execution-Prompt.md`
- Backend M4 契约裁决：`docs/prd-v2/M4-Contract-Decision-CCR12-Evidence.md`
- Backend M4 首轮集成复审：`docs/prd-v2/M4-Backend-Integration-Review.md`
- Backend M4 定向返修提示词：`docs/prd-v2/M4-Backend-Rework-Prompt-R1.md`
- Backend M4 R1 定向复审：`docs/prd-v2/M4-Backend-Integration-Review-R2.md`
- Backend M4 最小收口返修提示词：`docs/prd-v2/M4-Backend-Rework-Prompt-R2.md`
- Backend M4 最终定向复审收口：`docs/prd-v2/M4-Backend-Integration-Review-R3.md`
- Frontend M2 执行提示词：`docs/prd-v2/M2-Frontend-Execution-Prompt.md`
- Frontend M2 首轮集成复审：`docs/prd-v2/M2-Frontend-Integration-Review.md`
- Frontend M2 一次性定向返修提示词：`docs/prd-v2/M2-Frontend-Rework-Prompt-R1.md`
- Frontend M2 R1 定向复审（收口）：`docs/prd-v2/M2-Frontend-Integration-Review-R2.md`
- Frontend M3 执行提示词（远端开发）：`docs/prd-v2/M3-Frontend-Execution-Prompt.md`
- Frontend M3 首轮集成复审（PASS）：`docs/prd-v2/M3-Frontend-Integration-Review.md`
- Frontend M4 执行提示词（远端开发，**已作废**：M4 改本地开发）：`docs/prd-v2/M4-Frontend-Execution-Prompt.md`
- Frontend M4 执行提示词（本地开发，当前有效）：`docs/prd-v2/M4-Frontend-Execution-Prompt-Local.md`
- Frontend M4 首轮集成复审（PASS）：`docs/prd-v2/M4-Frontend-Integration-Review.md`
- Frontend M5 执行提示词（本地开发，当前有效）：`docs/prd-v2/M5-Frontend-Execution-Prompt-Local.md`
- Frontend M5 首轮集成复审（CHANGES_REQUIRED）：`docs/prd-v2/M5-Frontend-Integration-Review.md`
- Frontend M5 R1 定向返修提示词：`docs/prd-v2/M5-Frontend-Rework-Prompt-R1.md`
- Frontend M5 R1 定向复审（CHANGES_REQUIRED）：`docs/prd-v2/M5-Frontend-Integration-Review-R2.md`
- Frontend M5 R2 最小返修提示词：`docs/prd-v2/M5-Frontend-Rework-Prompt-R2.md`
- Frontend M5 R2 单点复审（CHANGES_REQUIRED）：`docs/prd-v2/M5-Frontend-Integration-Review-R3.md`
- Frontend M5 R3 最小返修提示词：`docs/prd-v2/M5-Frontend-Rework-Prompt-R3.md`
- Frontend M5 R3 最终复审与集成（PASS / MERGED）：`docs/prd-v2/M5-Frontend-Integration-Review-R4.md`
- 首次用户验收问题跟踪：`docs/prd-v2/UAT-TRACKER.md`
- 简历工作台重建设计合同：`docs/plans/2026-09-14-resume-studio-redesign.md`
- Kimi D1 视觉设计唯一提示词：`docs/prd-v2/D1-Resume-Studio-Visual-Design-Prompt.md`
- 主持人交接文档（Kimi K3 → GPT，2026-09-10）：`docs/prd-v2/HANDOVER-2026-09-10-KimiK3-to-GPT.md`
- 主持人交接文档（GPT 当前会话 → 新主持人会话，2026-09-29）：`docs/prd-v2/HANDOVER-2026-09-29-GPT-to-New-Host.md`
- Backend M5 执行提示词：`docs/prd-v2/M5-Backend-Execution-Prompt.md`
- Backend M5 首轮集成复审：`docs/prd-v2/M5-Backend-Integration-Review.md`
- Backend M5 一次性定向返修提示词：`docs/prd-v2/M5-Backend-Rework-Prompt-R1.md`
- Backend M5 R1 定向复审（收口）：`docs/prd-v2/M5-Backend-Integration-Review-R2.md`
- 冻结契约：`packages/contracts/`

## 12. 状态变更日志

### 2026-08-26

- Frontend M0 二审返修通过并快进合入 `main`，收口 HEAD 为 `e58b488`。
- 在合并后的 `main` 执行强制无缓存全仓检查，全部通过。
- Backend M1 报告从历史 `PARTIAL` 正式关闭为 `PASS`，提交 `82b9d54`。
- 创建 `codex/frontend-m1` / `JDLENS-V2-frontend-m1` 并交付 Kimi 提示词。
- 创建 `codex/backend-m2` / `JDLENS-V2-backend-m2`，验证后端基线并交付 Terra 提示词。
- 建立本文作为上下文压缩后的持久化集成记忆。

### 2026-08-27

- 接收 Terra Backend M2 交付，分支 `codex/backend-m2`，HEAD `010d92f`；交付方自报 PASS。
- 独立确认提交范围干净、冻结契约零漂移、API 测试 41/41、合同测试 19/19 通过。
- 通过真实路由与模块级变异复现 API-05 静默截断、超长标题 500、开发 HTTP 公网放行、PDF escaped-name 绕过和伪结构修复等问题。
- 集成裁决改为 `CHANGES_REQUIRED`；禁止合并，等待 Terra 原分支返修。
- 接收 Terra 首轮返修 HEAD `41d8e8d`；独立复跑契约、API 49/49、合同 23/23、eval 15/15 均通过。
- 确认 API-05 边界、loopback-only HTTP 和结构修复已关闭；独立构造的 Flate `/ObjStm` Launch PDF 仍被解析器接受。
- 确认 eval runner 已可执行，但覆盖矩阵仍缺失 TRD §13.2 的语言、内容和失败类型要求；二审继续 `CHANGES_REQUIRED`。
- 接收 Terra 第二轮返修 HEAD `4a63b90`；独立复跑契约、API 50/50、合同 23/23、eval 33/33 均通过。
- 使用合法 `/Type /Obj#53tm` Flate object stream 再次复现 `/Launch` 被接受；确认对象流识别仍可被 PDF Name 转义绕过。
- 逐 case 核查发现多项 eval 仅更换类别标签，实际输入或变异没有覆盖对应场景；三审继续 `CHANGES_REQUIRED`。
- Terra 报告第三轮返修中间状态：受限 PDF lexer 与 13 类 xref-stream fixture 已完成核心验证，eval 字段级 mutation 和元测试已开始；但真实输入、报告、全门禁和提交未完成。
- 只读核对确认 `codex/backend-m2` 仍在 `4a63b90`，6 个 `apps/api` 文件有未提交改动，`git diff --check` 通过；未对功能工作树执行任何写操作。
- 接收 Terra 第三轮返修 HEAD `8043161`；独立复跑契约、API 51/51、合同 23/23、eval 33/33 均通过。
- 使用前置单字节 `(` stream + 后置 Flate ObjStm `/Launch` 的合法 PDF 复现 lexer desynchronization；PDF.js 可解析且正文可提取，解析器仍接受恶意 action。
- 四审继续 `CHANGES_REQUIRED`；后续转为对象解析架构修复，不再接受自制整文件 lexer 的特例补丁。
- 接收 Terra 最终候选 HEAD `60bc63b`；确认自制 lexer 已由 `pdf-lib` parsed object inspection 取代，eval 元测试核对实际 changed paths 与真实输入 traits。
- 独立重放 escaped/stream-desync/末尾恶意 ObjStm 均被拒绝，良性对象流正常导入；API 53/53、合同 23/23、eval 33/33 通过且 eval 报告两次哈希一致。
- 强制无缓存根门禁全部通过，禁止目录零改动且工作区干净；Backend M2 五审正式裁决为 `PASS / REVIEWED`，等待用户选择分支收尾方式。
- 用户授权集成负责人决定收尾；将 `codex/backend-m2@60bc63b` 无冲突合入 `main`，merge commit 为 `2569d04`。
- 合并后的 `main` 再次通过冻结契约检查和 `TURBO_FORCE=true pnpm run check`（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached）。
- Backend M2 Git 工作树登记与分支已清除；Windows 留下的普通目录 `JDLENS-V2-backend-m2` 不再是 Git 工作树，已记录为可手工删除的残余目录。Kimi 的 Frontend M1 工作树未受影响。
- 在不触碰 Kimi Frontend M1 的前提下启动 Backend M3 准备：范围严格限定为 API-07/08、证据/事实验证、SSE、Prompt 与固定评测；执行提示词写入 `M3-Backend-Execution-Prompt.md`。
- 创建 `codex/backend-m3` / `JDLENS-V2-backend-m3`，从 `main@386b36c` 起步；冻结契约、API 53/53、合同 23/23、lint/typecheck/build 与工作区清洁检查全部通过。
- 接收 Kimi Frontend M1 候选 `0990b4f`；确认九个提交、交付报告、冻结契约/后端零改动和干净起始状态。
- 独立执行强制无缓存根门禁与 Playwright 19/19 均通过；视觉、响应式和自动 a11y 达到可用基线。
- 真实浏览器复现 600 ms 自动保存窗口导致立即刷新丢字段，并证明契约合法 E3 候选会丢失 `missingQuestions`、显示采用动作且可写入虚构事实。
- 静态与事务边界复审确认 aiTask 全局最新记录竞态、备份主线程同步解压且无资源预算、替换恢复后置失败不回滚；视觉 E2E 还会覆盖七张跟踪截图但不做基线比较。
- Frontend M1 首轮裁决为 `CHANGES_REQUIRED`，独立报告写入 `M1-Frontend-Integration-Review.md`；功能分支未被修改，等待 Kimi 原分支返修。
- 只读发现 Backend M3 已形成候选 `eb85366` 并提交交付/事实安全报告；仅登记为 `CANDIDATE / UNREVIEWED`，未提前采信或合并。
- 接收 Terra Backend M3 正式交付摘要；独立复跑契约、API 59/59、合同 28/28 和强制无缓存总门禁均通过。
- 真实路由复现空/null/伪 EvidenceRef、数字顺序反转、公司与数字删除、normalization 正负号反转及录用概率保证性输出；现有事实层全部接受并返回 200。
- 核查确认 eval 的 mutation/changed paths/severe errors 和多个 input traits 为硬编码或标签化，15/15 无法检测上述回归；首轮裁决改为 `CHANGES_REQUIRED`。
- Backend M3 集成报告写入 `M3-Backend-Integration-Review.md`；功能分支保持干净，等待 Terra 原分支返修，M4 未启动。

### 2026-08-28

- 接收 Backend M3 返修候选 `e589eb9`；确认五个返修提交、禁止目录零改动和工作区干净。
- 独立复跑冻结契约、API 66/66、合同 35/35、eval 20/20 和强制无缓存根门禁，全部工程检查通过。
- 真实路由复现事实关系反转、无后缀中文项目名替换、全小写技术栈替换，以及中英文招聘倾向性语言绕过，均被生产路由以 HTTP 200 接受。
- 独立深度代码审查得到相同结论，并确认固定 eval 的场景和断言无法把上述严重错误计入失败。
- B-01、B-03、B-06 关闭；B-02、B-04、B-05 继续失败。二审维持 `CHANGES_REQUIRED`，报告写入 `M3-Backend-Integration-Review-R2.md`，M4 未启动。
- 用户再次确认当前主 Agent 必须持续担任项目主持人，并要求上下文压缩后以持久记录恢复身份和进度；相应恢复不变量已同时固化到根 `AGENTS.md` 和本文第 0 节。
- 只读同步 Frontend M1 实时状态：分支已从 `0990b4f` 推进至 `7feb2bc`，包含即时保存、API-02 事实边界/task 归属与回归测试三个提交；备份 archive/rollback、gateway、UI/E2E 等仍有未提交改动，因此状态为返修进行中而非重新交付，二审尚未开始。

### 2026-08-31

- 接收 Frontend M1 候选 `fc4ea19` 与 Backend M3 候选 `13f6ae9`；核对分支、提交范围、禁止目录和工作区清洁状态。
- 对两个候选并行执行独立深度代码审查；主分支新增四份 R2/R3 代码审查与集成裁决报告，功能工作树未被修改。
- Frontend 独立复现 ZIP local-header understatement：中央目录 2 MiB、local size 1 的归档在 1 KiB 预算下仍完整膨胀；同时确认空 EvidenceRef 可采用、并发选文件审核/恢复对象错配和跨标签页草稿静默覆盖。
- Backend 强制重新构建后，经真实 Fastify 路由复现 `缩短→延长`、`ms→s`、普通中英文专名替换和多种招聘结果概率同义表达均被 HTTP 200 接受；还确认合法 E2 重排与正常面试建议误杀。
- 独立包级测试通过：Frontend local-data 73/73、web 67/67；Backend API 69/69、contract 37/37。两条候选的 `TURBO_FORCE=true pnpm run check` 均通过且全部 0 cached。
- 两条候选均裁决为 `CHANGES_REQUIRED`；不合并，不启动 Frontend M2 或 Backend M4，等待 Kimi/Terra 在各自原分支返修。

### 2026-09-01

- 接收 Frontend M1 R2 返修候选 `ce63bf5`；确认八个提交、冻结契约/后端零改动、候选工作区干净。
- 独立复跑契约、local-data 93/93、web 86/86、定向双标签 Playwright 与 `TURBO_FORCE=true pnpm run check`，工程门禁全部通过。
- 真实复现半填草稿已写入但恢复数为 0、旧 payload 配新 stamp 成功 CAS、完成路径无条件覆盖新版本，以及错误 `entityType:jd` 证据仍被判为 adoptable。
- 独立深审进一步用真实 gateway 复现备份审批后新增冲突复用旧 collection 决议并覆盖，确认 ZIP closed-set、Worker 错误分型、invalid 冲突规划和事实安全正例仍需修正。
- Frontend M1 三审继续 `CHANGES_REQUIRED`；写入 R3 代码审查、集成裁决与四审前返修提示词。候选代码未改，不合并，不启动 Frontend M2。
- 接收 Backend M3 R3 返修候选 `e72d127`；确认单提交、禁止目录零改动和候选工作区干净。
- 独立复跑契约、API 70/70、合同 38/38、eval 42/42、两次 eval 哈希和强制无缓存根门禁，全部工程检查通过。
- 真实 JSON/SSE 路由仍复现多 claim/长距离量化关系反转、无 cue/尾部截断实体替换，以及“正常建议 + 录用概率”复合文本和招聘结果同义表达漏放；普通英文句首动词改写仍被误杀。
- 独立深审得到 3 critical、3 warning、1 info；确认生产构建仍导出 safety-disable factory，42 场景 eval 未发现真实绕过。
- Backend M3 四审继续 `CHANGES_REQUIRED`；写入 R4 代码审查、集成裁决与五审前返修提示词。候选代码未改，不合并，不启动 Backend M4。
- 用户批准调整审核治理：引入 A 类里程碑阻塞/B 类 M5 加固分级、一次深审加一次针对性复审的审核预算，以及 `FEATURE-COMPLETE`/`RELEASE-READY` 双门槛。
- 当前 Frontend M1 与 Backend M3 仍有可执行 A 类复现，因此维持 `CHANGES_REQUIRED`；既有报告中的误杀、统计命名、测试辅助导出和其他质量警告转入 M5 Hardening Backlog，不再阻止下一次功能完成裁决。
- 接收 Backend M3 R4 返修候选 `076b853`；确认单提交、禁止目录零改动、候选工作区干净，生产安全关闭入口已移除。
- 按新审核预算只重放已登记 A 类：多 claim/长距离量值、无 cue/截断实体、复合招聘结果文本的 JSON/SSE 反例全部关闭，直接正例仍通过。
- 独立复跑 contracts、API 71/71、合同 39/39、eval 56/56、双次确定性哈希和 `TURBO_FORCE=true pnpm run check`，全部通过且 0 cached。
- Backend M3 五审正式裁决为 `PASS / FEATURE-COMPLETE / REVIEWED`；不再要求返修，等待本地合并，M4 未启动。
- 用户授权本地合并；`codex/backend-m3@076b853` 无冲突合入 `main`，merge commit 为 `42d3206`。
- 合并后的真实 `main` 再次通过冻结契约与 `TURBO_FORCE=true pnpm run check`（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached）；Backend M3 更新为 `PASS / MERGED / FEATURE-COMPLETE`，M4 未启动。

### 2026-09-02

- 用户授权并行启动 Backend M4；确认 Backend M3 已合并且最新 `main@b98ca26` 干净，Frontend M1 仍在独立工作树返修，两者写域可隔离。
- 创建 `codex/backend-m4` / `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m4`，起点固定为 `b98ca26`，冻结依赖安装成功。
- 新增 `M4-Backend-Execution-Prompt.md`，范围仅 API-09 至 API-12、无服务端会话文字面试、事实/评分安全、SSE 和确定性 `eval:m4`；明确禁止 M5、契约、前端和共享包改动。
- 在新工作树按正常串行方式验证起始基线：冻结契约、API lint/typecheck/build、API test 71/71、test:contract 39/39 全部通过，工作区干净。
- Terra 开始 Backend M4，并完成 API-09～11 的初步路由、独立 Prompt、JSON/SSE 契约与安全测试；当前改动尚未提交。
- Terra 对 API-12 fail-closed 并提交 Decision Request：冻结 fixture 的 Resume EvidenceRef 无法由仅含 `resumeFacts` 文本的请求验证。
- 主持人独立复核确认 API-09 与 API-11 fixture 也有同类来源错配；批准 CCR-12，以请求内 JD 修正 API-09，以请求内 interviewTurn 修正 API-11/12，API-10 保持 Resume 证据。
- CCR-12 不改变 Schema、OpenAPI 结构、生成类型、错误码、SSE 或 P0 边界；重新生成 118 fixtures、显式刷新 `2.0.0` baseline，并加入 entityId/fieldPath/quote 来源绑定阴性对照。契约 lint、strict validation 与 breaking check 全部通过。

### 2026-09-03

- 接收 Kimi Frontend M1 R3 候选 `437cd03`；确认三个提交、29 个返修文件、禁区零改动和候选工作区干净。
- 独立复跑 contracts、local-data 108/108、web 126/126、Playwright 2f/2g 5/5 与 `TURBO_FORCE=true pnpm run check`；全部通过且 0 cached。
- 确认备份逐 revision 审批、向导原子完成、半填恢复、EvidenceRef entityType、ZIP closed-set、Worker 分型等 R3 主体均已关闭。
- 真实复现损坏草稿列表读取后同 id 被有效更新、旧页面无条件清除仍删除新版本；静态调用链确认创建等待期间向导仍可导航/编辑，晚到输入可能不进入已创建 Resume。
- 四审裁决 `CHANGES_REQUIRED`，但审核范围已收口：只返修上述两项 A 类竞态，envelope 顶层严格校验与 Schema 可变引用进入 M5；下一次不再开放式深审。
- 接收 Backend M4 候选 `8a9a3e2`；确认 CCR-12 已接入，提交范围、冻结契约零漂移和工作区清洁符合要求。
- 独立真实 Fastify 路由复现 API-10 虚构公司/职位/年限/团队/营收仍返回 200，API-12 第二题评分可引用第一题答案，API-11 历史答案可冒充本轮反馈，明确代答与招聘结果同义表达仍进入成功响应。
- 按交付顺序复跑 contracts、API lint/typecheck/test；前三项通过，但 API test 实际 77/78，新增并发隔离测试因读取错误 Prompt 路径返回 500，后续门禁按 fail-fast 停止。
- Backend M4 首审裁决 `CHANGES_REQUIRED`；登记 M4-A01～A04，生成一次性定向返修提示词。下一次只验证登记项和直接回归，不再开放新的低影响措辞攻击面。
- 接收 Frontend M1 R4 候选 `6e52db1`；按四审锁定边界只验证损坏草稿 CAS 清理与创建期写冻结，两项行为测试和直接回归全部通过。
- 候选 contracts、contract-client 25/25、local-data 108/108、web 132/132、Playwright 5/5 和强制无缓存全仓门禁通过，禁区零改动且工作区干净。
- Frontend M1 以 merge commit `9d06892` 合入最新 `main`；`pnpm-lock.yaml` 依据组合 manifests 重新生成，合并后 contracts、强制无缓存根门禁、API 71/71、contract 39/39 与定向 Playwright 5/5 全部通过。
- Frontend M1 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`；原工作树转只读历史，Frontend M2 已解除前置阻塞但尚未启动。
- 接收 Backend M4 R1 候选 `1496747`；确认提交范围、禁区零改动和候选工作区清洁，独立复跑 contracts、API lint/typecheck/build、81/81 tests、48/48 contract tests 与 20/20 `eval:m4` 全部通过。
- 定向复核确认 M4-A01、A02、A04 已关闭，A03 的代答与招聘结论已关闭；但同一“历史批处理 30→12 分钟冒充本轮沟通回答”反馈在 `evidenceRefs=[]` 时经真实 API-11 JSON 路由返回 200。
- 该问题是已登记 A03 的直接分支绕过，维持 `CHANGES_REQUIRED`；范围收口为 M4-A03-E1 的一个最小逻辑修正、JSON/SSE 回归和 eval 场景，完成后只作最终验证，不再扩展措辞或攻击面。
- 建立 `AI-PROJECT-HOST-HANDBOOK.md` 作为模型更换、窗口切换和上下文压缩后的稳定主持人接管手册；`AGENTS.md` 已将其加入集成恢复必读清单。动态 HEAD 与下一动作仍只由本文维护，避免双重状态源。
- 用户授权启动 Frontend M2。主持人在 `main@7d181fb` 先执行只读起点验证：冻结契约、contract-client 25/25、local-data 108/108、web 132/132、既有 Playwright 31/31 及 `TURBO_FORCE=true pnpm run check` 均通过，工作区保持干净。
- 创建 `codex/frontend-m2` / `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m2`，起点固定为 `7d181fb`；`pnpm install --frozen-lockfile` 成功，工作树包级基线 contracts、contract-client 25/25、domain 74/74、local-data 108/108、ui 43/43、web 132/132、lint/typecheck/build 全部通过且工作区干净。
- 新增 `M2-Frontend-Execution-Prompt.md`，范围仅 F03 文件导入、F06 六类模板完成、F07 JD、F12 AI 设置；明确禁止冻结契约、后端、F08/F09/F10/F11 和 Frontend M3+。工作树与提示词已准备，等待用户交给 Kimi K3 开始。
- Frontend M2 启动收尾核对时发现 Terra 已将 Backend M4 推进至干净 R2 候选 `4b8aa77`，包含 `daff6b6` 最小修复和 `4b8aa77` 报告/评测证据提交；仅登记为待最终复审候选，未采信交付结论、未修改功能工作树、未合并或启动 M5。
- 主持人按锁定边界完成 Backend M4 R2 最终定向复审：空 EvidenceRef 历史事实在 JSON/SSE 均 fail closed，通用空引用反馈仍成功；A01/A02/A04、代答、招聘结论与并发隔离无回归。
- 独立复跑 contracts、API 82/82、contract 49/49、双次 `eval:m4` 21/21（哈希均为 `9c6cd99c7f1ff16b283a349b855b9b7a08750c4d947f2930628572c8d9deb514`）和强制无缓存根门禁，全部通过；禁区零改动、候选工作树干净。Backend M4 裁决为 `PASS / FEATURE-COMPLETE / REVIEWED`，等待本地合并。
- 将 `codex/backend-m4@4b8aa77` 无冲突合入最新 `main`，merge commit 为 `0faed6f`；first-parent diff 仅含 `apps/api/**` 与 M4 报告/证据，无契约、前端、共享包或锁文件改动。
- 合并后的真实 `main` 再次通过冻结契约、M4 定向测试 11/11、`eval:m4` 21/21 同一哈希及 `TURBO_FORCE=true pnpm run check`（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached）；工作区干净。Backend M4 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`，Backend M5 解除前置阻塞但尚未启动。
- 用户授权启动 Backend M5。主持人确认最新 `main@df59ac2` 干净且无 remote，创建 `codex/backend-m5` / `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m5`，未复用只读的 backend-m4 工作树。
- M5 新工作树完成 `pnpm install --frozen-lockfile`；起点 contracts 12 API / 107 Schema / 118 fixture、API lint/typecheck、82/82 tests、49/49 contract tests、build、`git diff --check` 与工作区清洁全部通过。
- 新增 `M5-Backend-Execution-Prompt.md`，锁定资源治理、限流/并发、CORS/健康/可观测性、Docker/Compose、依赖安全、容量证据和后端积压处置；明确禁止冻结契约、前端/共享包、服务端业务状态和跨栈发布冒领。工作树与提示词已准备，等待用户交给 GPT 5.6 Terra 开始。
- 同轮只读核对确认 Kimi 的 Frontend M2 已推进到干净 HEAD `acfab74`，包含 9 个可见功能提交；尚未收到正式交付，故只登记为 `IN PROGRESS / UNREVIEWED`，未复审、未合并、未启动 Frontend M3。
- 接收 Terra Backend M5 候选 `361a5df` 与两份报告；确认四个提交、禁止目录零改动和候选工作区干净。Docker 在本机不可用，候选诚实标记容器 smoke 未执行。
- 独立复跑 contracts、API lint/typecheck/build、87/87 tests、49/49 contract tests、`eval:m2` 33/33、`eval:m3` 56/56、`eval:m4` 21/21 和 `TURBO_FORCE=true pnpm run check`；全部工程门禁通过且 0 cached。
- 真实路由证明把同一合成 Key 放入 Authorization 与 model 后，审计事件仍包含完整 Key；生产 `server.ts` 又未接入交付的日志/指标适配器。用 Docker bridge 对端和不同 XFF 重放时，两名客户端共享一个限流桶。
- 直接调用生产 admission 证明同一窗口 25,050 个地址留下 25,050 个 bucket，没有硬上限；静态部署检查确认 Nginx server 级 2 MiB 限制会阻断 API-03 的合法 10 MiB 文件预算。
- Backend M5 首审裁决 `CHANGES_REQUIRED`，登记 M5-A01～A04 并生成一次性定向返修提示词；下一轮只验证四项及直接回归，不重新打开 M1–M4 或无限词表审查。
- 并行只读核对发现 Kimi Frontend M2 已提交至干净 `802765c`，包含交付报告；状态提升为 `CANDIDATE / UNREVIEWED`，尚未采信、复审或合并。

### 2026-09-04

- 接收 Kimi Frontend M2 正式候选 `802765c`；确认 15 个提交、106 个变更文件、冻结契约/后端/根 manifest/锁文件零改动和候选工作区清洁。
- 独立复跑冻结契约、domain 120/120、local-data 122/122、web 228/228、production build、Playwright 58/58 与 `TURBO_FORCE=true pnpm run check`；全部通过且根门禁 0 cached，抽查三视口截图未见 A 类视觉故障。
- 直接执行复现 F03 片段在选择时已写入、commit 再重放导致重复，且“包含后排除”不会撤销内容；捕获真实 client headers 证明 BYO Key 被发送给 API-05 和 health 等非 AI 路由。
- 真实 API-06 路由复现用户编辑 hardSkills 后，字符串化 `confirmedFields` 与 Provider 数组结果类型冲突并返回 502；代码路径确认 JD 多 dependent 解绑/级联删除可在后续冲突或异常时留下无 undo 的部分变更。
- Frontend M2 首审裁决 `CHANGES_REQUIRED`，登记 M2-FE-A01～A04 并生成一次性定向返修提示词；下一轮只验证四项和直接回归，不展开第二次全面审查。
- 恢复核对先发现 Backend M5 分支推进至 `c781660` 且两份报告未提交，随后 Terra 完成 `f658f80` 证据提交；最终工作区干净、禁止目录零改动，记为 `R1 CANDIDATE / UNREVIEWED`，本轮不采信、不复审、不合并。
- 用户将项目主持人 / 集成总负责人临时改派给 Kimi K3，预计数天，以用户明确收回或再次改派为终止条件；稳定手册和权威顺序保持模型无关。
- 因 Kimi K3 是 Frontend M2 作者，建立强制利益冲突隔离：该工作树临时只读，Kimi 不得返修、自审、自批或合并自己的候选；可独立处理 Terra 的 Backend M5 R1 定向复审。
- 用户正式解除 Frontend M2 冻结：指定原 Kimi K3 会话（M2 作者会话）作为功能所有者执行 `M2-Frontend-Rework-Prompt-R1.md` 锁定返修，临时主持人会话作为独立复审者裁决；两个会话角色分离。Backend M5 R1 定向复审已启动，工程门禁与 A01～A04 独立探针由主持人并行委派执行助手复核。
- 完成 Backend M5 R1 定向复审：M5-A01 跨字段 Key/正文四路径（JSON 成功/失败、SSE、对抗字段）审计与指标零泄漏且生产入口接通；M5-A02 代理后客户端独立计数、伪造转发链与非信任来源均不能绕过；M5-A03 同窗口 25,050 唯一地址实测 20,000 准入/5,050 拒绝/表长封顶且过期回收正常；M5-A04 Nginx 对 API-03 精确路由 11m、其余 2m、API 自身 10 MiB 上限不变。裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告写入 `M5-Backend-Integration-Review-R2.md`。
- 将 `codex/backend-m5@f658f80` 无冲突合入 `main`，merge commit 为 `cb564cf`；first-parent diff 仅含 `apps/api/**`、Docker/Compose/Nginx 材料和 M5 报告。合并后的真实 `main` 再次通过冻结契约检查、API 91/91、contract 49/49 与 `TURBO_FORCE=true pnpm run check`（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached），工作区干净。Backend M5 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`；后端全部里程碑完成，Docker 容器 smoke 保留为 `RELEASE-READY` 发布门槛。
- 接收原 Kimi K3 会话的 Frontend M2 R1 候选 `af522e2`（`6ae495b` 代码返修 + `af522e2` 报告证据）；确认 2 个提交、允许写域内变更、禁区零改动和候选工作区干净。
- 临时主持人会话完成 Frontend M2 R1 定向复审：A01 片段决策改纯意图、commit 唯一归并（双份/幽灵残留/往返重复均不复现）；A02 非 AI 路由 Authorization 键不存在且 Key 通道零调用；A03 标量确认真实路由 200、字符串化数组对抗仍 502（后端防线完好）、source=user 数组字段本地保护保留；A04 图级删除冲突/中途故障全回滚零广播、成功 undo 覆盖全图。独立复跑门禁：domain 127/127、contract-client 28/28、local-data 127/127、mock-server 58/58、web 229/229、Playwright 59/59、根门禁全部 0 cached 通过。裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告写入 `M2-Frontend-Integration-Review-R2.md`；等待用户授权本地合并，合并前不启动 Frontend M3。
- 用户授权本地合并；`codex/frontend-m2@af522e2` 无冲突合入最新 `main`，merge commit 为 `c667793`（两侧均未改锁文件）。合并后真实 `main` 通过冻结契约、强制无缓存根门禁（五阶段全部 0 cached）与全量 Playwright 59/59；首次 E2E 因 shell 代理变量（含 ALL_PROXY）劫持 loopback 探测误报端口占用，清除后通过，该环境事实已记入第 9 节。Frontend M2 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`；Frontend M3 前置解除，待用户授权与开发方式决定后启动。
- 用户决定 Frontend M3/M4/M5 由网页端 Kimi K3 远端 agent 开发、交付后拉回本地由主持人独立复审。经用户授权，主持人用 gh 创建私有仓库 `KAIR38324/jdlens-v2` 并仅推送 `main`（`702797c`）作为 `origin`；远端交付协议记入第 9 节。
- 依据 PRD §8/§15、TRD §6.5/§6.9/§9/§10 与冻结契约现状生成 `M3-Frontend-Execution-Prompt.md`：范围锁定 F09 匹配工作区（API-07/08 流式 Mock）+ F05 版式检查与真实 PDF 导出，含环境引导验证、远端分支纪律、写域/禁区、验收命令与停止点；预告 API-06 五字段缺口的 Decision Request 流程。Frontend M3 状态转为 `PREPARED / ASSIGNED`，等待用户把提示词粘贴给网页端 Kimi agent。
- 用户已将 M3 完整提示词发给网页端 Kimi agent 并开工（M3 转为 IN PROGRESS）。因完整范围对单次云端会话偏重，主持人追加"F09 完成后先 push 中间 checkpoint 再继续 F05"的交付节奏调整（经用户转发）。兜底预案：若云端会话在 F09 checkpoint 后中断，已推送部分按 M3-A 规模复审，剩余 F05 另写 M3-B 提示词交接；若环境根本不可用则切回本地会话开发。
- 主持人预生成 `M4-Frontend-Execution-Prompt.md`：范围按 TRD §10 锁定 F10 投递管理（纯本地：四视图共享查询、看板拖拽键盘等价+事件可撤销、自定义字段影响报告、1000 条 ≤200ms）+ F11 面试准备（API-09~12 对 Mock：勾选入库 mastery 三态、证据+双语四时长、禁代答、部分报告+评分附证据禁通过率）；沿用 M3 远端纪律骨架，分支起点留为派发时点最新 origin/main。Frontend M4 状态转为 `PREPARED`，不提前派发。
- 用户转发远端 M3 进度同步（观测记录，非交付非复审）：引导验证全过（Node 20 + pnpm 10.5.2，提示词已预留该版本情形）；web 单测 229/229、既有 59 项 E2E 可复现通过，其中 2 条视觉用例因沙箱内 Playwright tracing（retain-on-failure）teardown 挂起而关 trace 运行，声称非产品缺陷——复审时将独立复核 trace 改动是否仅限测试基建；API-07/08 链路探测零改动可用；domain 层已本地提交 `f93ddd1`（MatchTask 状态机、审核流转、事实防线、变体纯构建），尚未推送故无法核对。进行中为 F09 页面层。期待兑现：F09 checkpoint push 与报告如实标注 trace 环境说明。
- 远端 Kimi 交付 Frontend M3 完整候选 `codex/frontend-m3@a82080d`（5 提交、80 文件 +6399/-41、工作区干净、已停止）。主持人完成首轮完整深审：表面核对禁区/依赖零改动；四路子代理并行深审。门禁复跑全绿（contracts check PASS；单测 domain 154/local-data 127/contract-client 28/mock-server 58/ui 43/web 250；lint 8/8、typecheck 14/14；production build 0 警告；TURBO_FORCE 根门禁五段 0 cached；Playwright 本机 74/75——唯一失败为 m3-export 的 pdftotext 交叉验证在本机 Xpdf 4.00 上 CJK 乱码，根因是测试缺 `-enc UTF-8` 且按存在性探测，PDF 产物经 ToUnicode 提取与独立生成探针两路验证无缺陷）。F09：状态机/SSE 取消恢复/partial 只落草稿/原子落库/CAS/Key 仅 AI 路由/事实防线 7 条对抗探针全部在提交路径真实生效。F05：PDF 1.7 自写装配器 MediaBox 精确、字体子集 OFL 齐备 7693 字形×2、门禁 domain 层单一口径、文件名规则与可编辑、性能方法可信且数字达标、47 项视觉证据抽查真实互异。零 A 类；登记 M3-FE-B1（skippedIds 不透出）/B2（pdftotext 测试可移植性）/B3（en/mixed 视觉证据名不副实，根源在冻结 fixture）/B4（性能预算无硬门禁）+ C1～C7 入 §8.3；DR-M3-01 措辞修正后与 Frontend M2 既有 API-06 五字段 DR 候选去重合并。裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告 `M3-Frontend-Integration-Review.md`；等待用户授权本地合并。
- 用户授权合并；`codex/frontend-m3@a82080d` 无冲突合入 `main`，merge commit `6d3503b`。合并后真实 main 冻结契约 breaking-change PASS、强制无缓存根门禁全绿（build 7/7，0 cached）、禁区零改动。主持人顺手以独立集成修复 `149dc0c` 关闭 M3-FE-B2（pdftotext 强制 `-enc UTF-8`，Xpdf 宿主实测由乱码转为正确提取），全量 Playwright 复跑 **75/75**。复审工作树 `JDLENS-V2-review-m3` 已删除。Frontend M3 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`；剩余 B1/B3/B4 + C1～C7 留 §8.3，DR-M3-01 并入 API-06 五字段 DR 候选。Frontend M4 提示词已就绪，待用户派发；远端 PAT 待 Revoke。
- 用户改定 Frontend M4 为本地开发（远端模式弃用）。主持人从已验证 `main@d227f56` 创建 `codex/frontend-m4` / 工作树 `JDLENS-V2-frontend-m4`，安装冻结依赖并跑起点基线验证；生成本地版执行提示词 `M4-Frontend-Execution-Prompt-Local.md`（沿用 M2 本地形式：固定工作树/分支/起点、禁区、F10+F11 范围、清代理跑 E2E 等本地环境事实、不 push 纪律），远端版 `M4-Frontend-Execution-Prompt.md` 作废留存。等待用户把本地提示词粘贴给本地功能会话开工。

### 2026-09-10

- 本地功能会话交付 Frontend M4 候选 `codex/frontend-m4@6a3af07`（6 提交、46 文件 +15230/-20、工作树干净、已停止）。主持人完成首轮完整深审：表面核对禁区/依赖零改动；四路子代理并行深审。门禁复跑全绿（contracts check PASS；单测 domain 194/local-data 132/web 294；lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7 全部 0 cached；Playwright 全量 **94/94** 实跑 2.8m）。F10：四视图单一查询源、看板三入口补偿事件撤销（审计事件永不删除）、自定义字段影响报告 domain 层单口径、deleteEntityGraph 图级原子、纯本地零网络、性能为硬预算断言（P95 34.4ms ≤200ms，M3-B4 教训已吸收）。F11：三个自述修复经独立探针复核全部属实（NO_OPEN_TURN 守卫 0 次非法 API 调用、partial 打捞真实可用且终态诚实 failed、跳过/澄清轮次语义正确）；状态机/刷新恢复/未勾选不入库/双语四档/recentTurns≤6/禁代答/六维附证据/契约漂移守卫全过。零 A 类；登记 M4-FE-B1（JD/Resume 删除对话框缺 snapshot 选项）+ C1～C7 入 §8.3；三条 DR 候选（状态枚举 10+6、作弊告警字段、API-12 非流式 fixture）并入。状态枚举争议裁决：提示词"10+6"系主持人笔误，冻结契约即 8 枚举+archivedAt，交付方按权威顺序实现正确。裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告 `M4-Frontend-Integration-Review.md`；等待用户授权本地合并。复审过程完整性说明：复审工作树证据文件曾被并行子代理重写（主持人自身调度撞车），交付分支未受影响，已复原；后续复审应为门禁路与深审路分配不同工作树。
- 用户授权合并 Frontend M4 并宣布主持人交还 GPT。`codex/frontend-m4@6a3af07` 无冲突合入 `main`，merge commit `677eb18`；集成修复 `b53066d` 对齐交付报告性能数字与预告 SHA（C1）。合并后真实 main：冻结契约 breaking-change PASS、强制无缓存根门禁五段全绿（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached）、全量 Playwright **94/94**（2.8m）、工作区干净。Frontend M4 正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`。
- 主持人交接：Kimi K3 临时任命结束，GPT 恢复主持职责。交接快照写入 `HANDOVER-2026-09-10-KimiK3-to-GPT.md`（任期结论、未结事项：M5 启动/PAT 处置/工作树清理/Docker smoke/三条 DR 候选、运维坑与治理口径）。状态文件 §0 已更新。**至此后端 M1–M5、前端 M0–M4 全部 MERGED，仅剩 Frontend M5 未启动。**
- GPT 主持人按用户选择启动本地 Frontend M5：恢复核对确认 `main@0bf67f9` 与 `origin/main` 一致且干净，实时仅有 main 与 Frontend M4 两个原工作树；从该起点创建 `codex/frontend-m5` / `C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m5`。新工作树 `pnpm install --frozen-lockfile` 成功，冻结契约 12 API / 107 Schema / 118 fixtures、`TURBO_FORCE=true pnpm run check` 五段全部 0 cached、API 91/91、contract 49/49、Web 294/294、全量 Playwright 94/94 均通过；E2E 重写的两份 M4 旧证据已精确恢复，工作树重新干净。
- 生成 `M5-Frontend-Execution-Prompt-Local.md`，范围锁定 F08 Chrome/Edge 扩展、F14 离线降级、真实 `apps/api` 切换、§8.3 前端积压处置和发布材料；明确外部 Provider/Docker/人工浏览器与读屏检查的诚实边界，禁止契约、后端、main、push 和发布。Frontend M5 转为 `PREPARED / ASSIGNED`，等待用户把提示词交给本地 Kimi K3。
- 按用户的非技术产品经理背景新增 `JDLENS-V2-PRODUCT-MANAGER-GUIDE.md`：以当前 V2 代码和冻结契约解释 Web/本地数据/API/Provider/扩展/Docker 的关系、十二个 API、典型业务流、备份与 Key 的真实安全边界、部署形态和 FEATURE-COMPLETE 与 RELEASE-READY 的区别；不修改产品需求或功能工作树。

### 2026-09-11

- 接收本地 Kimi K3 的 Frontend M5 候选 `codex/frontend-m5@428008d`（起点 `0bf67f9`，16 个提交、135 个文件、工作树干净、未 push）；确认冻结契约、后端、主持人状态/手册零改动。
- 主持人在隔离工作树 `JDLENS-V2-review-m5` 完成唯一一次完整深审。独立门禁通过：contracts 12 API / 107 Schema / 118 fixtures；extension 55；domain 196；local-data 152；contract-client 28；mock-server 58；ui 43；web 378；真实 API smoke 10 项；Playwright 100/100；`TURBO_FORCE=true pnpm run check` 五阶段全部 0 cached。
- 定向并发/阴性复审确认 5 个 A 类：A01 同一 handoff 可双 deliver 且终局无 ack，deliver 后过期/取消仍可能建 JD；A02 alarm 丢失/启动不重建且 resolve 过期不物理清除正文；A03 `sourceUrlHash` 陈旧整行回填可覆盖另一标签已提交编辑；A04 probe 配置替换 monitor 导致已挂载订阅零通知；A05 缺 `apps/web/Dockerfile`/默认 Web 镜像生产者，干净 Compose 无法启动。
- Frontend M5 裁决 `CHANGES_REQUIRED`；报告 `M5-Frontend-Integration-Review.md` 与一次性提示词 `M5-Frontend-Rework-Prompt-R1.md` 已生成。下一轮只验证 A01～A05 与直接回归，不扩大审核；B01/B02 与 C01/C02 登记但不阻塞。当前禁止合并、push、部署、发布或启动新功能阶段。
- 接收 Frontend M5 R1 干净候选 `codex/frontend-m5@439f10f`（相对 `428008d` 5 个提交、35 个文件；冻结契约、后端、共享包、根清单/锁文件和主持人文档零改动）。主持人仅按登记边界复查 A01～A05：A01 原子预留/单次消费/终局 ack 与回滚关闭，A03 事务内重读+局部 hash patch 关闭，A04 monitor 单例动态 probe 关闭，A05 Web standalone Dockerfile/Compose producer 关闭；A02 的启动 alarm、立即 sweep、resolve/reopen/finalize 过期物理清除主体关闭。
- 独立复跑 extension 71/71、web 398/398、local-data 154/154、domain 196/196、contract-client 28/28、mock-server 58/58、ui 43/43、真实 API smoke 10 项、Playwright 101/101 和 `TURBO_FORCE=true pnpm run check`；全部通过且 0 cached。Web standalone 本地启动后 `/`、`/privacy` 均 HTTP 200；宿主无 Docker CLI，容器 smoke 仍为 RELEASE-READY 门槛。
- R1 定向复审仍发现同一 A02 的最小残留：`sendFinal()` 在本地 expired 时不发送 cancel，`cancelHandoff()` 却把该本地结果当 `ackConfirmed` 并显示扩展正文已清除。裁决继续 `CHANGES_REQUIRED`，登记 `M5-FE-A02-E1`；报告 `M5-Frontend-Integration-Review-R2.md` 与最小提示词 `M5-Frontend-Rework-Prompt-R2.md` 已生成。下一轮只复核这一条，不重开 A01/A03/A04/A05；禁止 merge/push/部署/发布。
- 接收 Frontend M5 R2 干净候选 `codex/frontend-m5@353fe31`（2 个提交、8 文件；禁区零改动）。独立单点复审确认过期 accept fail closed、过期 cancel 真实送达 BG、expired ack 前不声称已清除、无 ack 状态未知、BG 先物理清理再回 expired、JD 零写入；Web 定向 35/35、Extension 定向 23/23 通过。
- 同一 A02-E1 仍有直接结果分类反例：取消等待期可重复点击，第二次本地 `busy` 未获 BG ack 却被设为 `ackConfirmed`；BG `nonce-mismatch` 明确不删除 payload，也被页面显示为已清除。裁决继续 `CHANGES_REQUIRED`，报告 `M5-Frontend-Integration-Review-R3.md` 与最终最小提示词 `M5-Frontend-Rework-Prompt-R3.md` 已生成。只允许白名单化已清理终局、锁定重复取消并补两条页面回归；不得扩大审查或合并/push/部署/发布。
- 接收 Frontend M5 R3 干净候选 `codex/frontend-m5@2adf937`（2 个提交、6 个文件；禁区零改动）。最终定向复审确认只有 `ok` 或 `expired/consumed/cancelled/not-found` 可宣称清除，`busy/no-delivery/nonce-mismatch/ack-timeout/disposed/未知错误` 均保持未确认；取消按钮互斥与会话 busy 双重阻止并发终局。Web handoff 38/38、Extension handoff 23/23 通过，独立代码复审为 `CLEAN / PASS`，A01～A05 全部关闭。
- 主持人按既定收口规则将 `codex/frontend-m5@2adf937` 以 merge commit `051cdec` 本地合入干净 `main`。合并后的真实 main 通过冻结契约（12 APIs / 107 schemas / 118 fixtures）、真实 API smoke 10 项、`TURBO_FORCE=true pnpm run check`（全部成功、0 cached；API 91/91、contract 49/49、Web 405/405）、Playwright 101/101 与 Web standalone `/`、`/privacy` HTTP 200；生成的旧 perf 证据已精确恢复，工作区干净。Frontend M5 正式关闭为 `PASS / REVIEWED / MERGED / FEATURE-COMPLETE`，至此前后端全部功能里程碑均已合并。项目尚非 `RELEASE-READY`，下一步为用户本地 UAT 与发布前验收，不自动启动新功能阶段。
- 首次用户上手 UAT 在 API-06 暴露 `UAT-A01`：跨域 OPTIONS 与 JSON CORS 正常，但 SSE 路径 `reply.hijack()` 后的原始 `writeHead` 未携带允许 origin，真实 API 已收到并完成 3 个事件的失败流，浏览器却只得到 `NETWORK / Failed to fetch`。影响 API-02、04、06、07～12 的受支持跨域 SSE 形态，按核心 happy path 失败登记 A 类并暂停完整 AI UAT。同期确认 `UAT-E01` 为宿主代理 DNS 环境：`api.deepseek.com -> 100.64.0.1`，后端返回 `SECURITY_ENDPOINT_BLOCKED` 属 SSRF 防线正确行为；不得放宽保留地址策略。详见 `UAT-TRACKER.md`。

### 2026-09-14

- 用户首次真实使用简历编辑器后否决当前模板与工作台体验：模板不专业、编辑器内预览未呈现完整 A4、左侧结构导航/拖拽/折叠缺失、卡片折叠与内容隐藏语义混淆。代码核对确认编辑器使用 flow 预览且模板视觉与命名完成度不足；问题被定性为产品结构返修，而非局部换皮。
- 用户确认以 Reactive Resume 当前公开产品作为体验基线，并批准由 Kimi K3 设计明显更优的排版；最低数量提升为 15 套，全部兼容中英文、至少三套重点优化双语。批准完整纸张预览、桌面三栏工作台、左栏整体折叠以及“自动适配 + 手动覆盖”的密度规则。
- 设计合同 `docs/plans/2026-09-14-resume-studio-redesign.md` 已提交为 `3393939`。从该干净 main 创建 `codex/resume-studio-design` / `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-design`，登记为 Kimi K3 的 D1 Design Gate 专属工作树。
- 生成唯一设计提示词 `D1-Resume-Studio-Visual-Design-Prompt.md`。D1 只允许写设计规格、静态原型、十五套 A4 效果图和设计报告；禁止修改生产代码、契约、锁文件、main、push 或进入实现。`UAT-A01` 仍是独立后端阻塞，不与 D1 混写。
- 用户明确授权 push。主持人在干净 `main@8196986` 执行 `git push origin main`，远端私有仓库 `KAIR38324/jdlens-v2` 的 `main` 已从 `0bf67f9` 同步至该基线；未推送 `codex/resume-studio-design` 或任何历史功能分支，未部署、未发布。本状态记录提交随后一并同步并以实时远端 HEAD 为准。
- 用户首次调整简历工作台后续角色时，主持人曾误解为由 GPT 5.6 Terra 复审前端；该记录已被本日后续明确裁决撤销，不作为当前分工。
- 在 Kimi 尚未开工且设计工作树保持干净的前提下，主持人曾将 `codex/resume-studio-design` 快进到当时的角色记录 `c0b6e42`；未产生生产代码改动。
- 用户最终明确并确认长期分工：Kimi K3 负责全部前端设计、实现和返修；GPT 5.6 Terra 负责全部后端实现和返修；GPT 5.6 Sol 持续担任 Director，负责计划、独立复审、裁决、合并与状态维护。此前“Terra 复审前端”的误记正式撤销，DeepSeek 不参与本工作流。
- 主持人在 Kimi 尚未开工且工作树干净的前提下，将 D1 设计分支再次快进到包含最终分工裁决的 `b0beedd`，并以该提交作为 Kimi 的最终设计起点和禁区 diff 基线。

### 2026-09-17

- 接收 Kimi 的 D1 设计交付摘要。只读核对 `codex/resume-studio-design@dabae9b`、六个设计提交、工作树干净、生产代码/契约/根清单/锁文件零改动；总览页和主证据图可通过本地只读 HTTP 服务访问。实际分支额外包含 9 张位于 `docs/design/evidence/**` 的调试图，超出本轮允许写域，待设计复审时处理；未修改候选工作树，不宣称设计 PASS。
- 用户明确表示对 D1 审美满意并同意。主持人独立运行 15 模板 × standard/long/stress/empty 完整性检查，均无条目缺失；核对正式联系表为 16 编辑器、15 模板、12 压力图。以 `git merge --no-ff` 在 main 合并设计候选，剔除 9 张越界图及未被正式证据引用的临时截图/调试脚本，保留原候选分支可恢复；合并提交 `81bc603`，生产代码、冻结契约、锁文件零改动。合并后的冻结契约 12 APIs/107 schemas/118 fixtures 通过，`TURBO_FORCE=true pnpm run check` 五段成功且全部 0 cached。裁决 `DESIGN GATE PASS / USER VISUAL APPROVED`，不等于生产功能或发布通过；原型页数提示矛盾及同衡双语续页留白进入实现验收，不要求 Kimi 重画 D1。
- 主持人提交 RS1～RS4 生产实现路线和 Kimi RS1 唯一提示词 `b936d27`，在干净 main 上创建 `codex/resume-studio-rs1` / `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs1`。`pnpm install --frozen-lockfile` 成功、未改清单/锁文件；该树 branch/HEAD/status 分别为 `codex/resume-studio-rs1` / `b936d27` / 干净。尚未派发 Kimi 或进入生产开发；不得误记为候选已交付。无 push、部署、发布。
- 接收 Kimi 的 RS1 交付摘要后完成恢复核对：main 为干净 `ab398aa`，六个登记工作树均干净；`codex/resume-studio-rs1` 实际 HEAD 为 `c01bbee`，相对起点 `b936d27` 有四个提交，改动集中在 `apps/web/**` 与 RS1 交付报告。交付方自报 418/418 Web 单测、109/109 E2E 及强制根门禁，暂只登记为 `CANDIDATE / INDEPENDENT REVIEW IN PROGRESS`，不预先认定 PASS 或启动 RS2；本轮未写 Kimi 工作树。
- 为避免复审命令覆盖 Kimi 候选中的旧 E2E 跟踪证据，主持人从 `c01bbee` 创建隔离工作树 `codex/review-resume-studio-rs1` / `C:\Users\KAIR\Desktop\JDLENS-V2-review-rs1`。复审重点限定为纸张可用高度、跨页条目/页数与导出结构一致性，不开展无边界攻击测试；Kimi 原工作树保持只读。
- RS1 首轮独立深审完成：隔离树 `pnpm install --frozen-lockfile --offline`、冻结契约检查（12 API / 107 schema / 118 fixtures）和 `TURBO_FORCE=true pnpm run check`（全阶段退出 0、0 cached）通过。真实 Chromium 用匿名简历 4/5/6/8/10 条工作经历复现可见纸张裁切，正文越界最多 115px，导出按钮仍启用；原 E2E 只检 DOM 存在故未捕获。纯函数 `header 20 + entry 90 > capacity 100` 返回空白页并静默丢条目；另一个真实浏览器探针确认静态短简历自动密度停在 standard。两项均属 RS1 核心 A 类，裁决 `CHANGES_REQUIRED`；报告 `RS1-Resume-Studio-Integration-Review-R1.md`、唯一最小返修提示词 `RS1-Resume-Studio-Rework-Prompt-R1.md`。Kimi 原候选树保持干净；隔离复审树仅有未提交探针。下一轮只查 A01/A02 和直接回归，不扩大审查；禁止合并、push、部署、发布和启动 RS2。
- 接收 Kimi RS1 R1 干净候选 `7b3b8d3`（2 提交、4 个 Web 文件 + 自有报告，禁区零改动）。主持人在隔离树将候选与原阴性探针组合，仅复核 A01/A02：纯函数原反例及双栏变体收敛、无丢条目且 blocking；Chromium 中字体/自动排版稳定后原五组纸张可见边界均通过，短简历自动舒展、高填充紧凑、死区/手动回归通过；应用内 PDF 与稳定预览同为 2 页。冻结契约 breaking check、强制无缓存根门禁全部通过（0 cached），候选 RS1 E2E 15 项通过。首次立即测量看到加载期短暂越界，等待稳定后同反例通过，作为 B01 诚实登记。裁决 `PASS / FEATURE-COMPLETE / REVIEWED`，报告 `RS1-Resume-Studio-Integration-Review-R2.md`。停止扩大复审范围；下一步仅本地合并与 main 验证，不 push、不启动 RS2。
- 在干净 main 将 `codex/resume-studio-rs1@7b3b8d3` 以 `--no-ff` 本地合并，merge commit `4863527`；first-parent diff 仅 `apps/web/**` 与 RS1 交付报告，契约、后端、共享包、根清单和锁文件零改动。合并后的真实 main 冻结契约 12 API / 107 schema / 118 fixture 与 breaking check 通过；`TURBO_FORCE=true pnpm run check` 各阶段退出 0、0 cached；按正确顺序重建 `build:e2e` 后 RS1 Chromium 15/15 通过；`git diff --check` 和主工作区干净。RS1 提升为 `PASS / REVIEWED / MERGED / FEATURE-COMPLETE`，未 push、未部署、未启动 RS2/RS3；加载期 B01 与 UAT-A01 分别留在发布/后端队列。

### 2026-09-18

- 用户明确确认启动 Resume Studio RS2。主持人重新完整读取规则、手册与状态，逐一核对当时七个登记工作树的 branch/HEAD/status 均干净；`main@659f09d` 与 RS1 合并和验证记录一致，`origin/main` 落后本地 26 个提交，本轮未 push。
- 从最新干净 `main@659f09d` 创建 Kimi K3 独占的 `codex/resume-studio-rs2` / `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs2`；冻结依赖以 `pnpm install --frozen-lockfile --offline` 安装，无升级。新工作树分支与起点精确一致，冻结契约 12 APIs/107 schemas/118 fixtures 及 breaking check 通过，`TURBO_FORCE=true pnpm run check` 退出 0 且全部 0 cached；随后核对 RS2 工作树保持干净。
- 生成 `RS2-Resume-Studio-Editor-Implementation-Prompt.md`，只锁定三栏编辑、可折叠结构校样台、拖拽/键盘/菜单排序、卡片折叠与隐藏恢复分离、原自动保存/CAS/撤销回归及响应式；RS1 纸张不退化，RS3 十五模板和独立的 UAT-A01 后端阻塞均不混入本轮。等待用户把提示词发送给 Kimi；完成后只交付 RS2 候选，不 merge、不 push、不启动 RS3。
- 用户随后明确变更本阶段分工：RS2 由 GPT 5.6 Terra 临时实现，RS3 十五套生产模板仍由 Kimi K3 实现，GPT 5.6 Sol 继续担任独立复审/集成负责人。改派前重新核对 `main@01415ea` 和 `codex/resume-studio-rs2@659f09d` 均干净，RS2 无 Kimi 提交或未提交代码，故保留已验证工作树而不做破坏性重建。初版 Kimi 提示词尚未派发，现原地改成 Terra 专用版本；主持手册与阶段路线同步登记专项例外。Terra 只写 RS2 前端，不同时处理后端 UAT-A01；生产成品须逐项对照获批 D1 状态并由用户查看，候选不自批/不合并/不 push。RS3 等 RS2 合并后另建 Kimi 独占工作树。
- 接收 Terra 的 RS2 交付报告路径后，主持人只读核对 `main@f1c49bc` 与八个已登记工作树均干净；RS2 实际候选 `868035b` 是相对起点 `659f09d` 的单提交，改动仅在 `apps/web/**` 与自有报告，暂为候选而非集成 PASS。为不触碰 Terra 原工作树，另建 `codex/review-resume-studio-rs2` / `C:\Users\KAIR\Desktop\JDLENS-V2-review-rs2` 于该候选 HEAD，开始独立复审。Git 显示候选分支已跟踪并同步 `origin/codex/resume-studio-rs2`，与执行提示词“不 push”相悖；不擅自撤销远端状态，记录为流程偏差。未合并、未部署、未启动 RS3。
- RS2 R1 独立深审在隔离树完成：冻结契约 12/107/118 与 breaking check 通过，`TURBO_FORCE=true pnpm run check` 全阶段成功且 0 cached，RS1/RS2 正向 Playwright 17/17；禁区零改动。两条真实 Chromium 阴性用例独立失败：1024×900 平板抽屉关闭并等 350ms 后仍有 689.6px 可见灰罩；自定义条目“甲/乙/丙”拖“丙”到首位后仍为“甲”。裁决 `CHANGES_REQUIRED`，已生成 `RS2-Resume-Studio-Integration-Review-R1.md` 与唯一最小返修提示词 `RS2-Resume-Studio-Rework-Prompt-R1.md`；下一轮仅查 A01/A02 与直接回归，停止扩大深审。Terra 原树干净；主持人复审树仅有未提交探针。禁止合并、再次 push、部署、发布或启动 RS3。
- Terra 交付 RS2 R1 干净候选 `179231c`（相对 `868035b` 两提交、仅 Web 两处修复 + 浏览器测试 + 自有报告，未再次 push）。主持人在原隔离树先提交原阴性探针 `478ea75`，再叠加候选形成复审 HEAD `6c4570f`，未写 Terra 工作树。原 A01/A02 反例在 R1 上通过；1024/390 抽屉开关、卡片/把手/键盘 itemId 排序、撤销/重做、保存刷新及内置排序直接回归通过。独立冻结契约 12/107/118、`TURBO_FORCE=true pnpm run check` 全阶段 0 cached（Web 422/422、API 契约 49/49）、`build:e2e` 后 RS1/RS2/视觉无障碍 Chromium **27/27**、`git diff --check` 与双方工作树清洁通过。裁决 `PASS / REVIEWED / FEATURE-COMPLETE CANDIDATE`，见 `RS2-Resume-Studio-Integration-Review-R2.md`；停止扩大审核。按阶段计划，先给用户看真实页面并取得视觉确认，再本地合并并在真实 main 验证；未 push/合并/部署/启动 RS3，后端 UAT-A01 不变。
- 用户在隔离生产预览中明确反馈左侧结构栏“拖拽栏目排序没有确认动画”，不接受当前手感。主持人核对 D1 `EDITOR-UX-SPEC.md` §2 与 `e05-dragging.png`：应有幽灵卡片和落点线；现候选 `OutlinePanel.tsx` 仅在 `onDrop` 调用重排，`onDragOver` 没有可见状态，左栏 CSS 只有 hover。工程 R1 PASS 结论仍有效，但**用户视觉验收未通过，RS2 不合并**。为避免开放式返工，生成 `RS2-Resume-Studio-UX-Rework-Prompt-R2.md`，只要求 Terra 在原干净候选 `179231c` 上补起拖、落点、落位确认、保存状态和无效取消的可观察反馈及直接浏览器证据；Sol 定向复查后再次请用户验收。未启动 RS3、未 push/部署/发布。

### 2026-09-19

- 接收 Terra UX R2 干净候选 `codex/resume-studio-rs2@7ad5002`（`1f3dc8f` 代码/测试、`7ad5002` 报告）；相对 `179231c` 仅左侧结构栏组件、Web 样式、RS2 浏览器测试和自有报告改动，冻结契约、后端、共享包、扩展、根清单和锁文件零改动。创建隔离复审树 `codex/review-resume-studio-rs2-ux` / `C:\Users\KAIR\Desktop\JDLENS-V2-review-rs2-ux`，未修改 Terra 功能树。
- UX R2 最终定向复审通过：独立冻结契约 12/107/118 和 breaking check 通过；`TURBO_FORCE=true pnpm run check` 8/8、0 cached；真实 Chromium 用实际指针把“项目经历”拖到“工作经历”之前，刷新后顺序保持，控制台 0 error/0 warning。四张状态证据确认幽灵卡片、蓝色落点线、本地草稿确认以及保存中/已保存语义。临时 3102 自动化配置的两条候选用例在进入交互前因 IndexedDB 直灌期间导航中止，未当作产品失败或独立通过数，临时文件已删除并在复审报告如实说明。裁决 `PASS / REVIEWED / FEATURE-COMPLETE CANDIDATE`，技术审查停止；只等用户实际手感确认，确认前不合并、不启动 RS3、不 push/部署/发布。

### 2026-09-21

- 用户明确确认 RS2 UX R2 手感。恢复核对 `main@ba138a4`、候选 `codex/resume-studio-rs2@7ad5002` 及十个登记工作树全部干净且候选未漂移；以 `--no-ff` 本地合并为 `9eb226a`，first-parent diff 仅 Web 与 RS2 自有报告，冻结契约、后端、共享包、扩展、根清单和锁文件零改动。
- 合并后真实 main 通过冻结契约 12 APIs / 107 schemas / 118 fixtures 与 breaking check；`TURBO_FORCE=true pnpm run check` 的 lint/typecheck/test/test:contract/build 全部成功且 0 cached（Web 422/422、API 91/91、API contract 49/49）；按正确顺序重建 E2E 后 RS1/RS2/视觉无障碍 Chromium 27/27 通过，`git diff --check` 和工作区清洁。RS2 正式关闭为 `PASS / REVIEWED / USER VISUAL APPROVED / MERGED / FEATURE-COMPLETE`，未 push、部署或发布。
- 依据既定路线生成 Kimi K3 的 `RS3-Resume-Studio-Templates-Implementation-Prompt.md`：只实现 D1 已批准的十五套生产模板、旧六 ID 兼容、同一分页/PDF路径和质量矩阵；不重做 RS1/RS2，不碰冻结契约、后端、共享包、锁文件、UAT-A01、RS4 或发布。
- 从 `main@0a022e7` 创建 `codex/resume-studio-rs3` / `C:\Users\KAIR\Desktop\JDLENS-V2-resume-studio-rs3` 交 Kimi K3 独占；`pnpm install --frozen-lockfile --offline` 成功且未改锁文件，冻结契约 12/107/118 与 breaking check 通过，`TURBO_FORCE=true pnpm run check` 全阶段成功且 0 cached，工作树干净。提示词已回填精确起点；当前停在 `PREPARED / WAITING FOR KIMI START`，未 push、部署、发布或启动 RS4。

### 2026-09-29

- 用户报告 Kimi 额度耗尽并要求盘点 RS3、准备新主持人会话交接。主持人按恢复协议核对 `main@7cf9281`、远端与十一个登记工作树；除 RS3 外全部干净。RS3 仍在起点 `0a022e7`，无新增提交，但有 42 个未提交路径（23 tracked、19 untracked），全部位于允许的 `apps/web/**`，禁区零改动；交付报告不存在，因此状态是进行中草稿而不是候选。
- 只读代码盘点确认十五正式模板注册与组件、六旧 ID 兼容映射、共享渲染原语、RenderModel 扩展、选择器接入、网格分页测量和 99 项模板单测已写出。主持人未改动这些 tracked 源码；独立诊断通过 Web lint、typecheck、478/478 单测、production build 和 build:e2e。
- 新建的 RS3 Chromium 草稿实际为 3/6：十五模板 A4 屏幕/打印截图、同衡单语降级、PDF A4/Letter 通过；Letter/密度夹具断言名不一致、同衡双语期望 2 页但实际 1 页、作品辑期望跨页但实际 1 页失败。诊断产生 31 张 ignored `test-results/rs3-artifacts` 图片，不算正式交付证据。未运行强制根门禁、冻结契约或全量 Playwright；没有提交、合并、push、RS4、部署或发布。
- 新交接快照写入 `HANDOVER-2026-09-29-GPT-to-New-Host.md`。在用户指定续作模型前，RS3 工作树只读保留；禁止 reset/clean/stash、代替 Kimi 提交、合并、push 或启动 RS4。独立的后端 `UAT-A01` 仍未关闭。
- 新主持人按 `AGENTS.md` 和主持手册完成接管：接管前 `main@36cb132` 干净，RS2 merge `9eb226a` 仍在主线；逐一核对 11 个登记工作树的 branch、HEAD、status，除 RS3 外全部干净。RS3 仍为 `codex/resume-studio-rs3@0a022e7`，相对起点 0 个新提交、23 个 tracked 与 19 个 untracked 改动，全部在 `apps/web/**`，交付报告不存在，31 张 ignored 诊断图片保留。实时远端 `origin/main@2e8f970` 是本地接管前主线的祖先，相差 42 个本地提交；本轮仅只读查询远端，未 push。RS3 仍为 `PAUSED / IN PROGRESS / UNCOMMITTED`，待用户指定续作模型；本次只更新主持人状态记录，不触碰 RS3 功能树或启动 RS4。
- 用户随后明确指定交接对话中的 Codex（原主持人）作为 RS3 续作功能负责人，独占现有 `JDLENS-V2-resume-studio-rs3` 工作树；新任主持人继续负责独立复审、集成和状态维护。这次指定只改变后续所有权，本轮仍禁止 RS3 实施、清理、reset、stash、提交草稿、合并、push 或启动 RS4。指定前后核对 `main@ae46815` 干净、RS3 仍为 `0a022e7` 与 42 个未提交路径，未触碰功能树。
- 用户进一步决定采用 GPT-6 Sol（中等思考）续作 RS3，并明确要求主持人创建专用对话和指定所有权。交接对话中的 Codex 尚未开工，RS3 派发前仍为 `0a022e7` 与 42 个未提交路径；其写入权现转给新 Sol 对话，主持人不共写功能树。首个检查点为关闭 3 个红色 Chromium 用例并拿出真实双语/作品辑跨页证据；完整阶段仍需十五模板质量矩阵、回归、门禁、交付报告与干净候选。禁止 reset/clean/stash、合并、push 或启动 RS4。
- 已创建本地专用对话 `RS3 十五套模板续作（Sol）`，threadId `01a0eb35-875a-7a03-9ff8-2cd9aa9d1132`，模型 GPT-6 Sol、中等思考；创建后的即时状态为 active/inProgress。执行提示词明确唯一 RS3 工作树、现有 42 路径草稿的保全、首个三红测检查点、完整交付门禁和候选停止点。主持人仅更新本状态记录，不进入功能树。
- Sol 交付 RS3 干净候选 `codex/resume-studio-rs3@65151de`（两提交、48 变更文件）。主持人创建隔离评审工作树 `C:\Users\KAIR\.codex\worktrees\rs3-review\JDLENS-V2` 固定该 HEAD；相对起点的功能改动在 Web 与自有报告内，冻结契约/后端/共享包/根清单/锁文件零改动，但两份旧 M4 E2E 证据被不相关测试重写。
- R1 独立复审：冻结契约 12/107/118 与 breaking check、`TURBO_FORCE=true pnpm run check` 五阶段 0 cached（Web 481/481）、`build:e2e`、RS3 Chromium 8/8 均通过。抽查真实纸张/双语/作品卡截图后，独立 PDF 阴性探针以相同内容切换 `bilingual-twin`/`portfolio-folio`，两份 `layoutPdf(...).pages` 完全相同，要求版式差异的断言 1/1 失败；代码确认导出引擎不读取模板 ID。登记 RS3-A01 阻断，另登记 B01 旧证据漂移、B02 从业年限口径不符。裁决 `CHANGES_REQUIRED`，报告 `RS3-Resume-Studio-Integration-Review-R1.md`；已向原 Sol 功能会话发送定向返修，Sol 确认并在独占功能树继续。评审树保留未提交阴性探针，原候选 `65151de` 的结论不因后续功能树未提交改动而改变。未合并、启动 RS4、push、部署或发布。

### 2026-09-30

- 收到 Sol 干净 RS3 R2 候选 `codex/resume-studio-rs3@341dac0`（`c489b0d` 实现/测试、`341dac0` 报告）。主持人恢复核对 main `9004b6d`、十二个登记工作树 branch/HEAD/status；除隔离复审树中一条未提交 PDF 探针外均干净。隔离树切到候选精确 HEAD，不写 Sol 功能树；从 RS3 起点核对冻结契约、后端、共享包、扩展、根清单/锁文件零改动，旧 M4 两份证据与起点一致。
- R2 仅复核登记 A01/B01/B02 及直接回归。原独立 PDF 阴性探针在旧候选 1/1 失败、新候选 1/1 通过；定向单测 117/117、冻结契约 12/107/118 与 breaking check、`TURBO_FORCE=true pnpm run check` 五阶段零缓存、`build:e2e`、RS1/RS2/RS3/视觉无障碍 Chromium 35/35 均通过。另以十五模板长文 A4/Letter 数据采集正式生产纸张首屏 1/1 通过，临时采集测试随后移除。主持人抽看真实 PDF 两页双语、作品卡与侧栏栅格图，A01 关键构图恢复，B01/B02 关闭。
- 裁决 `PASS / REVIEWED / FEATURE-COMPLETE CANDIDATE`，见 `RS3-Resume-Studio-Integration-Review-R2.md`；技术复审停止扩大。用户尚未对正式生产视觉作确认，故不本地合并、不启动 RS4、不 push、部署或发布；独立后端 `UAT-A01` 不变。
- 用户查看十五套正式生产模板长文联系表与代表 PDF 后明确回复“可以合并”。主持人再次核对 `main@e889d27`、Sol 候选 `341dac0` 及十二个工作树；除隔离复审树的一条未提交探针外均干净。以 `--no-ff` 无冲突本地合并候选，merge commit `6d61d43106d8df103e64ecd96394f5d496292374`。first-parent diff 仅 `apps/web/**` 与 RS3 自有交付报告，冻结契约、后端、扩展、共享包、根清单、锁文件零改动。
- 合并后的真实 `main` 冻结契约 12 API / 107 Schema / 118 fixture 与 breaking check 通过；`TURBO_FORCE=true pnpm run check` 的 lint、typecheck、test、test:contract、build 五阶段全部成功且 0 cached（API 单测 91/91、契约测试 49/49）。`build:e2e` 后 RS1/RS2/RS3/视觉无障碍 Chromium 35/35 通过；`git diff --check` 与主工作区清洁。RS3 正式 `PASS / REVIEWED / USER VISUAL APPROVED / MERGED / FEATURE-COMPLETE`；功能树转只读历史。未 push、部署、发布或启动 RS4；独立后端 `UAT-A01` 不变。
- 用户询问下一阶段，主持人核对 `docs/plans/2026-09-17-resume-studio-implementation.md`：RS4 是用户试用与集成验收，不是继续新增模板。当前完整 UAT 的唯一已证实 A 类阻塞为 `UAT-A01` 跨域 SSE CORS 头丢失；其修复优先于把跨域 AI 失败误归因于用户。纯本地简历流程可并行试用。
- 依据 `UAT-TRACKER.md` 和四处 raw SSE 写头路径，创建 managed 工作树 `C:\Users\KAIR\.codex\worktrees\uat-a01-sse-cors\JDLENS-V2`，从已验证 `main@38070b2` 建 `codex/uat-a01-sse-cors`；`pnpm install --frozen-lockfile --offline` 成功且未改锁文件，创建后 branch/HEAD/status 正确且干净。主持人在 main 编写唯一提示词 `UAT-A01-Backend-SSE-CORS-Rework-Prompt.md`，限制只修 `apps/api/**`、真实 HTTP 允许/拒绝 origin 反例和自有报告；不动契约/Web/共享包。
- 创建 GPT-6 Sol 中等思考专用本地对话 `UAT-A01 跨域 SSE CORS 返修（Sol）`，threadId `01a0efe4-664a-7a42-bd7a-09d34550b894`。即时快照为 active/inProgress，Sol 已明确会切入指定工作树并先读返修提示；主持人保持独立复审所有权，不共写功能树。当前状态 `OPEN / A / SOL REWORK IN PROGRESS`，未合并候选、未启动 RS4 全量 UAT、未 push/部署/发布。
- 用户明确要求在其真实试用前增加由 Luna 执行的专门用例、大范围回归和后续专项修复。主持人将用户试用后移，提交 `PRE-UAT-QA-Luna-Execution-Prompt.md`（`08370dc`），基于该已提交主线创建 `codex/pre-uat-qa` / `C:\Users\KAIR\.codex\worktrees\pre-uat-qa\JDLENS-V2`；起点干净，`pnpm install --frozen-lockfile --offline` 成功且无锁文件改动。已把 QA-1 测试-only 所有权交 GPT-6 Luna agent，与 Sol 的 `apps/api/**` 返修树分离。QA-1 只补缺口、跑基线和交证据；QA-2 须等 UAT-A01 合并后另行执行。当前不邀请用户真实试用，不声称发布验收完成。
- Sol 交付干净 UAT-A01 候选 `9533ebc`，范围仅 API 实现/测试与自有报告。主持人从该精确候选建隔离 `uat-a01-review` 工作树，冻结离线依赖安装通过；独立 2/2 真实 HTTP 测试、冻结契约与 Chromium 双 Origin 探针通过：允许来源读取 API-06 `failed/PROVIDER_UNAVAILABLE`，禁止来源被 CORS 拒绝。基于这组证据将候选以 `88f4011` 本地合入；真实 main 冻结契约 12/107/118、`TURBO_FORCE=true pnpm run check` 五阶段全绿且零缓存、`smoke:real-api` PASS。
- 随后主持人进一步跑真实 Web production build 的 JD 页面：粘贴创建 JD、在本地秘密库写合成 Kimi 配置、点击「开始分析」。网络响应 HTTP 200 SSE 且原始 `X-Contract-Version=2.0.0`，浏览器 JS 却读取为 null，页面显示 `分析失败（CONTRACT_VERSION_MISMATCH）`；同一 API 的 SSE 正文可读。登记原 A 类直接残留 `UAT-A01-E1`，根因是允许来源响应未暴露冻结契约头。原合并保留但不关闭 UAT-A01；生成最小返修提示词，后续只复核 E1 与直接回归。QA-1 Luna 测试仍进行中，QA-2 尚未开始，用户真实试用继续延期；未 push、部署或发布。
- 同一 Sol 原工作树 `codex/uat-a01-sse-cors@9533ebc` 干净，故 E1 作为原问题直接返修继续由原所有者在原 branch/worktree 实施，不建第二棵功能树，也不重置/改写已合入候选。`UAT-A01-E1-Expose-Headers-Rework-Prompt.md` 已补精确路径、分支和起点；候选尚未交付。
- Luna QA-1 首个干净测试候选 `codex/pre-uat-qa@e6020c9` 只新增 E2E 与报告；冻结契约、零缓存根门禁通过，初次 Chromium 全量 137/138，一条即时关页反例失败。主持人独立重跑同一浏览器三项定向：未保存即时关页输入为空、`runBeforeUnload:true` 无 dialog 且重开为空，等待“已保存”后关页重开正常。按 PRD §7.5 登记 QA1-A01 为 A 类（离开未保存编辑无提示），不把未确认保存强制关闭误称为 F05-AC02 已保存数据丢失。原测试另含过宽的“强制关闭必然恢复”验收断言，已请 Luna 在原测试树收窄为离开提示红测后重新跑全量。QA-1 尚未 PASS，QA-2 未开始。

### 2026-10-08

- 用户澄清其意图是主持人先交付完整、真实、可靠的测试用例文档和 prompt，由用户自己新开 GPT-6 Luna 对话执行专项测试。主持人已中断原 Luna QA-1 agent；`codex/pre-uat-qa@e6020c9` 的两处未提交修改保留为历史工作，不是干净候选，不交新 Luna 共写。
- UAT-A01-E1 定向候选 `56da57f` 在隔离评审树通过原真实 JD 页面与双 Origin 浏览器反例：浏览器 JS 可读 `X-Contract-Version=2.0.0`，页面呈现结构化 `PROVIDER_UNAVAILABLE`，拒绝来源仍不能读取 SSE。主持人以 `b76d8cc` 本地合入，first-parent diff 仅 API 实现、HTTP 测试、自有报告。真实 main 冻结契约 12/107/118 和 breaking check、`TURBO_FORCE=true pnpm run check` 五阶段 0 cached、`smoke:real-api` 全通过；UAT-A01 正式 `PASS / REVIEWED / MERGED / CLOSED`。原功能树干净转历史，独立探针保留评审树。未 push、部署或发布。
- 提交 `PRE-UAT-TEST-CASES.md`：T01–T32 覆盖首次上手、建档/导入、编辑与 PDF、JD/匹配、投递/面试/扩展、备份/隐私/离线/安全；每项给操作、预期与证据。由 `main@0fd4101` 创建 managed `codex/pre-uat-luna-suite` / `C:\Users\KAIR\.codex\worktrees\pre-uat-luna-suite\JDLENS-V2`，主持人建立同名分支，`pnpm install --frozen-lockfile --offline` 成功，HEAD/分支/工作区干净。新 prompt `PRE-UAT-Luna-New-Chat-Prompt.md` 只授权测试与报告，用户新对话尚未启动；QA1-A01 仍开放，不邀请用户真实试用。
- 用户进一步明确“好的，请开始”，授权主持人直接编排多个 Luna 子 agent 并行专项测试。主持人核对 `main@a81a53a` 和十六棵原登记工作树：主线干净，新 Luna A 树干净，旧 QA 树仍有两处未提交修改且只读保留。从 `main@a81a53a` 创建 managed `pre-uat-luna-api`、`pre-uat-luna-workflow`，分别建立 `codex/pre-uat-luna-api` 和 `codex/pre-uat-luna-workflow`，冻结离线依赖安装成功，HEAD/分支/状态干净；现在十八棵登记工作树。`PRE-UAT-Luna-Parallel-Plan.md` 将 32 项用例完整且不重叠分给三线，并规定现有 Playwright 固定 3100/4010 端口的浏览器运行串行。三名 Luna 完成测试候选后仍由主持人独立复审与安排专项修复；当前 QA1-A01 开放，用户真实试用继续延期。
- 主持人从已验证的三棵干净树正式派发 `/root/luna_local`、`/root/luna_api`、`/root/luna_workflow` 三名 GPT-6 Luna worker，均获独占目录、分支、用例 ID、允许/禁止写域和证据停点。A 可先运行固定端口浏览器测试；B/C 先并行完成覆盖盘点、测试编写和非浏览器门禁，待主持人释放浏览器时段后依次运行。所有分支只是进行中，尚无可审候选或新 QA PASS。
- 三线按 A→B→C→A 串行使用固定浏览器端口。A 在完整既有 Chromium 130/130 通过后，T07 普通导航与站内 Link 两条新反例均未出现离开确认，QA1-A01 持续开放；T08 双标签 CAS 与配额失败后重试通过，T11 故障注入受 Service Worker 缓存影响，尚未判定产品行为。B 的真实浏览器 T15 和三层 T25 哨兵均通过；C 新增 T18/T22/T30 3/3、既有投递/面试/交接 23/23 通过。夹具错误与代理污染均已与产品结果分开记录。
- 主持人独立检查 B/C 精确 HEAD、工作树清洁、基线 diff、测试断言与报告，退回 B 报告行尾空白、C 日期跨月脆弱性，修订和定向复测后接收。B 测试候选 `86259c9` 以 `99c3b11`、C 测试候选 `f6a6e14` 以 `d17ca4c` 本地合入 `main`；first-parent 范围只含新测试及各自报告。当前尚未运行合并后根门禁或全量 E2E，不得宣称整体 QA PASS，也不邀请用户试用。A 测试候选、QA1-A01 专项修复和缺口裁决仍在队列。
- A 最终干净测试候选 `63e2762` 仅新增自有 spec 与报告，相对起点 diff-check 通过；T07 普通 full-document 与站内 Link 离开均复现无确认，T08 两条反例通过，T11 在单例禁用 Service Worker 后以首请求 503/重试 200 且 PDF 下载通过。主持人复核断言与范围后以 `1f2b97c` 合入。真实主线 `build:e2e` 成功，独立重跑四份新增 spec：9 条中 7 PASS、仅 T07 两条 FAIL；B 的 API/Web/local-data T25 三条隐私哨兵在主线各 1/1 通过。QA1-A01 未关闭，整体 QA 尚未通过。
- 从 `main@1f2b97c` 创建独立前端专项树 `codex/qa1-a01-unsaved-leave` / `C:\Users\KAIR\.codex\worktrees\qa1-a01-unsaved-leave\JDLENS-V2`，`pnpm install --frozen-lockfile --offline` 成功且树干净。只授权关闭 QA1-A01 两条离开路径，Luna 已合入红测为不可削弱的修复验收基线；候选仍需主持人独立复审、主线合并和全量回归。
- 主持人派发独立前端 worker 专项修复 QA1-A01；在它独占浏览器时段期间，B 继续补 T26 合成关联图的真实 ZIP 备份/新库恢复，C 继续补 T21 无回答证据、虚构经历或招聘概率的 UI 负例。两名 Luna 仍只写各自原 QA 树中的新测试/报告，不占 3100/4010，不把原候选已经合入误当本轮新 PASS。第二轮候选待提交、复审与合并。
- B 的第二轮干净候选 `33fd379` 补 T26 四实体关联图导出 ZIP/新数据库恢复与 T25/T26 解包后真实 Key 哨兵扫描；主持人指出压缩字节直接搜索的盲点，B 修正为逐 entry 解码，并用业务正文标记验证扫描确实生效。相对上一合入候选仅自有 local-data 测试和报告，基线 diff-check 通过；以 `1c85fd7` 合入 main 后，主持人独立定向重跑 local-data 2/2 通过。C 的 T21 浏览器负例尚待浏览器时段；QA1-A01 修复仍进行中。
- QA1-A01 前端专项干净候选 `720d08f` 仅修改编辑器并新增定向 E2E 与自有报告，冻结契约/后端/旧 Luna 红测零改动。主持人独立复查 diff/PRD §7.5/TRD §7.3，并在候选上复跑 T07 原两红、T08/T11 直接回归及三条正向用例 8/8 通过；以 `4a06930` 本地合入 main，first-parent diff 与候选一致。合并后的真实主线生产 E2E 构建成功、同组 8/8 再通过，QA1-A01 已登记的两条离开路径关闭。全量根门禁/Chromium 与 C 的 T21 二轮仍待完成，不据此宣称整体试用前 QA PASS。
- 在 `main@597e5b7` 执行 `TURBO_FORCE=true pnpm run check`，lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8 均成功且各阶段 0 cached；其中 Web 485/485、API 94/94、local-data 156/156、扩展 72/72、API contract 49/49。此门禁发生于 B 的 T26 扩展关系图测试合并前，后续 final gate 仍须覆盖最终主线。
- B 的 T26 扩展候选 `f022a9b` 仅修改自有 local-data 测试及报告：真实 ZIP/新库 replace restore 的关系图扩至投递事件、题目、模拟面试、自我介绍及自定义字段，断言各 ID/FK/正文/版本、包清单与解包后 Key/原始文件/缓存/临时 AI/运行日志哨兵排除。主持人独立复查 diff/范围，候选定向 2/2，通过后以 `703271a` 合入 main；first-parent diff 仅两份自有文件，主线再复跑 2/2。报告如实注明 V2 无独立原始文件/cache/log 持久表，相关负例用 taskState 哨兵与封闭实体集合，不冒充真实二进制文件存储验证。完整试用前 QA 未结案。
- C 的 T21 候选 `f0c8873` 以 `0a3ca93` 合入 main：主持人独立核验模拟恶意 SSE 绕过真实 API 时的 Web 信任边界负例为预期失败，真实 Fastify 对同类恶意 Provider 输出给 `PARSE_AI_OUTPUT_INVALID` 且 UI/报告不接纳，候选与主线定向均 2/2；该项记为 B 级纵深防御缺口。C 的 T20 红测 `d8d3ca2` 以 `a3ef76d` 合入 main：主持人独立复现真实 API12 started→progress→partial→failed 后任务 draft 缺失 partial，刷新后无法恢复；登记 QA1-A03 / A 类。T20 在修复前应继续红，不以已有横幅或未写最终报告掩盖丢失。
- A 的第二轮测试候选最初 `ed53ea6`，报告/探针修订后为 `0a0b3a4`。主持人独立审阅变更范围、Fastify 合成 Provider 的 DOCX 正例、双字段持久化断言，并在候选树最终 T04/T06 定向 2/2 通过；普通数字 UUID 对照仅改变 itemId，直接 API 调用仍在重试后拒绝 schema-valid 输出，登记 QA1-A02 / A 类核心导入误杀。A 报告已移除旧 T04 未验证结论，探针标为修复前诊断。候选仅四份自有测试/报告、diff-check clean，以 `3fe5c3f` 本地合入；真实 main `build:e2e` 后主持人独立重跑 T04/T06 **2/2 PASS**（5.3s、4.7s），3100/4010/4011 释放。整体 QA 仍待 A02/A03 修复与最终主线门禁。
- 从 `main@0a3ca93` 和 `main@a3ef76d` 分别创建 managed `codex/qa1-a02-api04-uuid-facts`、`codex/qa1-a03-interview-partial-recovery` 独立工作树；冻结离线依赖安装成功。两名专项修复 worker 分别独占 API 与 Web，不碰契约和 Luna 原红测。2026-10-08 恢复核对 `main@a3ef76d` clean、二十一个 Git worktree：历史 `pre-uat-qa`、两个固定评审树有既有未提交证据，A02 有一条未提交回归测试属进行中，其余树含 A03 起点均干净。聊天交付摘要没有代替 Git 候选/集成裁决。
- QA1-A02 后端干净候选 `e26cd894` 仅改 `apps/api/src/ai-m2.ts`、新增真实 API-04 正反 contract test 与自有报告。主持人独立复核结构性 itemId/sectionId 限定剥离和 details 非豁免，候选与真实主线分别定向复跑 API 13/13；数字 UUID 正例经路由 200，伪造指标、日期、公司、学校、职位及 details.itemId 仍 502。候选 API 96/96、contract 51/51、冻结契约与根门禁全绿；以 `94e47c3` 合入，主线合成 Provider 数字 UUID 诊断显示接受。最终主线根门禁仍需在 A03 合入后重跑。
- QA1-A03 修复树的首轮 T20 浏览器回归发现原 Luna C 红测第 181 行把“无草稿”旧现象写成修复后的成功断言，和第 182 行应显示 partial 摘要互相冲突；修复树没有改 Luna 原测。原测试所有者仅将该断言改为无旧错误提示，同时保留 draft、failed、无 final report、无自动重发及 SSE 校验，以候选 `f908b273` 提交，主持人复审后以 `ffb4a21` 合入 main。A03 生产修复尚未交付候选，该项不能按局部已绿断言关闭。
- QA1-A03 前端干净候选 `834e674` 仅改四个 Web 面试任务/组件/单测文件及自有报告；每个合法 API12 partial 替换任务草稿快照，串行 CAS 写入在终局前等待，失败/取消保留非最终草稿，用户刷新后显式恢复显示“未完成”，不重放、不写会话 final report。主持人独立审阅状态机、CAS/报告边界和正反回归，候选 Web lint/typecheck/build、489/489 单测、冻结契约通过。以 `e7a89fe` 合入，真实 main 重建 E2E 后 T20 完整原反例绿、T21 真实 API 与预期红边界同跑 3/3；QA1-A03 直接阻塞关闭。此时主线尚未完成最新全量门禁。
- 独立 Luna 只读覆盖审计认为 T01/T02/T03/T05/T12/T16/T19/T24/T27/T28/T29/T30 等用例存在不同程度的组合场景覆盖不足；其中 T19 关联删除后的历史与 T28 清空后刷新是最高的未证实 P0 数据风险。主持人要求原 C/B 测试所有者分别在各自树做测试-only 最小补洞，浏览器端口串行；其候选未交付，不宣称这些场景 PASS。T23 扩展实际安装、T31 跨浏览器/人工读屏仍 NOT RUN。
- B 的 T28 干净测试候选 `935010d` 只新增自有 Web E2E 和报告；候选浏览器证明取消后母版/JD/变体/投递 ID/FK 完整，使用现有按钮清空后刷新十个业务集合与任务状态均零，独立 secrets DB 的合成 Key 按 UI 告知保留；唯一红点为 PRD F13 §“清空全部数据需输入明确确认词”但弹窗没有输入框。主持人审阅断言/边界后以 `040fec7` 合入，真实 main 同场景仍仅在末尾确认词断言红。登记 `QA1-A05 / A / 试用前修复`，普通两次按钮点击不足以满足该明确的不可逆操作验收。
- C 的 T19 干净测试候选 `651f729` 只新增自有 Web E2E 和报告；ZIP 含自定义字段定义和值，真实 JD 删除动作保留投递的 deleted 历史快照和字段值，数据库 ID/FK 正确，但投递详情删除后及刷新后两处均显示“未关联”，没有展示快照。主持人核对 `ApplicationDetailPanel.LinkedAsset` 在 `assetId === null` 时提前返回，与浏览器红点吻合；以 `1379e5e` 合入，真实 main 两处同样红且字段仍在、无 JS 异常。登记 `QA1-A04 / A / 试用前修复`。为 A04 建 managed `codex/qa1-a04-application-history` 工作树，因工具默认从远端旧 HEAD 创建，主持人在无改动时 `git merge --ff-only main` 到当时 `ef46f3e`，离线依赖安装成功；新主持人派发前须再核对和快进最新 main。
- 用户表示其手工验收发现太多 bug，将新开 GPT-6.1 Sol high thinking `/goal` 窗口接管全项目测试、修复与收尾，并授权新窗口自主调用子 agent。旧主持人编写 `FULL-QA-GOAL-HANDOFF-PROMPT.md` 供直接使用；新窗口应以本文件和实时 Git 恢复，先关闭 A04/A05、再做全架构/真实场景矩阵和最终全量门禁。原 B/C Luna 已提交干净候选并停止；旧主持人未派 A04 功能 worker、未创建 A05 修复树，避免跨窗口共写。没有 push、部署或发布。

### 2026-10-08 新 `/goal` 主持人恢复与派发

- 用户明确任命本对话接替项目主持人/集成负责人；持续目标已由 `/goal` 注册为 active。本地创建分支/工作树、提交、独立复审与合并已授权；不 push、部署、发布、使用真实用户数据/Key 或调用真实付费 Provider。
- 恢复核验主线 `1ad36592503ce3098ad24c8a9c8635f50e527dd5` / `main` / clean，22 棵原工作树的 branch/HEAD/status 均逐一核对。只有历史 pre-uat-qa 两处 tracked 改动、rs3-review 一条探针、uat-a01-review 两条探针，均只读保全。A02/A03 树实际已交付并合入且 clean，修正旧表中的进行中描述；不重复已关闭审查。
- 原 A04 clean 工作树由 `ef46f3e` 快进到 `1ad3659`，交 `/root/fix_t19` 独占，仅 Web 投递历史 UI、自有新测试与 A04 报告；禁止改原 Luna T19 红测、API/契约/共享包/主持文档。
- 新建 `C:UsersKAIRDesktopJDLENS-V2-qa1-a05` / `codex/qa1-a05-clear-confirmation`，基线 `1ad3659`，交 `/root/fix_t28` 独占，仅 Web 清空确认 UI、自有新测试与 A05 报告；禁止改原 Luna T28 数据断言。确认词新增后原测试操作流程的必要调整由主持人独立审阅处理。
- 新建 `C:UsersKAIRDesktopJDLENS-V2-qa-architecture` / `codex/full-qa-architecture`，基线 `1ad3659`，交 `/root/architecture_audit` 独占，仅架构报告、追溯矩阵草案、自有有限阴性测试；生产代码只读，不能用文件名/旧报告冒充本轮 PASS。现在共24棵登记工作树。
- 浏览器3100/4010/4011统一由主持人调度，当前未授予子 agent 时段。两项 A 类仍开放，候选未交付；最终零缓存门禁/全量 E2E/真实 API闭环尚未执行。已一次性向用户索取人工bug清单，独立工作继续。

### 2026-10-08 本轮新证据与独立修复队列

- 用户表示旧人工 bug 清单已忘记、不再提供；不构成阻塞，继续按 PRD/契约/真实场景取证。
- 主持人在 `main@15893ac` 独立生产 E2E 构建成功，原 T19/T28 联跑 0/2、exit 1；数据与 Key 保留断言均通过，失败分别仍为删除/刷新后的快照展示和缺少输入确认词。修复作者未修改原 Luna 红测。
- A05 生产候选 `5abfafe` 由独立 worker 提交；原 T28 与原 M1 第7备份/清空/替换恢复各 1/1、exit 0，Web 494/494 与生产构建通过。这些仅为候选证据，尚未由主持人独立复审、合并或关闭。原旧测试适配仅添加确认词操作，原数据/恢复断言保留。A05 浏览器时段已释放，当前授予 A04。
- **QA1-A06 / ARCH-FACT-01 / A / 开放**：架构测试作者在真实 Fastify API-12 中仅变异 `strengths`，保留合法评分证据，JSON 返回200、SSE completed 并含虚构公司/职位/十年/团队/营收。作者两次红测、主持人独立重跑3项1绿2红、exit1；冻结请求/结果校验先通过。不是旧T21a绕过API的B级情形，也不是旧T21b同时无证据的拒绝情形。候选 `a676980` 经范围/断言审阅以 `7e603b2` 接收测试和报告到主线，故根门禁当前应红直到独立修复。测试作者不得写该生产修复或自裁关闭。
- 主持人新增 T27/T29 浏览器候选仍未提交：真实离线编辑、刷新、本地PDF正文与重新联网无回滚已两次通过；离线文件解析仍可点击并尝试API请求，满足PRD/TRD离线禁用验收的A类候选，待独立稳定复测登记QA1-A07。T27替换写失败探针第二轮定位错用status而错误通知实际为alert，已修正定位并加实际注入执行哨兵；不得将该夹具错误报为产品失败。
- ARCH-SSE-01 仅对非法上游序列的客户端缺少started/混requestId，两项红；生产Fastify始终started且同ID，目前按B级纵深防线候选保留架构树独立提交 `a96e756`，未合入根门禁、未误计PASS，待最终审阅。
- 新树路径正确为 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a05` 和 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-architecture`；上一段路径反斜杠丢失属于记录排版错误，实际工作树从始至终为上述两处。24棵工作树最新逐一核验，仅历史探针/进行中的A04、架构自有未提交证据和主持人新测试；没有未知共写。未push、部署或发布。

### 2026-10-08 候选独立复审与新增QA1-A07/A08

- A04已交付干净候选 `1a8df510`，仅4个Web/自有报告文件；原T19零改。作者原T19/新增history/m4投递10/10，组件基线5红3绿→8/8。主持人已逐一审阅实现/8项组件/新增持久浏览器断言，最新capturedAt/同assetId匹配及neverlinked边界正确；独立强制根门禁进行中，未合并关闭。
- A05已交付干净最终候选 `ceb55af`（生产 `5abfafe` +报告）。主持人审阅专用Dialog精确确认词/动作守卫/卸载重置/提交锁、所有旧断言适配，候选 `TURBO_FORCE=true pnpm run check`独立exit0，五阶段9/16/16/9/8全部0cached；生产构建成功后再build:e2e成功。独立原T28/M1备份流程浏览器正在执行，尚未合并。
- 真实追溯矩阵与架构补充运行账候选 `b0f14b1` 经只读审阅以 `8c15d59` 接收docs-only；SSE两条B级红测 `a96e756`未合入。矩阵正确区分旧报告/分层证据/当前未跑；最终主线真实命令结果仍须主持人补齐。
- **QA1-A07 / A / 开放**：主持人稳定复现离线文件解析仍enabled且尝试API请求；最后先在离线等待导入失败再联网，排除异步请求错判为自动排队，只有禁用/零请求两条红。未发现联网增加请求或建档，不能称成功外传。T27真实ZIP损坏/版本/零写/replace写失败回滚1/1绿，T29离线编辑/刷新/实际PDF正文/联网不回滚三轮绿。新测试/有限证据与扩展脚本以 `87186e9` 提交，Web lint/typecheck exit0。
- **QA1-A08 / ARCH-EXT-01 / A / 开放**：主持人两次把真实WXT产物实装到隔离Chromium MV3；popup正常，runtime实际alarms不存在且无清理alarm，独立脚本exit1。原F08ADR承诺启动立即/定时物理清除过期正文，缺必需权限令sweep前失败。批准最小修复方向为权限/audit/ADR一致增加alarms，不能增加tabs/history/静态host，不改冻结契约。完整Chrome/Edge人工安装与外站交接仍未跑。详见 `FULL-QA-EXTENSION-RUNTIME-EVIDENCE.md`，生产独立作者尚待派发。
- 新建A06独占树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a06` / `codex/qa1-a06-report-facts` / 基线 `6e2ea2f` /冻结离线依赖成功，原A05作者 `/root/fix_t28` 已释放A05，现只拥有A06，仅API12事实修复与自有报告，不得改架构原红测或Web/契约。作者自己重放3项1绿2红，生产修复进行中。
- 新建A07独占树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a07` / `codex/qa1-a07-offline-import` / 基线 `87186e9`，冻结依赖安装中，准备交释放A04后的原 `/root/fix_t19`；未派发前不写。当前26棵登记工作树。
- 架构测试作者继续原树测试-only补真实Fastify正向JD/匹配/定向/投递与面试API09–12链，动态绑定输入/证据，不能用mock-server代替；先非浏览器准备，等待主持人时段。根当前独占A05独立浏览器时段，后续A04再主线回归。持续目标active，试用/发布门槛均未宣布通过，未push/部署/发布。

### 2026-10-08 优先候选合并与过期正文实证

- A05候选 `ceb55af` 主持人独立强制根check五阶段全0cached/exit0、build:e2e后原T28+M1第7 **2/2 exit0**，first-parent零契约/API/共享漂移，已以 `62d2dce` 本地合入。A04候选 `1a8df510` 同样独立五阶段全0cached/exit0、build:e2e后原T19+自有history+m4-applications **10/10 exit0**，已以 `f0f0fdd` 本地合入。主线直接回归在排队，未提前CLOSED；独立结论见 `FULL-QA-INTEGRATION-REVIEWS.md`。
- 原A04作者已结束原树所有权，现只拥有A07新树：冻结离线依赖完成，专属任务已派发；原A04树只读候选保留，root独立命令产生的构建/日志是ignored产物，生产树clean。26棵工作树。
- A08新增实际损害测试已通过夹具排错：真实profile存入冻结Schema合法已过期handoff，重启真实Chromium；启动5秒轮询原rawText仍在真实chrome.storage.local，exit1。不是权限静态推断；缺alarms阻断已批准TTL物理清理。旧扩展reload等待事件超时/Node strip-types模块加载失败为探针错误，已在报告区分。增强探针与真实Chrome/Edge复用断言配置、独立复审报告以 `9232895` 提交；真实Chrome154/Edge154安装路径已核实，跨浏览器实跑尚在队列，人工读屏/真实厂商/容器仍待环境验证。
- root主线 `build:e2e`进行中（仅构建不占端口），浏览器时段当前授予架构测试作者真实Fastify两条正向新链；首次自有夹具secrets表名错误已修正，不计产品失败。A06/A07生产修复在各自树，A08生产作者尚待安排。目标active，禁止push/部署/发布不变。

### 2026-10-08 A04/A05主线正式关闭、真实匹配新候选

- 主线Web代码合并点f0f0fdd，build:e2e重建exit0；实际运行点31c3f4c（仅测试/报告增量）原T19/原T28/原M1第7/新增history **4/4 exit0**。结合候选独立0cached门禁、范围与阴性评审，QA1-A04/QA1-A05正式 **PASS / REVIEWED / MERGED / CLOSED**，不再重复修复。A06/A07/A08仍开放，完整试用门槛未通过。
- **QA1-A09候选 / 真API08完成状态竞态**：架构作者新链用真实Fastify动态合法Provider，API06/07/08均200并合法started/progress/partial/completed，入参/事件冻结schema和版本头均通过；两次浏览器UI无法进入建议审核，DB matchTask仍rewrite、proposals空而rewritePartial.proposals=1。另一真实API06/09/10/11/12面试正向链已1/1通过。原成功断言保持红，无Provider延时掩盖；尚待root主线独立重放确认A类，不按作者摘要裁决。作者仅测试，不能写生产修复。
- root主线已注册实际Chrome/Edge20项复用断言计划并list确认，尚未实跑不记PASS。pdftotext/pdfinfo可用；docker可执行未找到，容器尚NOT RUN。人工读屏与真实付费Provider未授权/未跑。
- 新增 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a08` / `codex/qa1-a08-extension-expiry` / 起点53422ea，冻结离线依赖安装中，准备独立扩展修复，未派发不得写；现在27棵登记树。root探针已按实际异步启动轮询真实alarm注册，仍5秒默认，不降低过期正文清除断言。
- 浏览器固定时段已从root释放并授予A07作者，拟运行原数据/离线3+自有2+原import6；A06生产候选最终门禁在跑，主体新增26项正反绿，包括root指出的“你有清晰表达结构”普通评语误拒修订，报告未交付前仍candidate。

### 2026-10-08 A06/A07交付、A09独立复现与最新所有权

- 恢复逐一核验主线 `db989a1` / main / clean 及28棵登记工作树。原三处历史未提交证据只读保全；A08仅获派扩展域进行中；其余树干净。历史§3原22行只表示原登记，当前本段及实时Git为本轮最新所有权，不按旧任务栏继续开发。
- A06干净最终候选 `a1fc638`（生产 `17c9487`）由 `/root/fix_t28` 交付停止，原树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a06` / `codex/qa1-a06-report-facts` 只读复审；root独立 `TURBO_FORCE=true pnpm run check` exit0，五阶段全部0cached，API112、API contract67均通过，尚待最终范围/事实边界裁决与主线回归。
- A07干净最终候选 `d5da072`（生产 `3d54540`）由 `/root/fix_t19` 交付停止，原树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a07` / `codex/qa1-a07-offline-import` 只读复审。作者原数据/离线3+自有2+旧import6共11/11，Web499通过；原基线根check仅A06已登记API事实红，不能当完整门禁PASS。root尚未独立裁决或合并。
- A08 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a08` / `codex/qa1-a08-extension-expiry` / 基线53422ea 已安装冻结依赖并交 `/root/architecture_audit` 独占，仅扩展最小alarms权限/audit/自有测试报告/对应ADR；原架构测试树 `1e20ff6` clean转只读。作者实跑root真实MV3原红测复现权限缺失和重启后过期正文残留；生产修复仍进行中，不能按77项自有/旧单测绿先关闭。
- **QA1-A09 / A / OPEN**：真实Fastify正向链测试候选 `83c6fe8` 和docs `1e20ff6` 经范围审阅分别以 `d7ab407` / `db989a1` 接收到main。root独立真实main重跑两条浏览器链 **1绿1红、exit1**：API06/09/10/11/12面试闭环绿；API06/07/08匹配合法完成后UI无法审核，DB仍rewrite/proposals空而partial有1。入参/响应版本/事件及source/version断言通过，不是Provider拒绝或夹具错误。测试作者不能写生产修复。
- 新建并冻结离线安装成功 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a09` / `codex/qa1-a09-rewrite-completion` / 基线db989a1，clean；释放A07后的 `/root/fix_t19` 现仅拥有此树，锁定Web匹配终局/持久化竞态和自有有限正反回归。禁止改原真实API红测/Providerhelper、API/契约/main及加延时掩盖。固定浏览器端口当前由root保留复审，A09作者先非浏览器工作。
- A04/A05已CLOSED，不重复；A06/A07/A08/A09仍开放，完整试用门槛未达成。没有push、部署或发布。

### 2026-10-08 A06正式关闭与并行补洞

- A06独立候选零缓存根门禁exit0、关键实现/七叙述槽和有限正反来源关系审查通过；以 `c5b46d4` 本地合入。真实main原架构3+自有13+旧M4/API04直接回归 **28/28 exit0**，实际Fastify API06–12 JSON/SSE **1组合测试/14 HTTP calls exit0**。范围与冻结契约零漂移。QA1-A06 **PASS / REVIEWED / MERGED / CLOSED**，见 `FULL-QA-INTEGRATION-REVIEWS.md`；最终浏览器报告仍需全项目回归。
- root在已交付停止的A07/A08树中分别合入已审main依赖，未写其生产修复；两个最新组合候选独立强制全仓check进行中。A07/A08未自行采信作者摘要，浏览器/真实扩展由root复审后才合并关闭。
- 新建冻结离线安装成功 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-import-url` / `codex/full-qa-real-import-url` / 起点c5b46d4，释放A06后的 `/root/fix_t28` 现仅拥有此测试树；锁定新自有真实PDF/API03/04、URL/API05成功/SSRF拒绝与UI零实体/粘贴兜底补洞，生产只读，不得改旧测试/矩阵/契约/主持记录。没有3100/4010时段，先非浏览器准备。
- 正在准备 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-graph-roundtrip` / `codex/full-qa-graph-roundtrip` / 起点c5b46d4；未派发前不写，拟给释放A08后的架构作者做测试-only母版→变体→投递依赖删除/撤销、新profile完整图备份恢复与键盘闭环。登记树已增加至30棵（原28+A09以外新两棵），安装进行中。
- A09仍由 `/root/fix_t19` 独占新匹配生产树；确认合法fast completed与未drain的partial CAS链竞态，有限正反测试/最小修复进行中。完整试用门槛仍未达成，不push/部署/发布。

### 2026-10-08 生产依赖审计新增安全阻塞

- root在 `main@5569021` 执行生产audit，默认npmmirror端点缺失exit1后改为命令级官方npm registry。实际audit **45advisories：3critical/21high/16moderate/5low，exit1**；没有用不可用端点报零。忽略目录本地原JSON已改存 `.log`，未提交缓存。
- **QA1-A10 / A（安全试用门槛）/ OPEN**：Next16.3.1实际安装、Windows App Router无Cache Components，匹配维护者已披露Windows RCE适用配置/版本；未在用户机器执行RCE利用，不声称所有45条均可利用。最小同主版本依赖补丁及独立门禁待安排，详见 `FULL-QA-DEPENDENCY-AUDIT.md`。不能依据旧锁文件历史扫描PASS关闭。
- A08作者已交clean `4c44b72`，结束原生产树所有权；新 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-graph-roundtrip` 冻结离线安装exit0，已交 `/root/architecture_audit` 独占测试-only T12真实依赖删除/撤销及T26全新profile完整图恢复。原A08树当前由root独立复审不共写；固定端口仍root保留。现在30棵登记树。

### 2026-10-08 最新恢复、A07合并、A08关闭与A10派发

- 完整恢复AGENTS/本文/交接提示并逐一核对31棵树HEAD/status/branch：main `daf1462b3b268e24d0e08176340c15fbf6c366f4` clean；三棵旧dirty证据树原样保全；仅A10获派manifest/自有哨兵进行中，其余clean。不按历史表重复A04/A05/A06修复。
- A07组合复审HEAD `c8be1aa` 独立强制check五阶段全部0cached/exit0，build:e2e后原数据/离线3+自有2+旧导入6 **11/11 exit0**。实现/阴性断言/责任边界审阅通过，以 `a671966` 本地合入。状态 **REVIEWED / MERGED / MAIN REGRESSION PENDING**；真实main浏览器尚需跑，不能提前CLOSED。
- A08组合复审HEAD `664bf1a` 独立强制check五阶段0cached/exit0，实际WXT MV3原红测及丢alarm重启阴性probe均exit0，候选仅必需alarms权限/audit/ADR与自有测试报告，以 `cb9142b` 本地合入。真实main重新构建扩展及Chrome/Edge产物audit exit0，root实际MV3过期正文清除与lost-alarm重启probe各exit0：过期正文/预留删除，无正文终局记录，未过期payload与nonce保留，1分钟alarm重建。**QA1-A08 PASS / REVIEWED / MERGED / CLOSED**。人工稳定Chrome/Edge安装对话框、外部四站点、自托管HTTPS仍NOT RUN，不冒充全T23完成。
- A09修复候选 `9b7abd3` 已停止写入；root仅修正真实API新测试两处计数定位为完整严格文本正则，保留所有采用/持久化断言，与新增T01/T02校招向导恢复用例以 `daf1462` 提交。组合复审HEAD `f572701` 独立check五阶段0cached/exit0（Web517、API112/contract67），build:e2e进行中。浏览器真实匹配仍待复审，无合并/CLOSED。
- 新建并冻结离线安装exit0 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-a10` / `codex/qa1-a10-security-patches` / 基线daf1462，释放A09后的 `/root/fix_t19` 现仅拥有A10。锁定同主版本最小安全补丁、必要manifest/版本限定override/lock、自有哨兵与报告；禁业务源码、旧测试、冻结contracts、主持记录。作者已读installed Next16对应指南、核对官方版本/engines/peers；9红1绿版本哨兵后补丁进行中，未交付、不自裁。
- 真实import/url测试-only候选 `841994b` 已交付停止，root只读复审；作者最终5/5浏览器与2/2真实HTTP组合报告只作为候选，不采信整体PASS。图谱测试-only候选 `7cc86c7` 非浏览器完成、此前browser NOT RUN；现仅 `/root/architecture_audit` 拥有图谱树并获3100/4010独占时段，import作者已释放端口。root/A10不占固定浏览器端口。
- 持续目标active；A09/A10及最终矩阵/无缓存全仓/完整Chromium/跨浏览器/真实API主线闭环待完成，试用门槛未宣布通过。未push、部署或发布。

### 2026-10-09 A09复审合并、图谱B01与最新时段

- root审阅A09仅4行生产等待CAS链/取消守卫、自有5正反测试和报告，冻结/原红测/API/shared/lock零改。组合f572701无缓存check五阶段0cached/exit0，build:e2e exit0；真实API两链+旧m3五条均绿。初8项组仅root自有校招测试的exact label定位错，改为实际accessible textbox以bc87205提交；随后组合731f7ad共11项10绿1红，校招与全部A09路径绿，唯一图谱非核心axe B01红。没有将组exit1写作整体通过。A09生产候选9b7abd3以319c5f6本地合入，**REVIEWED / MERGED / MAIN REGRESSION PENDING**；main重建E2E中。
- 图谱测试候选eb446ca已停止写入，4文件479行/root完整审阅；原作者两次2绿1红，root组合独立再同样复现：两T12完整删除/取消/级联/快照/undo/刷新绿，T26新context全图恢复与Key隔离hard断言完成，唯一target-size详情按钮14×20px/邻距22<24。登记 **QA1-B01 / 非核心无障碍 / OPEN**，未假降格数据失败，不过滤axe或expectedfail。
- 新建并冻结离线安装成功第32棵树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa1-b01` / `codex/qa1-b01-target-size` / 基线1f4d515（mainbc87205+原graph测试），原import作者 `/root/fix_t28` 已结束旧树所有权，仅此树最小投递详情按钮点击面积修复、自有测试/报告；禁止改原graph/旧测试/API/contract/shared/lock/state。root独立复审并合并前仍候选。图谱原作者现在仅只读有限覆盖复核，无写入/端口权。
- import/url测试候选841994b root独立真实HTTP2/2 exit0、关键实际PDF/Provider/SSRF/IndexedDB/ZIP断言审阅通过；组合main后的自有树强制check五阶段0cached/exit0，未合入main。root已在A09组合树中加入其新测试，固定浏览器8项（import5+真API2+校招1）独立执行中，不能提前PASS。
- A10作者官方生产audit0、冻结337文件逐项byte一致、五阶段0cached根check已交证据；仍待clean最终候选和root独立复审，不关闭。root当前独占固定浏览器时段，B01/A10作者不得抢占。最终main完整门禁/矩阵/Chromium/实际ChromeEdge仍待。目标active，无push/部署/发布。

### 2026-10-09 主线19项关闭与33树恢复

- 压缩后完整恢复AGENTS/本文/goal提示，逐树核验branch/HEAD/status，main `4e9bb995f68843d47d68864a0a74435f1e7f097c` clean；33棵树仅原三处历史dirty证据保留，其余clean。没有未知共写，不重复A04/A05/A06/A08。
- A09组合独立浏览器（真实API2+真实import5+校招1）8/8 exit0；真实import测试候选841994b已独立真实HTTP2/2及组合零缓存check通过，以4e9bb99本地接收，仅4个自有测试/报告文件。主线Web生产build:e2e源码319c5f6 exit0后，在4e9bb99实跑真实import5、真实API2、校招1、原离线数据3、A07自有2、原import6 **19/19 exit0**（1.6m），无skip/expected-fail。A07/A09正式 **PASS / REVIEWED / MERGED / CLOSED**；完整试用门槛尚未通过。
- A10 clean最终候选 `7a53cbf` 已停止写入，由root独立复审。root指出旧同版本Linux包libc元数据意外删除后作者恢复27行，并按官方同版本元数据补新20行；最后frozen install保持lock字节相同、10安全哨兵及生产audit0为候选证据，root尚未完成组合零缓存/浏览器，不提前关闭。
- B01作者99028b2仅详情按钮24×24点击区，五阶段0cached check/build:e2e候选证据已完成；现在独占3100/4010运行原graph3+m4-applications8。root与其他作者不占端口，不能改原测/过滤axe。
- 新第33棵树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-match-decisions` / `codex/full-qa-match-decisions` / 基线4e9bb99，frozen offline成功、clean；释放原graph树后的 `/root/architecture_audit` 仅此树test-only有限补T16/T17混合证据及多建议决策/刷新/重复提交。禁止生产/旧helper/契约/锁/主持记录，先非浏览器准备无端口授权。root准备清空跨标签页负例；若产品红由不同作者新独占树修复。
- 用户旧人工bug清单不提供，不再等待；目标active，不push/部署/发布。最终矩阵/门禁/完整Chromium/稳定ChromeEdge/实际API smoke仍待。

- root主线新增T28跨标签页浏览器2/2 exit0（14.7s，运行基线e63ca02）：已保存旧向导在另一标签清空后实际编辑，CAS拒绝且只读；关闭/重新进入无草稿，全十业务集合+taskStates仍0。旧编辑器实际保存入口或广播撤下入口后关闭/重开被删母版同样无实体，未静默重建。Web lint/typecheck exit0，未修改生产。A10官方prod audit由root独立实跑exit0/172依赖/全severity0；组合check还在进行中，不能关闭。
- B01 clean最终候选4ac5e56已结束作者写权，root仅在该停止树合入main e63ca02进行独立零缓存check。作者原graph3+applications8共11/11与实际24×24/axe0仅为候选证据；root独立浏览器待执行。A10停止树组合HEAD420fdd5独立零缓存check进行中，无同树共写。
- 新第34树 `C:/Users/KAIR/Desktop/JDLENS-V2-qa-offline-restore` / `codex/full-qa-offline-restore` / 基线1b66b51（main7c12de1+graph原fixture），frozen offline exit0、clean，已交释放B01后的 `/root/fix_t28` 仅test-only T27缺依赖包/后续实体失败完整图回滚与T29离线四视图/命令/重新联网；允许最多3有限组合。禁止生产/旧tests/helper/契约/锁/主持文档，先nonbrowser，无固定端口。当前原graph/import/修复作者历史树只读；root下一轮B01然后A10独立浏览器，T16/T17及T27/T29作者需申请串行时段。

### 2026-10-09 A10独立复审合并与有限补测队列

- A10最终clean候选7a53cbf，在root组合420fdd5独立check五阶段9/16/16/9/8全部0cached/exit0（Web527、API112/contract67）；官方prod audit0/172/全severity0、frozen contracts零diff，root完整语义lock与libc修订审阅通过。build:e2e后11浏览器真实API/import/DOCX/CORS/PDF全部通过，3复合HTTP22calls与实际API smoke10检查均exit0，无skip/expectedfail。已以d1577ef本地合入，**REVIEWED / MERGED / MAIN REGRESSION PENDING**；主线frozen install进行中，未提前CLOSED。细节见独立复审报告。
- B01 root组合c5e1b1独立check五阶段全部0cached/exit0、build:e2e exit0，当前root独占3100/4010运行原graph3+applications8，不修改原测试。A10浏览器已释放；之后给T16/T17作者时段。
- T16/T17测试-only候选1828b55 clean，4自有文件，node2/2真实HTTP5calls/Web lint/typecheck/test517/build:e2e通过；浏览器仍NOT RUN。合法API08源partial/completed由真实Fastify产生，自有代理只在完整partial边界EOF，网络中断与Provider失败分开、源/送达双ledger；不造SSE/不加延时。实际多proposal UI/source/variant断言待端口实跑。
- T27/T29新作者在独占34树准备两个有限组合，尚未browser/交付。所有旧三处dirty证据原样，目标active，不push/部署/发布；最终main gate/完整Chromium/实际ChromeEdge和中文交付仍待。
- B01 root独立组合c5e1b1原11/11 exit0（37s）、真实trace24×24/axe0，完整图谱三条硬断言均通过；以b6e0c67合入。主线同安全补丁组合build:e2e exit0/官方audit0/172，全severity0；A10/B01 **REVIEWED / MERGED / MAIN REGRESSION PENDING**。细节见独立复审报告。
- 3100/4010已授予T16/T17作者。首跑第一页ERR_CONNECTION_REFUSED未到seed/API，旧代理/CI污染是harness失败，不能记产品红；必须清全部HTTP_PROXY/HTTPS_PROXY/ALL_PROXY并设置CI/NO_PROXY后重跑原断言。T27/T29测试准备f3f7ec6 clean，只3自有文件，node1/1证明真正完整digest合法缺JD依赖拒绝、Web517/lint/type/contract/build:e2e全0；浏览器仍NOT RUN，在T16/T17之后排队。

### 2026-10-09 34树恢复与最后真实组合准备

- 压缩后完整读取AGENTS/本文/goal提示，逐一核对34棵登记树branch/HEAD/status：main47cdb02 clean；只有原三棵历史dirty证据原样保全，其余clean。§2旧319c5f6已被A10 merge d1577ef和B01/graph merge b6e0c67超越，二项仍待真实main直接回归；不依据旧表重做A04–A09。
- T16/T17作者最终clean候选b37f773（测试329e8c4，默认60秒、1worker、retry0、2/2真实浏览器exit0），已结束作者所有权。root在该停止树组合最新main形成ba5c82b并独立frozen install/五阶段强制check进行中；候选浏览器与5次真实HTTP仍需root独立执行，不提前PASS。
- T27/T29作者仅拥有offline-restore树，当前397c7c8 clean，独占3100/4010继续两条实际测试。T27已重复完成dependency-only非法包零写和晚applicationEvents真实put配额失败全图/index/task/meta回滚；T29 searchbox/可见checkbox label/OFFLINE消息定位错误已明确排为harness，不记录产品故障。真实离线四视图与状态event已完成，configured AI按钮enabled而actual guard拒绝仍为待完整有效复跑的有限UX候选，不据局部软断言提前关闭或派生产。
- main官方prod audit172依赖/全severity0、实际API smoke10检查、3组合真实HTTP22calls均exit0；main build:e2e源码b6e0c67 exit0。最终主线根门禁/完整Chromium/稳定ChromeEdge/中文验收报告尚未完成，goal active，不push/部署/发布。

## A10/B01：真实主线关闭（2026-10-09）

main源码b6e0c67、运行HEADd95c38d，安全补丁与图谱生产组合重新build:e2e后，实际运行 six specs（full-qa-real-import-url、full-qa-real-api-positive、pre-uat-local-t04-t06、pre-uat-api-cors、rs3-templates、full-qa-graph-roundtrip），grep `real|T04|T06|T24 deleting|allowed Web|PDF 真实导出|T12|T26`：**14/14 exit0、1.2m、无skip/expected-fail**。包括真实API03/04/05/06–12、DOCX、配置删除后本地PDF/ZIP、允许拒绝CORS及完整图谱三项，原axe不过滤。日志 `.qa-main-a10-b01-regression.log`。

结合root候选各自零缓存全仓门禁与责任边界复审、main官方生产audit172依赖/全severity0、smoke10检查/HTTP3组合22calls exit0，QA1-A10与QA1-B01正式 **PASS / REVIEWED / MERGED / CLOSED**。Docker/Linux与人工读屏仍NOT RUN，不由此范围推出可公开发布；最新主线最终五阶段零缓存、完整Chromium及跨浏览器仍须执行。

- T16/T17测试候选b37f773，root组合ba5c82b独立强制全仓check五阶段9/16/16/9/8全0cached/exit0（Web527/API112/contract67），独立真实HTTP2复合test/5calls、build:e2e exit0；实际browser2/2 exit0（19.5s、默认60s/retry0），JSON expected2/unexpected0/flaky0/skipped0。全部原Resume/JD字节结构未动、三partial显式恢复、逐条编辑拒绝恢复/刷新后真实快速双click只建一完整版本。只四自有文件、冻结/生产/旧tests零改，已以4d825d3接收到main；main同生产build浏览器直接2项进行中。不是合成Provider对应真实厂商连通声明。
- T27/T29测试作者397c7c8在完整有效两轮（29.0s/24.9s）均T27绿、T29唯一offline configured AI按钮disabled软红；所有SW/四视图/事件/APIattempt0/task无新增/刷新联网raw相等硬断言完成。按有限影响登记QA1-B02（离线交互提示/按钮未禁用），不升级为已证明的数据/外传故障；root独立复现及不同生产作者修复尚待。第二轮物理trace保存temp，第一轮被Playwright正常覆盖只存日志，不伪称两轮trace。没有全项目PASS。

- T16/T17 main4d825d3直接2/2 exit0（20.9s）；root已独立满足候选有限语义/零缓存/真实HTTP/UI/main闭环，最终全Chromium仍会覆盖。
- B02 root组合0aab286独立原offline两条 **1绿1红/exit1（25.7s）**：T27真实晚applicationEvents.put回滚绿，T29唯一disabled软红；末尾offline-completed附件实际到达（资源89e49bb1586bf35e539ab37b17abcde623776c48），0APIattempt/task不增/13stores刷新联网深等全部硬完成。确认B交互缺陷，原断言不削弱；独立生产修复在新第35树C:/Users/KAIR/Desktop/JDLENS-V2-qa1-b02 / codex/qa1-b02-offline-jd / clean基线0aab286 / frozenoffline exit0，交已结束A10的/root/fix_t19独占Web JD详情与有限自有测试报告。原offline作者6927eda clean停止，root独立复审树不共写；禁止旧红测/契约/API/lock/config/state变更或自裁合并。
- root主线2f5edba当前独占3100/4010，已list确认Chrome/Edge实际channel复用22项（每种11，含完整新context图谱/真实CORS/DOCX/保存/CAS/quota/离开/PDF/清空），真实执行中；不是仅list PASS。跨浏览器后仍需最终改动组合全项目门禁。目标active，未push/部署/发布。

- 实际stable跨浏览器主线运行2f5edba（同生产源码b6e0c67），Chrome154.0.8037.99与Edge154.0.4258.62各11项，**22/22 exit0（1.9m）**；JSON expected22/unexpected0/flaky0/skipped0。完整新context图谱ZIP恢复/键盘、真实CORS允许拒绝、DOCX/API03–04、保存/双标签CAS/配额重试/两离开路径、PDF可提取、清空确认词全部复用原硬断言通过。ignored日志.qa-main-cross-browser.log及完整JSON.qa-main-cross-browser-result.log保留；人工读屏/真实扩展授权/其他浏览器不冒充通过。
- root独立offline node1/1 exit0（正确重hash缺JD只dependency），组合0aab286原browser1绿1红与实际末尾附件已复核；B02树作者只写自有组件负例准备中。跨浏览器端口已释放，现授予B02作者包check/build后原offline2/旧JD/原数据离线直接组；root不同时占用。35树无新未知写入，最终全项目门槛仍待。

- B02作者clean最终341bd4a（生产c0b33e2、只JD详情组件/自有4项/报告）已结束全部写权；基线0aab286，337frozen byte一致、原tests/graph/helper/API/shared/config/lock零改。作者4红→4绿、完整五阶段0cached、Web531/API112/contract67、buildE2E与原三文件实际12/12（37.3s）皆exit0；这些仅候选证据。root逐行独立审阅真实useNetworkStatus、setActive前liveguard、offline/unreachable UI/失败retry/本地编辑保留/不自动排队边界以及四项race负例，未扩大范围；在独占停止match复审树组合最新main形成347a262，独立五阶段强制check正在执行，原12+实际API2+match2后续浏览器仍待。作者已释放3100/4010、main仍54f5430同生产，B02尚未独立PASS/CLOSED。

### 2026-10-09 最后候选独立门禁与35树恢复

- root恢复完整AGENTS/状态并核对main ddf54f4与全部35树HEAD/status/branch，只有原三处历史dirty保全，其余clean。没有活跃功能作者，不依据历史表重新派发。
- B02组合347a262独立TURBO_FORCE根check五阶段9/16/16/9/8全部0cached/exit0；原Web531/API112/contract67均绿。仅合入最终341bd4a的报告形成停止树复审组合，build:e2e后将独立跑原offline2/data3/JD7及真API2/match2。尚未merge到main、不提前CLOSED；最终主线完整门禁及Chromium仍待。真实Chrome/Edge已22/22的证据不因压缩重复执行。无push/部署/发布。

### 2026-10-09 B02独立通过并进入最终主线门禁

- root组合347a262强制check五阶段9/16/16/9/8全0cached/exit0；仅报告合入最终341bd4a后形成d184af0，build:e2e exit0，原offline2/data3/JD7+真API2/match2 **16/16 exit0（1.0m）**，JSON expected16/unexpected0/flaky0/skipped0。root原晚native-event quota、全部13store/index/task/meta回滚及offline SW四视图/单事件/零APIattempt/联网不回滚硬断言完成。日志在独立match复审树 .qa-independent-b02-{check,build,browser}.log。
- 作者341bd4a仅3授权文件，原测试作者6927eda与生产作者分离；冻结337文件/旧tests/API/shared/lock零改。以7eacf2b本地合入main，first-parent仅7文件（4原offline测试报告+3修复自有文件），main clean。B02 REVIEWED / MERGED / MAIN REGRESSION PENDING，暂不CLOSED。
- 所有35树功能作者停止，原3历史dirty证据保留。最终主线contracts:check和TURBO_FORCE全仓五阶段之后重建E2E，再无grep/无新增skip/xfail/timeout修改完整Chromium；实际HTTP/smoke/audit与Chrome/Edge离线追加、中文矩阵/报告仍待。持续goal active，未push/部署/发布。


### 2026-10-09 最终主线完整门禁与浏览器收口

- 最终受测main fc0755735c26cc667b55e9990736ebc95059a941（生产合并7eacf2b），pnpm contracts:check exit0/12 APIs/107 schemas/118 fixtures/2.0.0 breaking PASS；337文件逐项SHA与已验证候选零byte差异、相对接管1ad3659 frozen零diff。TURBO_FORCE check五阶段9/16/16/9/8全成功、全0cached/exit0；Web531/API112/APIcontract67/local156/domain196/client28/mock58/ui43/extension77。
- check后build:e2e exit0，默认Chromium147.0.7727.15完整39文件172项（无grep、默认1worker/retry0、未新增skip/xfail/timeout修改），exit0/7.3m。JSON与逐case确认 **171普通通过+T21a一个原有预期失败**，0skip/0unexpected/0flaky。原T19/T28、A01/A02/A03、原B02 offline2及全部直接相关项均在main通过，B02正式PASS / REVIEWED / MERGED / CLOSED。不把CLI的172 passed当172普通产品绿。
- 本机硬性能预算：DOM20样本P95 13.3ms≤100；双页PDF warm11样本68ms≤250；1000投递20样本34.3ms≤200全部绿。M3 JSON环境字符串是历史固定cloud sandbox，本次实际Windows/headless，M4环境win32/24CPU已记录。
- 实际Fastify/ZIP/Schema五助手7/7组合、HTTP实际27calls、smoke10（6本地上游call）、官方生产audit172依赖/全severity0皆exit0。日志.qa-final-{contracts,check,build-e2e,chromium,chromium-result,real-http,smoke,security-audit,m3-perf,m4-perf}.log均ignored保存。完整JSON在根另存，后续Playwright正常清理不会丢失；两份由测试自动重写的旧M4 perf/PNG已先保全temp/final-qa再精确恢复，main clean，原三处旧dirty树未动。
- 正在最后stable Chrome/Edge原offline-restore2×2增量，随后最终产物MV3复核与中文报告/本地合成试用入口收口。goal仍active，未push/部署/发布/真实付费调用；没有遗留A阻塞，不提前称公开发布通过。


### 2026-10-09 全项目本地试用交付收口

- 最后Chrome154.0.8037.99 / Edge154.0.4258.62在main7ac31e9（相对最终受测fc07557只有文档）原offline-restore每种2项 **4/4 exit0（34.1s）**，JSON expected4/skip0/unexpected0/flaky0。结合此前2f5edba的原11×2＝22项，清楚记录为两个不同运行HEAD，不伪称同一次26项；源代码直接修改的最后JD网络边界已在两真实stable浏览器回归。
- 最终Q重建的真实WXT MV3产物，root原startup/expiry probe与lost-alarm probe均exit0（.qa-final-extension-runtime.log、.qa-final-extension-lost-alarm.log）：真实chrome.alarms可用、过期正文/预留物理清除、无正文墓碑、live record/nonce完整、恰一个period1分钟alarm。不是人工权限对话框/外站/HTTPS安装验收。
- 所有浏览器结束后清除E2E两个NEXT_PUBLIC开关，正常Web production build exit0，.qa-trial-production-build.log；供本地合成试用使用。尝试启动长期本机API预览被自动审批审查拒绝，返回仅“blocked by policy”无具体原因；未换路径绕过，不作为项目A故障。最终3100/4010/4011/3103/4012均无监听，提供两个窗口手动启动命令和设置页准确操作，不声称已运行长期服务。
- 再逐一核对全部35树HEAD/status/branch，只有原pre-uat-qa/rs3-review/uat-a01-review三处历史dirty证据原样，其余clean、无活跃功能写权。完整审计存.qa-final-git-audit.log。验收报告/矩阵/架构收口/状态提交后main必须clean，337frozen相对接管零diff；缓存/env/Key/build/runtime日志无提交。
- FULL-QA-TRIAL-ACCEPTANCE-REPORT.md包含中文红绿表、精确Q/C/H/S/X/extension/build身份、171普通+1预期失败真实含义、剩余B的影响/哨兵/试用裁决、NOT RUN发布条件与最短合成数据试用。FULL-QA-TRACEABILITY-MATRIX.md完整32T/14F/12NFR逐项对应实际断言/命令/HEAD/结果/缺陷/未跑边界。
- 主持人最终裁决：**PASS / REVIEWED / LOCAL TRIAL READY**。所有已登记A类及B01/B02关闭，没有已知未闭合A；T21a与ARCH-SSE-01等已明示B纵深风险只接受受信本机API有限试用，不能计普通绿。真实厂商/用户真实数据或Key、Docker、人工扩展/外站/读屏/打印、额外浏览器仍NOT RUN；不等于RELEASE-READY。仅本地提交/合并，未push、部署、发布、付费调用。持续goal达到本地试用完成门槛，工具完成登记为最后步骤。


### 2026-10-09 桌面过程工作树清理完成

- 用户明确授权删除无用桌面过程目录。恢复完整AGENTS/主持手册/本文，逐一核对main95f31a2和原35棵工作树branch/HEAD/status；桌面23棵均clean，无活跃作者或占用进程，未触碰旧项目实现。
- 23棵桌面开发/修复/复审树已全部移除，当前12棵登记树（main+11棵隐藏历史树）逐一复核，保留树HEAD/status/branch与原快照完全一致。原三个dirty历史证据树不变；旧JDLENS与JDLENS项目保留。
- 原所有本地branch/tag refs逐项完全一致，未删除独立阴性测试/复审分支。先归档564份ignored证据共112.44MiB并逐文件SHA256验证；额外Git bundle62.14MiB验证通过。位置temp/worktree-cleanup-20261009，清单/恢复方式见WORKTREE-CLEANUP-2026-10-09.md。
- Git因Windows长路径/目录残余未能单独完成目录删除：先确认已解除worktree登记、无.git、精确目标是已批准桌面目录，再用原生PowerShell去除依赖链接本身并清理残余，未跨shell组合删除、未跟随链接删除其他目录。
- 只更新集成记录，不更改生产/测试/冻结契约；原本地试用PASS保持，不重复功能QA。无push/部署/发布。

### 2026-10-09 用户请求启动本地试用

- 用户明确要求主持人启动本地试用。核对main5699ddf干净、12棵登记树身份以及3103/4012无监听；正常production构建保留。
- 按验收报告直接执行HOST127.0.0.1/PORT4012/CORS3103的API启动命令，再次被自动审批审查拒绝，仅返回“blocked by policy”，未提供具体原因。没有换命令/路径执行被拒动作，没有启动依赖的Web进程。当前两个端口仍无监听，不能声称已启动。
- 为用户准备桌面 `C:/Users/KAIR/Desktop/启动 JDLens V2.cmd`，调用主仓 `scripts/start-local-trial.ps1`；仅供用户自行双击，未由工具执行。脚本已通过PowerShell静态语法解析；实际启动仍NOT RUN。
- 用户双击后，脚本只启动127.0.0.1:4012 API与127.0.0.1:3103正常Web，隐藏后台窗口、记录temp/local-trial日志/启动PID，检查live/ready/Web HTTP200后打开设置页。端口已占用则不停止未知进程；不构建/修改数据、不填Key、不调用模型、不push/部署/发布。设置→API服务需保存覆盖地址http://127.0.0.1:4012，再点检查服务健康。

### 2026-10-09 新持续目标：全项目 UX 优化

- 当前 goal 工具实际 objective 为“整体UX生硬、页面跳转僵硬且部分画面跳动，专项优化，克制但优雅”，active；这是新的体验专项，原全项目QA本地试用门槛已完成，不重启已关闭缺陷。
- 完整恢复规则、主持手册/状态并逐一核对原12树branch/HEAD/status：main `11d7c8004a5fe2998804fbded93c77a3a4eb34ea` clean，三个历史dirty证据树未动；当前无本地试用服务监听。主线尚无本轮UX生产改动。
- 新建managed `C:/Users/KAIR/.codex/worktrees/ux-polish/JDLENS-V2`，随后从detached基线建立 `codex/ux-polish`，交 `/root/ux_polish_author` 独占Web UI/必要tokens；离线冻结依赖安装进行中。禁止写main/原测试/契约/API/持久化/锁/主持状态，不自审合并。
- 新建 `C:/Users/KAIR/.codex/worktrees/ux-stability-tests/JDLENS-V2` / `codex/ux-stability-tests`，同基线，交 `/root/ux_behavior_audit` 独占新增自有专项浏览器测试和审计报告，生产只读；初始3100/4010浏览器时段归该作者。每人一个分支/工作树，root主仓只做独立集成。
- `UX-POLISH-PLAN.md` 定义UX-01至UX-07及完整证据门槛。代码初查发现编辑器旧两栏加载占位、纸张缩放/高度在effect后建立、弹窗/长短页滚动几何等需真实核验，尚不据静态推断宣布缺陷关闭。
- root负责独立视觉/行为复审、候选门禁、本地合并和完整主线回归。未push、部署、发布、使用真实Key或调用付费AI；持续goal未完成。

### 2026-10-09 UX 基线实测与恢复检查点

- root压缩后再次完整恢复AGENTS/本文并逐一核对14树branch/HEAD/status：main8927553 clean；原三历史dirty证据未动；UX生产树基线11d7c800有未提交Web改动，仍为进行中而非候选/PASS；测试树同基线。两树frozen offline install exit0，冻结契约/lock未改，3100/4010仍测试作者独占。
- 独立测试作者首轮8项真实Chromium证据：旧两栏骨架在4xCPU下可见7帧后切三栏；已有数据总览统计y128.5→270，位移141.5px；24母版长库scrollY900后主导航y=-831、辅助导航y2773.5均离视口；仅母版筛选进入预览再浏览器返回后变为all且scrollY2045→0；减少动效偏好下定位仍经过多帧平滑滚动至4862px。这些是候选缺陷实证，root尚未完成独立复测/关闭。
- 七核心路由及data当前导航/无横溢/键盘返回绿；已有数据未采到空态闪现。实际首个可见纸张width恒448.99px、height未采到0，因此默认fit/零height源码风险不能当已复现的可见故障。UX08 label冲突是测试定位错误；Dialog焦点首轮绿但背景页不足够长，需长库重测滚动锁，不伪称充分通过。测试作者正修自有harness并准备完整第二轮，不削弱红断言。
- root独立源码复核发现总览读取前先宣称无备份、读取失败持续ellipsis，以及底部仍称投递/面试是未来里程碑；要求生产作者有限修正真实加载/失败/重试与当前功能说明。生产只候选，作者不得自审合并；下一步测试候选、root独立视觉/行为审阅和组合门禁。
- 新建managed `C:/Users/KAIR/.codex/worktrees/ux-polish-review/JDLENS-V2` / `codex/review-ux-polish` / 基线fca8ffa，由root独占隔离复审；冻结离线安装进行中。原两作者仍只拥有各自树，root不写其生产/测试草稿。复审树目前没有功能合入或候选结论，不能将基线安装当候选门禁。现在15棵；浏览器仍测试作者独占。
- 测试作者最终clean候选 `a1f8985fd6e93581dba557334a2c7c4047596820` 已停写，仅新增自有spec/report；spec SHA256 `B07F1973D280CF5B4E9948843D5631E082428E98B355D1EA79378C7CF1291F0C`。最终9项38.234s：3普通通过/6真实UX失败，0skip/0flaky；新增Dialog逐键焦点和help、三视口reduce组合均有效，背景wheel1198→1898仍红。作者Web531、lint/typecheck/build:e2e/根check exit0（部分Turbo缓存，不误称零缓存）。root独立读取spec、完整JSON及已归档真实截图，确认红点类型/边界和未复现纸张风险；生产候选尚未交付。
- root隔离review树frozen offline install与原生产基线build:e2e均exit0，当前独占3100/4010，用只读复制的上述稳定spec独立重放原生产基线。复制文件尚未提交、不会写作者树；结果和与最终候选SHA对照后，再组合已停止的测试/生产候选。生产作者仍只在专属树进行非浏览器验证，禁止同端口共跑；全项目目标未完成。
