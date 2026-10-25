import type { CSSProperties } from "react";
import type { ResumePresentation } from "@jdlens/contract-client/generated";

/** Frontend rendering whitelist inside the frozen open appearance map. */
export const ACCENT_COLORS = ["#1b1e23", "#24489c", "#16695d", "#6d5140", "#6b4fa3"] as const;
export interface PaperAppearance {
  fontFamily: "template" | "noto-sans-sc";
  density: "auto" | "relaxed" | "standard" | "compact";
  fontSize?: number;
  lineHeight?: number;
  sectionSpacing?: number;
  margin?: number;
  accentColor?: string;
}

function bounded(value: unknown, min: number, max: number): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
}
export function normalizeAppearance(value: ResumePresentation["appearance"] = {}): PaperAppearance {
  const fontSize = bounded(value.fontSize, 12, 16);
  const lineHeight = bounded(value.lineHeight, 1.3, 2);
  const sectionSpacing = bounded(value.sectionSpacing, 0.6, 1.6);
  const margin = bounded(value.margin, 10, 24);
  const accent = typeof value.accentColor === "string" ? value.accentColor.toLowerCase() : "";
  return {
    fontFamily: value.fontFamily === "noto-sans-sc" ? "noto-sans-sc" : "template",
    density: value.density === "relaxed" || value.density === "standard" || value.density === "compact" ? value.density : "auto",
    ...(fontSize !== undefined ? { fontSize } : {}),
    ...(lineHeight !== undefined ? { lineHeight } : {}),
    ...(sectionSpacing !== undefined ? { sectionSpacing } : {}),
    ...(margin !== undefined ? { margin } : {}),
    ...(ACCENT_COLORS.some(color => color === accent) ? { accentColor: accent } : {}),
  };
}

export function appearanceAttributes(value?: PaperAppearance) {
  return {
    "data-custom-appearance": hasCustomAppearance(value) ? "true" : undefined,
    "data-local-font": value?.fontFamily === "noto-sans-sc" ? "true" : undefined,
    "data-line-height": value?.lineHeight,
    "data-section-spacing": value?.sectionSpacing,
    "data-accent-color": value?.accentColor,
  };
}

export function hasCustomAppearance(value?: PaperAppearance): boolean {
  return !!value && (value.fontFamily === "noto-sans-sc" || value.density !== "auto" || value.fontSize !== undefined || value.lineHeight !== undefined || value.sectionSpacing !== undefined || value.margin !== undefined || value.accentColor !== undefined);
}

export function appearanceStyle(value?: PaperAppearance): CSSProperties {
  return {
    ...(value?.lineHeight !== undefined ? { "--resume-line-height": value.lineHeight } : {}),
    ...(value?.sectionSpacing !== undefined ? { "--resume-section-spacing": `${value.sectionSpacing}em` } : {}),
    ...(value?.accentColor ? { "--resume-accent": value.accentColor } : {}),
    ...(value?.fontFamily === "noto-sans-sc" ? { fontFamily: '"JDLens Noto Sans SC", sans-serif' } : {}),
  } as CSSProperties;
}
