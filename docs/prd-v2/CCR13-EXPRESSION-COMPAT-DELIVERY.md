# EC-A01 最小表达兼容候选交付

日期：2026-10-12。状态：**CANDIDATE / 作者自验证完成 / STOP，等待独立复审与 root 裁决**。本报告不宣告产品 PASS、EC-A01 关闭或 Task7 完成。

唯一作者 `/root/resume_expression_compat_author`；唯一工作树 `C:/Users/KAIR/.codex/worktrees/resume-expression-compat/JDLENS-V2`，分支 `codex/resume-expression-compat`，起点 `5c738767db96f16fd75c4dda4be5584f31085e63`。正式派工只读 main `13728f59916cfac29944cce49a24cff65967a63e` 的 `CCR13-EXPRESSION-COMPAT-REPAIR-PROMPT.md` 与最新状态。完整阅读 AGENTS、原 PRD、相关 Frontend TRD、M0 冻结报告、获批组装 PRD/CCR13、主持手册及最新状态；没有读取旧项目实现。

## 生产修复与范围

正式 2.1 请求/结果合法，而真实 `applyAssemblyRewrite` 对两项登记 E2 表达抛 `fact-change`。原表达安全函数只比较格式归一后的完整子句，并已有一个冻结 duration 表达例外；登记两句不在其有界语法内。

本次仅在 `assemblyExpressionSafety` 增加两项**完整子句相等匹配**：

| 原文 | 获准等义表达 | 固定关系 |
| --- | --- | --- |
| 对接企业客户需求。 | 沟通企业客户需求。 | 相同隐含简历主体、企业客户需求对象及沟通动作 |
| 使用 TypeScript 维护批处理。 | 用 TypeScript 进行批处理维护。 | 同一 TypeScript 技术、批处理对象及维护动作 |

两个完整形式映射到原子句后，仍由既有完整子句比较、数字校验、招聘保证拒绝和依赖顺序防线决定接受。没有逐词 synonym 替换、词袋、宽泛去词、模型判断或放开前缀/后缀；其他主体、技术、对象、动作或追加职责不能被映射。未知自然语言仍 fail closed。旧断言“对接客户需求。”→“沟通客户需求。”保持拒绝且未经修改。

唯一生产文件 `packages/domain/src/resume-assembly.ts`，diff 为 11 行增加、2 行删除。唯一自有测试 `packages/domain/src/__tests__/resume-assembly-expression-compat.test.ts`，100 行。报告是第三个交付文件。其他 domain、旧 tests、contracts/client/local-data/apps、锁文件、根配置及 main 主持记录零修改；未实施 API 接线或 Task8。

## 红绿与有限反控

全部证据位于本树 ignored `temp/ccr13-expression-compat/`。

- `author-red.log/json`：修复前真实执行 19 项，**两登记正控失败，17 项反控通过，native 1**。两正控先通过正式 `ResumeComposeRequest` / `ResumeComposeResult` 2.1 validator，再调用真实 `applyAssemblyRewrite`；错误明确为 `ResumeAssemblyError.code=fact-change`，不是缺依赖或 Schema 装置失败。
- `author-green.log/json`：同测试与同断言，修复后 **19/19、native 0**。`final-owned-test.log/json` 在 mutation 后再次用未改的真实生产源执行，仍 **19/19、native 0**。
- 两正控均将 source `/work/3/bullets/0` 映射为 snapshot/target `/work/0/bullets/0`，检验真实应用文本、完整卡片事实、原文快照、证据追溯、闭集 target 与母版/request/result 零改写。无 Provider mock 代替 apply。
- 13 项正式 Schema + 真实 apply 反控覆盖销售额、新职责、资质、招聘保证、主体、技术、对象、动作、数字、量纲、日期、机构及交换事实关系；均须因 `fact-change` 拒绝，而不是随便抛错。4 项直接表达反控保留问题、引号与两个依赖句顺序边界。

有限 mutation 只写临时副本，**真实生产源从未为 mutation 改动**。`prepare-mutation.mjs` 将新增两个 `clause === 完整句` 防线换成 `clause.includes(完整句)`；仅调整副本的相对 import，使其调用相同真实 backup/match/正式 validator。测试副本保持所有断言。`mutation-manifest.json` 保存两项准确替换与源 SHA。

