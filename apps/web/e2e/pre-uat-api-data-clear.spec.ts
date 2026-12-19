import { expect, test, type Page } from "@playwright/test";
import { createMasterViaWizard } from "./helpers";

const FAKE_KEY = "SYNTH_T28_KEY_7c91e4";
const CONFIG_NAME = "T28 合成密钥配置";
const MODEL_ID = "t28-synthetic-model";
const CLEAR_CONFIRMATION_WORD = "永久清除";

const BUSINESS_COLLECTIONS = [
  "resumes",
  "resumeVariants",
  "jds",
  "applications",
  "applicationEvents",
  "questions",
  "selfIntroDrafts",
  "mockInterviewSessions",
  "activities",
  "viewConfigs",
] as const;

async function seedRelatedJdVariantApplication(page: Page, resumeId: string) {
  return page.evaluate(async ({ resumeId, modelId }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const now = new Date().toISOString();
      const makeMeta = () => ({
        id: crypto.randomUUID(),
        schemaVersion: "2.0.0",
        revision: 1,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      });
      const jdMeta = makeMeta();
      const jd = {
        meta: jdMeta,
        title: "T28 合成岗位",
        company: "T28 合成公司",
        location: null,
        sourceUrl: null,
        sourceType: "paste",
        employmentType: null,
        seniority: null,
        department: null,
        salaryRange: null,
        rawText: "SYNTH_T28_JD_BODY",
        responsibilities: [],
        requirements: [],
        preferredQualifications: [],
        hardSkills: [],
        softSkills: [],
        education: [],
        experienceYears: null,
        languageRequirements: [],
        keywords: [],
        evidence: [],
        parseStatus: "raw",
        confidence: 0,
        warnings: [],
      };
      const variantMeta = makeMeta();
      const variant = {
        meta: variantMeta,
        parentResumeId: resumeId,
        targetJdId: jdMeta.id,
        name: "T28 合成定向简历",
        content: {
          basics: { fullName: "T28 合成用户", summary: "SYNTH_T28_VARIANT_BODY" },
          work: [],
          projects: [],
          education: [],
          skills: [],
        },
        presentation: {
          templateId: "classic",
          paper: "A4",
          appearance: {},
          sectionOrder: [],
          hiddenSections: [],
        },
        generationMeta: {
          generatedAt: now,
          providerId: "synthetic-provider",
          model: modelId,
          promptVersion: "t28-synthetic-prompt",
          strategySummary: "T28 清空流程夹具",
          sourceResumeVersion: "1",
        },
        acceptedChangeIds: [],
        rejectedChangeIds: [],
        versionLabel: "T28-v1",
        exportHistory: [],
      };
      const applicationMeta = makeMeta();
      const application = {
        meta: applicationMeta,
        company: "T28 合成公司",
        position: "T28 合成岗位",
        location: null,
        salary: null,
        source: "pre-uat-synthetic",
        url: null,
        jdId: jdMeta.id,
        resumeVariantId: variantMeta.id,
        linkedAssetSnapshots: [],
        status: "saved",
        appliedAt: null,
        nextStepAt: null,
        nextStepType: null,
        priority: "unknown",
        contactName: null,
        contactRole: null,
        contactInfo: null,
        notes: "SYNTH_T28_APPLICATION_NOTE",
        tags: [],
        customFields: { source: "pre-uat-synthetic" },
        events: [],
      };
      const toRow = (entity: { meta: typeof jdMeta }) => ({ ...entity, ...entity.meta });
      const tx = db.transaction(["jds", "resumeVariants", "applications"], "readwrite");
      tx.objectStore("jds").put({ ...toRow(jd), sourceUrlHash: "" });
      tx.objectStore("resumeVariants").put(toRow(variant));
      tx.objectStore("applications").put(toRow(application));
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error("synthetic entity seed aborted"));
      });
      return {
        resumeId,
        jdId: jdMeta.id,
        variantId: variantMeta.id,
        applicationId: applicationMeta.id,
      };
    } finally {
      db.close();
    }
  }, { resumeId, modelId: MODEL_ID });
}

