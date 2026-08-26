# JDLens V2.0 前端 UI 设计规范（M0）

> 本文是 TRD-Frontend-V2.0 §4「设计系统与内容」要求的设计系统章节。
> 单一事实来源：`packages/ui/src/tokens.css`（运行时 CSS 变量）与
> `packages/ui/src/tokens.ts`（类型化导出，对比度测试直接消费）。
> 对比度证据：`packages/ui/src/__tests__/contrast.test.ts`（编程断言，非目测）。

## 1. Copywriting（文案基调与规范）

### 1.1 基调

克制、清晰、专业。JDLens 是求职者的编辑台，不是营销产品：文案陈述事实，
不承诺结果。界面语言以简体中文为主，技术术语（BYO Key、IndexedDB、JD）保留原文。

### 1.2 规则

- **禁止承诺式词汇**：不说"保证、必过、完美匹配"，不使用虚构指标（用户数、
  成功率、Logo 墙）。冒烟测试 `apps/web/app/__tests__/smoke.test.ts` 对此有
  编程断言（营销话术黑名单）。
- **页面状态文案三句式**：发生了什么 / 数据是否安全 / 下一步。示例
  （`apps/web/app/app/settings/page.tsx` 空态）："密钥仅存本机密钥库，可随时删除，
  不会进入备份文件"（数据安全）+「了解 BYO Key 配置」按钮（下一步）。
- **空态必须给出下一步行动**：`EmptyState` 的 `action` 指向已存在的真实页面或
  文档锚点，不虚构未完成入口。例：匹配页 →「先去导入 JD」；面试页 →「查看投递记录」。
- **本地优先承诺可核验**：Landing 信任带（`apps/web/app/page.tsx`）逐条指明
  数据存在哪里（IndexedDB）、密钥存在哪里（本机密钥库）、许可是什么（MIT）。
- **里程碑占位如实标注**：M0 未完成模块一律带「M1 交付」徽标（`.jd-m1-badge`），
  不伪装成可用功能。

### 1.3 词汇表

| 术语 | 用法 |
| --- | --- |
| 母版 / 母版简历 | 唯一可信基准简历，不说"主简历""默认简历" |
| 校样 / 校样台 | 品牌隐喻，用于 eyebrow 与占位装饰（如「— 校样待排 —」） |
| BYO Key | 用户自带 API Key 模式，首次出现可不展开 |
| JD | 职位描述，导航与标题直接用"JD" |
| 本地优先 | 数据默认存本设备的总承诺，配合 IndexedDB 等具体名词使用 |

## 2. Visual hierarchy（视觉层级）

### 2.1 层级手段（按优先级）

1. **字号与字重**：衬线大标题（`font-display`，36px/600）→ 小节标题（24px/600）
   → 正文（16px）→ 辅助说明（14px，`text-ink-soft`）→ 等宽元信息（11–12px）。
2. **留白**：8pt 阶梯分隔区块（`--space-6` 至 `--space-16`），见 §5。
3. **hairline 分隔**：1px `--hairline` 细线划分区域，代替卡片嵌套与阴影堆叠。
4. **eyebrow 小标**：`.jd-eyebrow`（等宽 11px 全大写 +0.12em 字距，
   `apps/web/app/globals.css`）锚定每个区块的主题。

### 2.2 版面结构

- **Landing / 文档 / 隐私**：`max-w-5xl` 单列，区块间 `border-t border-hairline`，
  信任带用 `gap-px` 细线网格而非阴影卡片（`apps/web/app/page.tsx`）。
- **工作台壳**（`apps/web/app/app/layout.tsx`）：左侧 240px（`md:w-60`）导航栏 +
  主内容区；导航分一级六项与底部辅助三项，侧栏底部常驻状态区
  （「本地优先 · 数据保存在本设备」+ 版本号）。
- **导航当前项**：`aria-current="page"` + 2px 朱砂标线 + 纸面底色三重指示
  （`NavLink.tsx`）；桌面为左轨，移动端底部栏转为顶轨。
- **卡片使用纪律**：不为"好看"而加卡片。只有真正成组的内容（信任带三栏、
  系统分析块 `.jd-system-analysis`）使用边容器，且一律 1px hairline + 无阴影。

## 3. Color（色彩 Token 与语义）

### 3.1 基调

中性灰阶纸墨底 + 单一克制的品牌强调色。无渐变、无玻璃拟态、无霓虹发光。
品牌隐喻「纸 / 墨 / 朱砂」：纸面为底、墨迹为文、朱砂为记——朱砂只做强调与
主动作，如同编辑手中的红笔，少而准。

### 3.2 Token 表（`packages/ui/src/tokens.css` `:root` / `[data-theme="dark"]`）

