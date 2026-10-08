import { expect, test, type Page } from "@playwright/test";
import { createMasterViaWizard } from "./helpers";

async function counts(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("jdlens-business-v2");
      open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<Record<string, number>>((resolve, reject) => {
        const names = ["resumes", "resumeVariants", "jds", "applications", "applicationEvents", "questions", "selfIntroDrafts", "mockInterviewSessions", "activities", "viewConfigs", "taskStates"];
        const tx = db.transaction(names, "readonly");
        const reads = names.map((name) => [name, tx.objectStore(name).count()] as const);
        tx.oncomplete = () => resolve(Object.fromEntries(reads.map(([name, request]) => [name, request.result])));
        tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  });
}

async function clear(page: Page) {
  await page.goto("/app/data");
  await page.getByRole("button", { name: "清除全部业务数据…" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("永久清除");
  await dialog.getByRole("button", { name: "永久清除", exact: true }).click();
  await expect(page.getByText("本设备上的业务数据已清除")).toBeVisible();
  expect(Object.values(await counts(page))).toEqual(Array(11).fill(0));
}

test("T28 clear in another tab prevents a previously saved wizard draft from recreating data", async ({ page, context }) => {
  const requests: string[] = [];
  context.on("request", (request) => { if (request.url().includes("/api/v2/ai/")) requests.push(request.url()); });
  await page.goto("/app/resumes/new");
  await page.getByLabel("母版名称").fill("SYNTH_OLD_WIZARD");
  await page.getByRole("textbox", { name: "姓名", exact: true }).fill("匿名清空检查");
  await expect(page.getByText(/草稿已保存/)).toBeVisible();
  expect((await counts(page)).taskStates).toBe(1);
  const clearing = await context.newPage();
  await clear(clearing);
  // Exercise the real old form handler after deletion. CAS must reject the
  // missing original row, including its visibility/unmount flush paths.
  await page.getByLabel("母版名称").fill("SYNTH_STALE_WRITE_AFTER_CLEAR");
  await expect(page.getByRole("alert").filter({ hasText: "本页已转为只读" })).toBeVisible();
  expect(Object.values(await counts(clearing))).toEqual(Array(11).fill(0));
  await page.close();
  await clearing.goto("/app/resumes/new");
  await expect(clearing.getByLabel("母版名称")).toHaveValue("");
  await expect(clearing.getByRole("dialog")).toHaveCount(0);
  expect(Object.values(await counts(clearing))).toEqual(Array(11).fill(0));
  expect(requests).toEqual([]);
});

test("T28 clear in another tab prevents an old editor from silently recreating its removed master", async ({ page, context }) => {
  const id = await createMasterViaWizard(page, { name: "SYNTH_OLD_EDITOR", summary: "已保存的匿名内容" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  const clearing = await context.newPage();
  await clear(clearing);
  const name = page.getByLabel("简历名称");
  // If the broadcast has already removed the form, there is no write entry;
  // otherwise invoke the stale editor's actual debounced save path.
  if (await name.isVisible()) {
    await name.fill("SYNTH_STALE_EDITOR_WRITE");
    await expect(page.locator(".rs2-save-state")).not.toHaveText("保存中");
  }
  expect(Object.values(await counts(clearing))).toEqual(Array(11).fill(0));
  page.on("dialog", (dialog) => dialog.accept());
  await page.close({ runBeforeUnload: true });
  await clearing.goto(`/app/resumes/${id}/edit`);
  await expect(clearing.getByLabel("简历名称")).toHaveCount(0);
  expect(Object.values(await counts(clearing))).toEqual(Array(11).fill(0));
});