最终命令使用本树实际 domain Vitest、绝对路径的 ignored `mutation-vitest.config.mjs` 和显式 root，config 只包含这一个自有测试副本：

```text
pnpm --filter @jdlens/domain exec vitest run --config C:/Users/KAIR/.codex/worktrees/resume-expression-compat/JDLENS-V2/temp/ccr13-expression-compat/mutation-vitest.config.mjs --root ../.. --reporter=verbose
```

`complete-clause-mutation-config-final.log/json`：**3 failed / 16 passed，native 1**。三个具体失败为新增职责、资质、主体变化：撤防线后真实 apply 接受了这些句子，测试因此找不到应有 `ResumeAssemblyError`。这是行为红灯，证明完整子句防线和反控敏感。

先前 `complete-clause-mutation.log/json`（root 未安装 vitest）、`complete-clause-mutation-actual.log/json`（副本所在目录找不到 workspace validator alias）、`complete-clause-mutation-config-native.log/json`（相对 config 路径随 root 解析错位）均保全，**未执行行为 / 0 tests，不算 mutation 红灯**。随后只修正装置路径/相同真实 validator 的 import，未改生产或断言；`complete-clause-mutation-native.log/json` 与最终显式 config 原件均执行同 19 项并出现上述三项实际失败。红灯保存 wrapper 曾被自动审批拒绝；普通只读测试命令成功执行后，采用参数白名单和进程级 env 的本地 runner 保存原件。runner 首次误拒 `--reporter=verbose` 的等号也属于未运行 Vitest 的装置错误，不算行为红灯。

## 完整 domain 门禁及身份

本树 `pnpm install --offline --frozen-lockfile` 实际 exit 0；462 包全部复用、downloaded 0，冻结 lock 未变。门禁 runner 只在子进程清六 proxy、设 `CI=1` 和 loopback `NO_PROXY`，没有修改用户环境。

| 命令 | 实际结果 | 原件 |
| --- | --- | --- |
| pnpm --filter @jdlens/domain run lint | native 0；6.280s | domain-lint.log/json |
| pnpm --filter @jdlens/domain run typecheck | native 0；2.241s | domain-typecheck.log/json |
| pnpm --filter @jdlens/domain run test | native 0；16 files / 295 tests，含全部 276 旧项；11.672s（Vitest 9.71s） | domain-test.log/json |
| pnpm --filter @jdlens/domain run build | native 0；2.616s | domain-build.log/json |

domain 没有独立 `test:contract` script；新增及原 65 项组装测试实际调用正式 Schema/真实 apply。旧格式、独立子句重排、冻结 duration E2 正控和全部原断言通过。没有 skip、弱化旧测试或修改超时预算。

`identity.json` 对起点全部 1844 个保护文件逐个比较 Git blob 身份，并记录各自 checkout SHA-256：**mismatch 0**。其中 contracts 503 件、旧 domain test 15 文件均保持；contracts tree 为 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。仓库 `core.autocrlf=true`，Git blob 比较使用仓库过滤规则，checkout SHA 单列，不把 CRLF/LF 与事实源漂移混淆。

受测生产 checkout SHA-256：`47f020d743fc61f1af99a3ae49dd17605a1f1cc4cf70c7b4b8d46738c5c624a0`；自有 test：`a8e73072cc372373c7e3d206af1f3d636a6dbc9a8e4516fab77ef93a36a0a789`。行为 red log：`24238149762b59d08bcff1a9ad5235a5734e15306ae07489f6604849a6d44130`；最终 mutation log：`2372804ad0fe6fae5aa7075667292f682928b67afe94740bc85b21a74444d111`。

## 提交与交接边界

生产独立提交 `f42ed7cd417f28558579437cbdd8e80642455161`：`fix(domain): allow registered complete assembly expressions`。自有测试独立提交 `950a548fc2ad352b62b3dfbef7976ef20fe7027b`：`test(domain): cover registered assembly expression safety`。本文另以 Conventional docs 提交；最终精确候选和 clean receipt 随交接返回 root。

作者仅交可审候选并停写。root 后续独立复审、有限实证、主线门禁及合并裁决后，再由 API 作者组合验证 API13→真实 apply 全链。作者没有执行根 `pnpm run check`、主线/API 组合或浏览器验收；没有真实 Key/付费 Provider、服务启动、merge、push 或 Task8 行为。不据本次有限句式测试宣告开放式自然语言事实验证。