| 语义 | Token | 亮域 | 暗域 |
| --- | --- | --- | --- |
| 纸面底色 | `--paper` | `#FBFAF7` | `#14161A` |
| 抬升表面 | `--surface` | `#FFFFFF` | `#1C1F24` |
| 正文墨 | `--ink` | `#191C1F` | `#EDEAE2` |
| 辅助墨 | `--ink-soft` | `#4A4F54` | `#A8A49A` |
| 细线 | `--hairline` | `#E3E0D8` | `#2E3238` |
| 品牌朱砂 | `--accent` | `#BC3F24` | `#E0603F` |
| 朱砂深色（hover/active） | `--accent-ink` | `#8F2D16` | `#EB8265` |
| **AI 标识（区别于品牌色）** | `--ai` | `#0F766E` | `#5FB5A4` |
| 成功 | `--success` | `#3E6B48` | `#7FB08A` |
| 警告 | `--warning` | `#A96F1B` | `#D9A44A` |
| 危险 | `--danger` | `#A63232` | `#D97B6E` |
| 信息 | `--info` | `#34586E` | `#8FB4C9` |

Tailwind v4 经 `@theme inline` 桥接为 `bg-paper`、`text-ink-soft`、
`border-hairline`、`bg-accent`、`text-ai` 等工具类，暗域切换无需重建。

### 3.3 语义规则

- **品牌朱砂 ≠ AI**：AI 相关标识一律用 `--ai` 黛绿语义色，与品牌朱砂明确区分。
- **不只依赖颜色**（PRD 硬性要求），四类语义标识各有版式线索
  （`tokens.css` 四类语义标识节）：

  | 类型 | 类名 | 非颜色线索 |
  | --- | --- | --- |
  | AI 候选 | `.jd-ai-candidate` | 2px 左轨 + 印章式 "AI" 徽标 + 斜体提示（`__hint`） |
  | 用户原文 | `.jd-user-original` | 等宽字体引用块 + 左侧引号条 |
  | 系统分析 | `.jd-system-analysis` | 点阵底纹 + 全大写小标题（`__title`） |
  | 事实证据 | `.jd-evidence` | ¶ 前缀引用条 + 等宽 fieldPath（`__path`） |

- **警告色纪律**：亮域 `--warning` 对纸面对比度 4.0，限大文本 / 加粗标签 /
  图标 / 边框使用（≥3.0 达标）；小字号警示文案一律 `--ink` 正文 + warning 图标。
  `.jd-alert[data-tone="warning"]` 的文字标签因此用 `--ink` 而非 warning 色。
- **打印**：`@media print` 下全部颜色归一纯黑白 hairline（`tokens.css` 打印节）。

### 3.4 对比度证据（WCAG 2.2 AA）

`contrast.test.ts` 编程断言：

- 正文对 ≥ 4.5：两域 `ink` / `ink-soft` / `accent` / `accent-ink` / `ai` /
  `success` / `danger` / `info` 对 `paper` 与 `surface` 全部达标。
- 大文本 / UI 对 ≥ 3.0：主按钮文字对朱砂底、焦点环对纸面、hairline 可辨识性
  （≥1.2）。

## 4. Typography（字体 / 字号 / 行高）

### 4.1 字体栈（M0 仅系统栈，零远程字体加载）

| 角色 | Token | 栈 | 用途 |
| --- | --- | --- | --- |
| 衬线标题 | `--font-display` | Source Serif 4 → Noto Serif SC → Songti SC → serif | 页面标题、品牌字标、大数字 |
| 非衬线正文 | `--font-sans` | Inter → PingFang SC → Microsoft YaHei → system-ui | 界面正文、控件 |
| 等宽 | `--font-mono` | JetBrains Mono → SF Mono → Consolas | ID、版本号、eyebrow、证据引用、步序编号 |

### 4.2 字号阶梯（`--font-size-*`，桥接为 `text-xs`…`text-4xl`）

| Token | 值 | 典型用途 |
| --- | --- | --- |
| `--font-size-xs` | 12px | 元信息、状态区、badge |
| `--font-size-sm` | 14px | 导航、表格、辅助说明、按钮 |
| `--font-size-base` | 16px | 正文 |
| `--font-size-lg` | 18px | 区块副题（信任带条目） |
| `--font-size-xl` | 20px | 四步闭环条目名 |
| `--font-size-xl2` | 24px | 小节标题（h2） |
| `--font-size-xl3` | 30px | 保留 |
| `--font-size-xl4` | 36px | 页面主标题（h1） |

### 4.3 行高（`--line-height-*`，桥接为 `leading-tight/normal/relaxed`）

| Token | 值 | 用途 |
| --- | --- | --- |
| `--line-height-tight` | 1.25 | 大标题 |
| `--line-height-normal` | 1.5 | 界面与控件 |
| `--line-height-relaxed` | 1.75 | 中文正文段落（偏松，提升长文可读性） |

## 5. Spacing（间距 / 圆角 / 边框 / 阴影 / 层级）

### 5.1 间距：8pt 阶梯

`--space-1…16` = 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64px
（`tokens.css`；`tokens.ts` 的 `spacingTokens` 有编程断言保证阶梯不被破坏）。
页面内边距统一 `px-6`（24px），区块纵向节奏 `py-8`–`py-16`。

