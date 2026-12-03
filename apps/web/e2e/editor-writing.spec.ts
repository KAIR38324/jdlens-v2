import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page, type Route } from "@playwright/test";
import { validateVersionedSchema } from "@jdlens/contract-client";
import type { JD, ResumeFieldAssistRequest, ResumeFieldAssistResult } from "@jdlens/contract-client/generated";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { seedAiProvider } from "./helpers";
import { mixedMaster } from "./resume-assembly-fixtures";
import { dbName, enterAssembly, exportPdf, facts, initialized, pdfText, rows, seedMaster, selectOnly } from "./resume-assembly-helper";

const routePattern = "**/api/v2/ai/resume-fields:assist";
const firstBullet = "我用 TypeScript 维护批处理，覆盖 12 个订单任务。";
const secondBullet = "使用 Node.js 整理 6 份运行记录。";
const desktopRewrite = "维护 TypeScript 批处理，覆盖 12 个订单任务。";
const mobileRewrite = "用 Node.js 汇整 6 份运行记录。";
type Candidate = ResumeFieldAssistResult["candidates"][number];
type TaskRow = { kind: string; status: string; payload: unknown };

test.use({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });

async function seedJob(page: Page, raw = false) {
  const source = new URL("../../../packages/contracts/fixtures/v2/common/jd-complete.json", import.meta.url);
  const job = JSON.parse(await readFile(source, "utf8")) as JD;
  job.meta.id = randomUUID();
  job.rawText = "合成岗位原文。处理 TypeScript 与 Node.js 任务，有 Kubernetes 经验优先。";
  job.hardSkills = raw ? [] : ["TypeScript", "Node.js", "Kubernetes"];
  job.softSkills = [];
  job.keywords = [];
  if (raw) job.parseStatus = "raw";
  expect(validateVersionedSchema(job.meta.schemaVersion, "JD", job)).toMatchObject({ valid: true });
  await initialized(page, dbName, "jds");
  await page.evaluate(async ({ name, value }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open(name);
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("jds", "readwrite");
        tx.objectStore("jds").put({ ...value, ...value.meta });
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, { name: dbName, value: job });
  return job;
}

async function configureSyntheticAi(page: Page) {
  await page.addInitScript(() => localStorage.setItem("jdlens.apiBaseOverride", "http://127.0.0.1:4010"));
  await page.goto("/app/settings");
  await initialized(page, "jdlens-secrets-v2", "providerConfigs");
  await seedAiProvider(page);
}

function candidate(request: ResumeFieldAssistRequest, text: string, quote: string): Candidate {
  const { text: _text, ...fact } = request.input.factualContext[0]!;
  return {
    candidateId: randomUUID(), text, evidenceLevel: "E1",
    evidenceRefs: [{ ...fact, entityType: "resume", quote, range: null }],
    rationale: "根据这条要点整理措辞。", warnings: [],
  };
}

function complete(route: Route, candidates: Candidate[], missingQuestions: string[] = []) {
  const requestId = route.request().headers()["x-request-id"]!;
  const base = { requestId, capability: "API-02", timestamp: "2026-12-03T08:00:00Z" };
  const events = [
    { ...base, eventId: randomUUID(), sequence: 0, type: "started" },
    { ...base, eventId: randomUUID(), sequence: 1, type: "completed", data: { candidates, missingQuestions },
      provider: "custom", model: "mock-model", promptVersion: "2.0.0-prompt.1", usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 } },
  ];
  return route.fulfill({ status: 200, headers: {
    "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", "X-Contract-Version": "2.0.0", "X-Request-Id": requestId,
    "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "X-Contract-Version, X-Request-Id",
  }, body: events.map(event => `data: ${JSON.stringify(event)}\n\n`).join("") });
}

function controls(page: Page, itemId: string) {
  const item = page.locator(`[data-editor-entry="${itemId}"]`);
  const dialog = page.getByRole("dialog", { name: "岗位对照与写作建议" });
  return {
    trigger: item.getByRole("button", { name: /的岗位对照与写作建议$/ }),
    bullets: item.getByRole("textbox", { name: "要点（每行一条）", exact: true }),
    dialog,
    job: dialog.getByRole("combobox", { name: "岗位 JD", exact: true }),
    bullet: dialog.getByRole("combobox", { name: "要改写的要点", exact: true }),
    generate: dialog.getByRole("button", { name: "生成写作建议", exact: true }),
    apply: dialog.getByRole("button", { name: "采用建议", exact: true }),
    source: dialog.getByLabel("原要点正文", { exact: true }),
  };
}

const asText = (pdf: Buffer) => pdfText(pdf).replace(/\s/gu, "");

