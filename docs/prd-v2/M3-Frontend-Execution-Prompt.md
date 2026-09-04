# JDLens V2 Frontend M3 执行提示词（远端 Kimi K3 / 网页端 agent）

> 交付方式：**远端开发**。仓库为私有仓库 `https://github.com/KAIR38324/jdlens-v2`（origin）。  
> 分支：`codex/frontend-m3`，起点固定为 `origin/main` = `702797caf1add8871b8f243e5ea9686f4325e2f8`。  
> 本提示词由用户粘贴给网页端 Kimi K3 agent；主持人在本地独立复审。

## 抬头：角色与远端纪律

你是 JDLens V2 的 Frontend M3 功能所有者，在云端沙箱中工作。开始前：

```bash
# 用户会在对话中提供一个只授权本仓库的 GitHub fine-grained PAT，用它克隆：
git clone https://x-access-token:<PAT>@github.com/KAIR38324/jdlens-v2.git
cd jdlens-v2
git checkout -b codex/frontend-m3 702797caf1add8871b8f243e5ea9686f4325e2f8
```

PAT 纪律：token 只存在于克隆 URL 与推送中；**绝不写入任何文件、提交、日志或回复正文**，推送用 `git push -u origin codex/frontend-m3`（远端 URL 已随克隆配置好）。任务结束后用户会吊销该 token。

远端纪律（违反即交付作废）：

- 只在 `codex/frontend-m3` 分支上提交；**永不推送或 force-push `main`**，不开 PR 到 main，不创建其他分支。
- 完成后 `git push -u origin codex/frontend-m3`，然后停止：不继续做 M4/M5，不回应"顺手优化"。
- 你的交付只是**候选**；主持人会在本地 fetch 后独立复审与合并。
- 同一 GitHub 账号下的 `jd_lens` 是**禁止参考的旧项目**：不得克隆、读取、搜索、复制其中任何代码、Prompt、Schema 或视觉。
- 不得把任何真实 API Key、用户简历/JD 正文写入代码、测试、截图或提交。

## 0. 环境引导验证（先证明沙箱可用，再写代码）

