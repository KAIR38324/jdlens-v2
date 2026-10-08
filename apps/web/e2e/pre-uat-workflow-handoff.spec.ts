import { expect, test, type Page } from "@playwright/test";

const HANDOFF_ID = "a0000022-0000-4000-8000-000000000022";

async function installEnvelopeTap(page: Page) {
  await page.addInitScript(() => {
    const log: unknown[] = [];
    (window as unknown as { __handoffOut: unknown[] }).__handoffOut = log;
    window.addEventListener("message", (event) => {
      const data = event.data as { source?: string; kind?: string } | null;
      if (data?.source === "jdlens-extension" && typeof data.kind === "string") log.push(data);
    });
  });
}

async function outgoing(page: Page) {
  return page.evaluate(() => (window as unknown as { __handoffOut: { kind: string; challenge?: string }[] }).__handoffOut);
}

async function seedDeliver(page: Page, expiresAt: string) {
  await expect.poll(async () => (await outgoing(page)).find((message) => message.kind === "handoff-ready")?.challenge).toBeTruthy();
  const challenge = (await outgoing(page)).find((message) => message.kind === "handoff-ready")!.challenge!;
  await page.evaluate(({ handoffId, challenge, expiresAt }) => {
    window.postMessage({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-deliver",
      handoffId,
      challenge,
      nonce: "cd".repeat(16),
      expiresAt,
      payload: {
        captureId: "b0000022-0000-4000-8000-000000000022",
        capturedAt: "2026-08-10T08:00:00.000Z",
        sourceUrl: "https://www.zhipin.com/job_detail/pre-uat-ttl.html",
        sourceType: "site-adapter",
        adapterId: "boss",
        title: "合成岗位工程师",
        company: "Luna TTL 合成公司",
        location: "上海",
        rawText: "岗位职责：在交接确认前等待过期。",
        userConfirmed: true,
      },
    }, window.location.origin);
  }, { handoffId: HANDOFF_ID, challenge, expiresAt });
}

async function readJdRows(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains("jds")) return [];
      return await new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const request = db.transaction("jds", "readonly").objectStore("jds").getAll();
        request.onsuccess = () => resolve(request.result as Record<string, unknown>[]);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

test("T22: delivered handoff expiring before web confirmation creates no JD", async ({ page }) => {
  const startTime = new Date("2026-10-08T08:00:00.000Z");
  await page.clock.install({ time: startTime });
  await installEnvelopeTap(page);
  await page.goto(`/app/jds/handoff?handoffId=${HANDOFF_ID}`);

  const expiresAt = new Date(startTime.getTime() + 5_000).toISOString();
  await seedDeliver(page, expiresAt);
  await expect(page.getByRole("button", { name: "保存到 JD 库" })).toBeVisible();

  // Advance only the page clock: the delivered payload is valid on receipt, then expires before the user confirms.
  await page.clock.fastForward(6_000);
  await page.getByRole("button", { name: "保存到 JD 库" }).click();

  await expect(page.getByRole("heading", { name: "交接已过期" })).toBeVisible();
  await expect(page.getByRole("region", { name: "交接已过期" })).toContainText("本地没有创建任何记录");
  expect(await readJdRows(page)).toHaveLength(0);
  expect((await outgoing(page)).some((message) => message.kind === "handoff-accept")).toBe(false);
});
