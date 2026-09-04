# JDLens V2.0 M2 前端交付报告

- 结论：**候选（待集成负责人独立复审）**
- 日期：2026-09-03（R1 返修同日）
- contractVersion：`2.0.0`
- 分支：`codex/frontend-m2`
- 起始提交：`7d181fb8ae58f301a303872ce0ed1b14f7dc61ff`（R1 返修起点 `802765c`）
- 阶段范围：Frontend M2（F03 文件导入校对、F06 六类模板完成、F07 JD 获取/解析/管理、F12 AI 设置与运行诊断），保持 Frontend M1 全部能力无回归；含 R1 返修（M2-FE-A01～A04 关闭证据见第 10 节）

> 本报告为功能交付候选，不构成 PASS 结论；最终裁决归项目主持人/集成负责人。

## 1. 最终结论

**交付候选就绪。** Frontend M2 的四个功能（F03/F06/F07/F12）全部实现并有先失败后通过的测试证据；M1 全部能力无回归（m1-flow 与 visual-a11y 全绿）。门禁全绿：contracts check（12 APIs、107 schemas、118 fixtures、breaking PASS）、六个包 lint/typecheck/test 全过（单测合计 692）、Playwright 58/58、`TURBO_FORCE=true pnpm run check` 7/7（0 cached）、web production build 通过、`git diff --check` 干净。`packages/contracts/**` 与 `apps/api/**` 相对起点 `7d181fb` 零 diff（0 行）。工作区除本报告外干净。真实 PDF 人工冒烟与屏幕阅读器人工走查按 M1 惯例列为 M5 人工证据项，未伪造。

## 2. 提交信息

- 分支：`codex/frontend-m2`（全程未切换、未新建 worktree、未触碰 main、未 merge/push）
- 起始提交：`7d181fb`（开发前已核对 branch/HEAD/status 三项）
- 最终 HEAD：本报告提交；报告提交前 HEAD 为 `b097b49`

### 原子提交清单（`7d181fb..HEAD`）

1. `cfc4421` feat(local-data,web): request-time AI key channel and active provider selection (F12 foundation)
2. `332b716` feat(domain): add JD url normalization, similarity and analysis diff rules (F07)
3. `949877e` feat(domain): add resume import review model, fragment decisions and evidence resolution (F03)
4. `6f0ab23` feat(local-data,web): F12 AI provider settings, connection diagnostics and key-safe management
5. `bd28d35` feat(local-data): populate jds sourceUrlHash index for duplicate detection (F07)
6. `b62a64d` feat(web): complete six resume template scenarios with quality matrix (F06)
7. `06211ab` feat(web): F03 PDF/DOCX resume import with review, fragments and cancellable task
8. `51a1b9f` feat(web): F07 JD library with paste/url/manual capture, analysis review and dedup
9. `acfab74` test(web): retire M1 placeholder assertions now that M2 pages are real
10. `1400ff8` fix(web,ui): uncontrolled key input, live AI status badge, warning contrast and label semantics
11. `f141806` test(web): align m2 settings and templates specs with real UI semantics
12. `9362b4e` test(web): align m2 import and jd specs with real UI semantics and fix lint
13. `f5d3999` test(web): M2 visual/a11y evidence for import, jds, settings across three viewports
14. `b097b49` test(web): scope jd deletion assertions to list link role
15. 本报告提交（docs: M2 frontend delivery report）

### E2E 修复中发现的实现级问题（E2E 驱动修复，均有先失败后通过证据）

- **F12 Key 泄漏（真实 bug）**：React 19 受控 input 的 value 会反射进 HTML，Key 输入框改为非受控（E2E Key 零泄漏断言先失败后通过）。
- **F12 侧栏 AI 徽标不刷新**：runtime 增加配置变更事件，AiStatusBadge 订阅并回退「生效配置」。
- **F06 a11y 对比度（真实 bug）**：`--warning` #a96f1b 对比度 4.22 < 4.5，tokens.css 改 #96620f（5.18，axe serious 违例先失败后通过）。
- **F06 纸张禁用态语义**：EditorClient 模板 label 包裹 select 导致角色断言错位，label 改 span。

