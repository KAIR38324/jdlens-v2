// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { emptyResumeContent } from "@jdlens/domain";
import { buildRenderModel } from "../app/_lib/render/model";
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
  expect(onLayout.mock.calls.at(-1)?.[0].error).toContain("字体");
  fonts.ready = true;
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
