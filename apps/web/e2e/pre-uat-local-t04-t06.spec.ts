import { expect, test } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
import { createMasterViaWizard, MOCK_SCENARIO_KEY } from "./helpers";

const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const TEST_API_PORT = 4011;

function makeSyntheticDocx() {
  const entries = {
    "[Content_Types].xml": strToU8(
      '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>林示例 后端工程师 示例大学 计算机科学 熟悉 TypeScript 待完善项目</w:t></w:r></w:p></w:body></w:document>',
    ),
  };
  return zipSync(entries);
}

async function seedSyntheticProvider(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    const record = {
      id: "pre-uat-real-api-provider",
      providerId: "custom",
      displayName: "合成 Fastify 测试 Provider",
      baseUrl: "https://synthetic-provider.invalid/v1",
      model: "pre-uat-synthetic",
      apiKey: "sk-pre-uat-fake-only",
      isDefault: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const deadline = Date.now() + 15_000;
    const attempt = (): Promise<"done" | "retry"> => new Promise((resolve, reject) => {
      const request = indexedDB.open("jdlens-secrets-v2");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("providerConfigs")) {
          db.close();
          resolve("retry");
          return;
        }
        const tx = db.transaction("providerConfigs", "readwrite");
        tx.objectStore("providerConfigs").put(record);
        tx.oncomplete = () => { db.close(); resolve("done"); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      };
    });
    const poll = async (): Promise<void> => {
      while (Date.now() < deadline) {
        if (await attempt() === "done") return;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error("providerConfigs object store was not initialized");
    };
    return poll();
  });
}

