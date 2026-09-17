# RS1 纸张与排版底座交付报告

> 状态：**RS1 R1 CANDIDATE / WAITING FOR TARGETED REVIEW**（A01/A02 定向返修已交付，停在定向复审）
> 分支 `codex/resume-studio-rs1` · 前端功能负责人 Kimi K3 · 2026-09-17
> 验收口径：RS1 执行提示词 §3 五条 + 阶段计划表 RS1 行；R1 范围只关闭独立复审报告 `RS1-Resume-Studio-Integration-Review-R1.md` 的 A01、A02 及直接回归。PASS/合并由主持人裁决。

## 1. HEAD 与提交

| 提交 | 内容 |
|---|---|
| `feat(web): add real paper pagination core and paginated preview` | `paginate-core.ts`（纯函数分页 + 密度状态机）、`PaginatedPaper.tsx`（测量-克隆-渲染）、`ZoomedSheets.tsx`、PreviewClient/EditorClient 接入、打印样式、vitest 环境与 13 个单测 |
| `test(web): add RS1 paper quality matrix e2e and local server reuse` | `e2e/rs1-paper.spec.ts`（8 用例质量矩阵）、playwright `reuseExistingServer: !process.env.CI` |

阶段起点 `b936d27`；HEAD 见分支尾。禁区（契约/api/共享包/根清单/扩展/手册）零改动，`git diff b936d27 -- packages apps/api pnpm-lock.yaml package.json` 无输出。

## 2. 交付行为（对应 §3 验收五条）

### 2.1 完整物理纸张（§3-1）
`PaginatedPaper` 以 mm 固定渲染 A4 210×297 / Letter 215.9×279.4：内容不足一页保留整页（E2E-1 断言 computed 高度 1122.52px）；不做内容高度驱动的 flow 假纸张（编辑器右栏同步替换，`e2e-rs1-8` + 截图 `editor-preview.png`）。

### 2.2 真实分页与一致控件（§3-2）
- 分页：隐藏测量容器渲染真实模板 DOM → 测量块高 → 纯函数 `paginate` 分配页切片 → 克隆节点进可见纸张。条目整体跨页移动（li 不可拆断）、栏目标题不孤行、跨页补「（续）」标题（截图 `page2.png`：第 2 页 `工作经历（续）`）。
- 控件：页数/当前页/上一页/下一页/适宽/实际大小/75%/150% 均来自同一次布局回传（`onLayout`），`page-indicator` 与实际 `.resume-page` 数一致（`e2e-rs1-3`）；缩放为 CSS transform，只改观察尺寸（`e2e-rs1-7`）。
- 双栏模板：列作为嵌套流（首页与页眉共享剩余容量，续页独占），`paginate-core` 列分配有确定性单测。

### 2.3 质量矩阵（§3-3）
E2E 8 用例全过：短简历整页 / 空联系方式提示 / 长简历 8 条零丢失且页码一致 / A4+Letter 尺寸 / 中英混排+长链接（warning）与 200 字符无空格 token（blocking）/ 密度切换不丢字 / 缩放不改布局盒 / 编辑器同步。
密度：自动（末页填充率 ≤72% 趋向舒展、≥92% 趋向紧凑，20% 滞回死区，400ms 去抖 + 连续 2 次同向评估才切换）+ 手动覆盖；只调字号/页边距/行高，**不减字、不删事实、不隐藏栏目、不无限制缩字号**；紧凑仍装不下即分页。阈值为待验证初值（常量集中在 `paginate-core.ts` 顶部）。

### 2.4 屏幕/打印/PDF 同一语义（§3-4）
- 打印：`@media print` 每张 `.resume-page` 硬分页，实测 Chromium 打印 2 页屏幕=2 页打印（`/tmp` 验证脚本，长简历对照一致）；短简历单页。
- PDF：沿用浏览器端引擎（本地 Noto Sans SC 子集、文本可选择可搜索、A4/Letter MediaBox 正确），m3-export 全量通过；预览失败走错误面板可重试、不清空草稿（组件内 try/catch + 退化单页承载）；导出失败不清保存状态（原逻辑保持）。
- 缩放/密度不影响 PDF（PDF 引擎独立、只消费 RenderModel）。

### 2.5 六套现有模板（§3-5）
六套模板零版式改动通过矩阵（template-ats 深测，其余经模板渲染路径同一套分页器）；未新建模板；无截图 PDF / iframe 静态原型 / flow 裁高冒充分页。

## 3. 验证记录（如实）

| 门槛 | 结果 |
|---|---|
| `apps/web` vitest（418） | 全过（新增 paginate-core 13；编辑器 7 在 jsdom 退化路径下通过） |
| `apps/web` typecheck / lint | 通过 |
| RS1 E2E 8 用例 | 8/8 通过（截图存 `apps/web/test-results/rs1-artifacts/`，忽略入库） |
| 既有 E2E 全量（m1–m5 共 15 spec） | 见 §5（后台运行中，结果出来后补记） |
| `TURBO_FORCE=true pnpm run check`（根门禁） | 见 §5 |
| 冻结契约检查 | `test:contract` 含于根 check |
| `git diff --check` / 禁区 diff / 工作树 | §1 已核；最终态 §5 补记 |

