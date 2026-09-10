# M4 前端交付报告（F10 投递管理 + F11 面试准备）

- 结论：**候选（待主持人本地独立复审）**，本报告不构成 PASS 结论；最终裁决归项目主持人。
- 日期：2026-09-09
- contractVersion：`2.0.0`（frozen，零漂移）
- 分支：`codex/frontend-m4`
- 起始提交：`d227f56`（Frontend M3 合并后的已验证 main）；代码交付 HEAD：`fe57a22`，本报告为其后的 docs-only 提交（提交后 HEAD 即本报告提交）
- 阶段范围：F10 投递管理（纯本地、零网络依赖）+ F11 面试准备（API-09~12 全部对 Mock Server），保持 M1/M2/M3 无回归。

## 1. 最终结论

F10 四视图（表格/看板/日历/统计）共享同一 `ApplicationQuery` 与 ViewConfig 持久化，看板拖拽/键盘等价/撤销补偿事件、自定义字段七类型与影响报告、本地提醒规则全部落地；F11 四链路（API-09 题库生成、API-10 自我介绍、API-11 逐轮模拟面试、API-12 报告）全部走 `AiTaskState` 全状态机 + CAS + 诚实透出，对 Mock Server 联调通过。全部质量门禁实测通过：根门禁 `TURBO_FORCE=true pnpm run check` 五段全绿 0 缓存；E2E 全量 94/94；性能预算 1000 条投递查询+渲染 P95 = 34.9ms（预算 ≤200ms）。真实打印机/屏幕阅读器人工走查不属于本阶段范围，未伪造。

## 2. 提交信息

分支 `codex/frontend-m4`，`d227f56..fe57a22`，共 5 个原子提交（Conventional Commits），未 push：

| SHA | 提交 |
|---|---|
| `3392eab` | feat(domain,local-data): F10/F11 domain rules and atomic application-event writes |
| `6426813` | feat(web): F10 application tracking with four shared-query views |
| `60053ac` | feat(web): F11 interview prep against mock server (API-09..12) |
| `9bd0213` | fix(web,domain): mock-interview turn progression and partial-failure salvage（含 M4 E2E 三 spec 与性能证据） |
| `fe57a22` | fix(web): guard view-config persistence against post-unmount toast（含 m4-perf lint 修正） |
| `1b79049` 起 | docs(m4): M4 frontend delivery report（本报告，docs-only） |

## 3. 实际完成范围

### F10 投递管理（`/app/applications`，纯本地）

- **投递 CRUD**：创建对话框（公司+岗位必填，可关联 JD/ResumeVariant，支持 `?fromJd=` 预填）；创建= `createApplication` + `createApplicationWithEvent` 单事务（投递 + `created` 事件 + 搜索文档原子写入）。状态机为冻结契约 8 枚举（saved/applied/assessment/interview/offer/rejected/withdrawn/unknown），归档经 `meta.archivedAt`（见 §8 偏差说明 1）。
- **四视图共享查询**（AC01）：唯一 `ApplicationQuery` 状态喂给四个视图；共享筛选持久化于专用 `shared-query` ViewConfig 行（filters map `q.*` 键），每视图配置（列/密度/看板字段/日历范围/排序）存各自行；切换视图零数据分叉。视图与详情经 `?view=`/`?id=` URL 恢复。
- **表格**：手写虚拟滚动（密度行高 + overscan），行内编辑（状态/优先级/公司/岗位/下一步），列显隐/排序/宽度/冻结/密度持久化，分组（状态/来源/月份/公司）可折叠，批量状态/标签/归档/删除（诚实 X/Y），移动端 <768px 降级为字段摘要卡片列表。
- **看板**：按状态/来源/公司/单选自定义字段分列；HTML5 拖拽 + 完整键盘等价（可聚焦卡片 + 「移动到…」菜单 + Ctrl+←/→，aria-live 播报）；非法目标列拒绝并提示；每次移动即生成 `status_changed` 事件并可经 toast 撤销（补偿事务，绝不删审计事件）；空列可折叠且保留「0 条」语义；列 50 张渲染上限 +「显示更多」。
- **日历**：月/周/日三模式；投递日、笔试/面试/跟进/Offer 截止按事件类型固定配色；点空白日期创建下一步（NextStepDialog），点事件打开详情。
- **统计**（AC05）：漏斗（曾到达口径，单调不增）、12 周趋势、渠道回复/面试/Offer 率（含分母）、阶段中位停留；每节展示口径文案 + 样本量，样本 <5 显示「不作强结论」，空数据显示说明；图表附 aria 摘要 + sr-only 数据表。
- **自定义字段**（AC03/AC04）：7 类型（文本/数字/单选/多选/日期/复选框/链接），定义经 `serializeCustomFieldDefs` 存入 shared-query 行 `cf.*` 键（随 viewConfigs 进入备份）；字段出现在表格列、筛选、详情编辑、看板卡片；删除字段前 `computeCustomFieldImpact` 影响报告（受影响 N/M + 样例值 + 不可恢复声明）确认后才剥离。
- **提醒**（AC06 语境）：本地规则 到期/逾期/面试后未跟进(3 天)/长期停留(14 天)，打开应用与每次变更后补算；面板按类分组，点击跳详情。不承诺系统级通知。
- **删除保护**：沿用 M2 `deleteEntityGraph` 全有或全无；已删除 JD/Variant 引用经 `linkedAssetSnapshots` 回退显示「已删除」快照（AC07）。
- **CAS**：列表编辑走轻量 toast 范式（操作冲突…请刷新后重试 + 重新载入 action），无自动 merge、无静默覆盖。

