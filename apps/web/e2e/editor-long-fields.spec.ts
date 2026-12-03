import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { exportPdf, pdfText, seedMaster } from "./resume-assembly-helper";

const portfolio = "https://portfolio.example.invalid/accessibilityDesignSystem/fieldInterviewNotes?ref=researchSummary&mode=expandedDetail#layoutNotes";
const notes = `https://notes.example.invalid/${"archive".repeat(39)}?view=detail#notes`;
const englishName = "Amelia Chen";
const fullName = `林示例 ${englishName}`;
const company = "东岸建筑与视觉体验联合设计中心 Northwestern Sustainable Architecture and Design Research Partnership";
const unbrokenCompany = `设计工程协作组 ${"InterdisciplinaryExperienceDesignEngineeringCoordination".repeat(4)}`;

test.use({ serviceWorkers: "block" });

function longFields(paper: "A4" | "Letter", templateId: string, workTitle: string) {
  const master = mixedMaster(true);
  master.name = `长字段排版样稿 ${paper}`;
  master.content.basics.fullName = fullName;
  master.content.basics.links = [{ label: "作品集", url: portfolio }, { label: "研究记录", url: notes }];
  master.content.work[0]!.title = workTitle;
  master.presentation = { ...master.presentation, templateId, paper, appearance: { density: "standard" } };
  return master;
}

async function onPaper(locator: Locator, value: string) {
  return locator.evaluate((field, expected) => {
    const sheet = field.closest<HTMLElement>(".resume-page")!;
    const box = sheet.getBoundingClientRect();
    const style = getComputedStyle(sheet);
    const scale = box.width / parseFloat(style.width);
    const left = box.left + parseFloat(style.paddingLeft) * scale;
    const right = box.right - parseFloat(style.paddingRight) * scale;
    const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    const start = nodes.map(node => node.data).join("").indexOf(expected);
    if (start < 0) throw new Error(`Text is missing from paper: ${expected}`);

    const range = document.createRange();
    const lines: string[] = [];
    let lineTop = Number.NEGATIVE_INFINITY;
    let line = "";
    let maxOutside = 0;
    let from = 0;
    for (const node of nodes) {
      const end = Math.min(node.length, start + expected.length - from);
      for (let i = Math.max(0, start - from); i < end; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0) continue;
        maxOutside = Math.max(maxOutside, left - rect.left, rect.right - right);
        if (Math.abs(rect.top - lineTop) > 1) {
          if (line) lines.push(line);
          lineTop = rect.top;
          line = "";
        }
        line += node.data.charAt(i);
      }
      from += node.length;
    }
    if (line) lines.push(line);
    return { lines, outsidePageContent: Number((maxOutside / scale).toFixed(2)) };
  }, value);
}

async function verifyPaper(page: Page, info: TestInfo, master: Resume) {
  const sheets = page.locator(".pp-sheets > .resume-page");
  const header = sheets.first().locator('[data-paper-section="basics"]');
  await expect(header.locator("h1")).toHaveText(fullName);
  await page.evaluate(async () => { await document.fonts.ready; });
  const work = master.content.work[0]!;
  const last = master.content.work.at(-1)!;
  const workPaper = sheets.locator(`[data-paper-entry="${work.itemId}"]`).first();
  await expect(sheets.locator(`[data-paper-entry="${last.itemId}"]`).first()).toContainText(last.title);
  const [address, longAddress, name, organization] = await Promise.all([
    onPaper(header, portfolio), onPaper(header, notes), onPaper(header.locator("h1"), fullName), onPaper(workPaper, work.title),
  ]);
  const pages = await sheets.count();
  await writeFile(info.outputPath("long-fields.json"), JSON.stringify({ paper: master.presentation.paper, pages, address, longAddress, name, organization }, null, 2));
  await page.screenshot({ path: info.outputPath("long-fields-paper.png") });

  expect(pages).toBeGreaterThanOrEqual(2);
  expect(address.lines.length).toBeGreaterThan(1);
  expect(address.lines.slice(0, -1).every(line => /[/?&#]$/.test(line)), JSON.stringify(address.lines)).toBe(true);
  expect(longAddress.lines.length).toBeGreaterThan(2);
  expect(name.lines.some(line => line.includes(englishName)), JSON.stringify(name.lines)).toBe(true);
  for (const field of [address, longAddress, name, organization]) expect(field.outsidePageContent).toBeLessThanOrEqual(1.5);

  const paper = master.presentation.paper;
  const bytes = await exportPdf(page, info, `long-fields-${paper}`);
  const pdf = bytes.toString("latin1");
  expect([...pdf.matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(pages);
  expect(pdf).toMatch(paper === "A4" ? /\/MediaBox \[0 0 595\.28 841\.89\]/ : /\/MediaBox \[0 0 612 792\]/);
  const text = pdfText(bytes);
  expect(text).toContain(englishName);
  for (const line of [...address.lines, ...longAddress.lines]) expect(text).toContain(line);
  const compactText = text.replace(/\s/g, "");
  for (const value of [fullName, portfolio, notes, work.title, last.title]) {
    expect(compactText).toContain(value.replace(/\s/g, ""));
  }
}

test("clay portfolio wraps full names and portfolio URLs naturally in desktop A4 and its PDF", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = longFields("A4", "designer-portfolio-clay", company);
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await verifyPaper(page, info, master);
});

test.describe("touch long-field paper", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("Inkline fits long company names, multiple links and the Letter download", async ({ page }, info) => {
    const master = longFields("Letter", "inkline-ats", unbrokenCompany);
    await seedMaster(page, master);
    await page.goto(`/app/resumes/${master.meta.id}/edit`);
    await page.getByRole("button", { name: "预览", exact: true }).tap();
    await verifyPaper(page, info, master);
  });
});