修复过程中发现并解决的实现缺陷（均已回归覆盖）：分页器切片高度在条目切片后失准（placedHeight 固化）；栅格列首行未拉伸（grid-template-rows）；React 移动节点导致卸载冲突（改为克隆）；横向溢出（超长 token）检测缺失；jsdom 环境 ResizeObserver/零高度退化。

## 4. 已知限制与未做项（不在 RS1 边界）

1. 密度影响范围为根字号/页边距/继承行高——模板内 Tailwind 固定间距（mt-4 等）未纳入密度令牌，待 RS3 模板重建时按 `--t-*` 安全范围细化。
2. 密度为会话态，未写入 `appearance`（契约键值可承载，持久化留给 RS2 编辑器整合时决定）。
3. 双栏续页短列留白（同衡类问题）在 RS1 六套内仅 international-bilingual 轻微，RS3 专项。
4. `orphan`/`split-item` 两类 LayoutIssue 在真实分页下由构造保证不发生，展示层不再出现；domain `analyzeLayout` 保持原样供导出引擎参考，未删除（不属本写域）。
5. 单条目超一页时上报 blocking 且不裁切（内容仍可见），拆分建议留给用户。

## 5. 收尾核验（提交前实测回填）

- 既有 E2E 全量：**109/109 通过**（15 个 spec，含 RS1 矩阵 8 用例；`m3-export` 阻断门禁、`m3-visual` 门禁视觉、`m3-match` 变体预览三个用例已随行为真相修正夹具/修复测量树残留）。
- 根门禁 `TURBO_FORCE=true pnpm run check`：**8/8 任务通过**（lint + typecheck + test + test:contract + build，全工作区）。
- `apps/web` 局部：vitest 418/418、typecheck、lint 全过；`build:e2e` 通过。
- 预览—打印对照：Chromium 打印长简历为 2 页 = 屏幕 2 页；短简历 1 页；PDF 导出字节/MediaBox/文本可搜索由 m3-export 全量背书。
- 最终 HEAD / 工作树干净：`git diff --check` 通过；相对 `b936d27` 禁区（packages、apps/api、根清单、lockfile）零改动；工作树干净。
- 证据图：`apps/web/test-results/rs1-artifacts/`（short-single-page / long-multi-page / page2 / density-relaxed / editor-preview），由 `pnpm test:e2e -- rs1-paper` 可复现。

## 6. R1 定向返修（2026-09-17，关闭复审 A01/A02）

> 返修起点 `c01bbeeb4630c135ab70521c12788ddbd1aa6d18`（R1 候选），工作树干净、branch/HEAD 核对一致后开工。只改 A01/A02 及直接回归，未开展新重设计。

### 6.1 提交与文件边界（相对 `c01bbee`）

| 提交 | 内容 |
|---|---|
| `f219e9d` `fix(web): close RS1 review A01/A02 paper clipping and auto density` | `paginate-core.ts`（空页死循环/丢条目修复 + `CellRef.headerless`）、`PaginatedPaper.tsx`（容量口径、外边距感知测量、行高对齐、几何可见边界校验、字体门控双评估调度）、`paginate-core.test.ts`（+4 确定性反例）、`e2e/rs1-paper.spec.ts`（+7 真实浏览器用例） |

相对 `c01bbee` 的文件边界：仅上述 4 个 `apps/web/**` 文件 + 本报告。冻结契约、后端、共享包、扩展、根清单/锁文件、主持人文档零改动（`git diff c01bbee -- packages apps/api pnpm-lock.yaml package.json docs/prd-v2/RS1-Resume-Studio-Integration-Review-R1.md docs/prd-v2/RS1-Resume-Studio-Rework-Prompt-R1.md` 无输出）。

### 6.2 A01 修复与复审反例结果

**修复**：可写容量改为「纸张高度 − 上下页边距」（原 `measureHost.clientHeight` 含页边距，高估约 2×padV≈106px，内容被排到纸面下缘外再由 `overflow:hidden` 裁切）；测量容器改为自然高度（消除固定高度 flex 纵列的 flex-shrink 测量失真）；块高改为外边距感知的 marginBox，条目高度改为列表内位置增量（精确计入 space-y 折叠外边距）；可见纸张补上行高样式（原测量容器按密度设行高而纸张未设，渲染与测量不一致）；每张纸增加最终可见边界校验（纵向几何 + 横向 scrollWidth），任何可见溢出一律 blocking 并禁用导出。

