import { expect, test, type Page } from "@playwright/test";

const APP_ID = "a0000018-0000-4000-8000-000000000018";
const COMPANY = "Luna 合成投递";

async function seedApplication(page: Page) {
  const now = new Date().toISOString();
  const eventId = "e0000018-0000-4000-8000-000000000018";
  await page.evaluate(async ({ now, eventId, appId, company }) => {
    const deadline = Date.now() + 15_000;
    for (;;) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      if (!db.objectStoreNames.contains("applications") || !db.objectStoreNames.contains("applicationEvents")) {
        db.close();
        if (Date.now() > deadline) throw new Error("applications/applicationEvents stores did not initialize");
        await new Promise((resolve) => setTimeout(resolve, 100));
        continue;
      }
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(["applications", "applicationEvents"], "readwrite");
        const event = {
          meta: { id: eventId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
          applicationId: appId,
          type: "created",
          occurredAt: now,
          title: "创建投递",
          note: "",
          fromStatus: null,
          toStatus: "applied",
          source: "manual",
        };
        const meta = { id: appId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null };
        tx.objectStore("applications").put({
          ...meta,
          meta,
          company,
          position: "测试工程师",
          location: null,
          salary: null,
          source: null,
          url: null,
          jdId: null,
          resumeVariantId: null,
          linkedAssetSnapshots: [],
          status: "applied",
          appliedAt: now,
          nextStepAt: null,
          nextStepType: null,
          priority: "medium",
          contactName: null,
          contactRole: null,
          contactInfo: null,
          notes: "",
          tags: [],
          customFields: {},
          events: [event],
        });
        tx.objectStore("applicationEvents").put({ ...event, ...event.meta });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        });
        return;
      } finally {
        db.close();
      }
    }
  }, { now, eventId, appId: APP_ID, company: COMPANY });
}

async function readApplication(page: Page) {
  return page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{ nextStepAt: string | null; nextStepType: string | null; events: { type: string; title: string }[] }>((resolve, reject) => {
        const request = db.transaction("applications", "readonly").objectStore("applications").get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, APP_ID);
}

async function tabUntil(page: Page, target: string) {
  for (let count = 0; count < 120; count += 1) {
    const focused = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      if (!active) return [];
      const labels = (active as HTMLInputElement).labels;
      return [active.getAttribute("aria-label"), active.textContent?.trim(), ...(labels ? Array.from(labels, (label) => label.textContent?.trim()) : [])]
        .filter((value): value is string => Boolean(value));
    });
    if (focused.some((value) => value === target || value.includes(target))) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab traversal did not reach ${target}`);
}

test("T18: calendar next step is shared across views and refresh without duplicate events", async ({ page }) => {
  await page.goto("/app");
  await seedApplication(page);
  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递")).toBeVisible();

  await page.getByRole("tab", { name: "日历" }).click();
  const date = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  await page.getByRole("button", { name: `${date}：设定下一步` }).focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: `设定下一步（${date}）` });
  await dialog.getByRole("combobox", { name: "投递" }).selectOption(APP_ID);
  await dialog.getByRole("combobox", { name: "类型" }).selectOption("interview");
  await dialog.getByRole("button", { name: "保存" }).click();

  await expect(page.getByRole("button", { name: `下一步（面试）：${COMPANY} · 测试工程师` })).toBeVisible();
  let stored = await readApplication(page);
  expect(stored.nextStepAt?.slice(0, 10)).toBe(date);
  expect(stored.nextStepType).toBe("interview");
  expect(stored.events.filter((event) => event.type === "follow_up" && event.title === "设定下一步：interview")).toHaveLength(1);

  await page.getByRole("tab", { name: "统计" }).click();
  await page.getByRole("tab", { name: "表格" }).click();
  await expect(page.getByRole("button", { name: `打开详情：${COMPANY}` })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("搜索投递")).toBeVisible();
  stored = await readApplication(page);
  expect(stored.nextStepAt?.slice(0, 10)).toBe(date);
  expect(stored.events.filter((event) => event.type === "follow_up" && event.title === "设定下一步：interview")).toHaveLength(1);
});

test("T30: keyboard-only calendar next-step creation persists the application event", async ({ page }) => {
  await page.goto("/app");
  await seedApplication(page);
  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递")).toBeVisible();

  await page.getByRole("tab", { name: "日历" }).focus();
  await page.keyboard.press("Enter");
  const date = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  await tabUntil(page, `${date}：设定下一步`);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: `设定下一步（${date}）` })).toBeVisible();

  await tabUntil(page, "投递");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await tabUntil(page, "保存");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("status").filter({ hasText: "已设定下一步" })).toBeVisible();
  const stored = await readApplication(page);
  expect(stored.nextStepAt?.slice(0, 10)).toBe(date);
  expect(stored.nextStepType).toBe("follow_up");
  expect(stored.events.filter((event) => event.type === "follow_up")).toHaveLength(1);
});