### F11 面试准备（`/app/interview`，API-09~12 对 Mock）

- **上下文组装**（AC01）：JD（必选）+ Resume + 可选 Application 共享上下文栏，URL `?jd&resume&application&tab` 恢复；已删除/已归档引用显示状态徽标；顶部展示岗位重点、面试时间（联动投递 nextStepAt）、准备进度与薄弱主题（`computePrepOverview`）。选择上下文零网络请求。
- **题库 + API-09**：生成前展示数量/分类/难度/上下文摘要；候选进 `jd-ai-candidate` 审核区（rationale + 证据 chips，无法定位如实显示「⚠ 无法定位」，不补造证据）；**勾选确认后才入库**，逐题 create，诚实 X/Y（失败候选保留审核区）；部分失败/取消保留已收到候选并标记「结果不完整」，且**可从 failed 任务打捞入库**（修复后行为，见 §8.4）。mastery 三态（not-started/learning/mastered）单题循环 + 批量更新；手工录入；搜索/分类/难度/标签筛选。
- **自我介绍 + API-10**（AC06）：语言 zh-CN/en-US、30/60/90/180 秒、语气、重点 ≤20；候选可编辑预览（未编辑前带 AI 标记）、预计 vs 目标时长、证据列表、pendingConfirmations 待确认区（E3 诚实透出）；保存经 `createEntityAndCommitTask` 原子落库；草稿编辑(CAS)/复制/下载 .txt 一律用编辑后内容。
- **模拟面试 + API-11**：页内运行器（非弹窗）；每轮仅发送必要历史（recentTurns ≤6 + sessionSummary + 本地确定性面试计划）；作答/跳过/请求澄清/随时结束；**无 AI 代答入口**；每轮反馈与 warnings（含异常内容告警通道）如实展示；contextTruncated 提示；每轮 CAS 落库（冲突→只读+toast）；刷新后从 IndexedDB 断点恢复（AC04），任务行恢复横幅显式 恢复/丢弃，绝不自动重放流。
- **报告 + API-12**：随时结束可生成**部分报告**（已作答<计划题量即 partial，徽标如实明示，AC03）；六维评分附证据引用与改进动作；perTurn 引用用户回答片段；insufficientInformation 如实展示「不足以判断」；`hiringProbabilityIncluded !== false` 时拒绝渲染报告（契约漂移守卫，绝不显示通过率/预测通过概率）；推荐复习题须勾选确认才回流入库。
- **历史清除**（AC07）：单会话删除 + 清空全部面试历史（destructive ConfirmDialog，文案显式范围）。
- **BYO Key**：四链路均 fail-closed（未配置时按钮禁用 + 告警 + 指向设置）；Key 仅请求时经 runtime 注入这四条 AI 路由，其余路由零泄露；模型/配置变更时恢复会话提示上下文一致性风险。

## 4. AC 追溯表

| AC | 证据 |
|---|---|
| F10-AC01 四视图同数据同筛选 | 单测 `applications-views.test.tsx`；E2E `m4-applications.spec.ts` 测试 1 |
| F10-AC02 拖拽/行内/详情事件一致 | 单测同上（4 条命令路径断言）；E2E 测试 2/3/4 |
| F10-AC03 自定义字段全链路+备份 | E2E 测试 6；defs 存 viewConfigs（在备份集合内） |
| F10-AC04 删字段前影响报告 | 单测 `applications-custom-fields.test.tsx`；E2E 测试 6 |
| F10-AC05 统计口径/样本量/空态 | 单测 `applications-stats-reminders.test.tsx`；E2E 测试 7 |
| F10-AC06 1000 条性能 | `e2e/evidence/m4-frontend/perf.json`（P95 34.9ms）；`m4-perf.spec.ts` |
| F10-AC07 已删除引用快照 | `ApplicationDetailPanel` LinkedAsset；domain `createApplication` 快照 |
| F11-AC01 共享上下文 | `InterviewClient` 上下文栏 + URL 恢复；E2E `m4-interview.spec.ts` 各测试 |
| F11-AC02 证据可回看、不补造 | 证据 chips「⚠ 无法定位」；pendingConfirmations 区；E2E 测试 1/3 |
| F11-AC03 随时结束+部分报告 | E2E 测试 6；`isPartialReport` |
| F11-AC04 刷新恢复本地会话 | E2E 测试 7 |
| F11-AC05 评分附回答片段+改进动作 | API-12 报告渲染 perTurn.quotedAnswerExcerpt + actions；E2E 测试 5 |
| F11-AC06 中英 + 30/60/90/180 | `SelfIntroPanel` 参数表单；`SELF_INTRO_DURATIONS` |
| F11-AC07 删除单会话/清空历史 | `MockInterviewPanel` 双 ConfirmDialog |

