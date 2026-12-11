import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { exportPdf, pdfText, seedMaster } from "./resume-assembly-helper";

function longResume(): Resume {
  const resume = JSON.parse(readFileSync(new URL("../../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", import.meta.url), "utf8")) as Resume;
  resume.meta.id = "dd330000-0000-4000-8000-000000000001";
  resume.name = "分页边界虚构长稿";
  resume.content.basics.fullName = "林𠅤 Alex Lin";
  resume.content.basics.links = [{ label: "项目作品", url: "https://example.invalid/portfolio/translation-review/field-validation?section=delivery&milestone=december#handoff" }];
  resume.content.basics.summary = "核对𬀩与项目资料，记录交付过程。Group handoff notes and acceptance criteria.";
  const base = resume.content.work[0]!;
  resume.content.work = Array.from({ length: 11 }, (_, i) => ({
    ...base,
    itemId: `e2210000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    title: i === 7 ? "联合交付 PlatformValidationAndReleaseReadinessReviewCompany" : `虚构交付项目 ${i + 1}`,
    bullets: Array.from({ length: 6 }, (_, j) => `FLOW${String(i * 6 + j + 1).padStart(2, "0")} 核对项目材料、团队交付记录与归档步骤。 Reviewed requirements and recorded the handoff evidence.`),
  }));
  resume.content.projects = [{ ...resume.content.work[7]!, bullets: ["SAMEIDPROJECT 同名且同 ID 的项目独立保留。"] }];
  resume.presentation = { ...resume.presentation, templateId: "inkline-ats", paper: "A4", sectionOrder: ["basics", "summary", "work", "projects", "education", "skills"], hiddenSections: [], appearance: { density: "standard", fontSize: 14, margin: 16 } };
  return resume;
}

test("fractional capacity never blocks a movable section; real PDFs preserve all facts", async ({ page }, info) => {
  const resume = longResume();
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedMaster(page, resume);
  await page.goto(`/app/resumes/${resume.meta.id}/preview`);
  const template = page.getByRole("combobox", { name: "模板预览" });
  const paper = page.locator("select").nth(1);
  for (const [templateId, size] of [["inkline-ats", "Letter"], ["inkline-ats", "A4"], ["arch-blueprint", "Letter"]]) {
    await template.selectOption(templateId!);
    await paper.selectOption(size!);
    await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeEnabled({ timeout: 30000 });
    await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
    const bytes = await exportPdf(page, info, `${templateId}-${size}`);
    const text = pdfText(bytes).replace(/\n/g, "");
    for (let i = 1; i <= 66; i++) expect(text).toContain(`FLOW${String(i).padStart(2, "0")}`);
    expect(text).toContain("SAMEIDPROJECT");
    expect(text).toContain("TypeScript");
  }
});

test("a genuinely oversized indivisible bullet still blocks export", async ({ page }) => {
  const resume = longResume();
  resume.content.work = [{ ...resume.content.work[0]!, bullets: [Array.from({ length: 180 }, (_, i) => `第 ${i + 1} 项职责的详细说明与量化结果记录`).join("，")] }];
  await seedMaster(page, resume);
  await page.goto(`/app/resumes/${resume.meta.id}/preview`);
  await expect(page.getByText(/阻断问题待处理/)).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeDisabled();
});
