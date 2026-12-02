import { expect, test, type Page } from "@playwright/test";
import type { Resume } from "@jdlens/contract-client/generated";

async function masters(page: Page): Promise<Resume[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("jdlens-business-v2");
      open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<Resume[]>((resolve, reject) => {
        const request = db.transaction("resumes", "readonly").objectStore("resumes").getAll();
        request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  });
}

test("T01/T02 fresh profile enters without AI and recovers a campus project with corrected field errors", async ({ page, context }) => {
  const aiCalls: string[] = [];
  context.on("request", (request) => { if (request.url().includes("/api/v2/ai/")) aiCalls.push(request.url()); });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("每一次投递");
  await page.getByRole("link", { name: "立即开始", exact: true }).first().click();
  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("link", { name: "新建母版简历", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/resumes\/new$/);
  await page.getByLabel("母版名称").fill("合成校招项目母版");
  const preview = page.getByRole("region", { name: "简历预览", exact: true });
  const previewPages = preview.locator(".pp-sheets .resume-page");
  await expect(preview.getByText("版式示例", { exact: true })).toBeVisible();
  await expect(previewPages.first()).toContainText("林晓");
  await page.getByRole("radio", { name: /技档清单/ }).check();
  await expect(previewPages.first().locator('[data-resume-surface="dark"]').first()).toBeVisible();
  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
  await expect(previewPages.first()).toHaveAttribute("data-paper", "Letter");
  await expect(page.getByRole("alert").filter({ hasText: "姓名为必填项" })).toBeVisible();
  await page.getByRole("textbox", { name: "姓名", exact: true }).fill("合成校招用户");
  await expect(preview.getByText("当前草稿", { exact: true })).toBeVisible();
  await expect(previewPages.first()).toContainText("合成校招用户");
  await expect(previewPages.first()).not.toContainText("林晓");
  await page.getByRole("button", { name: "下一步", exact: true }).click();
  const noWork = page.getByRole("checkbox", { name: /我暂时没有工作经历/ });
  const employer = page.getByRole("textbox", { name: "公司 / 组织", exact: true });
  await noWork.uncheck();
  await expect(employer).toBeVisible();
  await expect(page.getByText(/草稿已保存/)).toBeVisible();
  await page.reload();
  await page.getByRole("dialog").getByRole("button", { name: "继续上次草稿" }).click();
  await expect(noWork).not.toBeChecked();
  await expect(employer).toHaveValue("");
  await noWork.check();
  await expect(page.getByText("已声明暂无工作经历。下一步请重点填写项目经历。")).toBeVisible();
  await page.getByRole("button", { name: "下一步", exact: true }).click();
  await page.getByRole("button", { name: "添加项目", exact: true }).click();
  await page.getByLabel("项目名称").fill("匿名课程项目");
  await page.getByLabel("要点（每行一条）").fill("独立实现合成数据的本地检索和回归检查");
  await page.getByLabel("开始时间", { exact: true }).selectOption("2024");
  await page.getByLabel("结束时间", { exact: true }).selectOption("2023");
  await expect(page.getByRole("alert").filter({ hasText: "结束时间早于开始时间" })).toBeVisible();
  await expect(page.getByText(/草稿已保存/)).toBeVisible();
  // Reopen only after the explicit save receipt, without sharing page memory.
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto("/app/resumes/new");
  const restore = reopened.getByRole("dialog");
  await expect(restore).toBeVisible();
  await restore.getByRole("button", { name: "继续上次草稿" }).click();
  await expect(reopened.getByText(/第 3 \/ 7 步/)).toBeVisible();
  await expect(reopened.getByLabel("项目名称")).toHaveValue("匿名课程项目");
  await expect(reopened.getByLabel("要点（每行一条）")).toHaveValue("独立实现合成数据的本地检索和回归检查");
  await expect(reopened.getByLabel("开始时间", { exact: true })).toHaveValue("2024");
  await expect(reopened.getByLabel("结束时间", { exact: true })).toHaveValue("2023");
  await expect(reopened.getByRole("alert").filter({ hasText: "结束时间早于开始时间" })).toBeVisible();
  expect(await masters(reopened)).toHaveLength(0);
  await reopened.getByLabel("结束时间", { exact: true }).selectOption("2025");
  await expect(reopened.getByRole("alert").filter({ hasText: "结束时间早于开始时间" })).toHaveCount(0);
  await reopened.getByRole("button", { name: "下一步", exact: true }).click();
  await reopened.getByRole("button", { name: "添加教育经历" }).click();
  await reopened.getByLabel("学校").fill("匿名示例大学");
  await reopened.getByRole("button", { name: "下一步", exact: true }).click();
  await reopened.getByRole("button", { name: "添加技能" }).click();
  await reopened.getByLabel("技能或技能组").fill("TypeScript");
  await reopened.getByRole("button", { name: "下一步", exact: true }).click();
  await reopened.getByRole("button", { name: "下一步", exact: true }).click();
  await expect(reopened.getByRole("region", { name: "完成度与摘要" })).toContainText("校招 / 项目优先");
  const finalPreview = reopened.getByRole("region", { name: "简历预览", exact: true });
  await expect(finalPreview.locator(".pp-sheets")).toContainText("匿名课程项目");
  await reopened.getByRole("button", { name: "创建母版并进入编辑器" }).click();
  await expect(reopened).toHaveURL(/\/app\/resumes\/[^/]+\/edit$/);
  const saved = await masters(reopened);
  expect(saved).toHaveLength(1);
  expect(saved[0]!.name).toBe("合成校招项目母版");
  expect(saved[0]!.content.work).toEqual([]);
  expect(saved[0]!.presentation).toMatchObject({ templateId: "stack-ledger", paper: "Letter" });
  expect(saved[0]!.content.projects).toHaveLength(1);
  expect(saved[0]!.content.projects[0]!.title).toBe("匿名课程项目");
  expect(saved[0]!.content.projects[0]!.endDate).toEqual({ year: 2025 });
  await reopened.reload();
  await expect(reopened.getByLabel("简历名称")).toHaveValue("合成校招项目母版");
  expect(await masters(reopened)).toEqual(saved);
  expect(aiCalls).toEqual([]);
});
