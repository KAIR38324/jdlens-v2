import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { exportPdf, pdfText, rows, seedMaster } from "./resume-assembly-helper";

const portfolio = "https://portfolio.example.invalid/accessibilityDesignSystem/fieldInterviewNotes?ref=researchSummary&mode=expandedDetail#layoutNotes";
const notes = `https://notes.example.invalid/${"archive".repeat(39)}?view=detail#notes`;
const legacy = "https://display-only@archive.example.invalid/catalog";
const displayedOnly = "https://label.example.invalid/";
const englishName = "Amelia Chen";
const fullName = `林示例 ${englishName}`;
const company = "东岸建筑与视觉体验联合设计中心 Northwestern Sustainable Architecture and Design Research Partnership";
const unbrokenCompany = `设计工程协作组 ${"InterdisciplinaryExperienceDesignEngineeringCoordination".repeat(4)}`;

test.use({ serviceWorkers: "block" });

function longFields(paper: "A4" | "Letter", templateId: string, workTitle: string) {
  const master = mixedMaster(true);
  master.name = `长字段排版样稿 ${paper}`;
  master.content.basics.fullName = fullName;
  master.content.basics.links = [
    { label: "作品集", url: portfolio },
    { label: "研究记录", url: notes },
    { label: `较早记录 ${displayedOnly} 归档`, url: legacy },
  ];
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
    const rectangles: number[][] = [];
    const toPoints = (value: number) => value * 0.75 / scale;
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
          rectangles.push([toPoints(rect.left - box.left), toPoints(rect.top - box.top),
            toPoints(rect.right - box.left), toPoints(rect.bottom - box.top)]);
        } else {
          const bounds = rectangles.at(-1)!;
          bounds[2] = Math.max(bounds[2]!, toPoints(rect.right - box.left));
          bounds[3] = Math.max(bounds[3]!, toPoints(rect.bottom - box.top));
        }
        line += node.data.charAt(i);
      }
      from += node.length;
    }
    if (line) lines.push(line);
    return { lines, rectangles, outsidePageContent: Number((maxOutside / scale).toFixed(2)) };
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
  for (const value of [fullName, portfolio, notes, displayedOnly, legacy, work.title, last.title]) {
    expect(compactText).toContain(value.replace(/\s/g, ""));
  }
  const links = pdfLinks(bytes);
  expect(links.map(link => link.target)).toEqual([
    ...address.lines.map(() => portfolio),
    ...longAddress.lines.map(() => notes),
  ]);
  const pageHeight = paper === "A4" ? 841.89 : 792;
  const visibleBounds = [...address.rectangles, ...longAddress.rectangles];
  for (const [index, { rect }] of links.entries()) {
    const [left, bottom, right, top] = rect;
    const paperRect = [left!, pageHeight - top!, right!, pageHeight - bottom!];
    for (const [edge, value] of paperRect.entries()) {
      expect(Math.abs(value - visibleBounds[index]![edge]!)).toBeLessThan(0.15);
    }
  }
}

function pdfLinks(bytes: Buffer) {
  return [...bytes.toString("latin1").matchAll(/\/Subtype \/Link \/Rect \[([^\]]+)\][^\r\n]*\/URI <([\da-f]+)>/gi)]
    .map(([, rect, hex]) => ({ rect: rect!.split(" ").map(Number), target: Buffer.from(hex!, "hex").toString("ascii") }));
}

test("clay portfolio wraps full names and portfolio URLs naturally in desktop A4 and its PDF", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = longFields("A4", "designer-portfolio-clay", company);
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await verifyPaper(page, info, master);
});

test("opens only on request and exports the updated contact URL from standalone preview", async ({ page, context }, info) => {
  const requests: string[] = [];
  await context.route(url => url.hostname.endsWith(".invalid"), route => {
    requests.push(route.request().url());
    return route.fulfill({ body: "JDLens synthetic link destination" });
  });
  const master = longFields("A4", "classic-balance", company);
  const editor = `/app/resumes/${master.meta.id}/edit`;
  await seedMaster(page, master);
  await page.goto(editor);
  await expect(page.getByRole("link", { name: "打开链接 1（新标签页）" })).toHaveAttribute("href", portfolio);
  await expect(page.getByRole("link", { name: "打开链接 3（新标签页）" })).toHaveCount(0);
  expect(requests).toEqual([]);

  const updated = "https://studio.example.invalid/work/%E8%AE%BE%E8%AE%A1(02)?view=case%20study#notes";
  const url = page.getByLabel("URL", { exact: true }).first();
  await url.fill(updated);
  await url.press("Tab");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.basics.links?.[0]?.url).toBe(updated);
  await page.reload();
  const open = page.getByRole("link", { name: "打开链接 1（新标签页）" });
  await expect(open).toHaveAttribute("href", updated);
  expect(requests).toEqual([]);
  await open.focus();
  const [destination] = await Promise.all([page.waitForEvent("popup"), open.press("Enter")]);
  await expect(destination.getByText("JDLens synthetic link destination")).toBeVisible();
  expect(destination.url()).toBe(updated);
  expect(await destination.evaluate(() => window.opener)).toBeNull();
  await destination.close();
  await expect(url).toHaveValue(updated);
  await page.getByRole("group", { name: "链接（主页、作品、GitHub…）" }).screenshot({ path: info.outputPath("contact-editor.png") });

  await page.goto(`/app/resumes/${master.meta.id}/preview`);
  await expect(page.locator(".pp-sheets .resume-page").first()).toContainText(updated);
  const bytes = await exportPdf(page, info, "updated-contact-link-A4");
  const targets = [...new Set(pdfLinks(bytes).map(link => link.target))];
  expect(targets).toEqual([updated, notes]);
  expect(pdfText(bytes).replace(/\s/g, "")).toContain(updated);
  expect(requests).toEqual([updated.split("#")[0]]);
});

test("desktop shell checks offer HTTPS and preserve HTTP in the download", async ({ page }, info) => {
  await page.addInitScript(() => { window.jdlensDesktop = { version: 1 }; });
  const uri = "http://archive.example.invalid/portfolio";
  const master = longFields("A4", "inkline-ats", company);
  master.content.basics.links = [{ label: "作品集", url: uri }, { label: "研究记录", url: portfolio }];
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await expect(page.getByRole("link", { name: "打开链接 2（系统浏览器）" })).toHaveAttribute("href", portfolio);
  await expect(page.getByRole("link", { name: /^打开链接 1/ })).toHaveCount(0);
  await expect(page.getByText("可在下载的 PDF 中打开此链接。", { exact: true })).toBeVisible();
  const bytes = await exportPdf(page, info, "desktop-http-link-A4");
  expect([...new Set(pdfLinks(bytes).map(link => link.target))]).toEqual([uri, portfolio]);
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
