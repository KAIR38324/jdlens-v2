import { expect, test } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { mixedMaster } from "./resume-assembly-fixtures";
import { exportPdf, pdfText, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

// The accent palette contains dark text colors. Only explicitly dark template
// surfaces should reverse their headings; an aside can also have a light base.
const surfaces = [
  { template: "portfolio-folio", selector: "header h1", foreground: "rgb(242, 243, 245)", pdf: true },
  { template: "arch-blueprint", selector: "aside h2", foreground: "rgb(107, 79, 163)", pdf: true },
  { template: "stack-ledger", selector: "aside h2", foreground: "rgb(242, 243, 245)", pdf: false },
  { template: "product-case", selector: "aside h2", foreground: "rgb(107, 79, 163)", pdf: false },
  { template: "sales-compass", selector: "aside h2", foreground: "rgb(107, 79, 163)", pdf: false },
] as const;

for (const surface of surfaces) test(`accent remains readable on ${surface.template} surface`, async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const master = mixedMaster(false);
  master.name = `主题色合成回归 ${surface.template}`;
  master.presentation.templateId = surface.template;
  master.presentation.appearance = { accentColor: "#6b4fa3" };
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/preview`);
  const heading = page.locator(`.pp-sheets .resume-page ${surface.selector}`).first();
  const captured: { current: { text: string | null; foreground: string; background: string; contrast: number } | null } = { current: null };
  // Pagination can replace a sheet after fonts/density settle. Read the colors
  // atomically from a connected heading rather than retaining a detached node.
  await expect.poll(async () => {
    captured.current = await heading.evaluate(el => {
      if (!el.isConnected) return null;
      const rgb = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      let ancestor: Element | null = el;
      let background = "rgb(255, 255, 255)";
      while (ancestor) {
        const color = getComputedStyle(ancestor).backgroundColor;
        if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") { background = color; break; }
        ancestor = ancestor.parentElement;
      }
      const foreground = getComputedStyle(el).color;
      const luminance = (value: string) => rgb(value).map(channel => {
        const s = channel / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i]!, 0);
      const a = luminance(foreground), b = luminance(background);
      return { text: el.textContent, foreground, background, contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
    });
    return captured.current?.foreground;
  }).toBe(surface.foreground);
  const observation = captured.current;
  if (!observation) throw new Error("No connected paper heading was observed");
  await writeFile(info.outputPath("surface-observation.json"), JSON.stringify(observation, null, 2));
  expect(observation.contrast).toBeGreaterThanOrEqual(4.5);
  await page.screenshot({ path: info.outputPath("readable-surface.png") });
  if (surface.pdf) {
    const bytes = await exportPdf(page, info, `readable-${surface.template}`);
    const text = pdfText(bytes);
    // pdfText inserts a newline between Tj runs. Only join the name's
    // Han/Latin boundary, keeping the actual space encoded before Alex.
    const [name] = text.replace(/^(\p{Script=Han}+)\n(?= [A-Za-z])/u, "$1").split("\n", 1);
    expect(name).toBe(master.content.basics.fullName);
    expect(text).toContain("技能");
  }
  expect(errors).toEqual([]);
});
