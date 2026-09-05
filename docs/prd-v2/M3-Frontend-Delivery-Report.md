# JDLens V2.0 M3 前端交付报告

- 结论：**候选（待主持人本地独立复审）**
- 日期：2026-09-05
- contractVersion：`2.0.0`
- 分支：`codex/frontend-m3`
- 起始提交：`702797caf1add8871b8f243e5ea9686f4325e2f8`（开发前已核对 branch/HEAD/status 三项；remote main 期间的 docs-only 推进已重读，无实现性增量）
- 阶段范围：Frontend M3（F09 JD 匹配工作区对 API-07/08 流式 Mock；F05 收尾：版式检查导出门禁 + 浏览器端真实 PDF 导出）

> 本报告为功能交付候选，不构成 PASS 结论；最终裁决归项目主持人。中间 checkpoint `0197b93`（F09 完成、相关门禁全绿）已按补充指令先行推送。

## 1. 最终结论

**交付候选就绪。** F09 匹配工作区（创建→报告→建议审核→采纳/编辑后采纳/拒绝/恢复→定向版本→与母版比较）与 F05 收尾（版式检查门禁、浏览器端真实 PDF 导出：内嵌本地字体子集、文本可选择/可搜索、A4/Letter、安全可编辑文件名）全部实现。门禁全绿：contracts check 通过；六个包 lint/typecheck/test 全过（单测合计 659）；web production build 通过；Playwright 75/75（既有 59 项回归 + M3 新增 16 项）；`TURBO_FORCE=true pnpm run check` 全绿（lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，0 缓存）；`git diff --check` 干净。`packages/contracts/**` 与 `apps/api/**` 相对起点 `702797c` 零 diff。性能预算达成并有确定性记录（DOM 预览 P95 31.3ms ≤ 100ms；复杂双页 PDF 生成 P95 109ms ≤ 250ms）。真实打印机灰度光栅化与屏幕阅读器走查按 M1/M2 惯例列为人工证据项，未伪造。

## 2. 提交信息

- 分支：`codex/frontend-m3`（全程单分支；未推送/未 force-push main；未开 PR）
- 起始提交：`702797c`
- 最终 HEAD：本报告提交；报告提交前 HEAD 为 `f475980`

### 原子提交清单（`702797c..HEAD`）

1. `0197b93` feat(match): implement F09 match workspace against streaming mock（中间 checkpoint，已先行推送）
2. `7386156` feat(domain): layout issue summary statistics for the export gate (F05)
3. `5b7b420` feat(web): browser-side PDF export with embedded local font subsets (F05)
4. `f475980` test(web): M3 perf measurement, visual evidence matrix, backup test hardening
5. 本报告提交（docs: M3 frontend delivery report）

## 3. 实际完成范围

### F09 匹配工作区（`/app/match`、`/app/match/[taskId]`）

- 任务创建（母版简历 × 已确认 JD）与任务列表（阶段徽标、继续/查看、删除），`taskStates` 行 `kind="matchTask"`、CAS 写入、7 天 TTL，刷新/返回按最近本地保存阶段恢复。
- 报告阶段：API-07 SSE（started/progress/partial/completed）；partial 只入草稿快照，completed 经冻结契约校验后落 `task.report`；缺 Key 直接呈现「AI 未配置」诚实状态并零 AI 请求；取消/超时/部分失败各有诚实 UI。
- 建议阶段：API-08 SSE，请求携带 `immutableFieldPaths`（默认保护公司/职位/学校/日期等不可变路径，由 `immutableFieldPathsForContent` 从内容确定性生成）；completed 校验通过后入审核队列。
- 审核队列：每条建议含目标字段/原文/建议/原因/JD 要求/事实证据/E1–E4 徽标；E3 只能转「待补充问题」（无采纳按钮）；采纳前事实防线（证据可解析 + 数字多重集保留 + normalizedOnly 风险标记）不通过则仅可拒绝并展示原因；支持采纳/编辑后采纳/拒绝/恢复原文。
- 部分失败/取消：已验证草稿保留并如实声明「任务在第 N 个事件后失败/被取消，后续内容的缺失范围无法确定」；草稿**绝不自动**进入审核队列，须用户显式「转入审核」（`promotePartialProposals`，仅 failed/cancelled 阶段、按 proposalId 去重）；failed/cancelled 允许用户显式重试报告/建议，绝不自动续跑。
- 采纳完成：`createEntityAndCommitTask` 单事务原子创建 ResumeVariant（taskStatus="completed"），来源简历零写入；`buildVariantContent` 提交时二次执行事实防线；变体记录 generationMeta（providerId/model/promptVersion/策略摘要/来源 revision）与采纳/拒绝清单；预览路由同时服务母版与变体；「与母版比较」为 `diffResumeContents` 字段级双栏差异。

