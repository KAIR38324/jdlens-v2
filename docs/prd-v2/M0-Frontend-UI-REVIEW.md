---
title: JDLens V2.0 前端 M0 视觉审核报告
version: 1.0.0
status: final
owner: Kimi K3（前端负责人）
reviewed_scope: packages/ui tokens、apps/web 现有页面（Landing / privacy / docs / 工作台 9 页）
spec: M0-Frontend-UI-SPEC.md
evidence: evidence/m0-frontend-ui/
created: 2026-08-26
language: zh-CN
---

# M0 前端视觉审核报告

## 0. 审核方式

真实页面检查，非静态推断：`next build` 后 `next start`（端口 3100），用 Playwright（Chromium）实际加载全部 12 条路由 × 3 视口（1440×900 / 1280×800 / 390×844），共 36 次页面级检查，逐项采集：

- 浏览器 console error/warning 与 pageerror：**36/36 全部为 0**；
- 页面级横向溢出（`scrollWidth > innerWidth`）：**36/36 全部无溢出**；
- 键盘 Tab 焦点链（/app 前 10 个停靠点）：跳主内容链接为首停靠点，全部导航项可达且带可见 2px 焦点环，`aria-current="page"` 正确落在当前项（证据：`focus-visible-app.png`）；
- 空状态（各工作台页面 EmptyState + 下一步行动按钮）、错误/加载/禁用/hover 状态（`state-components.png`、`state-components-hover.png`）。

截图证据目录：`docs/prd-v2/evidence/m0-frontend-ui/`（39 张）。检查中发现的唯一缺陷——Landing 页缺失 favicon 导致 console 404、移动端顶栏导航纵向挤压——已在审核过程中修复（新增 `apps/web/app/icon.svg`；顶栏锚点链接 `md` 以下隐藏，CTA 保留）并复测通过。

## 1. 六维评分（1–4；总分 21/24）

| 维度 | 评分 | 证据 |
|---|---:|---|
| Copywriting | 4 | `1440x900-app-resumes.png` 等：空态文案统一为"说明现状 → 数据安全承诺 → 下一步行动"三段式（如"功能随 M1 交付，现有数据始终留在本设备" + 行动按钮）；全站无"保证/必过/完美匹配"类违禁词，无 emoji 图标；词汇表见 UI-SPEC §1.3。 |
| Visual hierarchy | 3 | `1440x900-landing.png`：字重 + 间距 + hairline 构成层级，朱砂只落在主 CTA 与当前导航；`1440x900-app-overview.png`：工作台"英文眉题 + 衬线 H1 + 状态徽章 + 正文 + 主动作"层级稳定。扣分项：M0 工作台内容区天然稀疏，层级手段尚未经受真实数据密度检验。 |
| Color | 4 | 纸/墨/朱砂 + AI 黛绿双语义色，亮暗两域；`packages/ui/src/__tests__/contrast.test.ts` 39 条 WCAG AA 断言全部通过（正文 ≥4.5，含 ai/warning 等语义色）；颜色不作唯一状态表达（AI 候选另有"AI"徽标与左轨，见 `state-components.png` 四条 alert 的文字+轨道+色调三重线索）。 |
| Typography | 3 | 三字体栈（衬线标题/非衬线正文/等宽元信息）、八级字号、三档行高（UI-SPEC §4，`tokens.css --font-size-*`）。扣分项：390px 下 Landing 衬线大字折行偏碎（`390x844-landing.png`），CJK 标题在窄屏的节奏仍需 M1 打磨。 |
| Spacing | 4 | 8pt 阶梯、1px hairline、2/4/6px 圆角、全站仅一个 popover 浅阴影、z 层级固定 40/50/60（UI-SPEC §5）；三视口实测零横向溢出，移动端底栏导航间距均匀（`390x844-app-overview.png`）。 |
| Experience design | 3 | 焦点链实测通过（首停靠点为"跳到主内容"，焦点环 2px 朱砂/墨色清晰可见）；hover/active/disabled/loading/error 五态齐备（`state-components.png`、`state-components-hover.png`）；`prefers-reduced-motion` 降级在 tokens.css 落地。扣分项：error/loading 目前只有通用样式组件，未接真实异步业务（M0 无业务可接）；暗色域 token 就绪但无切换入口（属既有设计边界）。 |

**总分：21/24（目标 ≥19，每项 ≥3，达成）。**

## 2. 与 UI-SPEC 的一致性

审核以 `M0-Frontend-UI-SPEC.md` 为准绳逐章核对：六章（Copywriting / Visual hierarchy / Color / Typography / Spacing / Experience design）所引用的 token 值均与 `packages/ui/src/tokens.css`、`packages/ui/src/tokens.ts` 实际代码一致；SPEC 声明的对比度数值由自动化测试背书而非手工估算。

## 3. 已修复的审核发现

| 发现 | 处置 |
|---|---|
| Landing 缺 favicon，浏览器自动请求 404 出现在 console | 新增 `apps/web/app/icon.svg`（墨色方块 + 朱砂对勾，取自 `--ink #191c1f` / `--accent #bc3f24`），复测 0 console 错误 |
| 390px 下 Landing 顶栏五链接近纵向挤压、与 logo 争位 | 锚点链接 `md` 断点以下隐藏（页脚导航仍可达 privacy/docs），主 CTA 保留并 `whitespace-nowrap`；复测无溢出 |

## 4. 遗留观察项（不阻塞 M0 验收）

- 工作台页面在真实数据密度下的层级表现待 M1 功能落地后复审。
- 窄屏 CJK 大标题折行节奏可再优化（如 `text-wrap: balance` 评估）。
- 错误/加载态组件待 M1 异步业务接入后补真实场景截图。