## 5. 门禁数字（全部实测）

根门禁 `TURBO_FORCE=true pnpm run check`（2026-09-09 复跑，exit=0，**全部 0 缓存**）：

| 段 | 结果 |
|---|---|
| lint | 8/8 |
| typecheck | 14/14 |
| test | 14/14 |
| test:contract | 8/8 |
| build | 7/7 |

单元/组件测试计数：contracts 侧 contract lint 12 APIs/107 schemas；`@jdlens/ui` 43、`@jdlens/mock-server` 58、`@jdlens/contract-client` 28、`@jdlens/domain` 194（+37 净增）、`@jdlens/local-data` 132（+5）、`@jdlens/web` 294（+45）。生产构建 `pnpm --filter @jdlens/web run build` 通过（路由含 `/app/applications`、`/app/interview`）。`git diff --check d227f56..HEAD` 干净。

E2E（清代理后 `npx playwright test`，chromium 147 headless，win32）：**全量 94 passed / 0 failed / 0 skipped（2.7 min）**，其中 M4 新增 19 用例（applications 8 + interview 9 + perf 2），M1/M2/M3 既有 75 用例零回归。

## 6. E2E 与性能证据清单

- `apps/web/e2e/m4-applications.spec.ts`（8）：四视图共享查询；看板拖拽+事件+撤销补偿；看板键盘等价+非法目标拒绝；表格行内编辑一致事件；CAS 冲突拒写；视图配置持久化+自定义字段全链路+影响报告；统计口径透出；提醒面板跳转。
- `apps/web/e2e/m4-interview.spec.ts`（9）：API-09 正路径勾选入库+三态；API-09 部分失败诚实呈现+打捞入库；API-10 编辑/复制/下载用编辑后内容；API-11 逐轮推进（作答→反馈→下一问）；API-12 六维+证据+行动+全页无「通过率/通过概率」扫描；部分报告明示；刷新恢复断点续答；AI 未配置 fail-closed；题库掌握度 CAS 冲突。
- `apps/web/e2e/m4-perf.spec.ts`（2）：1000 条性能测量 + 四视图截图。
- 证据文件：`apps/web/e2e/evidence/m4-frontend/perf.json`、`view-table.png`、`view-board.png`、`view-statistics.png`。
- **性能方法**（perf.json 内有完整记录）：页面内测量，`performance.now()` 起始于受控 input 事件派发，终止于 MutationObserver 观测到「共 N 条」计数变化 + 2×requestAnimationFrame；20 次迭代交替筛选词（1000↔100 条结果）；P95 取排序后 `ceil(0.95n)-1`；种子写入不计入。结果：**P95 = 34.9ms，mean = 32.8ms，预算 ≤200ms，达标**；全量回归复跑 P95 = 33.9ms（稳定）。纯查询+排序单测实测 0.74ms。
- 证据存放偏差说明：执行提示词可写域仅含本报告一个 docs 路径，故机器证据按可写域放在 `apps/web/e2e/evidence/m4-frontend/`（未沿用 M3 的 `docs/prd-v2/evidence/` 位置）。

## 7. 边界证明

```text
$ git diff --name-only d227f56..HEAD -- packages/contracts apps/api docs/prd-v2/INTEGRATION-STATE.md docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md deploy package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json eslint.config.mjs
（无输出，0 行）
```

- 未修改 `packages/contracts/**`（OpenAPI/Schema/catalog/fixtures/baselines 零漂移）；未动 `apps/api/**`；未动根配置与锁文件（**未新增依赖**）；未动 main、未 merge、未 push。
- 写域严格限于 `apps/web/**`、`packages/domain/**`、`packages/local-data/**` + 本报告。
- BYO Key 仅经 `runtime.resolveRequestApiKey` 在请求时注入 API-09~12（契约 `security: bearerAuth` 路由）；其余路由零接触；未接触任何真实 API Key。
- 既有测试改动仅 `apps/web/app/__tests__/smoke.test.ts`：原断言 applications/interview 页为 EmptyState 占位（M4 后事实上为真功能页），改为断言 `ApplicationsClient`/`InterviewClient`（与既有 match 页断言同例，语义加严而非放水）。

