import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { strFromU8, unzipSync } from "fflate";
import { validateVersionedSchema } from "@jdlens/contract-client";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { canonicalStringify } from "@jdlens/domain";
import { clickCollectionCommand } from "./helpers";
import { applicationAndEvent, assertRelations, graphCounts as legacyGraphCounts, KEY, makeBaseGraph, makeInterviewGraph, MARKERS, putSeeds, readGraph as readLegacyGraph, semanticGraph, STORES as LEGACY_STORES, type BaseGraph } from "./full-qa-graph-roundtrip-seed";

const STORES = [...LEGACY_STORES, "customResumes"] as const;

// Preserve the original ten-collection schema/relationship checks, and include
// the new native collection in every exact graph comparison after CCR-13.
async function readGraph(page: Page) {
  const legacy = await readLegacyGraph(page);
  const raw = await readRawBusiness(page);
  expect(Object.hasOwn(raw, "customResumes")).toBe(true);
  const customResumes = raw.customResumes!.map((row) => {
    const entity = { ...row as Record<string, unknown> };
    for (const key of ["id", "schemaVersion", "revision", "createdAt", "updatedAt", "archivedAt"]) delete entity[key];
    expect(validateVersionedSchema((entity.meta as CustomResume["meta"]).schemaVersion, "CustomResume", entity)).toEqual({ valid: true, errors: [] });
    return entity as unknown as CustomResume;
  }).sort((a, b) => a.meta.id.localeCompare(b.meta.id));
  return { ...legacy, customResumes };
}

function graphCounts(graph: Awaited<ReturnType<typeof readGraph>>) {
  return { ...legacyGraphCounts(graph), customResumes: graph.customResumes.length };
}

