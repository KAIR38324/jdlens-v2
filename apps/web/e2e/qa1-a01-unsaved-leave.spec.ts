import { expect, test } from "@playwright/test";
import { createMasterViaWizard } from "./helpers";

test("QA1-A01: saved editor leaves without a prompt", async ({ page }) => {
  const resumeId = await createMasterViaWizard(page, { summary: "已持久化的合成摘要。" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");

  let prompts = 0;
  page.on("dialog", async (dialog) => {
    prompts += 1;
    await dialog.dismiss();
  });
  await page.getByRole("link", { name: "← 返回资产库", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/resumes$/);
  expect(prompts).toBe(0);

  await page.goto(`/app/resumes/${resumeId}/edit`);
  await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("已持久化的合成摘要。");
  await page.goto("/app/resumes");
  await expect(page).toHaveURL(/\/app\/resumes$/);
  expect(prompts).toBe(0);
});

test("QA1-A01: confirming a dirty editor Link leaves the editor", async ({ page }) => {
  await createMasterViaWizard(page, { summary: "初始合成摘要。" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  await page.getByRole("textbox", { name: "个人总结" }).fill("尚未保存的合成末次输入");
  await expect(page.locator(".rs2-save-state")).toHaveText("保存中");

  let confirmations = 0;
  page.on("dialog", async (dialog) => {
    if (dialog.type() === "confirm") confirmations += 1;
    await dialog.accept();
  });
  await page.getByRole("link", { name: "← 返回资产库", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/resumes$/);
  expect(confirmations).toBe(1);
});

test("QA1-A01: confirming dirty full-document navigation leaves the editor", async ({ page }) => {
  await createMasterViaWizard(page, { summary: "初始合成摘要。" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  await page.getByRole("textbox", { name: "个人总结" }).fill("尚未保存的整页导航输入");
  await expect(page.locator(".rs2-save-state")).toHaveText("保存中");

  let confirmations = 0;
  page.on("dialog", async (dialog) => {
    if (dialog.type() === "beforeunload") confirmations += 1;
    await dialog.accept();
  });
  await page.goto("/app/resumes");
  await expect(page).toHaveURL(/\/app\/resumes$/);
  expect(confirmations).toBe(1);
});
