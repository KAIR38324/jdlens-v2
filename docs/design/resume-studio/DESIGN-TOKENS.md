# 设计 Token 规范 · JDLens V2 简历工作台

> 可执行来源：`prototype/assets/tokens.css`（本文件与其一一对应，实现时直接迁移为 CSS variables / Tailwind 主题）。
> 屏幕 Token 驱动编辑器界面；纸张 Token 驱动简历渲染。所有颜色对比度满足 WCAG 2.2 AA（正文 ≥4.5:1，大字/组件 ≥3:1）。

## 1. 色彩

### 1.1 品牌与中性墨色（暖灰）

| Token | 值 | 用途 |
|---|---|---|
| `--jd-accent` | `#2f5fd0` | 主操作、链接、焦点、选中 |
| `--jd-accent-hover` / `-active` | `#2a55ba` / `#24489c` | 按下层级 |
| `--jd-accent-soft` / `-line` | `#eaf0fc` / `#c9d8f5` | 选中底、弱强调边 |
| `--jd-ink-900 … 50` | `#191c21` → `#f4f6f9` | 文字/边框/背景色阶（编辑器） |
| `--jd-paper` / `--jd-bg` / `--jd-bg-deep` | `#ffffff` / `#eef1f5` / `#e6eaf0` | 纸张、工作台底、预览台底 |

### 1.2 语义色（图标 + 文字双通道，不单独依赖颜色）

| Token | 值 | 用途 |
|---|---|---|
| `--jd-success` / `-soft` | `#1d7f4e` / `#e3f3ea` | 已保存、检查通过 |
| `--jd-warning` / `-soft` | `#946200` / `#fbf1d8` | 版式警告、保存中骨架 |
| `--jd-danger` / `-soft` | `#b3362b` / `#f9e6e4` | 阻断错误、删除、保存失败 |
| `--jd-info` / `-soft` | `#0b6bcb` / `#e2f0fb` | 桌面建议、提示 |
| `--jd-offline` / `-soft` | `#5b6472` / `#eceff3` | 离线态 |

### 1.3 纸张色（打印语义）

| Token | 值 | 说明 |
|---|---|---|
| `--r-paper` | `#ffffff` | 纸张恒为白色（暗色屏幕偏好不影响纸张） |
| `--r-ink` / `--r-ink-soft` | `#1b1e23` / `#3c434e` | 正文/次级文字，灰度打印 ≥7:1 |
| `--r-muted` / `--r-faint` | `#5d6570` / `#8a919c` | 日期、辅文；faint 仅装饰不用承载关键信息 |
| `--r-line` / `--r-line-soft` | `#d9dde3` / `#e9ecf0` | 发丝线/分隔线（打印 ≥0.4pt） |
| `--r-accent` | 默认继承 `--jd-accent`，模板可覆盖 | 主题色：模板级 Token，进入 appearance |
| `--r-warm` | `#f6f4ef` | 中文雅正/图纸类模板的纸感底色块 |
| **打印色规则** | 彩稿转灰度后层级必须仍由字重/字级/留白承担；关键信息禁止只用色块或图标表达 | 质量闸门⑤ |

## 2. 字体

| Token | 栈 | 用途与许可 |
|---|---|---|
| `--jd-font-ui` | Noto Sans SC → PingFang SC → Hiragino Sans GB → Microsoft YaHei → Segoe UI → system-ui | 界面与简历正文；Noto Sans SC 为 OFL 可再分发，生产打包本地子集，禁止远程字体 |
| `--jd-font-serif` | Noto Serif SC → Songti SC → STSong → SimSun | 雅正/学术/经典模板标题正文；同上许可 |
| `--jd-font-mono` | JetBrains Mono → Cascadia Code → Consolas → Sarasa Mono SC → ui-monospace | 技术栈、日期数字、链接；系统回退可靠 |

日期与数字使用 `font-variant-numeric: tabular-nums`。

## 3. 字号与行高

### 3.1 屏幕 UI 字阶

