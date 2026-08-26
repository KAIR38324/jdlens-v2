# @jdlens/ui — Proof Desk 校样台设计系统（V2.0 / M0）

JDLens V2.0 的设计 Token 包：CSS 变量（`tokens.css`）+ 类型化 TS 导出（`tokens.ts`）+ WCAG 2.2 AA 对比度测试证据。完整设计系统章节见 `docs/prd-v2/M0-Frontend-UI-SPEC.md`。

## 设计方向：Proof Desk 校样台

核心隐喻：**简历即校样，工作台即编辑台**。用户不是在"管理数据"，而是在一张编辑台上校对自己的职业文本——每一次针对 JD 的定制都是一次批注与修订。

由此推出整套视觉语言：

- **纸、墨、朱砂三色系统**——纸面（`--paper`）为底，墨迹（`--ink`）为文，朱砂（`--accent`）为记。朱砂只做强调与主动作，如同编辑手中的红笔，少而准。
- **印刷网格与 hairline 细边框**——分隔靠 1px 细线与留白，几乎不用阴影（仅一层极浅 popover 阴影）。圆角克制在 2–6px。
- **成熟编辑室气质**——衬线标题（display）+ 非衬线正文（sans）+ 等宽证据（mono），刻意区别于通用后台 / 默认 shadcn 观感。

## Token 组织

| 类别 | Token | 亮域 | 暗域 |
| --- | --- | --- | --- |
| 纸面 | `--paper` / `--surface` | `#FBFAF7` / `#FFFFFF` | `#14161A` / `#1C1F24` |
| 墨 | `--ink` / `--ink-soft` | `#191C1F` / `#4A4F54` | `#EDEAE2` / `#A8A49A` |
| 细线 | `--hairline` | `#E3E0D8` | `#2E3238` |
| 朱砂 | `--accent` / `--accent-ink` | `#BC3F24` / `#8F2D16` | `#E0603F` / `#EB8265` |
| AI 标识 | `--ai`（区别于品牌色） | `#0F766E` | `#5FB5A4` |
| 语义 | `--success/--warning/--danger/--info` | `#3E6B48` `#A96F1B` `#A63232` `#34586E` | `#7FB08A` `#D9A44A` `#D97B6E` `#8FB4C9` |

- **字体**（M0 仅系统栈，零远程字体加载）：`--font-display`（Source Serif 4 → Noto Serif SC → Songti SC，品牌标题/大数字）、`--font-sans`（Inter → PingFang SC → Microsoft YaHei，界面正文）、`--font-mono`（JetBrains Mono → SF Mono → Consolas，ID/状态码/证据引用）。
- **字号 / 行高**：`--font-size-xs…xl4`（12–36px 八级），`--line-height-tight/normal/relaxed`（1.25 / 1.5 / 1.75，中文正文偏松）。
- **间距**：8pt 阶梯 `--space-1…16`（4/8/12/16/24/32/48/64）。
- **圆角**：`--radius-sm 2px` / `--radius 4px` / `--radius-lg 6px`。
- **边框 / 阴影 / 层级**：全站 1px hairline（`--line-width`）；仅 `--shadow-popover` 一层浅阴影；`--z-nav 40` < `--z-overlay 50` < `--z-toast 60`。
- **断点**：`--breakpoint-md 768px` / `--breakpoint-xl 1280px`（`@theme` 构建期解析）。
- **焦点环**：`--focus-width 2px` + `--focus-offset 2px`，全局 `:focus-visible` 生效。
- **动效**：`--dur-fast 120ms` / `--dur 200ms`，统一 `cubic-bezier(0.2,0,0,1)`。

通用状态组件类（TRD §3.3 页面状态模型的样式基座，见 `tokens.css` 末节）：`.jd-btn`（`--primary` / `--secondary`，含 hover / active / disabled / `data-loading` 态）、`.jd-alert`（`data-tone="info|success|warning|danger"`，左轨 + 文字标签 + 语义色三重编码）、`.jd-spinner`、`.jd-skeleton`。

所有 token 是**运行时 CSS 变量**：暗域通过 `[data-theme="dark"]` 切换，Tailwind v4 侧用 `@theme inline` 引用变量（`bg-paper`、`text-ink`、`border-hairline`、`text-accent`、`font-display` 等工具类随主题即时切换，无需重建）。

## 四类语义标识（不只依赖颜色）

PRD 硬性要求：AI 生成、用户原文、系统分析、事实证据必须在版式上可区分，色盲用户同样可辨。

| 类型 | 类名 | 非颜色线索 |
| --- | --- | --- |
| AI 候选 | `.jd-ai-candidate` | 2px **黛绿左轨**（`--ai`，区别于品牌朱砂）+ 印章式 **"AI" 徽标** + 斜体提示（`__hint`） |
| 用户原文 | `.jd-user-original` | **等宽字体**引用块 + 左侧引号条 |
| 系统分析 | `.jd-system-analysis` | 细**点阵底纹**卡片 + 全大写 letter-spacing 小标题（`__title`） |
| 事实证据 | `.jd-evidence` | **¶ 前缀**引用条 + 等宽 fieldPath（`__path`） |

## 暗域

暗域不是亮域的反色，而是"夜间编辑室"：纸面沉为 `#14161A`，墨色提亮为暖白 `#EDEAE2`，朱砂调亮为 `#E0603F` 保持可辨；四个语义色同步提亮，全部重新通过对比度校验。

## 打印

`@media print` 下所有颜色归一到纯黑白 hairline——校样最终要落到纸上，打印输出即一份干净的黑白校样；点阵底纹等装饰在打印时移除。

## 无障碍承诺（WCAG 2.2 AA）

对比度由 `src/__tests__/contrast.test.ts` **编程断言**（非目测）：

- 正文对 ≥ 4.5：亮暗两域 `ink`/`ink-soft`/`accent`/`accent-ink`/`success`/`danger`/`info` 对 `paper` 与 `surface` 全部达标（最低为亮域 accent on paper = 5.19）。
- 大文本 / UI 对 ≥ 3.0：主按钮文字对朱砂底（亮 5.19 / 暗 3.40）、焦点环对纸面、hairline 可辨识性。
- **例外与纪律**：亮域 `--warning` 对纸面为 4.04，按设计定稿保留色值，但**限定用途**——只用于大字号 / 加粗状态标签、图标与边框（≥3.0）；小字号警示文案一律 `--ink` 正文 + warning 图标，绝不单独依赖 warning 色小字。
- 键盘焦点永远可见：全局 `:focus-visible` = 2px 朱砂 + 2px offset。
- `prefers-reduced-motion: reduce` 下动效 token 归零并强制关闭过渡/动画。
- 语义标识不依赖颜色单独传达（见上节）。

## 使用

```css
/* 应用入口全局 CSS */
@import "@jdlens/ui/tokens.css";
```

```ts
import { tokens, semanticMarkerClasses } from "@jdlens/ui";
```

## 测试

```bash
pnpm --filter @jdlens/ui run test    # 对比度 + token 完整性快照
```
