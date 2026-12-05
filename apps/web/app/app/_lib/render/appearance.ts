import type { CSSProperties } from "react";
import type { ResumePresentation } from "@jdlens/contract-client/generated";

/** Frontend rendering whitelist inside the frozen open appearance map. */
export const ACCENT_COLORS = ["#1b1e23", "#24489c", "#16695d", "#6d5140", "#6b4fa3"] as const;
export const PAPER_DATE_FORMATS = [
  { value: "numeric", example: "2024.05" },
  { value: "chinese", example: "2024年5月" },
  { value: "english", example: "May 2024" },
] as const;
export type PaperDateFormat = (typeof PAPER_DATE_FORMATS)[number]["value"];
export const PAPER_STYLE_RANGES = {
  fontSize: { min: 12, max: 16, step: 0.5, unit: "pt" },
  lineHeight: { min: 1.3, max: 2, step: 0.1, unit: "倍" },
  sectionSpacing: { min: 0.6, max: 1.6, step: 0.1, unit: "em" },
  margin: { min: 10, max: 24, step: 1, unit: "mm" },
  sidebarWidth: { min: 22, max: 48, step: 1, unit: "%" },
} as const;
export type SidebarSide = "left" | "right";

export interface PaperAppearance {
  fontFamily: "template" | "noto-sans-sc";
  density: "auto" | "relaxed" | "standard" | "compact";
  fontSize?: number;
  lineHeight?: number;
  sectionSpacing?: number;
  margin?: number;
  accentColor?: string;
  dateFormat?: PaperDateFormat;
  sidebarSide?: SidebarSide;
  sidebarWidth?: number;
}

function bounded(value: unknown, { min, max }: { min: number; max: number }): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
}
export function normalizeAppearance(value: ResumePresentation["appearance"] = {}, supportsSidebar = true): PaperAppearance {
  const fontSize = bounded(value.fontSize, PAPER_STYLE_RANGES.fontSize);
  const lineHeight = bounded(value.lineHeight, PAPER_STYLE_RANGES.lineHeight);
  const sectionSpacing = bounded(value.sectionSpacing, PAPER_STYLE_RANGES.sectionSpacing);
  const margin = bounded(value.margin, PAPER_STYLE_RANGES.margin);
  const sidebarWidth = supportsSidebar ? bounded(value.sidebarWidth, PAPER_STYLE_RANGES.sidebarWidth) : undefined;
  const sidebarSide = supportsSidebar && (value.sidebarSide === "left" || value.sidebarSide === "right") ? value.sidebarSide : undefined;
  const accent = typeof value.accentColor === "string" ? value.accentColor.toLowerCase() : "";
  const dateFormat = PAPER_DATE_FORMATS.find(format => format.value === value.dateFormat)?.value;
  return {
    fontFamily: value.fontFamily === "noto-sans-sc" ? "noto-sans-sc" : "template",
    density: value.density === "relaxed" || value.density === "standard" || value.density === "compact" ? value.density : "auto",
    ...(fontSize !== undefined ? { fontSize } : {}),
    ...(lineHeight !== undefined ? { lineHeight } : {}),
    ...(sectionSpacing !== undefined ? { sectionSpacing } : {}),
    ...(margin !== undefined ? { margin } : {}),
    ...(ACCENT_COLORS.some(color => color === accent) ? { accentColor: accent } : {}),
    ...(dateFormat ? { dateFormat } : {}),
    ...(sidebarSide ? { sidebarSide } : {}),
    ...(sidebarWidth !== undefined ? { sidebarWidth } : {}),
  };
}

export function appearanceAttributes(value?: PaperAppearance) {
  return {
    "data-custom-appearance": hasCustomSheetStyle(value) ? "true" : undefined,
    "data-local-font": value?.fontFamily === "noto-sans-sc" ? "true" : undefined,
    "data-line-height": value?.lineHeight,
    "data-section-spacing": value?.sectionSpacing,
    "data-accent-color": value?.accentColor,
  };
}

function hasCustomSheetStyle(value?: PaperAppearance): boolean {
  return !!value && (value.fontFamily === "noto-sans-sc" || value.density !== "auto" || value.fontSize !== undefined || value.lineHeight !== undefined || value.sectionSpacing !== undefined || value.margin !== undefined || value.accentColor !== undefined);
}

export function hasCustomAppearance(value?: PaperAppearance): boolean {
  return hasCustomSheetStyle(value) || value?.sidebarSide !== undefined || value?.sidebarWidth !== undefined;
}

export function appearanceStyle(value?: PaperAppearance): CSSProperties {
  return {
    ...(value?.lineHeight !== undefined ? { "--resume-line-height": value.lineHeight } : {}),
    ...(value?.sectionSpacing !== undefined ? { "--resume-section-spacing": `${value.sectionSpacing}em` } : {}),
    ...(value?.accentColor ? { "--resume-accent": value.accentColor } : {}),
    ...(value?.fontFamily === "noto-sans-sc" ? { fontFamily: '"JDLens Noto Sans SC", "JDLens Han Sans", sans-serif' } : {}),
  } as CSSProperties;
}
