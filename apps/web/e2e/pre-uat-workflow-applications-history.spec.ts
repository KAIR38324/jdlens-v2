import { expect, test, type Page } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { clickCollectionCommand } from "./helpers";

const APP_ID = "a0000019-0000-4000-8000-000000000019";
const EVENT_ID = "e0000019-0000-4000-8000-000000000019";
const JD_ID = "d0000019-0000-4000-8000-000000000019";
const COMPANY = "历史快照合成公司";
const POSITION = "历史快照平台工程师";
const CUSTOM_VALUE = "内部推荐-合成来源";

async function seedLinkedApplication(page: Page) {
  const now = new Date().toISOString();
  await page.evaluate(async ({ appId, eventId, jdId, company, position, now }) => {
    const deadline = Date.now() + 15_000;
    for (;;) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const required = ["applications", "applicationEvents", "jds"];
      if (required.some((name) => !db.objectStoreNames.contains(name))) {
        db.close();
        if (Date.now() > deadline) throw new Error("application/JD stores did not initialize");
        await new Promise((resolve) => setTimeout(resolve, 100));
        continue;
      }
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(required, "readwrite");
          const meta = { id: jdId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null };
          tx.objectStore("jds").put({
            ...meta,
            meta,
            title: position,
            company,
            location: null,
            sourceUrl: null,
            sourceType: "paste",
            employmentType: null,
            seniority: null,
            department: null,
            salaryRange: null,
            rawText: "合成岗位正文：负责平台工程与可靠性建设。",
            responsibilities: ["维护平台服务"],
            requirements: ["具备服务端开发经验"],
            preferredQualifications: [],
            hardSkills: ["TypeScript"],
            softSkills: [],
            education: [],
            experienceYears: null,
            languageRequirements: [],
            keywords: ["平台工程"],
            evidence: [],
            parseStatus: "raw",
            confidence: null,
            warnings: [],
          });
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
          const appMeta = { id: appId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null };
          tx.objectStore("applications").put({
            ...appMeta,
            meta: appMeta,
            company,
            position,
            location: null,
            salary: null,
            source: null,
            url: null,
            jdId,
            resumeVariantId: null,
            linkedAssetSnapshots: [{ assetType: "jd", assetId: jdId, deleted: false, title: position, company, capturedAt: now }],
            status: "applied",
            appliedAt: now,
            nextStepAt: null,
            nextStepType: null,
            priority: "medium",
            contactName: null,
            contactRole: null,
            contactInfo: null,
            notes: "合成投递历史备注",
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
  }, { appId: APP_ID, eventId: EVENT_ID, jdId: JD_ID, company: COMPANY, position: POSITION, now });
}

async function readApplication(page: Page) {
  return page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<Record<string, unknown>>((resolve, reject) => {
        const request = db.transaction("applications", "readonly").objectStore("applications").get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, APP_ID);
}

async function readCustomFieldDefinition(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<unknown>((resolve, reject) => {
        const request = db.transaction("viewConfigs", "readonly").objectStore("viewConfigs").getAll();
        request.onsuccess = () => {
          const sharedQuery = (request.result as Array<{ scope: string; name: string; filters: Record<string, unknown> }>)
            .find((row) => row.scope === "applications" && row.name === "shared-query");
          resolve(sharedQuery?.filters["cf.field_1"] ?? null);
        };
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

test("T19: custom field is backed up and linked JD deletion leaves readable application history", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/app");
  await seedLinkedApplication(page);

  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递")).toBeVisible();
  await clickCollectionCommand(page, "自定义字段", "投递设置");
  const fieldsDialog = page.getByRole("dialog", { name: "自定义字段" });
  await fieldsDialog.getByLabel("名称", { exact: true }).fill("推荐来源");
  await fieldsDialog.getByRole("button", { name: "添加" }).click();
  await expect(fieldsDialog.getByLabel("字段名称：推荐来源")).toBeVisible();
  await expect.poll(async () => readCustomFieldDefinition(page)).toBe(JSON.stringify({ label: "推荐来源", type: "text", options: [] }));
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: `打开详情：${COMPANY}` }).click();
  const detail = page.getByRole("complementary", { name: `投递详情：${COMPANY}` });
  const recommendation = detail.getByLabel("推荐来源", { exact: true });
  await recommendation.fill(CUSTOM_VALUE);
  await recommendation.blur();
  await expect(recommendation).toHaveValue(CUSTOM_VALUE);
  await expect.poll(async () => (await readApplication(page)).customFields).toMatchObject({ field_1: CUSTOM_VALUE });
  await detail.getByRole("button", { name: "关闭详情" }).click();

  // Verify the real exported archive carries both the application value and its field definition.
  await page.goto("/app/data");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出备份 ZIP" }).click();
  const download = await downloadPromise;
  const archivePath = await download.path();
  expect(archivePath).toBeTruthy();
  const archive = unzipSync(await (await import("node:fs/promises")).readFile(archivePath!));
  const manifest = JSON.parse(strFromU8(archive["manifest.json"]!)) as {
    entities: {
      applications: Array<{ meta: { id: string }; customFields: Record<string, unknown> }>;
      viewConfigs: Array<{ name: string; filters: Record<string, unknown> }>;
    };
  };
  expect(manifest.entities.applications.find((item) => item.meta.id === APP_ID)?.customFields)
    .toMatchObject({ field_1: CUSTOM_VALUE });
  const sharedQuery = manifest.entities.viewConfigs.find((item) => item.name === "shared-query");
  expect(JSON.parse(String(sharedQuery?.filters["cf.field_1"]))).toEqual({ label: "推荐来源", type: "text", options: [] });

  // Delete via the actual JD library's supported snapshot-and-detach action.
  await page.goto("/app/jds");
  const jdEntry = page.getByRole("link", { name: POSITION });
  await expect(jdEntry).toBeVisible();
  await clickCollectionCommand(page, "删除", `操作：${POSITION}`);
  const deleteDialog = page.getByRole("dialog", { name: `删除「${POSITION}」` });
  await expect(deleteDialog.getByText(/以下实体引用了这份 JD/)).toBeVisible();
  await expect(deleteDialog.getByText(new RegExp(APP_ID.slice(0, 8)))).toBeVisible();
  await deleteDialog.getByRole("button", { name: "保留资产快照后解除关联并删除" }).click();
  await expect(page.getByRole("status").filter({ hasText: "已保留资产快照、解除关联并删除 JD" })).toBeVisible();

  const storedAfterDelete = await readApplication(page) as {
    jdId: string | null;
    customFields: Record<string, unknown>;
    linkedAssetSnapshots: Array<{ assetType: string; assetId: string; deleted: boolean; title: string; company: string | null }>;
  };
  expect(storedAfterDelete.jdId).toBeNull();
  expect(storedAfterDelete.customFields).toMatchObject({ field_1: CUSTOM_VALUE });
  expect(storedAfterDelete.linkedAssetSnapshots).toContainEqual({
    assetType: "jd", assetId: JD_ID, deleted: true, title: POSITION, company: COMPANY,
    capturedAt: expect.any(String),
  });

  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递")).toBeVisible();
  await page.getByRole("button", { name: `打开详情：${COMPANY}` }).click();
  const history = page.getByRole("complementary", { name: `投递详情：${COMPANY}` });
  await expect.soft(history.getByText(/JD：已删除（快照：历史快照平台工程师 @ 历史快照合成公司）/)).toBeVisible();
  await expect(history.getByLabel("推荐来源", { exact: true })).toHaveValue(CUSTOM_VALUE);
  await history.getByRole("button", { name: "关闭详情" }).click();

  await page.reload();
  await expect(page.getByLabel("搜索投递")).toBeVisible();
  await page.getByRole("button", { name: `打开详情：${COMPANY}` }).click();
  const refreshedHistory = page.getByRole("complementary", { name: `投递详情：${COMPANY}` });
  await expect.soft(refreshedHistory.getByText(/JD：已删除（快照：历史快照平台工程师 @ 历史快照合成公司）/)).toBeVisible();
  await expect(refreshedHistory.getByLabel("推荐来源", { exact: true })).toHaveValue(CUSTOM_VALUE);
  expect(pageErrors).toEqual([]);
});
