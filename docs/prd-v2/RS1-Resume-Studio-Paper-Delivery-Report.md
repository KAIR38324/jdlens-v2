# RS1 纸张与排版底座交付报告

> 状态：**RS1 CANDIDATE / WAITING FOR INDEPENDENT REVIEW**
> 分支 `codex/resume-studio-rs1` · 前端功能负责人 Kimi K3 · 2026-09-17
> 验收口径：RS1 执行提示词 §3 五条 + 阶段计划表 RS1 行。PASS/合并由主持人裁决。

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