async function readBusinessSnapshot(page: Page) {
  return page.evaluate(async (collections) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{
        counts: Record<string, number>;
        resumeIds: string[];
        jdIds: string[];
        variants: { id: string; parentResumeId: string; targetJdId: string }[];
        applications: { id: string; jdId: string; resumeVariantId: string; notes: string }[];
        taskStateCount: number;
      }>((resolve, reject) => {
        const storeNames = [...collections, "taskStates"];
        const tx = db.transaction(storeNames, "readonly");
        const counts: Record<string, number> = {};
        const reads = new Map<string, IDBRequest<unknown[]>>();
        for (const name of collections) {
          reads.set(name, tx.objectStore(name).getAll());
        }
        const taskStates = tx.objectStore("taskStates").getAll();
        tx.oncomplete = () => {
          const rows = Object.fromEntries([...reads].map(([name, request]) => [name, request.result]));
          const resumes = rows.resumes as { id: string }[];
          const jds = rows.jds as { id: string }[];
          const variants = rows.resumeVariants as { id: string; parentResumeId: string; targetJdId: string }[];
          const applications = rows.applications as { id: string; jdId: string; resumeVariantId: string; notes: string }[];
          for (const name of collections) counts[name] = (rows[name] as unknown[]).length;
          resolve({
            counts,
            resumeIds: resumes.map(({ id }) => id).sort(),
            jdIds: jds.map(({ id }) => id).sort(),
            variants: variants.map(({ id, parentResumeId, targetJdId }) => ({ id, parentResumeId, targetJdId })),
            applications: applications.map(({ id, jdId, resumeVariantId, notes }) => ({ id, jdId, resumeVariantId, notes })),
            taskStateCount: taskStates.result.length,
          });
        };
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error("business snapshot transaction aborted"));
      });
    } finally {
      db.close();
    }
  }, [...BUSINESS_COLLECTIONS]);
}

