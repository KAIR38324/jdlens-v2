import { spawn, type ChildProcess } from "node:child_process";
import { resolve } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { MatchTask, ResumeVariant } from "@jdlens/contract-client/generated";
import { assertValid } from "@jdlens/contract-client";
import { matchEvents, matchSeed, matchValidator, missingSkill, syntheticMatchKey, type MatchWire } from "./full-qa-match-decisions-helper.js";

let server: ChildProcess;
let apiBase: string;
test.beforeAll(async () => {
  const root = resolve(import.meta.dirname, "../../..");
  server = spawn(process.execPath, [resolve(root, "apps/api/node_modules/tsx/dist/cli.mjs"), resolve(import.meta.dirname, "full-qa-match-decisions-helper.ts")], {
    cwd: root, windowsHide: true, env: { ...process.env, FULL_QA_MATCH_DECISIONS_SERVER: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  apiBase = await new Promise<string>((resolveReady, reject) => {
    let output = ""; let errors = "";
    const timer = setTimeout(() => reject(new Error(`Test-only Fastify readiness: ${errors}`)), 20_000);
    server.stderr!.on("data", (chunk: Buffer) => { errors += chunk.toString(); });
    server.stdout!.on("data", (chunk: Buffer) => {
      output += chunk.toString(); const match = output.match(/"fullQaMatchDecisionsPort":"(\d+)"/);
      if (match) { clearTimeout(timer); resolveReady(`http://127.0.0.1:${match[1]}`); }
    });
    server.once("error", (error) => { clearTimeout(timer); reject(error); });
    server.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Test server exited ${code}: ${errors}`)); });
  });
});
test.afterAll(async () => {
  if (!server || server.exitCode !== null) return;
  await new Promise<void>((resolveExit, reject) => {
    const timer = setTimeout(() => reject(new Error("Test-only port 0 child did not exit")), 5000);
    server.once("exit", () => { clearTimeout(timer); resolveExit(); }); server.kill();
  });
});

async function rows<T>(page: Page, table: string): Promise<T[]> {
  return page.evaluate(async (tableName) => {
    const db = await new Promise<IDBDatabase>((resolveDb, reject) => {
      const open = indexedDB.open("jdlens-business-v2"); open.onsuccess = () => resolveDb(open.result); open.onerror = () => reject(open.error);
    });
    try { return await new Promise<unknown[]>((resolveRows, reject) => {
      const read = db.transaction(tableName, "readonly").objectStore(tableName).getAll(); read.onsuccess = () => resolveRows(read.result); read.onerror = () => reject(read.error);
    }); } finally { db.close(); }
  }, table) as Promise<T[]>;
}
async function task(page: Page) {
  const all = await rows<{ kind: string; payload: MatchTask }>(page, "taskStates");
  const found = all.filter((row) => row.kind === "matchTask"); expect(found).toHaveLength(1);
  assertValid("MatchTask", found[0]!.payload); return found[0]!.payload;
}
async function wire(jdId: string) {
  const response = await fetch(`${apiBase}/__full-qa-wire`); expect(response.status).toBe(200);
  return (await response.json() as MatchWire[]).filter((entry) => (entry.input as { input: { jd: { id: string } } }).input.jd.id === jdId);
}
async function seedAndStart(page: Page) {
  const seed = matchSeed();
  await page.addInitScript((base) => { localStorage.setItem("jdlens.apiBaseOverride", base); localStorage.removeItem("jdlens.mockScenario"); }, apiBase);
  await page.goto("/app/resumes"); await expect(page.getByRole("heading", { name: "简历资产库", exact: true })).toBeVisible();
  await page.evaluate(async ({ resume, jd, key }) => {
    for (const [dbName, table, data] of [
      ["jdlens-business-v2", "resumes", { ...resume, ...resume.meta }],
      ["jdlens-business-v2", "jds", { ...jd, ...jd.meta }],
      ["jdlens-secrets-v2", "providerConfigs", { id: "full-qa-match-decisions", providerId: "custom", displayName: "Synthetic only", model: "full-qa-dynamic", baseUrl: "https://provider.example.invalid", apiKey: key, isDefault: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
    ] as const) {
      const open = indexedDB.open(dbName);
      const db = await new Promise<IDBDatabase>((resolveDb, reject) => { open.onsuccess = () => resolveDb(open.result); open.onerror = () => reject(open.error); });
      try { await new Promise<void>((resolveWrite, reject) => {
        const tx = db.transaction(table, "readwrite"); tx.objectStore(table).put(data);
        tx.oncomplete = () => resolveWrite(); tx.onabort = () => reject(tx.error); tx.onerror = () => reject(tx.error);
      }); } finally { db.close(); }
    }
  }, { ...seed, key: syntheticMatchKey });
  const originals = { resumes: await rows(page, "resumes"), jds: await rows(page, "jds") };
  await page.goto("/app/match");
  await page.getByLabel("母版简历").selectOption(seed.resume.meta.id); await page.getByLabel("目标 JD").selectOption(seed.jd.meta.id);
  await page.getByRole("button", { name: "创建并进入工作区" }).click(); await page.waitForURL(/\/app\/match\/[^/]+$/);
  await expect(page.getByLabel("匹配得分")).toBeVisible({ timeout: 20_000 });
  return { ...seed, originals };
}
async function sourcesUnchanged(page: Page, originals: { resumes: unknown[]; jds: unknown[] }) {
  expect(await rows(page, "resumes")).toEqual(originals.resumes); expect(await rows(page, "jds")).toEqual(originals.jds);
}
function assertWire(entries: MatchWire[], expectedApis: string[]) {
  expect(entries.map((entry) => entry.api)).toEqual(expectedApis);
  for (const entry of entries) {
    const name = entry.api === "07" ? "MatchReportRequest" : "ResumeRewriteRequest";
    matchValidator.assert(name, entry.input); expect(entry.version).toBe("2.0.0");
    const source = matchEvents(entry.sourceEvents.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""), entry.api);
    expect(source.at(-1)!.type).toBe("completed"); expect(source.filter((event) => ["completed", "failed", "cancelled"].includes(String(event.type)))).toHaveLength(1);
    matchValidator.assert(entry.api === "07" ? "MatchReport" : "ResumeRewriteResult", source.at(-1)!.data);
    if (entry.networkFault) { expect(entry.deliveredEvents).toEqual(source.slice(0, -1)); expect(entry.deliveredEvents.at(-1)!.type).toBe("partial"); }
    else expect(entry.deliveredEvents).toEqual(source);
  }
}
async function evidence(page: Page, info: TestInfo, jdId: string, label: string) {
  await info.attach(`${label}-actual-fastify-wire.json`, { body: JSON.stringify(await wire(jdId), null, 2), contentType: "application/json" });
  await info.attach(`${label}-db.json`, { body: JSON.stringify({ tasks: await rows(page, "taskStates"), resumes: await rows(page, "resumes"), jds: await rows(page, "jds"), variants: await rows(page, "resumeVariants") }, null, 2), contentType: "application/json" });
  await info.attach(`${label}-ui.txt`, { body: await page.locator("body").innerText(), contentType: "text/plain" });
}

test("T16 real API07 demonstrated evidence and unsupported gap stay distinct; source entities never change", async ({ page }, info) => {
  const input = await seedAndStart(page);
  try {
    const report = page.getByRole("region", { name: "匹配报告" });
    const capabilities = report.locator("section").filter({ has: page.getByRole("heading", { name: "能力对照（2）", exact: true }) });
    await expect(capabilities.getByText("已体现", { exact: true })).toBeVisible();
    await expect(capabilities.getByText("✓ /work/0/bullets/0", { exact: false })).toBeVisible();
    await expect(capabilities.getByText(missingSkill, { exact: false })).toBeVisible();
    await expect(capabilities.getByText("缺失", { exact: true })).toBeVisible();
    await expect(report.getByText(`是否有 ${missingSkill} 相关真实经历？请补充来源。`, { exact: true })).toBeVisible();
    const current = await task(page);
    expect(current.stage).toBe("report"); expect(current.resumeId).toBe(input.resume.meta.id); expect(current.jdId).toBe(input.jd.meta.id);
    expect(current.report!.capabilities).toEqual([
      { capability: input.jd.requirements[0], status: "demonstrated", evidenceRefs: [{ entityType: "resume", entityId: input.resume.meta.id, itemId: input.resume.content.work[0]!.itemId, fieldPath: "/work/0/bullets/0", quote: input.resume.content.work[0]!.bullets[0], range: null }] },
      { capability: missingSkill, status: "missing", evidenceRefs: [] },
    ]);
    expect(current.proposals).toEqual([]); expect(current.decisions).toEqual([]); expect(await rows(page, "resumeVariants")).toEqual([]);
    await sourcesUnchanged(page, input.originals);
    const beforeWire = await wire(input.jd.meta.id); assertWire(beforeWire, ["07"]);
    await page.reload(); await expect(page.getByLabel("匹配得分")).toBeVisible();
    expect(await task(page)).toEqual(current); expect(await wire(input.jd.meta.id)).toEqual(beforeWire); await sourcesUnchanged(page, input.originals);
  } finally { await evidence(page, info, input.jd.meta.id, "T16"); }
});

test("T17 real API08 partial EOF → refresh → explicit review → edit/reject/restore → one atomic variant", async ({ page }, info) => {
  test.setTimeout(90_000);
  const input = await seedAndStart(page);
  try {
    await page.getByRole("button", { name: "生成定向改写建议" }).click();
    const state = page.getByRole("region", { name: "任务状态" });
    await expect(state.getByText("任务失败", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(state.getByText(/STREAM_INCOMPLETE/)).toBeVisible();
    const interrupted = await task(page);
    expect(interrupted.stage).toBe("failed"); expect(interrupted.rewritePartial!.proposals).toHaveLength(3);
    expect(new Set(interrupted.rewritePartial!.proposals.map((proposal) => proposal.targetField)).size).toBe(3);
    expect(interrupted.proposals).toEqual([]); expect(interrupted.decisions).toEqual([]); expect(await rows(page, "resumeVariants")).toEqual([]);
    await sourcesUnchanged(page, input.originals);
    const beforeWire = await wire(input.jd.meta.id); assertWire(beforeWire, ["07", "08"]); expect(beforeWire[1]!.networkFault).toBe("eof-after-first-partial");
    await evidence(page, info, input.jd.meta.id, "T17-interrupted");
    await page.reload();
    await expect(page.getByRole("button", { name: "将 3 条已完成草稿转入审核", exact: true })).toBeVisible();
    expect(await task(page)).toEqual(interrupted); expect(await wire(input.jd.meta.id)).toEqual(beforeWire);
    expect(await rows(page, "resumeVariants")).toEqual([]); await sourcesUnchanged(page, input.originals);
    await page.getByRole("button", { name: "将 3 条已完成草稿转入审核", exact: true }).click();
    const review = page.getByRole("region", { name: "审核建议" }); await expect(review).toBeVisible();
    const proposals = (await task(page)).proposals; expect(proposals).toEqual(interrupted.rewritePartial!.proposals);
    const cards = proposals.map((proposal) => review.locator("li").filter({ has: page.getByText(proposal.targetField, { exact: true }) }));
    await cards[0]!.getByRole("button", { name: "编辑后采纳", exact: true }).click();
    const edited = `${proposals[0]!.originalText}；`;
    await cards[0]!.getByLabel("编辑建议文本").fill(edited); await cards[0]!.getByRole("button", { name: "确认采纳编辑文本", exact: true }).click();
    await expect(cards[0]!.getByText("编辑后采纳", { exact: true })).toBeVisible();
    await cards[1]!.getByRole("button", { name: "拒绝", exact: true }).click(); await expect(cards[1]!.getByText("已拒绝", { exact: true })).toBeVisible();
    await cards[2]!.getByRole("button", { name: "采纳", exact: true }).click(); await expect(cards[2]!.getByText("已采纳", { exact: true })).toBeVisible();
    await cards[2]!.getByRole("button", { name: "恢复原文", exact: true }).click(); await expect(cards[2]!.getByText("已恢复原文", { exact: true })).toBeVisible();
    const reviewed = await task(page);
    expect(reviewed.decisions.map((decision) => ({ id: decision.proposalId, decision: decision.decision, text: decision.editedText }))).toEqual([
      { id: proposals[0]!.proposalId, decision: "accepted-edited", text: edited },
      { id: proposals[1]!.proposalId, decision: "rejected", text: null },
      { id: proposals[2]!.proposalId, decision: "restored", text: null },
    ]);
    expect(await rows(page, "resumeVariants")).toEqual([]); await sourcesUnchanged(page, input.originals);
    await page.reload(); await expect(page.getByRole("region", { name: "审核建议" })).toBeVisible();
    expect(await task(page)).toEqual(reviewed); expect(await wire(input.jd.meta.id)).toEqual(beforeWire);
    // Real rapid repeat activation: two DOM click events, no direct gateway/DB commit call.
    await page.getByRole("button", { name: "生成定向版本", exact: true }).evaluate((button) => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
    await expect(page.getByText("定向版本已生成", { exact: true })).toBeVisible();
    const variants = await rows<ResumeVariant & Record<string, unknown>>(page, "resumeVariants"); expect(variants).toHaveLength(1);
    const variant = variants[0]!;
    const normalized = { ...variant }; for (const key of ["id", "schemaVersion", "revision", "createdAt", "updatedAt", "archivedAt"]) delete normalized[key];
    assertValid("ResumeVariant", normalized);
    expect(variant.meta.id).toMatch(/^[0-9a-f-]{36}$/); expect(variant.parentResumeId).toBe(input.resume.meta.id); expect(variant.targetJdId).toBe(input.jd.meta.id);
    const expectedContent = structuredClone(input.resume.content); expectedContent.work[0]!.bullets[0] = edited;
    expect(variant.content).toEqual(expectedContent); expect(variant.acceptedChangeIds).toEqual([proposals[0]!.proposalId]); expect(variant.rejectedChangeIds).toEqual([proposals[1]!.proposalId]);
    const completed = await task(page); expect(completed.stage).toBe("completed"); expect(completed.resumeId).toBe(variant.parentResumeId); expect(completed.jdId).toBe(variant.targetJdId); expect(completed.decisions).toEqual(reviewed.decisions);
    await sourcesUnchanged(page, input.originals); expect(await wire(input.jd.meta.id)).toEqual(beforeWire);
    await page.reload(); await expect(page.getByText("定向版本已生成", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "生成定向版本", exact: true })).toHaveCount(0);
    expect(await rows(page, "resumeVariants")).toEqual(variants); expect(await task(page)).toEqual(completed); await sourcesUnchanged(page, input.originals);
  } finally { await evidence(page, info, input.jd.meta.id, "T17-final"); }
});