test("desktop JD context stays local and adopting a single rewrite is reversible, saved and exported", async ({ page }, info) => {
  const master = mixedMaster();
  const item = master.content.work[0]!;
  item.bullets = [firstBullet, secondBullet];
  await seedMaster(page, master);
  const job = await seedJob(page);
  await configureSyntheticAi(page);
  const requests: ResumeFieldAssistRequest[] = [];
  let authMatches = false;
  await page.route(routePattern, async route => {
    if (route.request().method() !== "POST") return route.fallback();
    const request = route.request().postDataJSON() as ResumeFieldAssistRequest;
    requests.push(request);
    authMatches = route.request().headers().authorization === "Bearer sk-e2e";
    await complete(route, [candidate(request, desktopRewrite, "覆盖 12 个订单任务")], ["是否有可以核实的运行指标？"]);
  });
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  const ui = controls(page, item.itemId);
  await ui.trigger.click();
  await expect(ui.dialog.getByRole("button", { name: "关闭", exact: true })).toBeFocused();
  await ui.job.selectOption(job.meta.id);
  await expect(ui.dialog.getByRole("region", { name: "当前要点已写到" })).toContainText("TypeScript");
  await expect(ui.dialog.getByRole("region", { name: "本经历待核对" })).toContainText("Kubernetes");
  await ui.dialog.getByRole("button", { name: "查看包含「Node.js」的第 2 条要点" }).click();
  await expect(ui.bullet).toBeFocused();
  await expect(ui.source).toHaveText(secondBullet);
  await ui.bullet.selectOption("0");
  await ui.dialog.getByText("查看岗位原文", { exact: true }).click();
  await expect(ui.dialog.getByText(job.rawText, { exact: true })).toBeVisible();
  expect(requests).toHaveLength(0);
  await ui.generate.click();
  await expect(ui.apply).toBeVisible();
  expect(authMatches).toBe(true);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({ provider: { providerId: "custom", model: "mock-model" }, outputLanguage: "zh-CN", input: {
    fieldPath: "/work/0/bullets/0", currentValue: firstBullet,
    factualContext: [{ entityId: master.meta.id, itemId: item.itemId, fieldPath: "/work/0/bullets/0", text: firstBullet }],
  }});
  expect(requests[0]?.input.instruction).toContain('"TypeScript"');
  expect(JSON.stringify(requests[0])).not.toMatch(/Kubernetes|Node\.js|合成岗位原文|sk-e2e/);
  const readResume = async () => (await rows<Resume>(page, "resumes"))[0]!;
  expect((await readResume()).meta.revision).toBe(master.meta.revision);
  await expect(ui.dialog.getByText("覆盖 12 个订单任务", { exact: true })).toBeVisible();
  await expect(ui.dialog.getByText("是否有可以核实的运行指标？", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("desktop-review.png") });

  await ui.apply.click();
  await expect(ui.dialog).toBeHidden();
  await expect(ui.trigger).toBeFocused();
  await expect(ui.bullets).toHaveValue([desktopRewrite, secondBullet].join("\n"));
  await page.getByRole("button", { name: "撤销：采用写作建议", exact: true }).click();
  await expect(ui.bullets).toHaveValue(item.bullets.join("\n"));
  await page.getByRole("button", { name: "重做：采用写作建议", exact: true }).click();
  await expect.poll(async () => (await readResume()).content.work[0]?.bullets).toEqual([desktopRewrite, secondBullet]);
  await expect.poll(async () => (await rows<TaskRow>(page, "taskStates")).filter(row => row.kind === "aiTask").map(row => row.status)).toEqual(["committed"]);
  const stored = await readResume();
  expect(stored.content.work.slice(1)).toEqual(master.content.work.slice(1));
  expect((await rows<JD>(page, "jds"))[0]).toMatchObject({ ...job });
  await page.reload();
  await expect(ui.bullets).toHaveValue([desktopRewrite, secondBullet].join("\n"));
  const extracted = asText(await exportPdf(page, info, "desktop-updated-a4"));
  expect(extracted).toContain(desktopRewrite.replace(/\s/gu, ""));
  expect(extracted).not.toContain(firstBullet.replace(/\s/gu, ""));
});