## 8. 实现解释、风险与遗留（如实记录）

1. **状态枚举口径（重要）**：执行提示词 §2 称「ACTIVE_STATUS_ENUM 10 活跃态 + ARCHIVED_OUTCOME_ENUM 6 归档结果」，但冻结契约 `Application.status` 只有 8 值（与 PRD F10 的 7 默认态一致），10+6 拆分在契约中不存在。按权威顺序（PRD > 冻结契约 > 提示词）在 8 枚举上实现；归档语义由 `meta.archivedAt` 承载（PRD 9.2「归档不是删除」）。若产品确需 10+6 模型，需走 CCR 扩契约。
2. **mastery 枚举**：提示词称 unknown/learning/known；冻结契约为 `not-started/learning/mastered/unknown`（与 PRD「未开始/学习中/已掌握」一致）。按契约实现。
3. **作弊告警无契约面**：冻结契约 API-09~12 无 cheating-alert 字段（全仓库 grep 零命中）。实现为如实透出 API-11 每轮 `warnings[]`（含 severity review_required），不私扩字段。若需专门作弊告警，需契约决策（DR 候选）。
4. **E2E 发现的两个应用缺陷已修复并回归**（commit `9bd0213`）：(a) API-11 作答后 `currentQuestion` 回落空串触发契约校验失败——修复为回传刚作答的问题，并新增 NO_OPEN_TURN 诚实拒绝守卫；(b) API-09 部分失败后任务停 failed 导致审核区承诺的打捞入库必然失败——修复为 failed 任务可打捞（终态保持 failed，draft 如实缩减）。另修复跳过轮次被后续作答串写的隐患（`skipSessionTurn` 以 answeredAt 落戳标记）与澄清误消耗当前轮。四处均有新增回归单测，E2E fixme 已转正。
5. **API-12 非流式 fixture 客户端不可消费（fixture 侧缺口，冻结不可改）**：`api-12-with-evidence`/`api-12-partial-session-report` 是非流式 responseFile，而前端流式客户端只对 SSE 消费；E2E 改用 `api-12-stream-complete`。后果：无流式 fixture 置 `report.partial=true`，「服务端 partial 徽标」路径无法在 E2E 复现（测试 6 只断言本地按钮如实预览 + 报告渲染，代码内有注释）。建议后端/M5 评估是否需补流式 partial fixture（不动 2.0.0）。
6. **Vitest 拆除泄露修复**：去抖 ViewConfig 保存可能在组件卸载后触发 toast（jsdom 拆除后 setState），曾导致根门禁 web:test 出现 1 个拆除后 unhandled rejection（测试本身全绿）。已在 `ApplicationsClient` 加 mountedRef 守卫 + 卸载清定时器，复跑 3 次稳定（commit `fe57a22`）。
7. **日历 calendarRange 持久化为近似值**（月视图 +41d）；网格由月锚点精确派生，展示无误差。
8. **时间线事件读取**：gateway `whereEquals` 只接受字符串值，复合索引 `[applicationId+occurredAt]` 不可达；详情时间线经 `list("applicationEvents")` 客户端过滤（本地数据量级下可接受），每次变更后本地状态同步。
9. **看板非状态分组拖拽**：按来源/公司/单选字段分组时拖拽只改分组字段、不产生事件（事件只属于状态变更），组件头注释已声明。
10. **API-09 evidence 粒度为已知 B 类遗留（CCR12 已登记）**：如实展示 fixture 返回的 evidenceRefs，可解析则解析，不可解析显示「⚠ 无法定位」，未补造任何证据。
11. **统计 Worker 未启用**：TRD 建议「图表聚合放 Worker」；1000 条规模实测聚合为亚毫秒级（P95 34.9ms 含渲染），同步计算已远超预算，故未引入 Worker 复杂度；如未来数据量级上升再评估。
12. **api Task payload 为本地非契约记录**（含 draft 快照），仿 MatchTask reportPartial 先例，已在 `interview-run.ts` 头注释说明。

## 9. 阅读过的 Next.js 文档（路由相关改动前）

- `node_modules/next/AGENTS.md`（破坏性变更提示）
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`（Next 16 Suspense 边界要求 → 两页 page.tsx 均包 Suspense）
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`（`router.replace(url, {scroll:false})` URL 镜像）

## 10. 停止点

交付到此停止：不继续 M5（F08 扩展/导出/真实 API 切换），不改 frozen 契约，不动后端，不动 main，不合并，不 push。等待主持人本地独立复审；对复审意见只做定向修复。