## 3. 实际完成范围

### F03 PDF/DOCX 简历导入（`/app/resumes/import`）

- 选择/拖入、客户端扩展名/MIME/10MB 预检（File.size 在任何读取前）、隐私提示、可取消任务状态机：ImportTask 九阶段（selected/uploading/extracting/structuring/reviewing/committing/completed/failed/cancelled）持久化于 taskStates（kind `importTask`），CAS 写入，刷新按 `importTaskId + stage` 恢复；File 引用不可持久化，刷新发生在解析前则如实回到 selected 要求重选。
- API-03 经生成的 contract client（multipart）接入；API-04 经 SSE 适配器接入（progress stage map/evidence/validate；partial 仅入任务草稿；completed 校验后才入审核），不手写重复类型。
- 校对界面展示文本块、页码、解析警告、字段 EvidenceRef（quote 逐字命中 / unicode code point range 切片定位，不可解析引用如实标记原因）与未归类片段；全部映射字段可编辑；片段支持 pending/included/excluded/mapped，finalize 时 pending 自动归入 customSections「导入附加信息」，零静默丢失。
- AI-04 失败保留 API-03 原文与人工归类/复制到向导路径；无 AI 配置时直接进人工归类。取消：abort + stage=cancelled + File 引用释放 + 零实体。
- 提交：validateWizardContent 同级校验 → committing 冻结写入口 → `createEntityAndCommitTask` 单事务只创建一份 master Resume。
- 错误分类（契约一致、互不相同、可恢复）：PARSE_FILE_UNSUPPORTED/ENCRYPTED/CORRUPT/NO_TEXT、SECURITY_FILE_SIGNATURE_MISMATCH/SECURITY_MALICIOUS_DOCUMENT、VALIDATION_PAYLOAD_TOO_LARGE/UNSUPPORTED_MEDIA_TYPE、TIMEOUT、PARSE_AI_OUTPUT_INVALID、PROVIDER_* 与 client 本地码。

### F06 六类模板完成

- M1 两个模板保留不动；新增 ConsultingTemplate（商务咨询）、CampusAcademicTemplate（校招/学术）、CreativeProductTemplate（产品创意，atsRisk=medium 如实提示）、InternationalBilingualTemplate（国际双语，仅 Letter）。
- 注册表 `TEMPLATES` 六条目与冻结 fixtures（`packages/contracts/fixtures/v2/common/template-*.json`）逐字段一致（单测自动断言 11 字段）；TemplateDescriptor 完整携带 scenarios/supportedLanguages/columns/density/atsRisk/supportedPaper/rendererVersion/designRationale。
- 模板只读 RenderModel（buildRenderModel），切换经命令模型可预览可撤销、正文不变；不支持的纸张在选择器禁用并说明；未知 templateId 回退 template-ats 并告警。
- 质量矩阵自动化 43 用例：中文单页/多页、英文、混合、超长字段、空字段 × 四新模板，含 DOM 语义阅读顺序（atsRisk=low 强制）、空字段不产空标题、长文本不截断、A4/Letter 分页元数据。灰度真实视觉与真实 PDF 文本提取无法自动证明，标注为人工证据（见第 8 节）。

### F07 JD 获取、解析与管理（`/app/jds`、`/app/jds/new`、`/app/jds/[id]`）