### F05 收尾

- 版式检查统计口径：`summarizeLayoutIssues`（total/blocking/warnings/byType，一条一记），导出门禁——blocking 禁用导出按钮并明示数量与去向；warning 在导出对话框逐条列出原因后可显式继续。
- 浏览器端真实 PDF：纯 TS writer（PDF 1.7，Type0 + CIDFontType2 + Identity-H，CID=Unicode 码点，显式 CIDToGIDMap 与 /W，ToUnicode 恒等 CMap）；中文用 Noto Sans CJK SC（OFL 1.1）本地子集（GB2312 全集 + ASCII + Latin-1 + 标点区，7693 字形/字重，CFF→TrueType 转换，zlib 预压缩后作为 FlateDecode FontFile2 原样嵌入）；**零远程字体请求**；同一份 `buildRenderModel` 语义模型驱动 DOM 预览与 PDF；真实字宽度量换行（CJK 任意断、拉丁整词、不可断词按字符硬切不丢字）；keep-with-next 分页；A4/Letter MediaBox 精确。
- 预检：子集外字符在导出前抛出可操作错误（逐字列出），绝不静默渲染 .notdef。
- 文件名：默认「姓名-目标岗位-公司-日期」按段安全拼接（定向变体尽力取 JD 公司名），用户可编辑，非法字符清洗、扩展名唯一。
- 字体资产再生成脚本与 OFL 许可证随资产入库（`apps/web/scripts/build-pdf-fonts.py`、`apps/web/public/fonts/pdf/`）。

## 4. AC 追溯表

| AC | 证据 |
|---|---|
| F05-AC01（250ms 内预览反映） | `e2e/m3-perf.spec.ts`：页面内 MutationObserver 测量输入→预览提交，P95 31.3ms（`evidence/m3-frontend/perf.json`） |
| F05-AC02（刷新恢复） | M2 既有持久化未改动；`m1-flow`、editor 组件测试回归全绿 |
| F05-AC03（隐藏可恢复/删除确认） | M2 既有能力未改动；回归全绿 |
| F05-AC04（A4/Letter 尺寸、结构一致） | 单测 MediaBox 断言（595.28×841.89 / 612×792）；E2E Letter 用例；DOM/PDF 共用 `buildRenderModel` |
| F05-AC05（中英文/长名/长链接/五段两页无裁切） | 单测复杂两页语料（五段经历标题全数在输出中、长链接完整）；视觉矩阵 zh/en/mixed/long 截图 |
| F05-AC06（可复制搜索、灰度可读） | E2E 内容流解码断言 + 宿主 poppler `pdftotext` 交叉验证（含中文）；灰度模拟截图（每模板）；PDF 用墨色层级排版 |
| F09-AC01（能力定位证据） | 报告每条 demonstrated 能力渲染证据 chips，✓「字段路径：『原文引用』」/⚠ 无法定位如实标记；E2E 断言 ✓ |
| F09-AC02（无证据不成事实） | E3 仅可转待补充问题；采纳前证据可解析性 + 数字保留守卫；提交时 `buildVariantContent` 二次守卫；单测覆盖 |
| F09-AC03（逐条采纳/编辑/拒绝/恢复） | ReviewStage 四操作齐备；E2E 主流程采纳→计数变化→提交 |
| F09-AC04（部分失败保留+缺失范围） | 部分失败保留已验证草稿 + 「第 N 个事件后失败，缺失范围无法确定」声明 + 显式转入审核；E2E partial-failed 场景 |
| F09-AC05（版本关系不可歧义） | ResumeVariant 记录 parentResumeId/targetJdId/generationMeta；任务载荷含 resumeId/jdId/inputRevisions |
| F09-AC06（来源零写入） | 提交走 `createEntityAndCommitTask` 单事务；单测断言母版 revision 未变 |
| F09-AC07（刷新恢复） | 任务状态 CAS 持久化；E2E 取消后刷新仍为 cancelled 且可显式重试；绝不自动续跑 |

## 5. 门禁数字

| 门禁 | 结果 |
|---|---|
| `pnpm --filter @jdlens/contracts run check` | PASS（breaking-change 对基线通过） |
| domain lint/typecheck/test | PASS / PASS / 154 |
| local-data lint/typecheck/test | PASS / PASS / 127 |
| contract-client lint/typecheck/test | PASS / PASS / 28 |
| mock-server lint/typecheck/test | PASS / PASS / 58 |
| ui lint/typecheck/test | PASS / PASS / 43 |
| web lint/typecheck/test/build | PASS / PASS / 249 / PASS |
| `test:e2e` | 75/75（含 m1/m2 回归、visual-a11y、m3-match 5、m3-export 5、m3-perf 2、m3-visual 4） |
| `TURBO_FORCE=true pnpm run check` | lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，0 缓存 |
| `git diff --check` | 干净 |