### 5.2 圆角（克制）

`--radius-sm 2px`（badge、徽标）/ `--radius 4px`（按钮、警示条、容器）/
`--radius-lg 6px`（保留）。无全圆角 pill、无大圆角卡片。

### 5.3 边框与阴影

- 全站统一 `--line-width: 1px` hairline 分隔；不用粗边框。
- 阴影仅一层：`--shadow-popover`（亮域 `0 1px 4px rgb(25 28 31 / 0.08)`），
  只用于浮层；常规内容区零阴影。

### 5.4 层级（z-index）

`--z-nav: 40`（工作台导航）< `--z-overlay: 50`（跳转链接、popover）<
`--z-toast: 60`（即时反馈）。工作台侧栏用 `z-40`，跳转主内容链接
（`.jd-skip-link`，`globals.css`）位于 overlay 层。

## 6. Experience design（交互状态 / 页面状态模型 / 响应式 / 动效）

### 6.1 交互状态

通用组件类（`tokens.css`「通用状态与交互组件」节）覆盖完整状态集：

- **`.jd-btn`**（`--primary` / `--secondary`）：hover（朱砂→朱砂深色 /
  hairline→墨色边框）、focus-visible（全局焦点环）、active（压暗）、
  disabled（`opacity 0.55` + `cursor: not-allowed`）、loading
  （`data-loading="true"`，内联 spinner，`cursor: progress`）。
- **`.jd-alert`**（`data-tone="info|success|warning|danger"`）：2px 语义色左轨 +
  加粗文字标签（`.jd-alert__label`）+ 正文说明——颜色、位置、文字三重编码。
  文案按「发生了什么 / 数据是否安全 / 下一步」组织。
- **`.jd-spinner`**：1em 内联旋转环，可嵌入按钮或独立使用。
- **`.jd-skeleton`**：hairline 色占位块 + 平稳明暗脉动（不用扫光动画），
  近似真实布局。
- **链接**：`text-ink-soft` → hover `text-ink`，配 `transition-colors`；
  列表型链接追加「›」符号指示可点击（`app/app/help/page.tsx`）。

### 6.2 焦点与无障碍

- 全局 `:focus-visible` = `--focus-width 2px` 朱砂 + `--focus-offset 2px`，
  键盘焦点永远可见（`tokens.css`）。
- 跳转主内容链接：`.jd-skip-link` 仅键盘焦点时落入视野（`globals.css`，
  根布局 `apps/web/app/layout.tsx`）。
- 颜色不作唯一状态表达：见 §3.3 语义标识与 §6.1 警示条三重编码。
- `prefers-reduced-motion: reduce`：动效 token 归零并强制关闭过渡 / 动画 /
  平滑滚动（`tokens.css` 末节）；spinner 与 skeleton 退化为静态元素，
  状态由文案与版式继续表达。

### 6.3 页面状态模型（TRD §3.3 落位）

每个异步区域显式实现 `idle | loading | partial | success | empty | offline |
error | cancelled`：

- `loading` → `.jd-skeleton` 近似真实布局；短等待可用 `.jd-spinner`。
- `empty` → `EmptyState`（`apps/web/app/app/_components/EmptyState.tsx`）：
  eyebrow + 衬线标题 + 现状说明 + 下一步行动；占位期附「M1 交付」徽标。
- `error` → `.jd-alert[data-tone="danger"]`，含发生事项、数据安全状态、
  下一步与 requestId（requestId 待 M1 后端联通后填充）。
- `offline` → `.jd-alert[data-tone="warning"]` 横幅样式（OfflineBanner 组件
  随 M1 交付，样式基座已就绪）。
- Toast 只用于短结果（z-index 层级已预留 `--z-toast`）；长任务不放入
  不可恢复 Dialog。

### 6.4 响应式（TRD §3.2）

断点（`@theme --breakpoint-*`，构建期解析）：

| 断点 | 值 | 策略 |
| --- | --- | --- |
| < md | < 768px | 工作台导航收为底部栏（顶轨指示）；总览、JD、投递等完整可用；隐私数据矩阵允许容器内横向滚动（`overflow-x-auto`），不产生页面级横向溢出 |
| md–xl | 768–1279px | 侧栏 + 单栏内容；Landing 信任带转三栏 |
| ≥ xl | ≥ 1280px | 完整多栏工作台（M1+ 编辑器双栏的断点已就位） |

### 6.5 动效与降级

- 时长：`--dur-fast 120ms`（hover/焦点）/ `--dur 200ms`（区块级过渡）；
  缓动统一 `--ease: cubic-bezier(0.2, 0, 0, 1)`。
- 只用颜色与透明度过渡 + spinner 旋转 + skeleton 脉动；无位移动画、
  无弹性缓动、无入场编排。
- 降级：`prefers-reduced-motion` 下全部归零（见 §6.2）；无 JS 时导航与
  全部 M0 页面为静态 SSR 可用（冒烟测试断言 Landing 不含客户端指令）。
