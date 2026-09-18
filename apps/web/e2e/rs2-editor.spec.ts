import { expect, test, type Page } from "@playwright/test";
import { createMasterViaWizard, expectNoHorizontalOverflow } from "./helpers";

const RESUME_ID = "88888888-8888-4888-8888-888888888888";

async function seedEditorResume(page: Page) {
  await page.goto("/app/resumes");
  if (process.env.JDLENS_RS2_DIRECT_IDB_SEED === "1") {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
  await page.evaluate(async (resumeId) => {
    const now = new Date().toISOString();
    const entry = (itemId: string, title: string, subtitle: string) => ({
      itemId,
      title,
      subtitle,
      startDate: { year: 2022, month: 1 },
      endDate: null,
      current: true,
      bullets: ["主导可访问的工作台改造，并保持本地优先的数据保存语义。"],
      keywords: ["React", "TypeScript"],
      details: {},
    });
    const entity = {
      meta: { id: resumeId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
      name: "RS2 浏览器夹具",
      language: "zh-CN",
      targetRoles: ["前端工程师"],
      content: {
        basics: { fullName: "林知夏", headline: "前端工程师", email: "lin@example.invalid", phone: "13800000000", location: "上海", summary: "专注于高质量的本地优先产品体验。", links: [] },
        targetRoles: ["前端工程师"],
        work: [entry("work-1", "第一段工作经历", "产品工程师"), entry("work-2", "第二段工作经历", "前端工程师")],
        projects: [entry("project-1", "简历工作台", "负责人")],
        education: [entry("education-1", "示例大学", "计算机科学")],
        skills: [entry("skill-1", "TypeScript", "熟练")],
        certifications: [], awards: [], languages: [], customSections: [],
      },
      presentation: { templateId: "template-ats", paper: "A4", appearance: {}, sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"], hiddenSections: [] },
      completeness: { score: 0.8, missing: [], warnings: [] }, warnings: [], lastCheckedAt: null, status: "active",
    };
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("resumes", "readwrite");
        tx.objectStore("resumes").put(entity);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      };
    });
  }, RESUME_ID);
  await page.goto(`/app/resumes/${RESUME_ID}/edit`);
  await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
  await expect(page.locator(".resume-page").first()).toBeVisible();
    return;
  }

  await createMasterViaWizard(page, {
    name: "RS2 浏览器夹具",
    fullName: "林知夏",
    summary: "专注于高质量的本地优先产品体验。",
  });
  const workCard = page.locator("#editor-section-work");
  await workCard.getByRole("button", { name: "添加工作经历条目" }).click();
  await workCard.getByRole("button", { name: "添加工作经历条目" }).click();
  const companyFields = workCard.getByLabel("公司 / 组织");
  await companyFields.nth(0).fill("第一段工作经历");
  await companyFields.nth(0).press("Tab");
  await companyFields.nth(1).fill("第二段工作经历");
  await companyFields.nth(1).press("Tab");
  await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
  await expect(page.locator(".resume-page").first()).toHaveCount(1);
}

test.describe("RS2 简历编辑工作台", () => {
  test("desktop 三栏、定位、折叠与三通道排序都改变真实草稿", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 980 });
    await seedEditorResume(page);

    await expect(page.locator(".rs2-workspace")).toHaveCSS("display", "grid");
    await expect(page.getByRole("complementary", { name: "结构与校样台" })).toBeVisible();
    await expect(page.getByRole("region", { name: "实时预览滚动区" })).toBeVisible();

    await page.getByRole("button", { name: "折叠结构与校样台" }).click();
    await expect(page.getByRole("button", { name: "展开结构与校样台" })).toBeVisible();
    await page.getByRole("button", { name: "展开结构与校样台" }).click();
    await page.getByRole("button", { name: /^技能/ }).click();
    await expect(page.locator("#editor-section-skills")).toHaveClass(/rs2-focus-card/);

    const workCard = page.locator("#editor-section-work");
    await workCard.getByRole("button", { name: "折叠「工作经历」编辑卡片" }).click();
    await expect(workCard.locator(".rs2-entry")).toHaveCount(0);
    await expect(page.locator(".resume-page").first()).toContainText("第一段工作经历");
    await workCard.getByRole("button", { name: "展开「工作经历」编辑卡片" }).click();

    const entries = workCard.locator(".rs2-entry");
    await entries.nth(0).getByRole("button", { name: /拖拽或使用 Alt 加方向键调整工作经历第 1 条顺序/ }).press("Alt+ArrowDown");
    await expect(entries.nth(0)).toContainText("第二段工作经历");
    const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
    await entries.nth(0).locator(".rs2-drag-handle").dispatchEvent("dragstart", { dataTransfer });
    await entries.nth(1).dispatchEvent("dragover", { dataTransfer });
    await entries.nth(1).dispatchEvent("drop", { dataTransfer });
    await expect(entries.nth(0)).toContainText("第一段工作经历");
    await entries.nth(0).locator("details.rs2-action-menu summary").click();
    await workCard.getByRole("menuitem", { name: "下移" }).click();
    await expect(entries.nth(0)).toContainText("第二段工作经历");
    await expect(page.getByText("已保存")).toBeVisible();
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.locator("#editor-section-work .rs2-entry").first()).toContainText("第二段工作经历");

    await page.screenshot({ path: testInfo.outputPath("rs2-desktop-workbench.png"), fullPage: true });
  });

  test("tablet 抽屉与编辑/预览切换、手机快速预览无页面横向溢出", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await seedEditorResume(page);
    await page.getByRole("button", { name: "打开结构与校样台" }).click();
    await expect(page.locator(".rs2-outline-layer")).toHaveClass(/rs2-outline-layer--open/);
    await page.getByRole("button", { name: "关闭结构抽屉" }).click();
    await page.getByRole("button", { name: "预览", exact: true }).click();
    await expect(page.getByRole("region", { name: "实时预览滚动区" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath("rs2-tablet-preview.png"), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "编辑", exact: true }).click();
    await expect(page.getByText(/内容仍可编辑并保存/)).toBeHidden();
    await page.getByRole("button", { name: "预览", exact: true }).click();
    await expect(page.getByText(/内容仍可编辑并保存/)).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath("rs2-mobile-preview.png"), fullPage: true });
  });
});
