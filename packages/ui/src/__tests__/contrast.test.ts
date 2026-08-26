import { describe, expect, it } from "vitest";
import { colorTokens, type ColorTokens } from "../tokens";

/**
 * WCAG 2.2 AA 对比度证据。
 *
 * 阈值分类：
 * - 正文文字（body text）：≥ 4.5 —— ink / ink-soft / accent / accent-ink 及各语义色
 *   在其底色（paper / surface）上的小字号正文场景。
 * - 大文本 / UI 组件：≥ 3.0 —— 按钮文字、hairline 边界、警告色小字受限场景。
 *
 * 亮域 warning（#A96F1B）对纸面为 4.0：按设计定稿保留，作为大文本 / 加粗状态
 * 标签与图标使用（≥3.0 达标）；小字号警示文案一律用 --ink 正文 + warning 图标，
 * 不单独依赖 warning 色小字（见 README 的 a11y 承诺）。
 */

function channelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

export function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

const BODY_TEXT_MIN = 4.5;
const LARGE_TEXT_OR_UI_MIN = 3.0;

/** 正文文字色：在 paper / surface 上必须 ≥ 4.5 */
const BODY_TEXT_KEYS: (keyof ColorTokens)[] = [
  "ink",
  "inkSoft",
  "accent",
  "accentInk",
  "success",
  "danger",
  "info",
];

describe("WCAG 2.2 AA 对比度 — 亮域", () => {
  const c = colorTokens.light;
  it.each(BODY_TEXT_KEYS)("%s 对 paper ≥ 4.5", (key) => {
    expect(contrastRatio(c[key], c.paper)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
  });
  it.each(BODY_TEXT_KEYS)("%s 对 surface ≥ 4.5", (key) => {
    expect(contrastRatio(c[key], c.surface)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
  });
  it("ai 标识色对 paper / surface ≥ 4.5", () => {
    expect(contrastRatio(c.ai, c.paper)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
    expect(contrastRatio(c.ai, c.surface)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
  });
  it("warning 对 paper ≥ 3.0（限大文本 / UI 使用）", () => {
    expect(contrastRatio(c.warning, c.paper)).toBeGreaterThanOrEqual(
      LARGE_TEXT_OR_UI_MIN,
    );
  });
  it("warning 对 surface ≥ 3.0（限大文本 / UI 使用）", () => {
    expect(contrastRatio(c.warning, c.surface)).toBeGreaterThanOrEqual(
      LARGE_TEXT_OR_UI_MIN,
    );
  });
  it("主按钮：paper 文字对 accent 底 ≥ 3.0（UI / 加粗标签）", () => {
    expect(contrastRatio(c.paper, c.accent)).toBeGreaterThanOrEqual(
      LARGE_TEXT_OR_UI_MIN,
    );
  });
  it("hairline 对 paper 可辨识（≥ 1.2，非文本装饰边界）", () => {
    expect(contrastRatio(c.hairline, c.paper)).toBeGreaterThanOrEqual(1.2);
  });
});

describe("WCAG 2.2 AA 对比度 — 暗域", () => {
  const c = colorTokens.dark;
  it.each([...BODY_TEXT_KEYS, "warning"] as (keyof ColorTokens)[])(
    "%s 对 paper ≥ 4.5",
    (key) => {
      expect(contrastRatio(c[key], c.paper)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
    },
  );
  it.each([...BODY_TEXT_KEYS, "warning"] as (keyof ColorTokens)[])(
    "%s 对 surface ≥ 4.5",
    (key) => {
      expect(contrastRatio(c[key], c.surface)).toBeGreaterThanOrEqual(
        BODY_TEXT_MIN,
      );
    },
  );
  it("ai 标识色对 paper / surface ≥ 4.5", () => {
    expect(contrastRatio(c.ai, c.paper)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
    expect(contrastRatio(c.ai, c.surface)).toBeGreaterThanOrEqual(BODY_TEXT_MIN);
  });
  it("主按钮：paper 文字对 accent 底 ≥ 3.0（UI / 加粗标签）", () => {
    expect(contrastRatio(c.paper, c.accent)).toBeGreaterThanOrEqual(
      LARGE_TEXT_OR_UI_MIN,
    );
  });
  it("hairline 对 paper 可辨识（≥ 1.2，非文本装饰边界）", () => {
    expect(contrastRatio(c.hairline, c.paper)).toBeGreaterThanOrEqual(1.2);
  });
});

describe("焦点可见性 token", () => {
  it("accent（焦点环）对 paper 两域均 ≥ 3.0", () => {
    expect(
      contrastRatio(colorTokens.light.accent, colorTokens.light.paper),
    ).toBeGreaterThanOrEqual(LARGE_TEXT_OR_UI_MIN);
    expect(
      contrastRatio(colorTokens.dark.accent, colorTokens.dark.paper),
    ).toBeGreaterThanOrEqual(LARGE_TEXT_OR_UI_MIN);
  });
});
