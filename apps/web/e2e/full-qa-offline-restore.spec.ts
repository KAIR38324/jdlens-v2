import { expect, test, type Page } from "@playwright/test";
import { inspectBackupPackage } from "@jdlens/local-data";
import { validateVersionedSchema } from "@jdlens/contract-client";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { emptyEntityCollection } from "@jdlens/domain";
import { assertRelations, graphCounts as legacyGraphCounts, readGraph as readLegacyGraph } from "./full-qa-graph-roundtrip-seed";
import { exportUiZip, missingDependencyZip, putRollbackSentinels, readAllBusiness, seedOfflineGraph } from "./full-qa-offline-restore-helper";

const OFFLINE = "离线：本地功能可用，AI/抓取已暂停";
const SYNTHETIC_KEY = "FULL_QA_OFFLINE_SYNTHETIC_KEY";

async function readGraph(page: Page) {
  const legacy = await readLegacyGraph(page);
  const raw = await readAllBusiness(page);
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

async function configureSyntheticAi(page: Page) {
  await page.goto("/app/settings");
  await page.getByRole("button", { name: "新增配置", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: /自定义（OpenAI 兼容端点）/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/配置名称/).fill("离线门禁合成配置");
  await dialog.getByLabel(/Base URL/).fill("https://synthetic-provider.example.test/v1");
  await dialog.getByLabel(/模型 ID/).fill("offline-synthetic-only");
  await dialog.getByLabel(/API Key/).fill(SYNTHETIC_KEY);
  await dialog.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "离线门禁合成配置" })).toBeVisible();
}

async function warmNavigation(page: Page, path: string) {
  await page.goto(path);
  await expect.poll(() => page.evaluate(async () => {
    const response = await caches.match(location.href);
    return response?.ok === true;
  })).toBe(true);
}

