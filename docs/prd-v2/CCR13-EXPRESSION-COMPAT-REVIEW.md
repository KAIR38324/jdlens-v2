# EC-A01 登记表达兼容：独立有限复核

日期：2026-10-12（Asia/Shanghai）。状态：**独立有限证据完成 / REPORT CANDIDATE / STOP，交 root 裁决**。登记两句及直接回归符合本次复核范围，发现的新 A/B 均为 0；本文不自行记录集成 PASS、EC-A01 CLOSED、主线验收或 Task7 完成。

审查者 `/root/expression_compat_review` 独立于 domain/API 生产作者。唯一工作树 `C:/Users/KAIR/.codex/worktrees/ccr13-expression-compat-review/JDLENS-V2`，分支 `codex/review-ccr13-expression-compat`；实际受测精确组合 HEAD **`5faca6829a0e5bc6596d45ba3b83c2e105445ade`**。原作者 clean 候选 `7fa420470acf2eff9c374578211f8d110aa7ef24`，修复起点 `5c738767db96f16fd75c4dda4be5584f31085e63`。正式派工依据 main `343c5c2` 的最新 ASSIGNED `CCR13-EXPRESSION-COMPAT-REVIEW-PROMPT.md`，未再 merge、换分支或组合 Git。

完整读取 AGENTS、主持手册、当前 main INTEGRATION-STATE、获批 RESUME-ASSEMBLY-PRD/CCR13、登记修复/复核提示、作者报告及完整三文件新增 diff；另读取原 PRD 的治理、AI、安全责任与 CCR13 增量，相关 Frontend TRD 的纯域、事实安全、版本/事务及增量要求、M0 冻结报告。未读取旧 JDLENS 实现，未重启 Task3 历史审核或词表 fuzz。

## 1. 代码与责任边界

作者 diff `5c73876..7fa4204` 仅三文件：生产 `packages/domain/src/resume-assembly.ts` **11 added / 2 removed**，自有新测试 `resume-assembly-expression-compat.test.ts` 100 added，作者交付报告 64 added。生产提交 `f42ed7cd417f28558579437cbdd8e80642455161`、自有测试 `950a548fc2ad352b62b3dfbef7976ef20fe7027b`、报告 `7fa4204` 保持分离。

[resume-assembly.ts:182](C:/Users/KAIR/.codex/worktrees/ccr13-expression-compat-review/JDLENS-V2/packages/domain/src/resume-assembly.ts:182) 仅把两个完整子句映射至既有形式，186/187 行均为 `clause === 完整句`；196 行在既有格式/分句处理后调用该映射。未知主体、宾语、技术、条件或追加职责没有逐词替换、宽泛去词、词袋或模型放行。原数字、招聘保证、依赖顺序防线仍在；这是两句有界 E2 兼容，不能推定通用自然语言事实验证。

[真实 apply:259](C:/Users/KAIR/.codex/worktrees/ccr13-expression-compat-review/JDLENS-V2/packages/domain/src/resume-assembly.ts:259) 先验结构和请求响应身份（264）、捕获选集/快照（267）、目标及证据（276–283）、每项表达（286）；全部通过后才 clone 并应用内容（288–299）。[真实 build:318](C:/Users/KAIR/.codex/worktrees/ccr13-expression-compat-review/JDLENS-V2/packages/domain/src/resume-assembly.ts:318) 继续核方向、task/result 身份和 provider/model/promptVersion（326/327），再构造完整 CustomResume。旧测试 [resume-assembly.test.ts:164](C:/Users/KAIR/.codex/worktrees/ccr13-expression-compat-review/JDLENS-V2/packages/domain/src/__tests__/resume-assembly.test.ts:164) 的未授权普通“对接客户需求→沟通客户需求”拒绝断言原样保留。

审查者只新增本文与 ignored `temp/ccr13-expression-compat-review/`，未改生产、作者新测试、任何旧测试、API/client/local-data/contracts/lock/root 配置或主持记录。只读核原作者候选仍为 7fa4204、status clean。

## 2. 独立真实行为证据

独立自编探针 `temp/ccr13-expression-compat-review/independent.test.ts` 直接导入当前正式 `validateCurrentSchema`（确认版本 2.1.0），真实 `prepareAssemblyRewrite`、`applyAssemblyRewrite`、`buildCustomResume`；未调用作者 helper 或复制其测试。全部使用合成数据，母版第三个未选项之后的工作卡位于 `/work/3`，过滤为唯一 `/work/0`。

