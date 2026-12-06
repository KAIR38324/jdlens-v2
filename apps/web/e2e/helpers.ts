import { expect, type Locator, type Page } from "@playwright/test";

export async function clickCollectionCommand(scope: Locator | Page, action: string, trigger: string | RegExp = /^操作：/) {
  await scope.getByRole("button", { name: trigger, exact: typeof trigger === "string" }).click();
  await scope.getByRole("button", { name: action, exact: true }).click();
}

/** localStorage key consumed by the web runtime for mock scenario selection. */
export const MOCK_SCENARIO_KEY = "jdlens.mockScenario";

/**
 * Seeds a default AI provider directly into the secrets IndexedDB
 * (`jdlens-secrets-v2` / providerConfigs). The M1 UI has no AI settings
 * screen (that ships with F12 in M2), so E2E primes the vault the same way
 * the gateway would. Call AFTER the first page load created the database,
 * then reload so the wizard re-checks AI availability.
 */
export async function seedAiProvider(page: Page) {
  // Poll-and-put inside ONE evaluate: between separate evaluate calls Dexie's
  // two-phase migration may still be rebuilding the database, so the store
  // check and the put must happen in the same open() callback to be race-free.
  await page.evaluate(async () => {
    const record = {
      id: "e2e-provider",
      providerId: "custom",
      displayName: "E2E Mock Provider",
      baseUrl: "http://127.0.0.1:4010",
      model: "mock-model",
      apiKey: "sk-e2e",
      isDefault: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const deadline = Date.now() + 15000;
    for (;;) {
      const status = await new Promise<"done" | "retry">((resolve, reject) => {
        // No explicit version: the app's Dexie instance owns the schema.
        const open = indexedDB.open("jdlens-secrets-v2");
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("providerConfigs")) {
            db.close();
            resolve("retry");
            return;
          }
          const tx = db.transaction("providerConfigs", "readwrite");
          tx.objectStore("providerConfigs").put(record);
          tx.oncomplete = () => {
            db.close();
            resolve("done");
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
        open.onerror = () => reject(open.error);
        open.onblocked = () => resolve("retry");
      });
      if (status === "done") return;
      if (Date.now() > deadline) {
        throw new Error("providerConfigs store never appeared — wizard page did not init secrets vault");
      }
      await new Promise((r) => setTimeout(r, 100));
    }
  });
}

/**
 * Dismiss the resumable-draft dialog if it appears, so each test starts the
 * wizard from a clean step 1.
 */
export async function dismissDraftDialog(page: Page) {
  const dialog = page.getByRole("dialog");
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole("button", { name: "丢弃草稿，重新开始" }).click();
  }
}

/**
 * Drives the seven-step wizard end-to-end WITHOUT any AI: step 1 identity,
 * empty work (allowed), one education entry, one skill, then finish.
 * Lands on the editor route and returns the new resume id.
 */
export async function createMasterViaWizard(
  page: Page,
  options: { name?: string; fullName?: string; summary?: string } = {},
): Promise<string> {
  const name = options.name ?? "E2E 母版";
  const fullName = options.fullName ?? "测试用户";
  await page.goto("/app/resumes/new");
  await dismissDraftDialog(page);

  // Step 1: 目标与基本信息
  await page.getByLabel("母版名称").fill(name);
  await page.getByLabel("姓名").fill(fullName);
  if (options.summary) {
    await page.getByRole("textbox", { name: "个人总结", exact: true }).fill(options.summary);
  }
  await page.getByRole("button", { name: "下一步" }).click();

  // Step 2: 工作经历（留空合法 — 校招/项目优先结构）
  await page.getByRole("button", { name: "下一步" }).click();
  // Step 3: 项目经历（留空）
  await page.getByRole("button", { name: "下一步" }).click();

  // Step 4: 教育经历（至少一条）
  await page.getByRole("button", { name: "添加教育经历" }).click();
  await page.getByLabel(/学校/).fill("示例大学");
  await page.getByRole("button", { name: "下一步" }).click();

  // Step 5: 技能（至少一条）
  await page.getByRole("button", { name: "添加技能" }).click();
  await page.getByLabel(/技能或技能组/).fill("TypeScript");
  await page.getByRole("button", { name: "下一步" }).click();

  // Step 6: 其他（留空）
  await page.getByRole("button", { name: "下一步" }).click();

  // Step 7: 完成
  await page.getByRole("button", { name: "创建母版并进入编辑器" }).click();
  await page.waitForURL(/\/app\/resumes\/[^/]+\/edit/);
  const url = page.url();
  const match = url.match(/\/app\/resumes\/([^/]+)\/edit/);
  expect(match).toBeTruthy();
  return match![1]!;
}

/** Asserts no page-level horizontal overflow (F01/F05 responsive gate). */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

/** Collects console errors; call assertNoConsoleErrors at test end. */
export function watchConsoleErrors(page: Page): { errors: string[] } {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  return { errors };
}

/**
 * Reads the in-progress wizardDraft taskId from the business IndexedDB.
 * Returns null when no draft row exists yet (autosave may still be pending).
 */
export async function readWizardDraftTaskId(page: Page): Promise<string | null> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<string | null>((resolve, reject) => {
        const tx = db.transaction("taskStates", "readonly");
        const request = tx.objectStore("taskStates").getAll();
        request.onsuccess = () => {
          const row = (request.result as { id: string; kind: string }[]).find(
            (r) => r.kind === "wizardDraft",
          );
          resolve(row?.id ?? null);
        };
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

/** Polls until the wizardDraft row has been autosaved; returns its taskId. */
export async function waitForWizardDraftTaskId(page: Page, timeout = 15000): Promise<string> {
  let taskId: string | null = null;
  await expect
    .poll(async () => {
      taskId = await readWizardDraftTaskId(page);
      return taskId;
    }, { timeout })
    .not.toBeNull();
  if (!taskId) throw new Error("wizardDraft taskState 未在自动保存后出现");
  return taskId;
}