- 三种输入：粘贴（不依赖 AI 直接保存，parseStatus=raw）、URL（API-05）、手工表单；浏览器扩展仅诚实说明（F08/M5）。
- URL 流程：客户端先校验 http/https；API-05 成功进确认页（titleCandidates/finalUrl/redirectCount/正文预览/warnings）用户确认才创建；失败按冻结码分类（PARSE_URL_FETCH_FAILED 可重试、SECURITY_PRIVATE_ADDRESS_BLOCKED、SECURITY_REDIRECT_BLOCKED、VALIDATION_PAYLOAD_TOO_LARGE、TIMEOUT 等），常驻「改为粘贴正文」兜底。
- 查重：domain normalizeJdUrl（小写 scheme/host、去尾斜杠、去追踪参数）+ FNV-1a 写入 jds 行顶层 `sourceUrlHash`（冻结 Dexie v1 索引已存在，未改索引、未升版本；实体读回时剥离该键，契约形状不变）；正文 Dice 相似度 ≥0.85 触发提示。三选：合并（保留已有、丢弃草稿并跳转）/ 另存为副本 / 取消。
- API-06 分析：AiTaskState 持久化（复用 assist.ts 范式，partial 仅草稿、completed 校验后入审核、LOCAL_PERSIST 错误边界）；分析结果不直接写实体，进入逐字段差异审核：source=user 字段默认「保留我的修改」且永不被覆盖（applyJdAnalysis 内二次硬保护）；采纳后 CAS 更新 JD（evidence 换为最新 JdFieldEvidence、parseStatus→analyzed/partial）。confirmedFields 随请求携带用户已确认字段。
- 详情页原文/画像/关联三 tab 可经 URL 恢复；画像字段展示 source 徽标（非颜色唯一）、confidence、evidenceText/evidenceRange 原文定位（`<mark>` 码点切片）。
- 删除前经依赖图列出关联投递/定向简历/面试记录等，提供取消/解除关联/一并删除；会话内可撤销。

### F12 AI 设置与运行诊断（`/app/settings`）

- 五类 Provider（kimi/deepseek/qwen/glm/custom）配置的保存、测试、切换、删除与默认管理；预设仅为可更新元数据（默认 baseUrl、官方取 Key 入口、推荐模型提示），模型 ID 可手输；custom 必填 displayName+baseUrl，baseUrl 客户端仅允许 https（本地开发放行 127.0.0.1/localhost/[::1]）。
- Key 边界：secrets gateway 新增唯一请求时通道 `getApiKey(id)`（仅此通道可出 raw key； masked 视图不变）；`getAuthToken` 每次请求从 secrets 库解析 active/默认配置 Key，注入 `Authorization`，Key 不进入 URL、日志、错误详情、备份、剪贴板或 UI 状态快照。保存后只显示掩码与更新时间；编辑留空保留原 Key（`updateProviderConfig`）。
- 诊断静态文案映射（不回显服务端原始 message，防恶意上游借错误信息带 Key 入 DOM）：AI_KEY_MISSING/INVALID/PERMISSION_DENIED、PROVIDER_MODEL_NOT_FOUND/BALANCE_INSUFFICIENT/CONTENT_POLICY/RESPONSE_INVALID/UNAVAILABLE、RATE_LIMITED、TIMEOUT、SECURITY_ENDPOINT_BLOCKED 及 client 本地码，各有不同文案/下一步/retryable。
- API-01 连接测试为契约保证的最小合成请求（probe requireJson+requireStreaming），不发送任何用户正文；成功后写回 capabilities/lastTestedAt。
- isDefault 全局唯一（put/update 设默认时全局降级，PRD「一个默认配置」）；删除默认配置强制选择替代或明确进入未配置状态。
- `/app` 侧栏底部 AI 状态指示；未配置 AI 时全部非 AI 功能不受影响；向导 AI 辅助在发起前 setActiveAiConfigId 激活所选配置。

### M1 占位断言退役

- smoke/resumes-library 测试中「jds/settings 为 EmptyState 占位」「导入按钮禁用标注 M2」的 M1 断言更新为断言 M2 真实实现（真实链接与真实页面）；EmptyState 默认阶段标注改为「后续里程碑交付」（其余占位页为 M3+ 范围）。

## 4. 验收矩阵（PRD AC 追溯）