`11 / 12 / 13 / 14 / 16 / 18 / 20 / 24 / 28 / 32px`，行高 tight 1.35 / normal 1.55，标题字距 `0.12em`，校样/统计 `0.04em`。

### 3.2 纸张字阶（密度驱动）

| Token | 定义 | 说明 |
|---|---|---|
| `--r-body` | `var(--t-body)`，默认 10.5pt | 正文；模板在安全范围 `--t-body-min/max`（一般 9.4–11.5pt）内浮动 |
| `--r-small` / `--r-tiny` | `body×0.92` / `body×0.80` | 辅文、日期、链接 |
| `--r-h2` / `--r-h1` | `body×1.26` / `body×2.02` | 栏目标题 / 姓名 |

### 3.3 密度三档（自动适配的安全边界）

| 档位 | 触发（自动模式） | 字号 | 行距 | 模块间距 | 条目间距 | 页边距 |
|---|---|---|---|---|---|---|
| 舒展 relaxed | 填充率 < 72% 且持续 2 次评估 | ×1.08（clamp 至 max） | ×1.10 | ×1.28 | ×1.35 | ×1.07 |
| 标准 standard | 72–92% 滞回区间 | 模板默认 | 模板默认 | 模板默认 | 模板默认 | 模板默认 |
| 紧凑 compact | 填充率 > 92% 或预估溢出 | ×0.94（clamp 至 min） | ×0.92 | ×0.78 | ×0.72 | ×0.96 |

**稳定性（防逐字符跳变）**：400ms 去抖 + 连续 2 次同向评估才切换；升级阈值 92%、降级阈值 72%，中间 20% 为滞回死区；紧凑仍溢出 → **立即分页，不再压缩**；任何档位都不得删减、缩写、改写、隐藏内容或改变栏目顺序。证据：`stress/s07-density-{relaxed,standard,compact}.png`。

## 4. 间距 · 圆角 · 阴影 · 层级 · 动效 · 断点 · 焦点

| 类别 | 值 |
|---|---|
| 间距 | 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64px |
| 圆角 | s 6 / m 10 / l 14 / xl 20 / pill 999px（纸张内卡片 ≤6px，避免打印塑料感） |
| 阴影 | 1 卡片 / 2 浮层菜单 / 3 抽屉对话框 / sheet 纸张（屏幕） |
| 层级 | sticky 100 / drawer 400 / dialog 500 / toast 600 |
| 动效 | fast 120ms / base 200ms / slow 320ms，ease `cubic-bezier(.2,.6,.2,1)`；尊重 `prefers-reduced-motion`（降级为无动画瞬时切换） |
| 断点 | 桌面 ≥1280px（三栏）｜ 平板 768–1279px（编辑/预览标签 + 抽屉）｜ 手机 <768px（内容编辑 + 快速预览 + 桌面建议） |
| 焦点环 | `0 0 0 2px 纸色, 0 0 0 4px accent`（亮底）/ 深底变体；所有可交互元素 `:focus-visible` 可见 |
| 打印 | `@page A4/Letter margin 0`；屏幕预览、打印预览、PDF 共用同一布局语义与 Token |

## 5. 纸张几何

| 项目 | A4 | Letter |
|---|---|---|
| 尺寸 | 210×297mm | 215.9×279.4mm |
| 屏显 | 794×1123px @96dpi | 816×1056px |
| 高度 | **固定**——内容不足不收缩，超出自然分页 | 同左 |
| 默认页边距 | 12–17mm（模板可调，安全范围 11–20mm） | 同左 |

## 6. 与实现的对齐

- TRD §4 要求 Token 清单（色彩/字体/字号/行高/间距/圆角/阴影/层级/动效/断点/**打印色与焦点环**）→ 本文 §1–§5 全覆盖。
- 迁移建议：`--jd-*` 进入 `packages/ui` 主题；`--r-*` / `--t-*` 进入简历渲染层主题；密度档位作为 `appearance.density` 的派生变量，配合布局分析器的填充率信号。