## 6. E2E / 视觉 / 性能证据清单

- `apps/web/e2e/m3-match.spec.ts`（5）：主流程（报告→建议→采纳→定向版本→变体预览含改写文本；API-08 请求断言 Bearer 注入与 immutableFieldPaths）；取消+刷新恢复；部分失败→草稿转入审核→提交；缺 Key 诚实态（零 AI 请求）；列表+删除。
- `apps/web/e2e/m3-export.spec.ts`（5）：A4 导出+文本提取+字体嵌入+无远程字体引用；Letter 尺寸；阻断禁用；警告列原因后续导出（含 poppler 交叉验证，宿主有 pdftotext 时执行）；文件名默认拼接与编辑清洗。
- `apps/web/e2e/m3-perf.spec.ts`（2）+ `docs/prd-v2/evidence/m3-frontend/perf.json`：DOM 预览 P95 31.3ms（预算 100ms，页面内测量排除 IPC）；复杂双页 PDF 生成稳态 P95 109ms（预算 250ms，含本地字体读取）。
- `apps/web/e2e/m3-visual.spec.ts`（4）+ `docs/prd-v2/evidence/m3-frontend/`（47 项）：6 模板 × zh/en/mixed/long × A4/Letter 交替（24 张）；三档视口代表组合（9 张）；灰度模拟每模板（6 张，CSS filter 模拟，已如实标注）；导出门禁对话框/禁用态（2 张）；`pdftoppm` 真实导出渲染页（4 张）；`MANIFEST.json` 说明。
- 人工证据项（未伪造）：真实打印机灰度光栅化、屏幕阅读器走查、真实 PDF 阅读器复制手感。

## 7. 边界证明

```bash
$ git diff --name-only 702797c..HEAD -- packages/contracts apps/api
（无输出，0 行）
```

`packages/contract-client/src/generated/**` 零手改（沙箱重置曾短暂丢失生成产物，由 `turbo build` 确定性再生成，最终 diff 为空）。

## 8. 实现解释与风险（如实记录）

1. **SSE completed 事件的 provider 形状**：流式 completed 携带 `provider` 为字符串（providerId）+ 独立 `model` + `promptVersion`，而非 ProviderInvocation 对象；前端如实映射构造 generationMeta，并有回归断言（E2E 曾在变体提交处触发契约校验失败后定位修复）。
2. **partial 语义**：partial 只是草稿，completed 校验通过才入审核队列；取消/部分失败的草稿须用户显式转入审核（PRD「已返回建议可继续审核」），缺失范围用「无法确定」的诚实措辞而非臆造清单。
3. **冻结契约无 missingScopes/warnings 字段**：二者仅存于会话态 UI（审核横幅），未私扩 MatchTask。
4. **PDF 排版口径**：PDF 使用统一印刷排版（单栏、墨色层级、灰度安全），与 DOM 预览共享同一语义 RenderModel 保证结构/阅读顺序/内容一致；多栏 DOM 模板与 PDF 不是像素级一致（TRD 允许 PDF 适配器与 DOM 适配器并存，一致性由结构夹具保证）。
5. **headless Chromium 怪癖**：blob 下载的非 ASCII `download` 属性在 headless shell 下被内核改报为「download」；E2E 改为断言应用传给 anchor 的文件名，单元测试覆盖清洗规则。
6. **沙箱环境垫片（不入库）**：`apps/api` 的 `tsx --test src/**/*.test.ts` 依赖 shell globstar（基线即如此，dash 下无法展开）；本沙箱用 `sh→bash -O globstar` 垫片完成全量 check 验证，未改动 api 包。
7. **测试加固**：`data-backup` 的 SHA-256 校验断言在 turbo 满载并行下偶超 findByText 默认 1s 超时（独立运行稳定通过），超时提至 10s，断言语义不变。
8. **字体体积**：两权重子集压缩后共约 4.8MB（GB2312 全集的固有成本），仅在导出时按需加载；真实打印机灰度为人工走查项。

## 9. Decision Request 草案（契约缺口）

- **DR-M3-01（API-06/JD 字段）**：冻结 API-06 不产出 location/employmentType/seniority/department/salaryRange，F09「基础适配」维度中的「地点/雇佣形式」子项在数据层无法表达。前端处理：如实只渲染返回的维度，未造私有字段。建议：契约演进评估是否在 JD 增补这些字段，或显式豁免基础适配的地点/雇佣形式子项。

## 10. 停止点

推送后停止：不继续 M4/M5，不回应「顺手优化」，等待主持人本地 fetch 后独立复审与合并。