| 验收项 | 结果 | 证据 |
|---|---|---|
| F03-AC01 合法 PDF/DOCX 导入校对建档 | 通过 | domain import-review 23 例、web import 16 例、E2E m2-import |
| F03-AC02 服务端无残留/日志无正文 | 通过 | 架构约束：文件仅内存引用，不入 taskStates/备份；前端无日志 |
| F03-AC03 映射字段可编辑+证据 | 通过 | 组件测试 + E2E |
| F03-AC04 未归类可见可移动可删除 | 通过 | domain 决策模型 + 组件测试 |
| F03-AC05 取消零实体零残留 | 通过 | 组件测试 + E2E |
| F03-AC06 错误分类互不相同 | 通过 | import-errors 映射 + E2E |
| F06-AC01 六场景合格模板 | 通过 | templates 43 例 + 视觉证据 |
| F06-AC02 切换可预览可撤销正文不变 | 通过 | E2E m2-templates |
| F06-AC03 选择器说明场景/语言/密度 | 通过 | meta 行 + ATS 提示 |
| F06-AC04 夹具覆盖语料矩阵 | 通过 | templates.test.tsx |
| F06-AC05 设计理由与走查记录 | 通过 | 本报告第 3/8 节 |
| F07-AC01 粘贴不依赖 AI 可保存 | 通过 | jd-create 测试 + E2E |
| F07-AC02 字段可回看原文/标记推断 | 通过 | jd-detail 测试 |
| F07-AC03 重复提示合并/另存/取消 | 通过 | dedup 测试 + E2E |
| F07-AC04 URL 失败分类+粘贴兜底 | 通过 | errors 映射 + E2E |
| F07-AC05 编辑后重新分析不覆盖 user 字段 | 通过 | diffJdAnalysis/applyJdAnalysis 测试 + E2E |
| F07-AC06 删除前列出关联 | 通过 | jd-delete 测试 + E2E |
| F12-AC01 五类配置保存/测试/切换/删除 | 通过 | settings 20 例 + E2E |
| F12-AC02 测试不发送用户正文 | 通过 | 契约形状保证（ConnectionTestRequest 无正文字段）+ 组件测试 |
| F12-AC03 Key 不入 URL/日志/备份 | 通过 | settings 测试 + E2E 零泄漏断言 |
| F12-AC04 错误分类诊断 | 通过 | connection-diagnostics + E2E |
| F12-AC05 删除默认需替代或未配置确认 | 通过 | settings 测试 + E2E |
| F12-AC06 未配置 AI 非 AI 功能正常 | 通过 | M1 E2E 无 AI 流程 + 空态 |

## 5. 数据 / Key / AI 候选边界

- AI 候选（API-04 结构化草稿、API-06 分析候选）在用户采纳前不写入事实实体：F03 的 reviewDraft 只在 ImportTask 任务行内，F07 的分析候选只在差异审核确认后经 CAS 写入 JD；API-04 partial 仅任务草稿。
- Key 边界：secrets 库 + 请求时 getAuthToken；诊断文案静态映射不回显服务端 message；masked 视图不携带完整 Key；备份排除 secrets（M1 已验证，M2 未改动备份排除）。
- 本地写入全部走 gateway CAS/事务；F03 提交走 createEntityAndCommitTask 单事务；F07 更新走 CAS update。

