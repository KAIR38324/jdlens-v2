# 浏览器支持矩阵（F14 / NFR）

本文区分「支持承诺」与「验证状态」。支持承诺是产品目标；验证状态如实记录该目标当前被何种方式验证过。**未执行的验证一律标注为待执行，不写成已通过。**

## 1. Web 工作台

| 浏览器 | 支持范围 | 自动化验证 | 人工验证 |
|---|---|---|---|
| Chrome | 当前稳定版 + 前一主版本 | ✅ Playwright（Chromium）：E2E、视觉与 a11y（axe）用例 94+ | 随发布走查 |
| Edge | 当前稳定版 + 前一主版本 | ⚠️ 引擎同 Chromium，由 Chromium 用例间接覆盖 | **Edge 实机 UAT 待执行** |
| Firefox | 当前稳定版 + 前一主版本 | ❌ 无自动化覆盖 | **Firefox 实机 UAT 待执行** |
| Safari | 当前稳定版 + 前一主版本 | ❌ 无自动化覆盖 | **Safari 实机 UAT 待执行**（IndexedDB、Service Worker、PDF 导出为重点关注项） |

自动化用例位于 `apps/web/e2e/`（Playwright + @axe-core/playwright）与 `apps/web/app/__tests__/`（vitest）。

## 2. 浏览器扩展

| 浏览器 | 支持范围 | 验证状态 |
|---|---|---|
| Chrome | 当前稳定版（Manifest V3） | 扩展包级 vitest 单测 ✅；**实机加载与四站抓取 UAT 待执行** |
| Edge | 当前稳定版（Manifest V3） | 构建产物 `edge-mv3` 可生成 ✅；**实机 UAT 待执行** |
| Firefox / Safari | 不支持 | MV3 扩展当前仅承诺 Chrome/Edge |

## 3. 可访问性（a11y）验证

| 项目 | 状态 |
|---|---|
| axe 自动化扫描（Chromium） | ✅ 纳入 Playwright a11y 用例 |
| 键盘全流程走查（F14：工作台核心路径不依赖鼠标） | 部分覆盖（自动化）；**完整人工走查待执行** |
| NVDA（Windows + Chrome/Firefox） | **待执行（人工 UAT）** |
| VoiceOver（macOS + Safari） | **待执行（人工 UAT）** |
| 灰度打印可读性（PDF 导出） | 由 F05 验收标准约束，人工抽验 |

## 4. a11y 人工走查清单（发布前门槛）

- [ ] 仅键盘完成：建立母版简历 → 粘贴 JD → 保存 → 生成匹配建议 → 导出 PDF
- [ ] 全站可见焦点指示，无焦点丢失 / 焦点陷阱（含对话框与抽屉）
- [ ] 所有图标按钮有可读名称；表单控件与标签正确关联
- [ ] NVDA 走查：Landing、工作台主路径、设置（BYO Key 表单）、隐私/文档页
- [ ] VoiceOver 走查：同上（macOS Safari）
- [ ] 200% 缩放与窄视口下无内容裁切、无横向双重滚动
- [ ] 对比度抽样：正文、次级文字、按钮、焦点环满足 WCAG AA
- [ ] 动效尊重 `prefers-reduced-motion`
- [ ] 禁用 JavaScript 时：产品介绍、隐私说明与部署文档可读（已有自动化冒烟，人工复核）

## 5. 发布前验证责任

以上所有「待执行」项是 `2.0.0` 发布验收的**硬门槛**，由集成负责人在发布前组织执行并记录证据。任何交付方不得把这些条目写成已通过。