async function readSyntheticKeyState(page: Page) {
  return page.evaluate(async ({ sentinel }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-secrets-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{ keyMatches: boolean; preview: string | null; found: boolean }>((resolve, reject) => {
        const tx = db.transaction("providerConfigs", "readonly");
        const request = tx.objectStore("providerConfigs").getAll() as IDBRequest<
          { apiKey: string; displayName: string }[]
        >;
        request.onsuccess = () => {
          const record = request.result.find(({ displayName }) => displayName === "T28 合成密钥配置");
          resolve({
            found: Boolean(record),
            keyMatches: record?.apiKey === sentinel,
            preview: record ? `••••${record.apiKey.slice(-4)}` : null,
          });
        };
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, { sentinel: FAKE_KEY });
}

async function createSyntheticKeyThroughSettings(page: Page) {
  await page.goto("/app/settings");
  await page.getByRole("button", { name: "新增配置" }).click();
  const picker = page.getByRole("dialog");
  await picker.getByRole("button", { name: /自定义（OpenAI 兼容端点）/ }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel(/配置名称/).fill(CONFIG_NAME);
  await editor.getByLabel(/Base URL/).fill("https://provider.example.test/v1");
  await editor.getByLabel(/模型 ID/).fill(MODEL_ID);
  await editor.getByLabel(/API Key/).fill(FAKE_KEY);
  await editor.getByRole("button", { name: "保存", exact: true }).click();
  const card = page.getByRole("listitem").filter({ hasText: CONFIG_NAME });
  await expect(card).toBeVisible();
  await expect(card.getByText(/••••/)).toBeVisible();
  expect(page.url()).not.toContain(FAKE_KEY);
  expect(await page.content()).not.toContain(FAKE_KEY);
  expect(await readSyntheticKeyState(page)).toEqual({
    found: true,
    keyMatches: true,
    preview: `••••${FAKE_KEY.slice(-4)}`,
  });
}

test("T28 清除业务数据：取消保持关联图，确认后刷新为空且 Key 按告知保留", async ({ page }) => {
  const resumeId = await createMasterViaWizard(page, {
    name: "T28 合成母版",
    fullName: "T28 合成候选人",
    summary: "SYNTH_T28_MASTER_SUMMARY",
  });
  const ids = await seedRelatedJdVariantApplication(page, resumeId);
  await createSyntheticKeyThroughSettings(page);

  await page.goto("/app/data");
  const before = await readBusinessSnapshot(page);
  expect(before.counts.resumes).toBe(1);
  expect(before.counts.jds).toBe(1);
  expect(before.counts.resumeVariants).toBe(1);
  expect(before.counts.applications).toBe(1);
  expect(before.resumeIds).toEqual([ids.resumeId]);
  expect(before.jdIds).toEqual([ids.jdId]);
  expect(before.variants).toEqual([{ id: ids.variantId, parentResumeId: ids.resumeId, targetJdId: ids.jdId }]);
  expect(before.applications).toEqual([{
    id: ids.applicationId,
    jdId: ids.jdId,
    resumeVariantId: ids.variantId,
    notes: "SYNTH_T28_APPLICATION_NOTE",
  }]);

  await page.getByRole("button", { name: "清除全部业务数据…" }).click();
  const cancelDialog = page.getByRole("dialog");
  await expect(cancelDialog).toContainText("删除本设备上的全部业务数据与任务状态");
  await expect(cancelDialog).toContainText("API Key 保存在独立密钥库，不受此操作影响");
  await cancelDialog.getByRole("button", { name: "取消" }).click();
  await expect(cancelDialog).toBeHidden();
  expect(await readBusinessSnapshot(page)).toEqual(before);
  expect(await readSyntheticKeyState(page)).toMatchObject({ found: true, keyMatches: true });

  await page.getByRole("button", { name: "清除全部业务数据…" }).click();
  const confirmDialog = page.getByRole("dialog");
  await expect(confirmDialog).toContainText("API Key 保存在独立密钥库，不受此操作影响");
  const confirmWordField = confirmDialog.getByRole("textbox");
  const hasTypedConfirmation = (await confirmWordField.count()) === 1;
  const clearButton = confirmDialog.getByRole("button", { name: CLEAR_CONFIRMATION_WORD });
  if (hasTypedConfirmation) {
    await expect(clearButton).toBeDisabled();
    await confirmWordField.fill(CLEAR_CONFIRMATION_WORD);
    await expect(clearButton).toBeEnabled();
  }
  await clearButton.click();
  await expect(page.getByText("本设备上的业务数据已清除")).toBeVisible();
  expect(await readSyntheticKeyState(page)).toMatchObject({ found: true, keyMatches: true });

  await page.reload();
  const afterRefresh = await readBusinessSnapshot(page);
  expect(Object.values(afterRefresh.counts).every((count) => count === 0)).toBe(true);
  expect(afterRefresh.resumeIds).toEqual([]);
  expect(afterRefresh.jdIds).toEqual([]);
  expect(afterRefresh.variants).toEqual([]);
  expect(afterRefresh.applications).toEqual([]);
  expect(afterRefresh.taskStateCount).toBe(0);

  await page.goto("/app/settings");
  const keyCard = page.getByRole("listitem").filter({ hasText: CONFIG_NAME });
  await expect(keyCard).toBeVisible();
  await expect(keyCard.getByText(/••••/)).toBeVisible();
  expect(await readSyntheticKeyState(page)).toMatchObject({ found: true, keyMatches: true });
  // PRD F13-AC06/TRD §6.13 require a typed confirmation word. Keep this final
  // assertion after the state checks so a missing input still yields evidence
  // for cancel safety, clear semantics, refresh persistence and Key handling.
  expect(hasTypedConfirmation).toBe(true);
});