## 6. 测试数字

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/contracts run check` | 通过（12 APIs、107 schemas、118 fixtures；breaking-change check 对 2.0.0 baseline PASS） |
| `pnpm --filter @jdlens/contract-client run lint / typecheck / test` | 通过 / 通过 / 25 通过（包未修改，复跑确认无回归） |
| `pnpm --filter @jdlens/domain run lint / typecheck / test` | 通过 / 通过 / 120 通过（含 jd 23、import-review 23 新用例） |
| `pnpm --filter @jdlens/local-data run lint / typecheck / test` | 通过 / 通过 / 122 通过（含 secrets 13、jd-source-url-hash 5 新用例） |
| `pnpm --filter @jdlens/ui run lint / typecheck / test` | 通过 / 通过 / 43 通过（tokens.css 对比度修复后复跑） |
| `pnpm --filter @jdlens/mock-server run test` | 54 通过（包未修改，复跑确认无回归） |
| `pnpm --filter @jdlens/web run lint / typecheck / test` | 通过 / 通过 / 228 通过（17 文件） |
| `pnpm --filter @jdlens/web run test:e2e` | **58/58 通过**（M1 回归 31 + M2 新增 27；含三视口、axe、键盘、Dialog 焦点、JS 禁用冒烟） |
| `pnpm --filter @jdlens/web run build` | 通过（Next.js 16 production build） |
| `TURBO_FORCE=true pnpm run check` | 通过，7/7 tasks、0 cached |
| `git diff --check` | 无输出（干净） |
| `git diff 7d181fb -- packages/contracts apps/api` | 无输出（零 diff，0 行） |

单测合计 692 通过（web 228 + domain 120 + local-data 122 + ui 43 + contract-client 25 + mock-server 54 + 契约链校验）。E2E 环境：`@playwright/test` 复用本机 chromium；mock-server 以 webServer 方式于 :4010 启动；本机系统代理会干扰 Playwright 端口就绪检查，E2E 均以去除代理环境变量运行（仅测试运行环境说明，非代码改动）。

## 7. 浏览器 / 视觉 / PDF / a11y 证据

- E2E 真实浏览器（Playwright chromium，本机 chromium-1217）：M1 回归 31 例（m1-flow + visual-a11y）+ M2 新增 27 例（m2-import 6、m2-jd 6、m2-settings 5、m2-templates 5、m2-visual 5）。
- 视觉证据（真实浏览器截图，显式 `RECORD_EVIDENCE=1 pnpm exec playwright test e2e/m2-visual.spec.ts e2e/m2-templates.spec.ts` 录制）：`docs/prd-v2/evidence/m2-frontend/` 共 39 张——导入页 / JD 列表 / JD 新建 / JD 详情 / 设置 × 390x844/1280x800/1440x900（15 张）+ 六模板 × 三视口与打印媒体仿真（24 张）。普通测试运行只写 git-ignored 的 `apps/web/test-results/visual/`，不触碰已跟踪证据（M1 Q-01 机制沿用）。
- 三视口零页面级横向溢出（E2E 断言）；axe 自动扫描 M2 页面零 critical/serious 违例（含 F06 修复的对比度违例）；Dialog 焦点进入/归还与键盘可达主操作有 E2E 断言（m2-visual 用例 4/5）。
- **人工证据/未验证项（不虚报）**：
  - 真实 PDF 的复制/搜索/灰度阅读顺序与 NVDA/JAWS 屏幕阅读器走查为人工项，M2 未执行（沿用 M1 结论，列 M5 发布加固）。
  - 模板灰度打印层级以打印媒体仿真截图（`m2-template-*-print.png`）供人工复核；DOM 语义阅读顺序已自动化断言，真实 PDF 提取顺序未自动证明。
  - 屏幕/打印/PDF 一致性为浏览器打印路径（M1 架构），程序化 PDF 生成不在 M2 范围。

## 9. 零改动证明与边界复核

- `git diff 7d181fb -- packages/contracts apps/api`：无输出（零 diff）。冻结契约、fixtures、baseline、contract version 均未触碰。
- 共享 DTO/错误码/SSE 类型全部来自 `@jdlens/contract-client/generated` 与生成 client，未手写语义重复；contract-client 包本阶段零修改。
- `packages/local-data` Dexie 索引表（v1 冻结）未修改、未升版本；`sourceUrlHash` 复用既有冻结索引，仅新增行级写入/剥离逻辑。
- mock-server 零修改（API-01/03/04/05/06 所需场景与 SSE 重放已满足）；`package.json`/`pnpm-lock.yaml` 零修改（无新依赖）。
- 未修改 Next.js 路由配置、handler 或构建行为；新增页面（import/jds/settings）沿用 M1 既有 App Router 约定（server 壳 + client 组件），故未触发「修改路由/配置前先读 node_modules/next/dist/docs」条款。
- 最终门禁后 `git status --short`：除本报告文件外无输出。
- 扩展（F08）、匹配（F09）、投递（F10）、面试（F11）、M3+ 占位页保持 EmptyState，未提前实现。

## 8. 已知风险与 Decision Request

| 项 | 性质 | 说明 |
|---|---|---|
| JdAnalysisResult 不含 location/employmentType/seniority/department/salaryRange | **DR 候选** | 冻结契约下 API-06 不产出这五字段，画像中只能手工维护；若 PRD 预期 AI 覆盖需 CCR 扩 schema |
| M1 两模板条目的 name/density 与 fixture 存在既有差异 | 非阻塞遗留 | M1 交付即有（"克制单栏/研发双栏" vs fixture 合成名、engineering density high vs medium）；M2 未触碰，集成负责人决策是否走 CCR |
| F03 failed 终态「重新选择文件」无二次确认 | 设计简化 | failed 已是终态、无数据可丢 |
| F03 committing 中断恢复 | 设计说明 | 依赖 envelope 中 resumeId 提示用户去母版列表确认，不自动重放（防重复创建） |
| F03 日期编辑用 YYYY-MM 文本输入 | 设计说明 | 校对场景从解析回填，文本输入更直接 |
| F12 对话框内「连接测试」先保存后测试 | 设计说明 | Key 只能从密钥库经请求时通道取出，测试前必须先落库 |
| F07 删除的「保留历史快照」选项未实现 | 范围说明 | 快照语义归 F10；当前 取消/解除关联/一并删除 已满足 AC06 |
| 真实 PDF 与屏幕阅读器人工验证 | 人工证据待排 | 见第 7 节，未伪造 |

## 10. R1 返修：M2-FE-A01～A04 关闭证据

依据 `M2-Frontend-Rework-Prompt-R1.md` 对首审四项裁定做一次性定向返修，起点 `802765c`。四项均先抓修复前反例、再做最小修复、再以同链路测试证明关闭。

### M2-FE-A01 导入片段归并单一权威点

- **修复前反例**（tsx scratch 复现旧组合链，与复审一致）：单片段包含后 commit 重复归并 `{"afterClick":["唯一片段"],"afterCommit":["唯一片段","唯一片段"]}`；包含后排除仍有残留 `{"includeThenExclude":["唯一片段"]}`。
- **修复**：decision 改为纯意图——`recordFragmentDecision()` 只做 upsert，`finalizeImportReview()` 是唯一归并点（commit 时一次性应用）；UI `onDecide` 不再改写 reviewDraft（删除 `applyFragmentDecision`/`decisionForFragment` 导入）。无可变基线叠加式重放。
- **关闭测试**：domain `import-review.test.ts` 新增组合链 describe（单次包含不重复 / 包含后排除无残留 / 改映射 A→B 无残留 / 多片段顺序稳定 / JSON 往返恢复一致 / 原位替换，6 例）；web `import.test.tsx` 两例重写为意图模型并断言 commit 后恰好归并一次。domain 29/29、web 16/16（该文件）。

### M2-FE-A02 BYO Key 按路由最小披露

- **修复前反例**：header 矩阵测试在旧代码上失败——API-03 文件解析请求携带了 `Authorization: Bearer`。
- **修复**：`buildHeaders(auth: boolean, extra?)` 按路由声明——仅 `auth=true` 才解析 `getAuthToken`；`streamRequest`（全部 AI 路由）与 `testConnection` 为 true，`parseResumeFile`/`fetchJd`/`healthLive`/`healthReady` 恒 false。Key 本地加密存储、请求时解密、不入 URL/日志/错误的既有边界不变。
- **关闭测试**：client.test.ts 捕获真实 fetch headers 的矩阵用例——10 个 AI 路由带 Bearer；API-03/API-05/health×2 无 Authorization；无 Key 时继续 fail closed。contract-client 28/28。

### M2-FE-A03 API-06 confirmedFields 数组/对象修复

- **修复前反例**（真实 API-06 路由经 mock-server 事实校验）：`{"status":502,"code":"PARSE_AI_OUTPUT_INVALID","confirmed":"[\"TypeScript\"]","candidate":["TypeScript"]}`——JSON-stringify 的数组与真实数组比较触发后端 502。
- **修复**：domain `buildConfirmedFields()` 只发标量（删除 JSON.stringify 分支）；数组/对象字段继续由 source=`user` 证据 + 差异审核 + CAS 落盘守卫保护。mock-server 新增 `prepareApi06ConfirmedFields()`：镜像后端 `validateJdResult` 的 confirmedFields 等值比较（`apps/api/src/ai-m2.ts:180-193`），对标量确认值模拟守规矩 provider 代回，形状不匹配返回 502 PARSE_AI_OUTPUT_INVALID。契约、后端零修改。
- **关闭测试**：domain jd.test.ts 该 describe 重写（标量发送 / 数组对象省略 / 混合编辑 + isUserEditedField 兜底）24/24；mock-server 事实校验 4 例（58/58）；E2E m2-jd 测试 7 真实路由捕获 analyze 请求体断言 confirmedFields 仅 company+title 两标量、重分析进差异审核而非 502、候选不静默覆盖用户数组编辑。既有测试 5 同步对齐代回语义（全部采纳后 source=user 标题仍不被覆盖）。

### M2-FE-A04 JD 图级原子 detach/delete

- **修复前反例**（tsx scratch + 真实 BusinessGateway 复现旧 UI 逐个解绑循环）：第二个 dependent revision 冲突时旧代码静默 return——`{"silentReturned":true,"app1JdId":null,"app2JdId":"<jdId>","jdStillExists":true,"undoAvailable":false}`，即 app1 已解绑、app2 仍挂着、JD 未删、无 undo 入口的部分变更。
- **修复**：local-data 新增 `deleteEntityGraph()`——一个 Dexie 事务内先验证目标与全部 dependent 的存在性/revision/FK 关系，再做全部实体与 search document 写入；任一检查失败或中途抛错整体回滚（`{status:"conflict"}` 如实返回）；undo payload 覆盖完整图（全部 dependent 前置快照 + 目标）。JdsClient `confirmDelete` 改为单次图级调用，冲突时 danger toast 如实告知「所有数据保持不变」并 reload，异常如实报错（无静默 return）。
- **关闭测试**：local-data `graph-delete.test.ts` 5/5——detach 两个以上 dependent、第二个 revision 冲突整体回滚（实体+搜索索引快照逐项对比）、beforeCommit 中途抛错回滚、JD 自身冲突、级联删除+undo 重建完整图。web `jd-delete.test.tsx` 3/3——图级调用断言、无关联删除+撤销、**冲突时不删任何东西且无撤销入口**。

### R1 门禁

- 包级：domain 127、contract-client 28、local-data 127、mock-server 58、web 229（17 文件）lint/typecheck/test 全过；web production build 通过。
- Playwright **59/59** 通过（58 项回归 + m2-jd 新增测试 7；去代理环境运行）。
- `TURBO_FORCE=true pnpm run check`：7/7 tasks、0 cached。
- `git diff --check` 干净；`git diff 802765c -- packages/contracts apps/api package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json eslint.config.mjs` 无输出（禁区零 diff，无新依赖）。
- mock-server 本轮获准修改仅用于事实校验模拟（prepareApi06ConfirmedFields），不改冻结契约与 fixture 语义。