两登记正控分别为“对接企业客户需求。”→“沟通企业客户需求。”、以及“使用 TypeScript 维护批处理。”→“用 TypeScript 进行批处理维护。”。正式 request/result/source 均 valid，真实 apply 与完整 CustomResume 均成功；断言整个内容、卡片公司/职位/日期/keywords/details、排版、原文 snapshot、source3→snapshot0→target0 mapping/evidenceTrace、方向、父母版 revision、task/result ID、创建 provider/model/prompt、meta、exportHistory 和正式 CustomResume validator。母版及原请求/响应/源快照深冻结并全对象比较，零写；成品只有获准 bullet 文本变化，原文快照保持。

**26/26，native 0**（2 正控 + 17 事实直接反控 + 1 后项整份拒绝 + 5 身份/作用域 + 1 创建 metadata）。26 项是本次有限集合，没有把复跑或作者 19 项累加成新案例：

| 独立反控 | 具体输入变化 / 实际结果 |
| --- | --- |
| 新职责、业绩、资质、招聘结论 | 追加“并负责签订销售合同”、销售额 800 万元、PMP 资格、保证获得录用；request/result 均 valid，apply/build 均 `fact-change` |
| 主体、宾语、技术、动作 | “团队沟通…”、企业员工需求、Python、维护改为开发；均 `fact-change` |
| 数字、单位、日期关系 | 20→25 分钟、2 秒→2 小时、2023/2024 的 10/20 分钟关系互换（同数字集合）；均 `fact-change` |
| 断言关系 | 移除授权条件、去引号促为断言、问句促为断言、交换依赖句顺序、互换批处理/客户需求对象；均 `fact-change` |
| 原未授权普通等义句 | “对接客户需求。”→“沟通客户需求。”仍 `fact-change` |
| 合法前项 + 非法后项 | 首条采用技术登记句，第二条销售登记句追加签约职责；整份 apply/build 均 `fact-change`，无返回内容/资产、无部分成品，完整输入含请求原文 snapshot 零写 |
| 请求身份 / 作用域 | 迟到 snapshotId→`snapshot`；外实体证据、母版 work3 冒作 snapshot 路径、错误 itemId→`evidence`；未知 targetId→`target`。均正式 Schema valid、零输入写、无返回资产 |
| 创建 metadata | 完整合法请求/结果但创建 model 不一致→`snapshot`，零输入写 |

原始完整输入/输出、validator 结果、精确错误及零写检查位于 `probe-behavior.json`；同生产源最终复跑 `final-behavior.json` 逐字 SHA 相同。这里的“无部分成品”是纯域未返回任何可采用内容/CustomResume；未冒称本次执行了真实 IndexedDB 保存事务。

## 3. 独立守卫敏感性

仅 ignored `mutant-resume-assembly.ts` 副本将两个 `clause === 完整句` 换成 `clause.includes(完整句)`，另只为临时目录接同一真实 backup/match 调整相对 import；真实生产从未改动。`mutation-manifest.json` 列出准确替换及源/副本 SHA。

同一自编严重反控“对接企业客户需求。”→“沟通企业客户需求并负责签订销售合同。”，Schema 仍 valid，撤除完整子句守卫后真实 apply **接受新增签约职责**，真实 build **构造带该虚构事实的资产**，应有的 ResumeAssemblyError 缺失。`mutation-behavior.json` 保存两份实际返回实体；真实 assertion 失败，**1 failed / 25 通过 `-t` 显式未选，native 1**。25 个未选不计普通门禁 skip 或新案例，也不宣称它们在 mutant 上通过。证明与同严重事实直接相关的探针敏感。

第一轮 `-t "new sales responsibility"` 被 Windows shell runner 拆参，Vitest 报 No test files，native 1 / **0 tests**；`mutation-first-apparatus.log/json` 原件保留，完全不算行为 red。只把固定名称过滤参数改为无空格正则 `new.sales.responsibility`，测试断言、反控和生产源未变，随后才执行上述真实 red。pnpm 在非零 Vitest 后附带的“Command vitest not found”不能替代前面的实际 assertion/测试统计判断。最终原生产源独立 26/26、native 0，SHA 未变。

## 4. 实跑命令与 native 结果

全部在本报告唯一树根执行；`run.mjs` 只调用固定命令表，子进程清六 proxy，`CI=1`、loopback NO_PROXY，无用户全局环境修改。每项 `.log/.json` 保存实际受测 HEAD、native exit、命令、时间和 log SHA。

