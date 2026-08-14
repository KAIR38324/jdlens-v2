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

export const radiusTokens = {
  sm: "2px",
  base: "4px",
  lg: "6px",
} as const;

/** 仅一层极浅 popover 阴影 */
export const shadowTokens = {
  popover: "0 1px 4px rgb(25 28 31 / 0.08)",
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

export const tokens = {
  color: colorTokens,
  font: fontTokens,
  spacing: spacingTokens,
  radius: radiusTokens,
  shadow: shadowTokens,
  motion: motionTokens,
  semanticMarker: semanticMarkerClasses,
} as const;

export type Tokens = typeof tokens;
