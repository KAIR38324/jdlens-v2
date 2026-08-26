/**
 * JDLens V2.0 — Proof Desk 校样台 design tokens（TS 消费入口）。
 *
 * 与 tokens.css 中的 CSS 变量一一对应，是测试与 TS 代码的单一事实来源。
 * 修改颜色时先改这里与 tokens.css，对比度测试（__tests__/contrast.test.ts）
 * 会直接消费本文件给出 WCAG 2.2 AA 证据。
 */

export type ThemeName = "light" | "dark";

export interface ColorTokens {
  paper: string;
  surface: string;
  ink: string;
  inkSoft: string;
  hairline: string;
  accent: string;
  accentInk: string;
  /** AI 标识专用语义色（区别于品牌朱砂，配合非颜色线索使用） */
  ai: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

/** 亮域：纸 / 墨 / 朱砂 */
export const lightColors: ColorTokens = {
  paper: "#FBFAF7",
  surface: "#FFFFFF",
  ink: "#191C1F",
  inkSoft: "#4A4F54",
  hairline: "#E3E0D8",
  accent: "#BC3F24",
  accentInk: "#8F2D16",
  ai: "#0F766E",
  success: "#3E6B48",
  warning: "#A96F1B",
  danger: "#A63232",
  info: "#34586E",
} as const;

/** 暗域：语义色相应提亮，保持对暗纸面对比度 */
export const darkColors: ColorTokens = {
  paper: "#14161A",
  surface: "#1C1F24",
  ink: "#EDEAE2",
  inkSoft: "#A8A49A",
  hairline: "#2E3238",
  accent: "#E0603F",
  accentInk: "#EB8265",
  ai: "#5FB5A4",
  success: "#7FB08A",
  warning: "#D9A44A",
  danger: "#D97B6E",
  info: "#8FB4C9",
} as const;

export const colorTokens: Record<ThemeName, ColorTokens> = {
  light: lightColors,
  dark: darkColors,
} as const;

/** 字体栈（M0 仅系统栈，不远程加载任何字体） */
export const fontTokens = {
  display: '"Source Serif 4", "Noto Serif SC", "Songti SC", serif',
  sans: '"Inter", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", Consolas, monospace',
} as const;

/** 字号阶梯（px）：12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 */
export const fontSizeTokens = {
  xs: "12px",
  sm: "14px",
  base: "16px",
  lg: "18px",
  xl: "20px",
  xl2: "24px",
  xl3: "30px",
  xl4: "36px",
} as const;

/** 行高：标题 tight / 界面 normal / 正文段落 relaxed（中文正文偏松） */
export const lineHeightTokens = {
  tight: "1.25",
  normal: "1.5",
  relaxed: "1.75",
} as const;

/** 8pt 间距阶梯：4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 */
export const spacingTokens = {
  space1: "4px",
  space2: "8px",
  space3: "12px",
  space4: "16px",
  space6: "24px",
  space8: "32px",
  space12: "48px",
  space16: "64px",
} as const;

/** 分隔线宽：全站统一 1px hairline */
export const borderTokens = {
  line: "1px",
} as const;

export const radiusTokens = {
  sm: "2px",
  base: "4px",
  lg: "6px",
} as const;

/** 仅一层极浅 popover 阴影 */
export const shadowTokens = {
  popover: "0 1px 4px rgb(25 28 31 / 0.08)",
} as const;

/** 层级：工作台导航 < 浮层（跳转链接 / popover）< 即时反馈（toast） */
export const zIndexTokens = {
  nav: "40",
  overlay: "50",
  toast: "60",
} as const;

/** 断点（与 Tailwind 默认对齐；CSS 变量无法用于媒体查询，此处为单一事实来源） */
export const breakpointTokens = {
  /** 平板 / 工作台双栏起点 */
  md: "768px",
  /** 桌面完整多栏起点 */
  xl: "1280px",
} as const;

/** 键盘焦点环：永远可见，2px 朱砂 + 2px offset */
export const focusRingTokens = {
  width: "2px",
  offset: "2px",
} as const;

export const motionTokens = {
  durFast: "120ms",
  dur: "200ms",
  ease: "cubic-bezier(0.2, 0, 0, 1)",
} as const;

/** 四类语义标识工具类名（不只依赖颜色，PRD 硬性要求） */
export const semanticMarkerClasses = {
  aiCandidate: "jd-ai-candidate",
  userOriginal: "jd-user-original",
  systemAnalysis: "jd-system-analysis",
  evidence: "jd-evidence",
} as const;

/** 通用状态 / 交互组件类名 */
export const stateClasses = {
  btn: "jd-btn",
  btnPrimary: "jd-btn--primary",
  btnSecondary: "jd-btn--secondary",
  alert: "jd-alert",
  spinner: "jd-spinner",
  skeleton: "jd-skeleton",
} as const;

export const tokens = {
  color: colorTokens,
  font: fontTokens,
  fontSize: fontSizeTokens,
  lineHeight: lineHeightTokens,
  spacing: spacingTokens,
  border: borderTokens,
  radius: radiusTokens,
  shadow: shadowTokens,
  zIndex: zIndexTokens,
  breakpoint: breakpointTokens,
  focusRing: focusRingTokens,
  motion: motionTokens,
  semanticMarker: semanticMarkerClasses,
  state: stateClasses,
} as const;

export type Tokens = typeof tokens;