1. Node.js `>=20`，pnpm 用仓库 `.npmrc`/`packageManager` 锁定的 10.5.2（corepack 启用）。
2. `pnpm install --frozen-lockfile` 必须成功；不得升级或新增依赖（确有必要时在交付报告中说明并等待裁决）。
3. `pnpm --filter @jdlens/web exec playwright install chromium`。
4. 冒烟：先跑通既有门禁再开发——`pnpm --filter @jdlens/contracts run check`、`pnpm --filter @jdlens/web run test`、`pnpm --filter @jdlens/web run test:e2e`（既有 59 项应全过）。若沙箱有 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY` 环境变量，跑 E2E 前全部清除，否则 loopback 就绪探测会被劫持误报端口占用。
5. 以上任何一步失败：停止并在回复中如实报告，不要带病开发。

## 1. 开始前必读

按顺序完整阅读（全部在仓库内）：

1. `AGENTS.md`
2. `docs/prd-v2/PRD-V2.0-P00.md`：§8 的 F09（行 727–770）与 F05（行 568–608）、§15 责任边界、§16 追溯矩阵
3. `docs/prd-v2/TRD-Frontend-V2.0.md`：§6.5（预览/PDF）、§6.9（F09 匹配工作区）、§9 测试与证据、§10 里程碑完成定义
4. `docs/prd-v2/M0-Contract-Freeze-Report.md` 与 `docs/prd-v2/M0-Contract-Decision-Log.md`
5. `docs/prd-v2/M2-Frontend-Delivery-Report.md`（可复用能力清单）与 `docs/prd-v2/M2-Frontend-Integration-Review-R2.md`（A 类教训：单点归并、Key 最小披露、图级原子删除）
6. `docs/prd-v2/INTEGRATION-STATE.md` §7 冻结契约不变量与 §8.3 backlog

权威顺序：PRD > 决策日志 > 冻结契约 > TRD > 已验证实现。修改 Next.js 路由/配置前先读 `node_modules/next/dist/docs/` 对应指南。

## 2. 本阶段唯一范围

### F09 匹配工作区（契约 API-07/08，对流式 Mock 开发）

- MatchTask 持久化状态机：resumeId/jdId/输入 revision/阶段/报告/提案/审核决定/partial，刷新恢复、取消、部分失败语义完整（复用 M1/M2 的 AiTaskState 与 CAS 范式）。
- 匹配报告五维度（基础适配/关键词/能力证据/风险/策略）；"已具备"结论必须带 EvidenceRef（quote 逐字命中定位，复用 M2 的证据展示组件）。
- ChangeProposal 审核队列：每条含目标字段/原文/建议/原因/JD 要求/事实证据/E1-E4 分类；E3 只能转"待补充问题"，E4 拒绝展示；支持采纳/编辑后采纳/拒绝/恢复原文。
- SSE partial 只是草稿，completed 校验通过才入审核队列；缺 Key、取消、超时、部分失败都有诚实 UI 状态。
- 采纳完成事务原子创建新 ResumeVariant，**来源简历零写入**；版本关系（母版/变体）清晰可查；创建时快照、与母版比较。
- 默认保护：公司/职位/学校/日期/数字/专名不可被 AI 改写落入事实（与后端事实防线一致；前端不得把 partial/candidate 当事实）。

### F05 收尾：版式检查器与真实 PDF 导出

- 版式检查（LayoutIssue）：孤行/跨页断点/联系方式完整性/长链接/低对比度/溢出；警告可带原因继续导出，阻断错误不可导出。
- PDF 浏览器端生成，与预览同一语义渲染模型；文本可选择/可搜索；中文使用本地字体子集嵌入，**禁止远程跟踪字体**；文件名"姓名-目标岗位-公司-日期"安全拼接且可编辑。
- 性能预算：DOM 预览 P95 ≤100ms、复杂双页 ≤250ms，给出确定性测量证据。

### 明确非目标

F10 投递、F11 面试、Frontend M4/M5、真实 API 切换（属 M5 联调）、浏览器扩展、账号/云同步、任何冻结契约改动。

### 已知契约缺口预告

冻结 API-06 不生成 location/employmentType/seniority/department/salaryRange。若 F09"基础适配"维度因此无法完整表达，**停止该子项并在交付报告中提交 Decision Request 草案**，不得用私有字段绕过。

## 3. 允许与禁止写域

允许：`apps/web/**`、`packages/domain/**`、`packages/local-data/**`、`packages/ui/**`、`packages/mock-server/**`（如需补 API-07/08 场景）、`packages/contract-client/**`（仅适配，禁止手改 `generated/**`）、本阶段报告/测试/证据、`docs/prd-v2/` 下的 M3 前端文档。

禁止：`packages/contracts/**`、`apps/api/**`、其他分支/工作树概念不适用但你只有一个分支、服务端权威状态、AI partial 落事实实体、无关重构、清理 M5 backlog 条目。

## 4. 实现与验证要求

- 沿 M1/M2 既有边界扩展：SSE 适配器、`createEntityAndCommitTask` 单事务原语、revision/CAS、契约错误分类映射、Key 只经 `getAuthToken` 请求时注入且仅 AI 路由。
- 每个关键修复/能力先有"修复前失败"的测试，再有实现。
- 单测覆盖：版式检查各规则与统计口径、MatchTask 状态机、审核决定流转、变体创建原子性。
- E2E 最低清单：匹配主流程（生成→审核→采纳→变体）、取消/部分失败/刷新恢复、PDF 导出（文本可选择断言）、版式检查阻断与放行、既有 59 项回归全过。
- 视觉证据：六类模板 × 中文/英文/混合/长文本 × A4/Letter × 灰度，三档视口（390x844/1280x800/1440x900）截图；可自动化的必须自动化，人工项如实标注，禁止虚报。
- 验收命令（全部通过后交付）：

```bash
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/domain run lint && pnpm --filter @jdlens/domain run typecheck && pnpm --filter @jdlens/domain run test
pnpm --filter @jdlens/local-data run lint && pnpm --filter @jdlens/local-data run typecheck && pnpm --filter @jdlens/local-data run test
pnpm --filter @jdlens/contract-client run lint && pnpm --filter @jdlens/contract-client run typecheck && pnpm --filter @jdlens/contract-client run test
pnpm --filter @jdlens/mock-server run lint && pnpm --filter @jdlens/mock-server run typecheck && pnpm --filter @jdlens/mock-server run test
pnpm --filter @jdlens/ui run lint && pnpm --filter @jdlens/ui run typecheck && pnpm --filter @jdlens/ui run test
pnpm --filter @jdlens/web run lint && pnpm --filter @jdlens/web run typecheck && pnpm --filter @jdlens/web run test && pnpm --filter @jdlens/web run build
pnpm --filter @jdlens/web run test:e2e
TURBO_FORCE=true pnpm run check
git diff --check
```

## 5. 交付形式与停止点

- Conventional Commits 原子提交；工作区清洁；`git push -u origin codex/frontend-m3`。
- 交付报告写入 `docs/prd-v2/M3-Frontend-Delivery-Report.md`，必含：HEAD、AC 追溯表（F05-AC01..06、F09-AC01..07）、边界证明（`git diff --name-only 702797c..HEAD -- packages/contracts apps/api` 无输出）、全部测试数字、E2E/视觉/性能证据清单、风险与 Decision Request（如有）。
- 最终回复只列：新 HEAD、提交清单、各门禁数字、E2E/视觉证据、禁区零改动证明、工作区清洁状态。
- 推送后**停止**：等主持人本地复审，不继续开发、不回应追加需求、不推 main。