test.describe("touch writing", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("stale and unverified responses cannot alter a derived resume; the verified bullet reaches Letter PDF", async ({ page }, info) => {
    const master = mixedMaster();
    master.presentation.paper = "Letter";
    const project = master.content.projects[0]!;
    project.bullets = [firstBullet, secondBullet];
    await seedMaster(page, master);
    const job = await seedJob(page);
    await configureSyntheticAi(page);
    await enterAssembly(page, master, "手机岗位写作验证稿");
    await selectOnly(page, [["项目经历", project.title]]);
    const derived = await facts(page);
    const item = derived.content.projects[0]!;
    const requests: ResumeFieldAssistRequest[] = [];
    let releaseFirst!: () => void;
    const pauseFirst = new Promise<void>(resolve => { releaseFirst = resolve; });
    await page.route(routePattern, async route => {
      if (route.request().method() !== "POST") return route.fallback();
      const request = route.request().postDataJSON() as ResumeFieldAssistRequest;
      requests.push(request);
      if (requests.length === 1) {
        await pauseFirst;
        await complete(route, [candidate(request, "先前要点的过时回包。", "12 个订单任务")]).catch(() => undefined);
        return;
      }
      const valid = candidate(request, mobileRewrite, "6 份运行记录");
      const wrong = candidate(request, "已管理一个生产 Kubernetes 集群。", "6 份运行记录");
      wrong.evidenceRefs.push({ ...wrong.evidenceRefs[0]!, fieldPath: "/projects/0/bullets/0" });
      const question = { ...candidate(request, "是否跟踪过错误数量？", "6 份运行记录"), evidenceLevel: "E3" as const, evidenceRefs: [] };
      const assertion = { ...question, candidateId: randomUUID(), text: "虚构增长 90%。" };
      await complete(route, [wrong, question, assertion, valid], ["这些记录如何被使用？"]);
    });

    await page.getByRole("link", { name: "继续编辑", exact: true }).tap();
    const ui = controls(page, item.itemId);
    await ui.trigger.tap();
    await ui.job.selectOption(job.meta.id);
    await ui.generate.tap();
    await expect.poll(() => requests.length).toBe(1);
    await ui.bullet.selectOption("1");
    await expect(ui.source).toHaveText(secondBullet);
    await expect.poll(async () => (await rows<TaskRow>(page, "taskStates")).some(row => row.kind === "aiTask" && row.status === "cancelled")).toBe(true);
    releaseFirst();
    await ui.generate.tap();
    await expect(ui.apply).toHaveCount(1);
    expect(requests[1]?.input).toMatchObject({ fieldPath: "/projects/0/bullets/1", currentValue: secondBullet,
      factualContext: [{ entityId: derived.meta.id, itemId: item.itemId, fieldPath: "/projects/0/bullets/1", text: secondBullet }] });
    await expect(ui.dialog.getByText("先前要点的过时回包。", { exact: true })).toHaveCount(0);
    await expect(ui.dialog.getByText("是否跟踪过错误数量？", { exact: true })).toBeVisible();
    await expect(ui.dialog.getByText("虚构增长 90%。", { exact: true })).toHaveCount(0);
    await expect(ui.dialog.getByText("这些记录如何被使用？", { exact: true })).toBeVisible();
    const unverified = ui.dialog.getByText("已管理一个生产 Kubernetes 集群。", { exact: true });
    await expect(unverified).toBeHidden();
    const current = async () => (await rows<CustomResume>(page, "customResumes")).find(row => row.meta.id === derived.meta.id)!;
    expect((await current()).content.projects[0]?.bullets).toEqual(item.bullets);
    expect((await ui.apply.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await ui.apply.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("mobile-review.png") });
    await ui.dialog.getByText("待核对的建议（1 条）", { exact: true }).tap();
    await expect(unverified).toBeVisible();
    await expect(ui.apply).toHaveCount(1);
    await ui.apply.tap();
    await expect(ui.dialog).toBeHidden();
    await expect(ui.bullets).toHaveValue([firstBullet, mobileRewrite].join("\n"));
    await expect.poll(async () => (await current()).content.projects[0]?.bullets).toEqual([firstBullet, mobileRewrite]);
    expect((await current()).sourceContentSnapshot).toEqual(derived.sourceContentSnapshot);
    expect((await rows<Resume>(page, "resumes"))[0]).toMatchObject({ ...master });
    await page.reload();
    await expect(ui.bullets).toHaveValue([firstBullet, mobileRewrite].join("\n"));
    const extracted = asText(await exportPdf(page, info, "mobile-updated-letter"));
    expect(extracted).toContain(mobileRewrite.replace(/\s/gu, ""));
    expect(extracted).not.toContain(secondBullet.replace(/\s/gu, ""));
  });
});

test("a raw local job and the empty-entry state work without a model or any API request", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const master = mixedMaster();
  const first = master.content.work[0]!;
  first.bullets = [firstBullet];
  master.content.work[1]!.bullets = [];
  await seedMaster(page, master);
  const job = await seedJob(page, true);
  await page.route(routePattern, route => { throw new Error(`Unexpected API-02 request to ${route.request().url()}`); });
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  const ui = controls(page, first.itemId);
  await ui.trigger.click();
  await ui.job.selectOption(job.meta.id);
  await expect(ui.dialog.getByRole("region", { name: "当前要点已写到" })).toContainText("TypeScript");
  await ui.generate.click();
  await expect(ui.dialog.getByRole("link", { name: "打开模型设置" })).toHaveAttribute("href", "/app/settings");
  await page.keyboard.press("Escape");
  await expect(ui.trigger).toBeFocused();
  const empty = controls(page, master.content.work[1]!.itemId);
  await empty.trigger.click();
  await expect(empty.job).toHaveValue(job.meta.id);
  await expect(empty.dialog.getByText("先在编辑器写下一条事实要点，再来生成建议。")).toBeVisible();
  await expect(empty.generate).toHaveCount(0);
  const close = empty.dialog.getByRole("button", { name: "关闭", exact: true });
  await close.press("Shift+Tab");
  await expect(empty.dialog.getByText("查看岗位原文", { exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  expect((await rows<TaskRow>(page, "taskStates")).filter(row => row.kind === "aiTask")).toEqual([]);
});
