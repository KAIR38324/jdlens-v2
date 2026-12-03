// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { emptyResumeContent } from "@jdlens/domain";
import { validateSchema } from "@jdlens/contract-client";
import { buildRenderModel } from "../app/_lib/render/model";
import { appearanceAttributes, hasCustomAppearance } from "../app/_lib/render/appearance";
const fonts = vi.hoisted(() => ({ ready: false, error: null as string | null }));
vi.mock("../app/_lib/render/paper-fonts", () => ({ usePaperFonts: () => fonts }));
import { PaginatedPaper } from "../app/_components/PaginatedPaper";
import { generateResumePdf } from "../app/_lib/pdf/export";
import { readFileSync } from "node:fs";
afterEach(() => { cleanup(); fonts.ready = false; fonts.error = null; });

it("recovers the paper host when local font readiness changes from pending to ready", () => {
  const content = emptyResumeContent(); content.basics.fullName = "字体测试";
  const model = buildRenderModel(content, { templateId: "inkline-ats", paper: "A4", appearance: { fontFamily: "noto-sans-sc" }, sectionOrder: [], hiddenSections: [] });
  const onLayout = vi.fn();
  const view = render(<PaginatedPaper model={model} onLayout={onLayout} />);
  expect(onLayout.mock.calls.at(-1)?.[0]).toMatchObject({ waitingForFonts: true, pageCount: 0, error: null });
  expect(screen.getByRole("status").textContent).toBe("正在加载本地字体");
  expect(screen.queryByRole("alert")).toBeNull();

  fonts.error = "本地字体加载失败，请重试预览。";
  view.rerender(<PaginatedPaper model={model} onLayout={onLayout} />);
  expect(onLayout.mock.calls.at(-1)?.[0]).toMatchObject({ pageCount: 0, error: fonts.error });
  expect(onLayout.mock.calls.at(-1)?.[0].waitingForFonts).toBeUndefined();
  expect(screen.getByRole("alert").textContent).toContain("本地字体加载失败");

  fonts.ready = true;
  fonts.error = null;
  view.rerender(<PaginatedPaper model={model} onLayout={onLayout} />);
  expect(onLayout.mock.calls.at(-1)?.[0].error).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("does not silently discard formal styles when PDF export has no visible paper source", async () => {
  const content = emptyResumeContent(); content.basics.fullName = "样式导出";
  const model = buildRenderModel(content, { templateId: "inkline-ats", paper: "A4", appearance: { margin: 18, fontSize: 13 }, sectionOrder: [], hiddenSections: [] });
  const source = { json: async (url: string) => JSON.parse(readFileSync(`public${url}`, "utf8")), bytes: async (url: string) => new Uint8Array(readFileSync(`public${url}`)) };
  const result = await generateResumePdf(model, { source }).then(() => null, (error: Error) => error.message);
  expect(result).toBe("自定义样式需要当前纸页预览，请在预览页导出 PDF。");
});

it("uses bounded sidebar options in the existing presentation format and only for sidebar templates", () => {
  const content = emptyResumeContent();
  content.basics.fullName = "旧稿版式";
  const presentation = { templateId: "stack-ledger", paper: "A4" as const, appearance: { sidebarSide: "right", sidebarWidth: 59 }, sectionOrder: [], hiddenSections: [] };
  expect(validateSchema("ResumePresentation", presentation).valid).toBe(true);
  const paper = buildRenderModel(content, presentation);
  expect(paper.appearance).toMatchObject({ sidebarSide: "right", sidebarWidth: 48 });
  expect(hasCustomAppearance(paper.appearance)).toBe(true);
  expect(appearanceAttributes(paper.appearance)["data-custom-appearance"]).toBeUndefined();
  for (const templateId of ["inkline-ats", "bilingual-twin"]) {
    expect(hasCustomAppearance(buildRenderModel(content, { ...presentation, templateId }).appearance)).toBe(false);
  }
  const rejected = buildRenderModel(content, { ...presentation, appearance: { sidebarSide: "middle", sidebarWidth: "32%" } });
  expect(hasCustomAppearance(rejected.appearance)).toBe(false);
});

it("trims no date precision from the source and uses the template default for unknown formats", () => {
  const content = emptyResumeContent();
  const itemId = "12345678-abcd-4567-abcd-123456789abc";
  const startDate = { year: 2000 };
  const endDate = { year: 2004, month: 2, day: 29 };
  content.education = [{ itemId, title: "合成学校", startDate, endDate, current: false, bullets: [], keywords: [], details: {} }];
  const modelFor = (dateFormat: string) => buildRenderModel(content, {
    templateId: "inkline-ats", paper: "A4", appearance: { dateFormat }, sectionOrder: [], hiddenSections: [],
  });
  const entry = (dateFormat: string) => modelFor(dateFormat).sections[0]?.entries[0];
  expect(entry("numeric")).toMatchObject({ dateRange: "2000 – 2004.02.29", startDate, endDate });
  expect(entry("chinese")?.dateRange).toBe("2000年 – 2004年2月29日");
  expect(entry("english")?.dateRange).toBe("2000 – Feb 29, 2004");
  expect(entry("legacy-format")?.dateRange).toBe("2000 – 2004.02");
  expect(modelFor("legacy-format").appearance).not.toHaveProperty("dateFormat");
});
