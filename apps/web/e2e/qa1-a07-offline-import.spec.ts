import { expect, test, type Page } from "@playwright/test";
import { MOCK_SCENARIO_KEY, seedAiProvider } from "./helpers";

const PDF = { name: "offline-synthetic.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\nsynthetic fixture-only content\n%%EOF") };

async function checkParsedSource(page: Page) {
  await page.locator("summary").getByText("查看原文", { exact: true }).click();
  const source = page.getByRole("region", { name: "解析原文" });
  await expect(source).toBeVisible();
  await expect(source).toContainText("林示例 后端工程师 TypeScript");
}

test("QA1-A07 selected file survives offline gating; reconnect requires explicit parse", async ({ page, context }) => {
  await page.addInitScript((key) => localStorage.setItem(key, "api-03-success"), MOCK_SCENARIO_KEY);
  await page.goto("/app/resumes/import");
  await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
  const parseRequests: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/api/v2/files/resumes:parse")) parseRequests.push(request.url()); });
  await context.setOffline(true);
  await expect(page.getByText("文件导入已暂停：当前离线")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(PDF);
  const start = page.getByRole("button", { name: "开始解析" });
  await expect(start).toBeDisabled();
  await expect(page.getByRole("region", { name: "确认文件" })).toContainText(PDF.name);
  expect(parseRequests).toEqual([]);
  await context.setOffline(false);
  await expect(start).toBeEnabled();
  expect(parseRequests).toEqual([]);
  await start.click();
  await checkParsedSource(page);
  expect(parseRequests).toHaveLength(1);
});

test("QA1-A07 offline AI retry stays disabled while manual review keeps edits; reconnect does not retry", async ({ page, context }) => {
  await page.addInitScript((key) => localStorage.setItem(key, "api-03-success"), MOCK_SCENARIO_KEY);
  await page.goto("/app/resumes/import");
  await seedAiProvider(page); await page.reload();
  const structureRequests: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/api/v2/ai/resumes:structure")) structureRequests.push(request.url()); });
  await page.locator('input[type="file"]').setInputFiles(PDF);
  await page.getByRole("button", { name: "开始解析" }).click();
  // API03 scenario intentionally cannot satisfy API04, matching existing M2 fallback setup.
  const retry = page.getByRole("button", { name: "重试 AI 结构化" });
  await expect(retry).toBeVisible();
  expect(structureRequests).toHaveLength(1);
  await context.setOffline(true); await expect(retry).toBeDisabled();
  await page.getByRole("button", { name: "进入人工归类（保留原文）" }).click();
  await checkParsedSource(page);
  const name = page.getByLabel(/姓名/);
  await name.fill("离线合成姓名");
  await expect(page.getByText("进度已保存", { exact: true })).toBeVisible();
  const ai = page.getByRole("button", { name: "使用 AI 重新结构化" });
  await expect(ai).toBeDisabled();
  await context.setOffline(false); await expect(ai).toBeEnabled();
  await expect(name).toHaveValue("离线合成姓名");
  expect(structureRequests).toHaveLength(1);
  await page.evaluate((key) => localStorage.setItem(key, "api-04-stream-complete"), MOCK_SCENARIO_KEY);
  await ai.click();
  await expect(name).toHaveValue("林示例");
  expect(structureRequests).toHaveLength(2);
});
