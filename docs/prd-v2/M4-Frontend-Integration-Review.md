# Frontend M4 首轮集成复审报告（PASS / FEATURE-COMPLETE / REVIEWED）

- 候选：`codex/frontend-m4@6a3af07`（起点 `d227f56`，6 个 Conventional Commits，46 文件 +15230/-20）
- 复审人：临时集成主持人（Kimi K3 主持会话），2026-09-10
- 方法：主持人亲验表面（提交/禁区/依赖/工作树），四路子代理并行深审（门禁复跑 / F10 行为 / F11 行为 / 报告对账与纪律），复审工作树 `JDLENS-V2-review-m4` 全程只读、探针用后清理
- 裁决依据：`INTEGRATION-STATE.md` §8.1 缺陷分级与 §8.2 审核预算

## 1. 总结论

**PASS / FEATURE-COMPLETE / REVIEWED。** 零 A 类缺陷；1 项 B 类与 7 项 C 类登记入 §8.3 M5 Hardening Backlog，按治理规则不阻塞合并。交付方自述的三个 E2E 驱动修复（9bd0213）全部经独立探针复核属实。交付报告声明的可核验项全部命中，唯有两处报告文字瑕疵（性能数字与证据文件不一致、预告 SHA 过期）按 C 类登记，合并时由主持人以集成修复对齐。

## 2. 表面核对（主持人亲验）

- HEAD `6a3af07`、6 个提交清单与汇报逐字一致，全部 Conventional Commits。
- 禁区零改动：`packages/contracts`、`apps/api`、全部根 manifest/锁文件、主持人域文件 diff 全无输出；零新增依赖；playwright.config 未动；无密钥/PAT/.env 入库。
- 交付工作树干净；既有测试改动（smoke.test.ts）为加严适配（新页面移出占位清单 + 断言真实组件名），无放水。

## 3. 门禁独立复跑（复审工作树实测）

| 门禁 | 声明 | 实测 | 结论 |
|---|---|---|---|
| contracts check（对 2.0.0 基线） | PASS | PASS（12 APIs / 107 schemas / 118 fixtures） | PASS |
| lint / typecheck | 8/8、14/14 | 一致（0 cached） | PASS |
| 单测 domain/local-data/web | 194/132/294 | 精确一致 | PASS |
| test:contract / build | 8/8、7/7 | 一致（0 cached，build 0 警告） | PASS |
| E2E 全量 | 94/94 | **94 passed / 0 failed**（2.8m，M4 新增 19 用例计数吻合） | PASS |
| `git diff --check` | 干净 | 干净 | PASS |

噪音记录（非候选缺陷）：data-backup 测试在组合命令首跑出现一次时序 flake（`releaseA is not a function`），复跑即绿，登记观察。

## 4. F10 投递管理深审（PASS）

- 四视图共享唯一 `query` state + `filterApplications`，切换零请求零分叉；ViewConfig 持久化刷新恢复（E2E 实测）。
- 看板三入口（拖拽/菜单/Ctrl+←→）共用 `moveTo` 走事件留痕；撤销=补偿事件且审计事件永不删除；非法目标拒绝 + aria-live 提示。
- **状态枚举裁决点**：冻结契约 `Application.schema.json` status 恰为 8 枚举 + `archivedAt` 元数据——**提示词"10 活跃态+6 归档"系主持人笔误，契约无据**；交付方按权威顺序（契约 > 提示词）实现并如实披露，处理正确。如需 10+6 走 CCR（已登记 DR 候选）。
- 自定义字段 7 类型、影响报告 domain 层单一口径（`computeCustomFieldImpact`）、删除前 ConfirmDialog 展示 N/M+样例值；剥离走逐条 CAS + 诚实 X/Y。
- 删除保护沿用 `deleteEntityGraph` 图级原子；纯本地零网络（grep 无 fetch/client）；提醒四规则 + 日历联动口径一致。
- 性能：`m4-perf.spec.ts` 是**硬预算断言**（P95 ≤200ms），20 次迭代方法可信；perf.json 实测 P95 34.4ms 达标（M3-B4"预算无门禁"教训已被吸收）。
- 原子写：`createApplicationWithEvent`/`updateApplicationWithEvent` 单 Dexie 事务、CAS 冲突零写入、失败整体回滚；对 M1-M3 调用方零影响（纯新增方法）。

## 5. F11 面试准备深审（PASS）