**纯函数反例**（确定性测试覆盖）：
- `paginate([section('work',20,[90])],100)`（复审原反例）：修复前空页循环至守卫耗尽、返回页无 `work-e1`；修复后收敛为 2 页——标题单独一页 + 首条无标题独立成页（`headerless`），`work-e1` 完整保留，1 条 blocking（`fieldPath=/work/work-e1`）。
- 多条目变体 `[header10, work(20,[90,30,30,30])]@100`：四条目按序出现、仅一次、无空页、blocking 一条。
- 双栏列内同反例（`grid/skills` 列容量 100）：同样收敛、不丢 `skills-e1`。
- 直接回归：近整页首条场景（容量 100、已用 60、`20+45+45`）仍走「部分放置优先 + 续页（续）」的正常策略，不触发拆分、无阻断。
- 实现策略说明：首条单独可容但标题+首条超页时，标题留本页、首条次页无标题独立成页，全部内容可见、零丢失，blocking 显式禁止错误导出——可解释的阻断/完整保留策略，不造空页、不静默丢条目。渲染侧 `cloneSectionCell` 支持 `headerless`（无标题无「续」角标，仅条目列表）。

**真实浏览器反例**（Chromium E2E，新增 7 用例）：
- 复审原复现矩阵 4/5/6/8/10 条经历 × A4 + 6 条 × Letter：逐页几何断言（所有后代盒底部 ≤ 内容盒底部）+ 每条标题包围盒落在纸张内 + 导出可用。全过。
- 双栏代表模板（研发双栏）10 条跨页：几何断言 + 条目可见全过。
- 单条超一整页（约 5000 字可折行正文）：显式「阻断问题待处理」+ 导出禁用。
- 实证记录（反例调试中发现并修复的两浏览器事实）：① Chromium 固定高度 flex 容器 `scrollHeight` 报告 flex 前假想尺寸而虚高（A4 6 条：scrollHeight 1023 vs 自然内容 939），最终校验因此必须读几何事实而非 scrollHeight；② 修复前 Letter 6 条页内曾溢出 89px（行高未对齐所致），对齐后几何断言全绿。

### 6.3 A02 修复与复审反例结果

**修复**（组件评估调度，防跳变规则与滞回死区全部保留）：字体落地前的测量不稳定（回退字体度量不同），此期间填充率不上报，避免死区噪声清零连续计数；`document.fonts.ready` 后解锁并连测两轮、各上报一次，构成「连续两次同向评估」的真实输入（修复前第二次评估永远不会发生——`sig` 不变布局 effect 不重跑）；每次布局的填充率入队、400ms 去抖 flush 时按序过状态机（快速连续布局不再被去抖合并成一次评估）；手动密度优先不变，任何档位不减字、不删事实、不隐藏栏目。

**真实浏览器三档回归**（静态简历，等密度稳定后断言）：
- 静态短简历 → `relaxed`（修复前永久停在 `standard`，复审原反例关闭）。
- 高填充（17 条 × 6 长 bullet，仅工作经历）→ `compact`，且 17 条标题全部仍在纸张文本中。
- 死区（10 条 → 末页约 0.73；11 条 → 约 0.87）→ 稳定 `standard` 不抖动，导出可用。
- 手动覆盖：短简历手动选紧凑保持 `compact` 且文字不丢。
- 修复过程中发现的残余缺陷也一并关闭：原双评估若在去抖前快速连发会被合并为一次（streak 到不了 2），以及字体就绪前首次评估噪声曾使 13 条配置错误停在 standard——均由门控 + 双轮测量 + 评估队列根治。

### 6.4 验证记录（R1 全绿，实测）

| 门槛 | 结果 |
|---|---|
| `apps/web` vitest | **422/422**（paginate-core 17：原 13 + 新 4 反例） |
| `apps/web` lint / typecheck | 通过（lint 前清理 e2e trace 产物，源码零错误） |
| RS1 E2E | **15/15**（原 8 + 新 7：A01 几何矩阵、双栏+打印一致性、超页阻断、A02 四调度用例） |
| 既有 E2E 全量 | **116/116**（16 个 spec；含 m1–m5 全部套件与 RS1） |
| 打印/浏览器 PDF 一致性 | 研发双栏 10 条：屏幕纸张数 == `page.pdf()` 页数（pdftotext `-enc UTF-8` 交叉验证，未跳过），且可搜索文本含第 10 条标题；证据 `test-results/rs1-artifacts/print-parity.pdf` 可复现 |
| 冻结契约检查 | `pnpm --filter @jdlens/contracts run check` breaking check PASS |
| `TURBO_FORCE=true pnpm run check` | **8/8 任务成功，0 cached**（最终提交态） |
| `git diff --check` / 禁区 diff / 工作树 | 通过；相对 `c01bbee` 禁区零改动；工作树干净（E2E 重写的 `e2e/evidence/m4-frontend/perf.json` 已精确恢复） |

**环境事实（如实记录，非产品缺陷）**：`pnpm run check`（根门禁）会把 `apps/web/.next` 重建为生产构建（内联 mock 地址缺失），随后直接 `test:e2e` 会因 API 基址错误出现 m1/m2/m3/m4/m5 mock 套件批量失败（本次返修期间曾复现 26 例，重建 `build:e2e` 后 116/116 全过）。正确顺序：根门禁后重跑 `pnpm --filter @jdlens/web run build:e2e` 再 `test:e2e`。

## 7. R1 停点

按返修提示词停在 **RS1 R1 CANDIDATE / WAITING FOR TARGETED REVIEW**：不自行 merge、push、部署、发布，不启动 RS2/RS3；主持人只针对 A01/A02 与直接回归做最终定向复审。