async function readResume(page: import("@playwright/test").Page, id: string) {
  return page.evaluate(async (resumeId) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{ revision: number; summary: string; email: string | null }>((resolve, reject) => {
        const tx = db.transaction("resumes", "readonly");
        const request = tx.objectStore("resumes").get(resumeId);
        request.onsuccess = () => resolve({
          revision: request.result.meta.revision,
          summary: request.result.content.basics.summary,
          email: request.result.content.basics.email,
        });
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, id);
}

test("T04: synthetic DOCX traverses real Fastify parse and structure APIs, evidence review, and resume creation", async ({ page }) => {
  const server = await import("node:child_process");
  const net = await import("node:net");
  const path = await import("node:path");
  const apiBase = `http://127.0.0.1:${TEST_API_PORT}`;
  const root = path.resolve(process.cwd(), "../..");
  const forwardedResponses: Array<{ path: string; status: number; contractVersion: string | undefined }> = [];
  const child = server.spawn(process.execPath, [
    path.join(root, "apps/api/node_modules/tsx/dist/cli.mjs"),
    path.join(root, "apps/web/e2e/pre-uat-local/fastify-synthetic-server.ts"),
  ], {
    cwd: root,
    env: { ...process.env, PORT: String(TEST_API_PORT), API_CORS_ORIGINS: "http://127.0.0.1:3100" },
    stdio: "ignore",
    windowsHide: true,
  });
  const apiReady = async () => {
    const deadline = Date.now() + 20_000;
    while (Date.now() < deadline) {
      try {
        const socket = net.createConnection(TEST_API_PORT, "127.0.0.1");
        const open = await new Promise<boolean>((resolve) => {
          socket.once("connect", () => { socket.destroy(); resolve(true); });
          socket.once("error", () => resolve(false));
        });
        if (open) return;
      } catch { /* retry until the child binds */ }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error("synthetic Fastify test server did not become ready");
  };

  try {
    await apiReady();
    await page.route("http://127.0.0.1:4010/api/v2/**", async (route) => {
      const original = new URL(route.request().url());
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({
          status: 204,
          headers: {
            "access-control-allow-origin": "http://127.0.0.1:3100",
            "access-control-allow-methods": "GET, POST, OPTIONS",
            "access-control-allow-headers": "Accept, Authorization, Content-Type, X-Contract-Version, X-Request-Id, X-Mock-Scenario",
          },
        });
        return;
      }
      const response = await route.fetch({
        url: `${apiBase}${original.pathname}${original.search}`,
        headers: route.request().headers(),
      });
      forwardedResponses.push({
        path: original.pathname,
        status: response.status(),
        contractVersion: response.headers()["x-contract-version"],
      });
      await route.fulfill({ response });
    });
    await page.addInitScript(([key]) => localStorage.setItem(key as string, "api-03-success"), [MOCK_SCENARIO_KEY]);
    await page.goto("/app/resumes/import");
    await seedSyntheticProvider(page);
    await page.reload();
    await page.locator('input[type="file"]').setInputFiles({ name: "pre-uat-synthetic.docx", mimeType: DOCX_TYPE, buffer: Buffer.from(makeSyntheticDocx()) });
    await page.getByRole("button", { name: "开始解析" }).click();

    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible({ timeout: 20_000 });
    await page.locator("summary").filter({ hasText: /^查看原文$/ }).click();
    await expect(page.getByLabel("解析原文", { exact: true })).toContainText("林示例 后端工程师 示例大学 计算机科学 熟悉 TypeScript 待完善项目");
    await expect(page.getByLabel(/姓名/)).toHaveValue("林示例");
    const evidence = page.getByRole("region", { name: "字段出处" });
    await expect(evidence).toContainText("林示例 后端工程师 示例大学 计算机科学 熟悉 TypeScript 待完善项目");
    const unclassified = page.getByRole("region", { name: "待归类片段" });
    await expect(page.getByLabel("教育经历 1 学校")).toHaveValue("示例大学");
    await expect(page.getByLabel("技能 1 技能或技能组")).toHaveValue("TypeScript");
    await expect(unclassified).toContainText("待完善项目");
    await unclassified.locator("summary").click();
    const includeFragment = unclassified.getByRole("button", { name: "并入附加信息" });
    await includeFragment.click();
    await expect(includeFragment).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "确认并创建母版" })).toBeEnabled();

    await page.getByRole("button", { name: "确认并创建母版" }).click();
    await page.waitForURL(/\/app\/resumes\/[^/]+\/edit/, { timeout: 20_000 });
    await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("熟悉 TypeScript");
    const rows = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        return await new Promise<{ count: number; names: string[] }>((resolve, reject) => {
          const tx = db.transaction("resumes", "readonly");
          const request = tx.objectStore("resumes").getAll();
          request.onsuccess = () => resolve({ count: request.result.length, names: request.result.map((row) => row.name) });
          request.onerror = () => reject(request.error);
        });
      } finally { db.close(); }
    });
    expect(rows.count).toBe(1);
    expect(rows.names[0]).toBe("pre-uat-synthetic");
    expect(forwardedResponses.map(({ path: apiPath }) => apiPath)).toEqual([
      "/api/v2/files/resumes:parse",
      "/api/v2/ai/resumes:structure",
    ]);
    expect(forwardedResponses.every(({ status, contractVersion }) => status === 200 && contractVersion === "2.0.0")).toBe(true);
  } finally {
    child.kill();
  }
});

test("T06: two editor fields persist together after confirmed save, reload, and reopening the tab", async ({ context, page }) => {
  const resumeId = await createMasterViaWizard(page, { summary: "初始持久化摘要。" });
  const before = await readResume(page, resumeId);
  const summary = "T06 保存后刷新和重开应保持的摘要";
  const email = "t06-saved@example.invalid";

  await page.getByRole("textbox", { name: "个人总结" }).fill(summary);
  await page.getByRole("textbox", { name: "邮箱" }).fill(email);
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存", { timeout: 10_000 });
  const saved = await readResume(page, resumeId);
  expect(saved.revision).toBeGreaterThan(before.revision);
  expect(saved.summary).toBe(summary);
  expect(saved.email).toBe(email);

  await page.reload();
  await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue(summary);
  await expect(page.getByRole("textbox", { name: "邮箱" })).toHaveValue(email);
  const reopened = await context.newPage();
  await reopened.goto(`/app/resumes/${resumeId}/edit`);
  await expect(reopened.getByRole("textbox", { name: "个人总结" })).toHaveValue(summary);
  await expect(reopened.getByRole("textbox", { name: "邮箱" })).toHaveValue(email);
  const final = await readResume(reopened, resumeId);
  expect(final).toEqual(saved);
});