- **三个自述修复独立复核属实**：(a) 连续作答 3 轮正常推进、NO_OPEN_TURN 守卫下非法请求 **0 次 API 调用**；(b) partial→failed 后打捞入库真实可用且终态诚实保持 failed；(c) 跳过轮 answer 保持 null 不被串写、澄清不消耗当前轮。
- AiTaskState 全状态机非法迁移抛错；刷新断点恢复（E2E 实测历史轮次与作答原样恢复）；恢复横幅显式选择绝不自动重放。
- API-09 未勾选绝不入库、mastery 流转合法、evidence 不可解析如实"⚠ 无法定位"不补造。
- API-10 双语四档与契约 enum 逐字一致、证据可解析、保存走单事务且存编辑后内容。
- API-11 请求体只含 sessionSummary+interPlan(≤30)+recentTurns(≤6)+当前问答；无自动代答路径；作弊告警走契约内 `warnings[]`（契约确无专门字段，已核实）。
- API-12 部分报告如实标注、六维评分附 evidenceRefs、全文 grep 无"通过率/预测概率"、契约漂移守卫（`hiringProbabilityIncluded !== false` 即拒渲染）双测试覆盖。非流式 fixture 不可消费系客户端仅实现 SSE 的既定事实（契约允许两种 Accept），非实现缺陷。
- BYO Key 仅 AI 路由注入、缺 Key fail-closed 零 AI 请求（E2E 实测）；CAS 冲突不自动 merge（E2E 实测库中仍是外部版本）。

## 6. 缺陷登记

### B 类（登记 §8.3，不阻塞合并）

- **M4-FE-B1**：JD/Resume 删除对话框未暴露 `snapshot` 选项——"保留投递+快照兜底（显示已删除）"路径 UI 不可达（仅 detach 或连带删除投递）。M2 既有代码（`JdsClient.tsx` vs `dependencies.ts:217`），M4 使该路径用户可触。非数据丢失（选择均显式列出），M5 前接线 snapshot 选项。

### C 类

- C1 报告 §1/§6 性能数字（34.9/32.8ms）与 committed perf.json（34.4/32.6ms）不一致，且 §2 预告 docs SHA 过期——合并时主持人集成修复对齐。
- C2 F11 `ResumableTaskBanner` 不列 failed 任务，"优雅失败后关页再回来"的打捞草稿入口丢失（数据仍在 IndexedDB，会话内打捞正常）。
- C3 API-09 逐题入库非原子，循环中途崩溃重试会以新 UUID 重复入库（有诚实 X/Y 缓解）。
- C4 API-11/12 `outputLanguage` 硬编码 zh-CN（契约允许 en-US，当前产品语境无实际影响）。
- C5 看板"移动到…"菜单无 Escape 关闭/方向键导航（a11y 打磨）。
- C6 data-backup 测试存在低概率时序 flake（`releaseA`），复审首跑触发一次，复跑即绿。
- C7 local-data 测试在特定并发下偶发 schemas-bundle 加载 flake（本轮回访未复现，观察项）。

### DR 候选（并入 §8.3）

- 状态枚举 10 活跃态+6 归档结果（若产品需要，走 CCR；当前 8 枚举+archivedAt 符合契约与 PRD）。
- API-11 作弊告警专用字段（当前经契约内 warnings[] 透出，合规）。
- API-12 非流式 fixture 缺口 / contract-client 无非流式消费路径（如需非流式，走契约演进）。

### 12 条风险说明与交付纪律

报告 §8 十二条风险逐条与代码/契约核实全部属实，无把 A 类包装成风险的情况。M3-FE-B1（跳过内容不透出）未重复犯：F10/F11 toast 全部为诚实措辞，无"无条件称成功"。

## 7. 复审过程完整性说明

复审期间复审工作树的 `perf.json` 与一张证据 PNG 被改写，系主持人自己的两路并行子代理共用同一复审工作树（门禁路全量 E2E 重新生成证据文件）所致，**交付分支与工作树未受影响**（已亲验干净 @6a3af07）；复审工作树已恢复原状。后续复审应为"门禁路"与"深审路"分配不同工作树，避免共享写面。

## 8. 裁决与后续

- 裁决：**PASS / FEATURE-COMPLETE / REVIEWED**，等待用户授权本地合并。
- 合并时主持人以集成修复对齐报告性能数字（C1）。
- 合并后真实 main 重跑：冻结契约 + 强制无缓存根门禁 + 全量 Playwright（预期 94/94）。
- M4-FE-B1 与 C1～C7 登记 §8.3；三条 DR 候选并入。