// All mutations under test use real UI and real IndexedDB transactions. Only
// starting assets/interview history are synthetic, frozen-schema checked seeds.
// The configured mock service is not an API-generation coverage claim.
async function tabTo(page: Page, locator: Locator) {
  for (let index = 0; index < 60; index++) {
    if (await locator.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(locator).toBeFocused();
}

async function baseSeed(page: Page) {
  // Data Center initializes its gateway lazily on an operation. The empty
  // asset library performs real migration before this test-only seed opens IDB.
  await page.goto("/app/resumes");
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  const base = makeBaseGraph();
  await putSeeds(page, { resumes: [base.master], jds: [base.jd], resumeVariants: [base.variant] });
  return base;
}

async function readRawBusiness(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try {
      const stores = [...db.objectStoreNames];
      return await new Promise<Record<string, unknown[]>>((resolve, reject) => {
        const tx = db.transaction(stores, "readonly"); const reads = stores.map((store) => [store, tx.objectStore(store).getAll()] as const);
        tx.oncomplete = () => resolve(Object.fromEntries(reads.map(([store, request]) => [store, request.result])));
        tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  });
}

async function keyState(page: Page) {
  return page.evaluate(async (sentinel) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-secrets-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try {
      return await new Promise<{ count: number; matches: boolean }>((resolve, reject) => {
        const request = db.transaction("providerConfigs").objectStore("providerConfigs").getAll();
        request.onsuccess = () => resolve({ count: request.result.length, matches: request.result.some((row: { apiKey: string }) => row.apiKey === sentinel) }); request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  }, KEY);
}

async function createLinkedApplication(page: Page, base: BaseGraph, keyboard = false) {
  await page.goto("/app/applications");
  const trigger = page.getByRole("button", { name: "新增投递", exact: true });
  await expect(trigger).toBeVisible();
  if (keyboard) {
    await tabTo(page, trigger); await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "新增投递" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Space");
  } else await trigger.click();
  const dialog = page.getByRole("dialog", { name: "新增投递" });
  await expect(dialog).toBeVisible();
  if (keyboard) {
    await tabTo(page, dialog.getByLabel("关联 JD", { exact: true }));
    await page.keyboard.press("Home"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    await tabTo(page, dialog.getByLabel("使用简历变体", { exact: true }));
    await page.keyboard.press("Home"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    await tabTo(page, dialog.getByLabel("备注", { exact: true })); await page.keyboard.insertText(MARKERS.note);
    await tabTo(page, dialog.getByRole("button", { name: "创建投递" })); await page.keyboard.press("Enter");
  } else {
    await dialog.getByLabel("关联 JD", { exact: true }).selectOption(base.jd.meta.id);
    await dialog.getByLabel("使用简历变体", { exact: true }).selectOption(base.variant.meta.id);
    await dialog.getByLabel("备注", { exact: true }).fill(MARKERS.note);
    await dialog.getByRole("button", { name: "创建投递" }).click();
  }
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await readGraph(page)).applications.length).toBe(1);
  const graph = await readGraph(page);
  const { application, event } = applicationAndEvent(graph);
  expect(application.jdId).toBe(base.jd.meta.id); expect(application.resumeVariantId).toBe(base.variant.meta.id);
  expect(application.notes).toBe(MARKERS.note); expect(event.applicationId).toBe(application.meta.id);
  expect(event.type).toBe("created"); expect(application.events).toHaveLength(1);
  // The gateway stamps persisted event metadata at commit time; its embedded
  // mirror retains the command timestamp. IDs, semantic body and occurredAt
  // must match, rather than assuming those two persistence timestamps match.
  expect(application.events[0]).toMatchObject({ ...event, meta: expect.objectContaining({ id: event.meta.id, schemaVersion: "2.0.0", revision: 1 }) });
  expect(application.linkedAssetSnapshots).toEqual(expect.arrayContaining([
    expect.objectContaining({ assetType: "jd", assetId: base.jd.meta.id, deleted: false, title: base.jd.title }),
    expect.objectContaining({ assetType: "resumeVariant", assetId: base.variant.meta.id, deleted: false, title: base.variant.name }),
  ]));
  assertRelations(graph);
  return application.meta.id;
}

test("T12 full master graph: dependency preview and cancel preserve data; explicit cascade and session undo restore all IDs/content", async ({ page }) => {
  const base = await baseSeed(page);
  const applicationId = await createLinkedApplication(page, base);
  const history = makeInterviewGraph(base, applicationId);
  await putSeeds(page, { mockInterviewSessions: [history.session], questions: [history.question], selfIntroDrafts: [history.intro] });
  await page.goto("/app/resumes");
  const before = await readGraph(page);
  assertRelations(before);
  expect(graphCounts(before)).toMatchObject({ resumes: 1, resumeVariants: 1, jds: 1, applications: 1, applicationEvents: 1, questions: 1, selfIntroDrafts: 1, mockInterviewSessions: 1 });
  const masterCard = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: base.master.name, exact: true }) });
  await clickCollectionCommand(masterCard, "删除");
  const dialog = page.getByRole("dialog", { name: `删除「${base.master.name}」` });
  // Required parent and interview resume references prohibit detach. Preview
  // must include the transitive application/event/question impact, not just RV.
  for (const id of [base.variant.meta.id, applicationId, before.applicationEvents[0]!.meta.id, history.session.meta.id, history.question.meta.id, history.intro.meta.id]) {
    await expect(dialog).toContainText(id.slice(0, 8));
  }
  await expect(dialog).toContainText("间接依赖");
  await expect(dialog.getByRole("button", { name: "解除关联后删除", exact: true })).toHaveCount(0);
  await dialog.getByRole("button", { name: "取消", exact: true }).click();
  expect(await readGraph(page)).toEqual(before);
  await clickCollectionCommand(masterCard, "删除");
  await dialog.getByRole("button", { name: "一并删除关联实体（共 7 个）", exact: true }).click();
  await expect.poll(async () => graphCounts(await readGraph(page))).toMatchObject({ resumes: 0, resumeVariants: 0, jds: 1, applications: 0, applicationEvents: 0, questions: 0, selfIntroDrafts: 0, mockInterviewSessions: 0 });
  const deleted = await readGraph(page); assertRelations(deleted);
  expect(deleted.jds).toEqual(before.jds);
  await page.getByRole("button", { name: "撤销", exact: true }).click();
  await expect.poll(async () => semanticGraph(await readGraph(page))).toEqual(semanticGraph(before));
  const restored = await readGraph(page); assertRelations(restored);
  await page.reload();
  await expect(page.getByRole("heading", { name: base.master.name, exact: true })).toBeVisible();
  expect(semanticGraph(await readGraph(page))).toEqual(semanticGraph(before));
});

test("T12 variant snapshot detach: cancel preserves graph, real application history remains readable after deletion and refresh", async ({ page, context }) => {
  const base = await baseSeed(page);
  const applicationId = await createLinkedApplication(page, base);
  await page.goto("/app/resumes");
  const before = await readGraph(page);
  const variantCard = page.getByRole("listitem").filter({ hasText: base.variant.name });
  await clickCollectionCommand(variantCard, "删除");
  const dialog = page.getByRole("dialog", { name: `删除「${base.variant.name}」` });
  await expect(dialog).toContainText(applicationId.slice(0, 8));
  await expect(dialog).toContainText(before.applicationEvents[0]!.meta.id.slice(0, 8));
  await dialog.getByRole("button", { name: "取消", exact: true }).click();
  expect(await readGraph(page)).toEqual(before);
  await clickCollectionCommand(variantCard, "删除");
  await dialog.getByRole("button", { name: "保留资产快照后解除关联并删除", exact: true }).click();
  await expect.poll(async () => (await readGraph(page)).resumeVariants.length).toBe(0);
  const deleted = await readGraph(page); assertRelations(deleted);
  const { application } = applicationAndEvent(deleted);
  expect(application.resumeVariantId).toBeNull(); expect(application.jdId).toBe(base.jd.meta.id);
  expect(application.linkedAssetSnapshots).toContainEqual(expect.objectContaining({ assetType: "resumeVariant", assetId: base.variant.meta.id, deleted: true, title: base.variant.name }));
  expect(deleted.resumes).toEqual(before.resumes); expect(deleted.jds).toEqual(before.jds);
  expect(deleted.applicationEvents).toEqual(before.applicationEvents);
  expect(application.notes).toBe(MARKERS.note);
  // Keep the owning library mounted for its session-only undo closure; read
  // history in a real second tab sharing the same browser storage.
  const history = await context.newPage();
  try {
    await history.goto(`/app/applications?id=${applicationId}`);
    const panel = history.getByRole("complementary", { name: `投递详情：${base.jd.company}` });
    await expect(panel).toContainText(`已删除（快照：${base.variant.name}）`);
    await history.reload();
    await expect(panel).toContainText(`已删除（快照：${base.variant.name}）`);
    await page.getByRole("button", { name: "撤销", exact: true }).click();
    // The read-only history tab can persist its own selected-row view config;
    // compare the actual graph, while separately retaining definitions in T26.
    const withoutViews = (graph: ReturnType<typeof semanticGraph>) => ({ ...graph, viewConfigs: [] });
    await expect.poll(async () => withoutViews(semanticGraph(await readGraph(page)))).toEqual(withoutViews(semanticGraph(before)));
    assertRelations(await readGraph(page));
  } finally { await history.close(); }
});

test("T26/T30 keyboard application and ZIP export → isolated new browser context zero-write inspection → complete relationship restore without Key", async ({ page, browser, baseURL }) => {
  const base = await baseSeed(page);
  const applicationId = await createLinkedApplication(page, base, true);
  const fieldsButton = page.getByRole("button", { name: "投递设置", exact: true });
  await fieldsButton.click();
  await page.getByRole("button", { name: "自定义字段", exact: true }).click();
  const fields = page.getByRole("dialog", { name: "自定义字段" });
  await fields.getByLabel("名称", { exact: true }).fill("图谱推荐来源");
  await fields.getByRole("button", { name: "添加", exact: true }).click();
  await expect(fields.getByLabel("字段名称：图谱推荐来源")).toBeVisible();
  await expect.poll(async () => (await readGraph(page)).viewConfigs.some((row) => JSON.stringify(row).includes("图谱推荐来源"))).toBe(true);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: `打开详情：${base.jd.company}` }).click();
  const detail = page.getByRole("complementary", { name: `投递详情：${base.jd.company}` });
  await detail.getByLabel("图谱推荐来源", { exact: true }).fill(MARKERS.custom);
  await detail.getByLabel("图谱推荐来源", { exact: true }).blur();
  await expect.poll(async () => (await applicationAndEvent(await readGraph(page)).application).customFields.field_1).toBe(MARKERS.custom);
  await detail.getByRole("button", { name: "关闭详情" }).click();
  const history = makeInterviewGraph(base, applicationId);
  await putSeeds(page, { mockInterviewSessions: [history.session], questions: [history.question], selfIntroDrafts: [history.intro] });
  const applicationAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  await test.info().attach("applications-axe.json", { body: Buffer.from(JSON.stringify({ violations: applicationAxe.violations, viewport: page.viewportSize(), detailButton: await page.getByRole("button", { name: `打开详情：${base.jd.company}` }).boundingBox() }, null, 2)), contentType: "application/json" });
  expect.soft(applicationAxe.violations).toEqual([]);
  await page.goto(`/app/interview?jd=${base.jd.meta.id}&resume=${base.master.meta.id}&application=${applicationId}`);
  await expect(page.getByText(MARKERS.question, { exact: true })).toBeVisible();
  const interviewAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  await test.info().attach("interview-axe.json", { body: Buffer.from(JSON.stringify({ violations: interviewAxe.violations }, null, 2)), contentType: "application/json" });
  expect.soft(interviewAxe.violations).toEqual([]);
  await page.goto("/app/settings");
  await page.getByRole("button", { name: "新增配置" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /自定义（OpenAI 兼容端点）/ }).click();
  const config = page.getByRole("dialog");
  await config.getByLabel(/配置名称/).fill("图谱合成密钥配置");
  await config.getByLabel(/Base URL/).fill("https://provider.example.test/v1");
  await config.getByLabel(/模型 ID/).fill("synthetic-only");
  await config.getByLabel(/API Key/).fill(KEY); await config.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "图谱合成密钥配置" })).toBeVisible();
  expect(await keyState(page)).toEqual({ count: 1, matches: true });
  expect(await page.content()).not.toContain(KEY); expect(page.url()).not.toContain(KEY);
  await putSeeds(page, { taskStates: [{ id: crypto.randomUUID(), kind: "importTask", status: "reviewing", expiresAt: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), payload: { originalFile: MARKERS.task, aiResponse: MARKERS.task, cache: MARKERS.task, log: MARKERS.task } }] });
  await page.goto("/app/data");
  const source = await readGraph(page); assertRelations(source);
  expect((await readRawBusiness(page)).taskStates).toHaveLength(1);
  await tabTo(page, page.getByRole("button", { name: "导出备份 ZIP", exact: true }));
  const pending = page.waitForEvent("download"); await page.keyboard.press("Enter");
  const downloaded = await pending; const path = await downloaded.path(); expect(path).toBeTruthy();
  const buffer = await readFile(path!); const entries = unzipSync(buffer);
  expect(entries["manifest.json"]).toBeTruthy();
  for (const [entry, bytes] of Object.entries(entries)) {
    expect(strFromU8(bytes), `${entry} must exclude synthetic secrets and transient task material`).not.toContain(KEY);
    expect(strFromU8(bytes), `${entry} must exclude transient task material`).not.toContain(MARKERS.task);
  }
  const archiveText = Object.values(entries).map((bytes) => strFromU8(bytes)).join("\n");
  for (const marker of Object.values(MARKERS).filter((value) => value !== MARKERS.task)) expect(archiveText).toContain(marker);
  const manifest = JSON.parse(strFromU8(entries["manifest.json"]!));
  expect(manifest.schemaVersion).toBe("2.1.0");
  expect(validateVersionedSchema(manifest.schemaVersion, "BackupPackage", manifest)).toEqual({ valid: true, errors: [] });
  expect(Object.keys(manifest.entities).sort()).toEqual([...STORES].sort());
  expect(Object.keys(entries).sort()).toEqual(["manifest.json", ...STORES.map(store => `entities/${store}.json`)].sort());
  expect(source.customResumes).toEqual([]);
  for (const store of STORES) {
    const file = entries[`entities/${store}.json`]!;
    expect(JSON.parse(strFromU8(file))).toEqual(source[store]);
    expect(manifest.counts[store]).toBe(source[store].length);
    expect(manifest.counts[`fileSha256.${store}`]).toBe(createHash("sha256").update(file).digest("hex"));
  }
  const { checksum, ...checksumPayload } = manifest;
  expect(checksum).toBe(createHash("sha256").update(canonicalStringify(checksumPayload)).digest("hex"));
  expect(manifest.entities).toEqual(source);
  expect(manifest.exclusions).toEqual(["apiKeys", "originalFiles", "caches", "temporaryAiResponses", "runtimeLogs"]);
  // browser.newContext creates a genuine separate storage partition; no
  // storageState, cookies, localStorage, IDB or secrets are copied from source.
  const target = await browser.newContext({ baseURL, locale: "zh-CN" });
  try {
    const restoredPage = await target.newPage(); await restoredPage.goto("/app/resumes");
    await expect(restoredPage.getByRole("heading", { name: "简历资产库" })).toBeVisible();
    await readGraph(restoredPage);
    await restoredPage.goto("/app/data");
    await expect(restoredPage.getByRole("heading", { name: "本地数据与备份" })).toBeVisible();
    const empty = await readGraph(restoredPage); expect(Object.values(graphCounts(empty))).toEqual(STORES.map(() => 0));
    const emptyRaw = await readRawBusiness(restoredPage);
    await restoredPage.getByLabel("选择备份 ZIP 文件").setInputFiles({ name: "graph-backup.zip", mimeType: "application/zip", buffer });
    await expect(restoredPage.getByRole("status").getByText("检查通过", { exact: true })).toBeVisible();
    expect(await readGraph(restoredPage)).toEqual(empty);
    expect(await readRawBusiness(restoredPage)).toEqual(emptyRaw);
    expect(await readGraph(page)).toEqual(source);
    await restoredPage.getByRole("radio", { name: /替换/ }).check();
    await restoredPage.getByRole("button", { name: "确认恢复", exact: true }).click();
    await restoredPage.getByRole("dialog").getByRole("button", { name: "取消", exact: true }).click();
    expect(await readGraph(restoredPage)).toEqual(empty);
    expect(await readRawBusiness(restoredPage)).toEqual(emptyRaw);
    await restoredPage.getByRole("button", { name: "确认恢复", exact: true }).click();
    await restoredPage.getByRole("button", { name: "开始恢复", exact: true }).click();
    await expect(restoredPage.getByText(/完整性复核：通过/)).toBeVisible();
    expect(await readGraph(restoredPage)).toEqual(source); assertRelations(await readGraph(restoredPage));
    expect((await readRawBusiness(restoredPage)).taskStates).toEqual([]);
    await restoredPage.reload(); expect(await readGraph(restoredPage)).toEqual(source);
    await restoredPage.goto("/app/settings");
    await expect(restoredPage.getByRole("button", { name: "新增配置", exact: true })).toBeVisible();
    expect(await keyState(restoredPage)).toEqual({ count: 0, matches: false });
    expect(await keyState(page)).toEqual({ count: 1, matches: true });
    await restoredPage.goto(`/app/applications?id=${applicationId}`);
    const restoredDetail = restoredPage.getByRole("complementary", { name: `投递详情：${base.jd.company}` });
    await expect(restoredDetail).toContainText(base.variant.name); await expect(restoredDetail.getByLabel("图谱推荐来源", { exact: true })).toHaveValue(MARKERS.custom);
    await restoredPage.goto(`/app/interview?jd=${base.jd.meta.id}&resume=${base.master.meta.id}&application=${applicationId}`);
    await expect(restoredPage.getByText(MARKERS.question, { exact: true })).toBeVisible();
    await test.info().attach("graph-restore-completed.json", {
      body: Buffer.from(JSON.stringify({ sourceCounts: graphCounts(source), isolatedBrowserContext: true, inspectAllStoresZeroWrite: true, cancelAllStoresZeroWrite: true, exactRestoreAndReload: true, validRelationships: true, restoredTaskCount: 0, restoredSecretCount: 0, sourceSyntheticKeyRetained: true, allZipEntriesExcludeKeyAndTask: true, applicationAndQuestionUiReadable: true, keyboardApplicationAndExport: true }, null, 2)), contentType: "application/json",
    });
  } finally { await target.close(); }
});