test("T29 real SW offline search/filter four views, one local event, AI/URL zero attempts and reconnect invariance", async ({ page, context }) => {
  const { base, applications } = await seedOfflineGraph(page);
  await configureSyntheticAi(page);
  await expect.poll(() => page.evaluate(() => ({
    controller: navigator.serviceWorker.controller?.scriptURL ?? null,
    state: navigator.serviceWorker.controller?.state ?? null,
  }))).toEqual({ controller: "http://127.0.0.1:3100/sw.js", state: "activated" });
  const jdPath = `/app/jds/${base.jd.meta.id}`;
  await warmNavigation(page, jdPath);
  await expect(page.getByRole("button", { name: "开始分析", exact: true })).toBeEnabled();
  await warmNavigation(page, "/app/jds/new?tab=url");
  await page.getByLabel(/招聘页面 URL/).fill("https://synthetic.example.test/jobs/offline");
  await expect(page.getByRole("button", { name: "抓取", exact: true })).toBeEnabled();
  await warmNavigation(page, "/app/applications");
  for (const name of ["表格", "看板", "日历", "统计"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("tab", { name, exact: true })).toHaveAttribute("aria-selected", "true");
    await warmNavigation(page, page.url());
  }
  await page.getByRole("tab", { name: "表格", exact: true }).click();
  const before = await readGraph(page);
  const tasksBefore = (await readAllBusiness(page)).taskStates;
  const attempts: string[] = [];
  context.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/v2/")) attempts.push(request.url());
  });
  await context.setOffline(true);
  await expect(page.getByText(OFFLINE, { exact: true })).toBeVisible();
  await page.getByLabel("搜索投递", { exact: true }).fill("离线目标");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await page.getByRole("group", { name: "状态", exact: true }).getByText("已投递", { exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "已投递", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "筛选（1）", exact: true }).click();
  const wanted = applications.slice(0, 2);
  const excluded = applications.slice(2);
  const table = page.getByRole("table", { name: "投递表格" });
  await expect(page.getByText("共 2 条", { exact: true })).toBeVisible();
  for (const app of wanted) await expect(table.getByRole("button", { name: `打开详情：${app.company}`, exact: true })).toBeVisible();
  for (const app of excluded) await expect(table.getByRole("button", { name: `打开详情：${app.company}`, exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "看板", exact: true }).click();
  for (const app of wanted) await expect(page.getByLabel(`投递卡片：${app.company} ${app.position}`, { exact: true })).toBeVisible();
  for (const app of excluded) await expect(page.getByLabel(`投递卡片：${app.company} ${app.position}`, { exact: true })).toHaveCount(0);
  await expect(page.getByText("共 2 条 · 拖拽或用 Ctrl+←/→ 移动卡片", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "日历", exact: true }).click();
  for (const app of wanted) await expect(page.getByRole("button", { name: `投递：${app.company} · ${app.position}`, exact: true })).toBeVisible();
  for (const app of excluded) await expect(page.getByRole("button", { name: `投递：${app.company} · ${app.position}`, exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "统计", exact: true }).click();
  await expect(page.getByRole("region", { name: "投递漏斗" }).getByText("样本量 2", { exact: true })).toBeVisible();
  await expect(page.getByLabel("搜索投递", { exact: true })).toHaveValue("离线目标");
  await page.getByRole("tab", { name: "表格", exact: true }).click();
  await table.getByLabel(`状态：${wanted[0]!.company}`, { exact: true }).selectOption("interview");
  await expect.poll(async () => (await readGraph(page)).applicationEvents.length).toBe(before.applicationEvents.length + 1);
  const changed = await readGraph(page);
  const changedApp = changed.applications.find((row) => row.meta.id === wanted[0]!.meta.id)!;
  expect(changedApp.status).toBe("interview");
  expect(changedApp.meta.revision).toBe(wanted[0]!.meta.revision + 1);
  const newEvents = changed.applicationEvents.filter((row) => !before.applicationEvents.some((old) => old.meta.id === row.meta.id));
  expect(newEvents).toHaveLength(1);
  expect(newEvents[0]).toMatchObject({ applicationId: wanted[0]!.meta.id, type: "status_changed", fromStatus: "applied", toStatus: "interview" });
  assertRelations(changed);

  // Configured AI was enabled online. Soft only the presentation gate so a
  // gate failure still permits all no-upload/no-queue/data hard assertions.
  await page.goto(jdPath);
  await expect(page.getByText(OFFLINE, { exact: true })).toBeVisible();
  const analyze = page.getByRole("button", { name: "开始分析", exact: true });
  await expect.soft(analyze, "configured AI must be disabled offline").toBeDisabled();
  if (await analyze.isEnabled()) {
    await analyze.click();
    await expect(page.getByText("分析失败（OFFLINE）", { exact: true })).toBeVisible();
    await expect(page.getByText(/离线期间无法运行 AI 任务/)).toBeVisible();
  }
  expect(attempts).toEqual([]);
  expect((await readAllBusiness(page)).taskStates).toEqual(tasksBefore);
  await page.goto("/app/jds/new?tab=url");
  await page.getByLabel(/招聘页面 URL/).fill("https://synthetic.example.test/jobs/offline");
  const fetch = page.getByRole("button", { name: "抓取", exact: true });
  await expect(fetch).toBeDisabled();
  await expect(page.getByText(/离线期间无法抓取 URL，可改用粘贴正文/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(OFFLINE, { exact: true })).toBeVisible();
  const offlineRaw = await readAllBusiness(page);
  const offlineGraph = await readGraph(page);
  expect(offlineGraph.applications).toEqual(changed.applications);
  expect(offlineGraph.applicationEvents).toEqual(changed.applicationEvents);
  expect(offlineRaw.taskStates).toEqual(tasksBefore);
  expect(attempts).toEqual([]);
  await context.setOffline(false);
  await expect(page.getByText(OFFLINE, { exact: true })).toBeHidden();
  await page.getByLabel(/招聘页面 URL/).fill("https://synthetic.example.test/jobs/offline");
  await expect(fetch).toBeEnabled();
  await page.goto(jdPath);
  await expect(page.getByRole("button", { name: "开始分析", exact: true })).toBeEnabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "开始分析", exact: true })).toBeEnabled();
  expect(await readAllBusiness(page)).toEqual(offlineRaw);
  expect(await readGraph(page)).toEqual(offlineGraph);
  expect(attempts).toEqual([]);
  await test.info().attach("offline-completed.json", { body: Buffer.from(JSON.stringify({ controlledRealSw: true, filteredCompanyIds: wanted.map((app) => app.meta.id), excludedCompanyIds: excluded.map((app) => app.meta.id), fourViewsSameFilteredSet: true, newStatusEventId: newEvents[0]!.meta.id, oneNewEvent: true, reloadAndReconnectExactBusiness: true, apiAttempts: attempts, tasksUnchanged: true, counts: graphCounts(offlineGraph) }, null, 2)), contentType: "application/json" });
});