| 命令 | 实际 native / 结果 | 独立原件 |
| --- | --- | --- |
| `pnpm install --offline --frozen-lockfile` | 0，462 reused / 0 downloaded，lock 未变 | install.log/json |
| `pnpm --filter @jdlens/domain run lint` | 0，7.475s | lint.log/json |
| `pnpm --filter @jdlens/domain run typecheck` | 0，4.974s | typecheck.log/json |
| `pnpm --filter @jdlens/domain run test` | 0，12.344s；16 files / 295 tests（276 旧项 + 作者 19），无 skip | test.log/json |
| `pnpm --filter @jdlens/domain run build` | 0，4.356s | build.log/json |
| `pnpm --filter @jdlens/domain exec vitest run --config <本树绝对路径>/temp/ccr13-expression-compat-review/vitest.config.mjs --root <本树绝对路径> --reporter=verbose` | probe 0 / 26 passed；final 0 / 相同 26 passed | probe.log/json、final.log/json |
| 同命令加 `-t new.sales.responsibility`，子进程 `EC_REVIEW_MUTANT=1` | 1，实际同严重反控失败 | mutation.log/json |
| `node temp/ccr13-expression-compat-review/identity.mjs before` / `after`、`git diff --check` | 0，身份及 whitespace 无差异 | identity-before/after.json |

domain 无独立 `test:contract` script；本次独立 request/result/source/asset 及 295 项中的原组装/作者新测试确实调用正式当前 validator。四道门禁是审查者实跑，和作者自报结果分开。

## 5. 身份与原件

`identity-before.json` / `identity-after.json` 对起点全部 apps/packages 与根级 tracked 文件（仅排除获准两 domain 文件）进行 Git blob / checkout hash 及前后实际 SHA 比较：**1325 保护文件，0 mismatch**，含 503 contracts 与 15 旧 domain 测试文件。contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。Git `core.autocrlf=true`，filtered Git blob 身份与 checkout SHA 单列。对作者 7fa4204 的 apps/packages/lock/root manifest/config **零 source diff**。

作者 `evidence-manifest.json` 的 **33 原件 SHA 独立重算，0 mismatch**，保留在 `author-manifest-input.json` 和 `final-receipt.json`；其最初 missing-vitest/import/config 路径装置失败均 0 tests，仅作历史输入，未当行为 red，也未用作者结论代替本次运行。

全部本次原件在 ignored `C:/Users/KAIR/.codex/worktrees/ccr13-expression-compat-review/JDLENS-V2/temp/ccr13-expression-compat-review/`。关键 SHA-256：

| 原件 | SHA-256 |
| --- | --- |
| 生产 resume-assembly.ts | `47f020d743fc61f1af99a3ae49dd17605a1f1cc4cf70c7b4b8d46738c5c624a0` |
| 作者新测试 | `a8e73072cc372373c7e3d206af1f3d636a6dbc9a8e4516fab77ef93a36a0a789` |
| independent.test.ts | `e09dd02270ba9e9ec6fdb3711abee13069b34c2189fcc0fabb84fffd76431464` |
| probe/final-behavior.json | `a9de05b239c516e57ac49eb7c3c282a3c816cfd8bc113b44f6b4bacda012aced` |
| mutation-behavior.json | `f57a1a6db245c7cc85874ae3ca83af07ee5d0cd4882a8abbaf89ca5884ab7aa3` |
| evidence-manifest.json | `723274daf9896feae49813f14b4b66d8a9d7797715ecac02b7d60cb703ac4cf0` |
| final-receipt.json | `63c769d4da581391f7e2bdc70ea415309833ef1938addb1924341055add4e3da` |

## 6. NOT RUN 与交接

本次 NOT RUN：根 `pnpm run check`、contracts 全生成/check、API13 真实 HTTP/Provider/API 作者组合、浏览器/UI/IndexedDB 自动保存、真实 Key/付费 Provider、Docker/Linux、main 验收、merge/push。正式域 Schema/apply/build 实证不能冒充这些层面的结果。

只以 Conventional report-only 提交本文，提交后 exact HEAD/clean/diff receipt 另存 ignored `post-commit-receipt.json` 并回 root。完成后 clean STOP。root 后续核完整原件、有限阴性、全仓与真正 main 门禁并决定是否接受/合并，再由 API 作者组合验证；审查者不自行关闭登记项，不修生产，不启动 Task8。
