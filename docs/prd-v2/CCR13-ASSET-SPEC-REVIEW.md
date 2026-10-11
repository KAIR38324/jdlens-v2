# CCR-13 Task5 编辑与预览资产独立规格审查

日期：2026-10-11。fresh reviewer：`/root/ccr13_asset_spec_review`，独立于作者；集成负责人仍为 `/root`。

结论：一次有限规格源审及六个独立执行主题符合本任务要求；未发现须返修的 A 或新增 B。此为独立审查意见，不作集成 PASS / REVIEWED、合并或完整 AS 验收裁决。报告提交后 clean STOP，交 root 接续 fresh 质量与实际浏览器/PDF验收。

## 精确身份、依据与边界

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-asset-spec/JDLENS-V2`，独占分支 `codex/review-ccr13-asset-spec`。
- 审查基线：`e47fcb7b34fd4f0c60080e296edbfe346c37702f`。
- 作者最终候选：`e975a2cc8c6994b42433540ce6aac628ab7b2b43`；作者生产/自有测试最终提交 `f41661729fda0d927200dd8b34c79707b088a355`。
- 本树审查、独立探针及八项门禁实际受测 HEAD：`6e876fb6fb6cacb23e3b9eea0de9e7903e09f382`。前后 HEAD 相等；apps/packages/scripts/锁及根配置对作者最终候选零 diff。报告随后另提交，不把报告提交 HEAD 写成此前受测 HEAD。
- 已全文读取 AGENTS、handbook、INTEGRATION-STATE、原 PRD/Frontend TRD/M0冻结报告、批准 RESUME-ASSEMBLY-PRD/CCR13、完整 Task5 实施及 SPEC 提示词、Task1–4最终交付与各集成独立结论、Task5交付。主仓当前 state 只读且与本树 state SHA 相同；本次明确派工覆盖提示词 PREPARED 和运营快照中的候选前描述，没有自行同步 merge 或修改运营记录。Tasks1–4保持关闭。
- 已读 installed Next 16.3.8 的 page、layouts-and-pages、server-and-client-components 指南，输出截断段另行补读。路由 page 本身不变，local DB 仍从 client/gateway 使用。
- 写入仅本报告与 ignored `temp/ccr13-asset-spec/`。没有改生产、原断言、契约、锁、main、其他树，没有服务/browser、merge/push/Task6。

## 完整有限源审

全部18个生产/自有测试路径已读取完整差异；新增 asset 模块、commands/commands-ext/paths 及必要调用边界已读取，证据 `reviewed-source.diff`。源审确认：

1. `resumes/_lib/resume-asset.ts:7/26` 的联合标签来自实际 `resumes`、`resumeVariants`、`customResumes` 集合命中；两个派生类共有的 parentResumeId 不参与判型。当前生成 Resume/Variant/Custom 类型与生成 Pick 是共享内容表面；对应版本严格 schema 检查后才窄化，未把派生类 cast 成母版。领域默认 legacy Resume 的 Pick 与 current 内容/排版形状兼容，泛型携带完整 T，而非手写业务 DTO。
2. `resume-asset.ts:36` 按真实集合及草稿 revision CAS 更新。母版独有 completeness 在 master 分支计算；Custom/Variant不新增该字段。正常后续人工组织/简介编辑可保存，creation snapshot、selection、direction、provenance、task/result 身份和旧 Variant generation/审核/标签/JD/export metadata 保留。
3. `packages/domain/src/commands.ts:13/46` 的泛型 field/reorder/template/paper/hidden 与栈的 clone 边界保留实际类型及额外字段；Web paths 值捕获也 clone。直接 template.apply 的既有正文引用语义保留，栈执行、undo/redo隔离。可编辑根、prototype及数组索引限制拒绝非法路径，缺省 optional 字段撤销时删除恢复。
4. `commands-ext.ts:33/54/68/93/118` 的获批兼容闭集按可见栏目索引重排，undo回原 basics/稀疏数组；条目/自定义小节撤销回实际原数组、缺省 optional、hidden/order，而非按新增 ID 猜原列表。OutlinePanel/SectionPanels/SectionPanelsRS2仅必要调用替换，renderer不动。
5. `EditorClient.tsx:133/145/154/176` 成功保存途中继续输入时，仅承接返回 revision/updatedAt；失败保持草稿，conflict显示保存失败并停止 debounce重复写。原 native beforeunload、链接离开确认、差异/重载/副本仍在；Custom副本写真实集合且 resultId随新 meta.id。此项源码审查与本树完整组件测试通过，不冒称独立真实浏览器多标签实证。
6. `PreviewClient.tsx:113/214/228/231` 从同一 asset 传当前 content/presentation给原 render/PDF链；真实Variant才查询真实JD。下载调用成功后单独记录正式派生 exportHistory；记录失败与 PDF失败分开。`resume-asset.ts:69` fresh读取真实集合后追加、限制100并CAS，预览旧正文不覆盖另一标签新正文。母版 schema无历史，不伪造字段。

## 六个独立执行主题

命令从本树根实际调用：`pnpm --filter @jdlens/api exec tsx ../../temp/ccr13-asset-spec/probes.mts`。api filter仅提供已安装 tsx运行时，没有测试API/启动服务/调用网络；脚本直接调用公开 asset、domain commands、Web命令和 BusinessGateway。使用真实 Dexie + fake-indexeddb，独立合成母版、真实旧2.0 JD/Variant，两个 Custom 通过公开 Task4 draft/configure/validate/commit创建；未导入或重跑作者新测试作为独立输入。主题记录在 `probes-final-results.json`。

| 主题 | 独立输入与实际结果 |
| --- | --- |
| S1 三集合、真实重开与隔离 | 同 parent 的旧 Variant/两 Custom仍识别正确集合。改Custom组织后母版/Variant/第二Custom逐实体零写；三类简介编辑CAS成功、revision递增，关闭gateway再同库重开相等。母版 completeness正确；两派生不含 completeness，历史字段与 source snapshot保持且实体严格版本校验合法。 |
| S2 泛型五命令族与路径 | 对三种实际完整实体执行字段数组、条目排序、模板、纸张、hidden的apply/undo/redo，历史metadata保持；调用者数组变更不污染命令值，optional location缺省精确恢复。六种有限非法meta/provenance/prototype/数组路径对三类均抛错且不入undo栈。 |
| S3 获批Web兼容闭集 | 添加同ID条目undo回原数组；删除时陈旧参数不覆盖当前实际正文；原 languages/customSections缺省恢复；小节删除undo回原hidden/order。原order=`[basics,skills]`，移动显示fallback projects到首位得到`[projects,skills,work]`，undo精确回原稀疏含basics数组，redo相等，正文/来源metadata保持。 |
| S4 陈旧CAS与缺失 | 三类各自赢者先保存后，陈旧保存均返回conflict，赢者正文逐实体不变；未知ID加载null，删除无依赖Custom后旧草稿保存not-found。 |
| S5 正式导出记录竞争 | Variant/Custom预览后另一写者改正文并放100条历史，fresh追加仍保留新正文、只留100条、删除最旧且追加正式pdf项。Custom在fresh-read与update之间注入真实另一CAS写入，记录返回conflict且赢者实体/历史全不被覆盖。母版返回null、不写历史。此为程序层记录证据，不是真下载。 |
| S6 显式Custom冲突副本 | 在customResumes创建副本、新resultId=新meta.id，保留用户冲突正文及全部来源/selection/direction/creation/task metadata；原Custom/母版/Variant逐实体零写。 |

首次命令实际 exit1，`probes-first.mts/.log/.exit`原件保留：pnpm filter exec使cwd为apps/api，相对JD fixture读取ENOENT，S1–S6尚未执行；尾部tsx not found是pnpm包装器提示，tsx已实际启动。仅增加import.meta.url定位并明确本树cwd、另设final输出名，原六主题补跑actual exit0；不报十二主题、不计生产失败、不改生产。所有结果在录入时clone，最终JSON SHA256为`c477cc9b8f20d76ae6e0ac49c6d5bbbeece16a583b6ac116eaca188c5b1191fd`。

## 本树八项原生门禁

`run-gates.ps1`从repository root串行调用pnpm.cmd，清E2E/Playwright变量、NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED、NEXT_PUBLIC_JDLENS_API_BASE与NODE_ENV覆盖。每项保存原始合并stdout/stderr、即时LASTEXITCODE、UTC起止/秒数/精确HEAD；没有依赖安装/升级、生成contracts、扩timeout或build:e2e。证据 `gates/<package>-<gate>.log/.exit` 与 `gates/results.json`。

| 实际命令 | exit | 实际结果/耗时 |
| --- | ---: | --- |
| `pnpm --filter @jdlens/domain run lint` | 0 | 15.751s |
| `pnpm --filter @jdlens/domain run typecheck` | 0 | 9.051s |
| `pnpm --filter @jdlens/domain run test` | 0 | 15 files/276 tests，26.347s |
| `pnpm --filter @jdlens/domain run build` | 0 | 6.906s |
| `pnpm --filter @jdlens/web run lint` | 0 | 7.533s |
| `pnpm --filter @jdlens/web run typecheck` | 0 | 17.435s |
| `pnpm --filter @jdlens/web run test` | 0 | 50 files/551 tests，37.465s |
| `pnpm --filter @jdlens/web run build` | 0 | 正常Next16.3.8 webpack build、19静态页面，88.503s |

原domain273与Web540继续执行，另有作者14新增；无fail/skip。Windows/Node localstorage路径、已有测试环境stderr警告按原日志保留，未误判为gate失败。domain/Web没有独立test:contract脚本，不虚报执行。root全仓/契约门禁在其树执行，本树没有重复。

门禁前后head文件均为上述6e876fb。初始工具实际git status空，最终identity/post-gates显式receipt也为空；PowerShell空status管道未创建尝试的before/after-status文件，读取时已如实发现并告知root，不能把不存在文件冒称收据。`post-gates-receipt.json`明确记录这一装置限制。该收据问题不改变八项即时原生exit或源码身份，不重跑已绿八项来增加案例数。

## 身份、分级与停止

`identity.mjs`实际exit0；首次有效自身Git核证为`identity.json`，增加root候选前独立oracle的本树SHA核证为`identity-final.json/.log/.exit`，原件不覆盖。最终核证：

- 18个源码/自有测试闭集，unexpected=0；禁区contracts/client/local-data/mock/UI/API/extension/锁/根及Next/package配置0diff，候选生产0diff。
- 自身Git基线173个旧test/support blob全部不变；再按root预先oracle在本树真实SHA核157旧test/support与27 renderer/PDF/template路径，different均0。纯分页、十五模板、PDF引擎与共享纸张原件保全，旧断言未改/删/skip。
- 冻结contracts tree仍`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，git diff --check为0，报告前本树status空。最终仅stage/commit本报告，提交后再次核clean并提供精确报告commit给root。

A登记：0。B登记：0。未发现覆盖/损坏、集合误归属、事实历史回写、核心路径或本树门禁失败的可执行证据；不扩大无限fuzz、词表或重启前置阶段。

NOT RUN：真实浏览器/原生跨标签IndexedDB、三视口/axe/键盘视觉、真实下载与多页PDF文字/分页/纸张/视觉、真实API13/Provider/Key、完整AS01–20、root全仓/契约以及main门禁。作者preview tests的PDF生成/下载是mock；本报告程序层记录实证亦不能替代真实PDF验收。未merge/push/部署/Release，未开始Task6。独立报告提交clean后STOP。