test("T27 rehashed missing dependency UI rejects zero-write; late native event quota aborts full replace and all stores", async ({ page }) => {
  const { base } = await seedOfflineGraph(page);
  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递", { exact: true })).toBeVisible();
  const bytes = await exportUiZip(page);
  const graphAtExport = await readGraph(page);
  const inspection = await inspectBackupPackage(bytes);
  expect(inspection.valid).toBe(true);
  expect(inspection.manifest?.schemaVersion).toBe("2.1.0");
  expect(validateVersionedSchema(inspection.manifest!.schemaVersion, "BackupPackage", inspection.manifest)).toEqual({ valid: true, errors: [] });
  expect(graphAtExport.customResumes).toEqual([]);
  expect(inspection.manifest?.entities).toEqual(graphAtExport);
  const broken = await missingDependencyZip({ ...emptyEntityCollection(), ...inspection.manifest!.entities });
  const brokenInspection = await inspectBackupPackage(broken.bytes);
  expect(brokenInspection.valid).toBe(false);
  expect(brokenInspection.issues.length).toBeGreaterThan(0);
  expect(brokenInspection.issues.every((issue) => issue.startsWith("dependency:"))).toBe(true);
  await putRollbackSentinels(page);
  const preInspect = await readAllBusiness(page);
  const chooser = page.getByLabel("选择备份 ZIP 文件", { exact: true });
  await chooser.setInputFiles({ name: "correct-hash-missing-jd.zip", mimeType: "application/zip", buffer: Buffer.from(broken.bytes) });
  const invalid = page.getByRole("alert").filter({ hasText: "检查未通过" });
  await expect(invalid).toBeVisible();
  await invalid.getByText("查看无效原因", { exact: true }).click();
  await expect(invalid).toContainText("dependency:");
  await expect(invalid).not.toContainText("哈希不匹配");
  await expect(invalid).not.toContainText("checksum mismatch");
  await expect(page.getByRole("button", { name: "确认恢复", exact: true })).toHaveCount(0);
  expect(await readAllBusiness(page)).toEqual(preInspect);

  // Change one real local entity after exporting, so a partial import would
  // visibly restore stale text rather than accidentally compare equal.
  await page.goto(`/app/resumes/${base.master.meta.id}/edit`);
  await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("OLD_FULL_GRAPH_MUST_SURVIVE_LATE_EVENT_QUOTA");
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  await expect.poll(async () => (await readGraph(page)).resumes[0]?.content).toMatchObject({ basics: { summary: "OLD_FULL_GRAPH_MUST_SURVIVE_LATE_EVENT_QUOTA" } });
  await page.goto("/app/data");
  const beforeFailure = await readAllBusiness(page);
  expect(beforeFailure.searchDocuments!.length).toBeGreaterThan(0);
  expect(beforeFailure.taskStates).toHaveLength(1);
  expect(beforeFailure.meta).toContainEqual({ key: "fullQaRollbackSentinel", value: "OLD_META_KEEP" });
  await chooser.setInputFiles({ name: "valid-full-graph.zip", mimeType: "application/zip", buffer: bytes });
  await expect(page.getByRole("status").getByText("检查通过", { exact: true })).toBeVisible();
  expect(await readAllBusiness(page)).toEqual(beforeFailure);
  await page.getByRole("radio", { name: /替换/ }).check();
  await page.getByRole("button", { name: "确认恢复", exact: true }).click();
  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    const originalClear = IDBObjectStore.prototype.clear;
    const cleared: string[] = [];
    const priorPuts: string[] = [];
    document.documentElement.dataset.lateQuotaProbe = JSON.stringify({ injected: false });
    IDBObjectStore.prototype.clear = function () { cleared.push(this.name); return originalClear.call(this); };
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === "applicationEvents") {
        document.documentElement.dataset.lateQuotaProbe = JSON.stringify({ injected: true, failedStore: this.name, mode: this.transaction.mode, cleared, priorPuts, incomingEventId: value.id });
        IDBObjectStore.prototype.put = originalPut;
        IDBObjectStore.prototype.clear = originalClear;
        throw new DOMException("synthetic one-shot late event quota", "QuotaExceededError");
      }
      priorPuts.push(this.name);
      return key === undefined ? originalPut.call(this, value) : originalPut.call(this, value, key);
    };
  });
  await page.getByRole("button", { name: "开始恢复", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /恢复失败.*原有数据未改动|恢复失败.*事务已回滚/ })).toBeVisible();
  const probe = await page.evaluate(() => JSON.parse(document.documentElement.dataset.lateQuotaProbe!));
  expect(probe).toMatchObject({ injected: true, failedStore: "applicationEvents", mode: "readwrite" });
  expect(probe.cleared).toEqual(expect.arrayContaining(["resumes", "resumeVariants", "customResumes", "jds", "applications", "applicationEvents", "searchDocuments", "taskStates"]));
  expect(probe.priorPuts).toEqual(expect.arrayContaining(["resumes", "resumeVariants", "jds", "applications", "searchDocuments"]));
  expect(graphAtExport.applicationEvents.map((row) => row.meta.id)).toContain(probe.incomingEventId);
  expect(await readAllBusiness(page)).toEqual(beforeFailure);
  assertRelations(await readGraph(page));
  await page.reload();
  expect(await readAllBusiness(page)).toEqual(beforeFailure);
  assertRelations(await readGraph(page));
  await test.info().attach("late-event-rollback-completed.json", { body: Buffer.from(JSON.stringify({ missingDependencyOnlyIssues: brokenInspection.issues, inspectionZeroWriteAllStores: true, nativeLateWriteProbe: probe, allBusinessStoresExactRollbackAndReload: true, preservedStores: Object.keys(beforeFailure), counts: graphCounts(await readGraph(page)) }, null, 2)), contentType: "application/json" });
});
