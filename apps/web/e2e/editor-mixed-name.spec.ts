import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { exportPdf, pdfText, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test("keeps a four-character Chinese name and its English spelling together on the portfolio paper", async ({ page }, info) => {
  const name = "欧阳嘉宁 Alex Chen";
  const original = JSON.parse(await readFile(new URL("../../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", import.meta.url), "utf8")) as Resume;
  original.meta.id = randomUUID();
  original.name = "虚构中英姓名版式";
  original.content.basics.fullName = name;
  original.presentation.templateId = "designer-portfolio-clay";
  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/preview`);
  const title = page.locator(".pp-sheets h1").first();
  await expect(title).toHaveText(name);
  await page.evaluate(() => document.fonts.ready);
  const lines = () => title.evaluate(heading => {
    const contents = new Map<number, string>();
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      for (let index = 0; index < text.length; index++) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const top = Math.round(range.getBoundingClientRect().top);
        contents.set(top, (contents.get(top) ?? "") + text[index]);
      }
    }
    return [...contents.entries()].sort(([a], [b]) => a - b).map(([, text]) => text.trim()).filter(Boolean);
  });
  await expect.poll(lines).toEqual(["欧阳嘉宁", "Alex Chen"]);
  await writeFile(info.outputPath("mixed-name-lines.json"), JSON.stringify(await lines(), null, 2));
  await page.screenshot({ path: info.outputPath("mixed-name-mobile.png") });
  const output = pdfText(await exportPdf(page, info, "portfolio-mixed-name-a4"));
  expect(output).toContain("欧阳嘉宁");
  expect(output).toContain("Alex Chen");
  expect(output.indexOf("欧阳嘉宁")).toBeLessThan(output.indexOf("Alex Chen"));
});
