import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { Application, JD, Resume, MatchTask, MockInterviewSession, ResumeContent, ResumeVariant } from "@jdlens/contract-client/generated";
import { ContractValidator, type ContractName } from "../../api/src/contracts.js";
import { apiCases } from "./full-qa-real-api-provider.js";

const validator = new ContractValidator();
const jdText = "后端工程师\n实时合成招聘公司\n开发可靠服务\nTypeScript\n性能优化经验";
const sourceBullet = "将批处理耗时从 40 分钟降至 15 分钟";
let server: ChildProcess;
let apiBase: string;

test.beforeAll(async () => {
  const root = resolve(import.meta.dirname, "../../..");
  server = spawn(process.execPath, [resolve(root, "apps/api/node_modules/tsx/dist/cli.mjs"), resolve(import.meta.dirname, "full-qa-real-api-provider.ts")], {
    cwd: root, windowsHide: true, env: { ...process.env, FULL_QA_REAL_API_SERVER: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  apiBase = await new Promise<string>((resolvePort, reject) => {
    let output = "";
    let errors = "";
    const timer = setTimeout(() => reject(new Error(`Real Fastify port readiness timeout: ${errors}`)), 20_000);
    server.stderr!.on("data", (chunk: Buffer) => { errors += chunk.toString(); });
    server.stdout!.on("data", (chunk: Buffer) => {
      output += chunk.toString();
      const match = output.match(/"fullQaRealApiPort":(\d+)/);
      if (match) { clearTimeout(timer); resolvePort(`http://127.0.0.1:${match[1]}`); }
    });
    server.once("error", (error) => { clearTimeout(timer); reject(error); });
    server.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Synthetic server exited ${code}: ${errors}`)); });
  });
});
test.afterAll(() => { server?.kill(); });

async function rows<T>(page: Page, table: string): Promise<T[]> {
  return page.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((resolveDb, reject) => {
      const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolveDb(request.result); request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<unknown[]>((resolveRows, reject) => {
        const request = db.transaction(name, "readonly").objectStore(name).getAll(); request.onsuccess = () => resolveRows(request.result); request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  }, table) as Promise<T[]>;
}

function observeRealApi(page: Page) {
  const pending: Array<Promise<{ api: string; requestId: unknown; version: string | undefined; events: unknown[] }>> = [];
  const unexpected: string[] = [];
  page.on("request", (request) => {
    if (!request.url().includes("/api/v2/ai/")) return;
    if (!request.url().startsWith(`${apiBase}/`)) unexpected.push(request.url());
  });
  page.on("response", (response) => {
    const entry = apiCases.find((item) => new URL(response.url()).pathname === item.path);
    if (!entry || response.request().method() !== "POST") return;
    pending.push((async () => {
      expect(response.url()).toMatch(new RegExp(`^${apiBase.replace(/\./g, "\\.")}/`));
      expect(response.request().headers()["x-mock-scenario"]).toBeUndefined();
      validator.assert(entry.request, response.request().postDataJSON());
      expect(response.status()).toBe(200);
      const headers = await response.allHeaders();
      expect(headers["x-contract-version"]).toBe("2.0.0");
      const text = await response.text();
      expect(headers["content-type"]).toContain("text/event-stream");
      const events = text.split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as Record<string, unknown>);
      events.forEach((event) => validator.assert(`API${entry.api}StreamEvent` as ContractName, event));
      expect(events[0]?.type).toBe("started");
      expect(events.at(-1)?.type).toBe("completed");
      expect(events.filter((event) => ["completed", "failed", "cancelled"].includes(String(event.type)))).toHaveLength(1);
      expect(new Set(events.map((event) => event.eventId)).size).toBe(events.length);
      expect(new Set(events.map((event) => event.requestId)).size).toBe(1);
      return { api: entry.api, requestId: events[0]!.requestId, version: headers["x-contract-version"], events };
    })());
    // The final assertion below still awaits the original promise and fails the test.
    void pending.at(-1)!.catch(() => undefined);
  });
  return async (expectedApis: string[], info: TestInfo) => {
    expect(unexpected).toEqual([]);
    const ledger = await Promise.all(pending);
    expect([...new Set(ledger.map((entry) => entry.api))].sort()).toEqual([...expectedApis].sort());
    await info.attach("real-fastify-schema-validated-sse.json", { body: JSON.stringify(ledger, null, 2), contentType: "application/json" });
  };
}

async function context(page: Page) {
  await page.addInitScript((base) => { localStorage.setItem("jdlens.apiBaseOverride", base); localStorage.removeItem("jdlens.mockScenario"); }, apiBase);
  await page.goto("/app");
  const resumeId = randomUUID();
  // A synthetic input entity only; all AI results come from the actual Fastify router.
  const shape = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-10/success.request.json"), "utf8")) as { input: { resume: { content: ResumeContent } } };
  const content = shape.input.resume.content;
  content.basics.fullName = "实时合成用户";
  content.basics.summary = "专注于可靠的服务端工程。";
  content.work[0]!.itemId = randomUUID(); content.work[0]!.bullets = [sourceBullet]; content.work[0]!.keywords = ["TypeScript"];
  content.education = []; content.skills = [];
  const now = new Date().toISOString();
  const resume = { meta: { id: resumeId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
    name: "真实 API 合成母版", language: "zh-CN", targetRoles: ["后端工程师"], content,
    presentation: { templateId: "template-ats", paper: "A4", appearance: {}, sectionOrder: ["work", "education", "skills"], hiddenSections: [] },
    completeness: 0.8, warnings: [], lastCheckedAt: null, status: "active" };
  await page.evaluate(async (entity) => {
    for (const [dbName, table, value] of [
      ["jdlens-business-v2", "resumes", { ...entity, ...entity.meta }],
      ["jdlens-secrets-v2", "providerConfigs", { id: "full-qa-real-api", providerId: "custom", displayName: "Full QA synthetic Provider", baseUrl: "https://provider.example.invalid", model: "full-qa-dynamic", apiKey: "sk-full-qa-synthetic-only", isDefault: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
    ] as const) {
      const deadline = Date.now() + 15_000;
      for (;;) {
        const done = await new Promise<boolean>((resolveWrite, reject) => {
          const request = indexedDB.open(dbName); request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(table)) { db.close(); resolveWrite(false); return; }
            const tx = db.transaction(table, "readwrite"); tx.objectStore(table).put(value);
            tx.oncomplete = () => { db.close(); resolveWrite(true); }; tx.onerror = () => { db.close(); reject(tx.error); };
          };
        });
        if (done) break;
        if (Date.now() > deadline) throw new Error(`${dbName}.${table} not initialized`);
        await new Promise((resolveWait) => setTimeout(resolveWait, 100));
      }
    }
  }, resume);
  await page.goto("/app/jds/new?tab=paste");
  await page.getByLabel(/岗位正文/).fill(jdText);
  await page.getByLabel("岗位标题").fill("后端工程师"); await page.getByLabel("公司").fill("实时合成招聘公司");
  await page.getByRole("button", { name: "保存 JD" }).click();
  await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
  const jdId = page.url().match(/\/jds\/([^/?]+)/)![1]!;
  await page.getByRole("tab", { name: "画像" }).click();
  await page.getByRole("button", { name: "开始分析" }).click();
  const review = page.getByRole("dialog", { name: "分析结果差异审核" });
  await expect(review).toBeVisible({ timeout: 20_000 });
  // Receiving valid AI candidates must not silently apply fields.
  const before = (await rows<JD>(page, "jds"))[0]!;
  expect(before.hardSkills).toEqual([]);
  await review.getByRole("button", { name: /全部采纳/ }).click();
  await review.getByRole("button", { name: /应用所选/ }).click();
  await expect(page.getByText("已采纳所选字段并更新 JD")).toBeVisible();
  const jd = (await rows<JD>(page, "jds"))[0]!;
  expect(jd.meta.id).toBe(jdId); expect(jd.rawText).toBe(jdText); expect(jd.hardSkills).toEqual(["TypeScript"]);
  return { resumeId, jdId, content };
}

test("real API JD analysis → match → confirmed rewrite → linked application", async ({ page }, info) => {
  test.setTimeout(90_000);
  const verify = observeRealApi(page);
  const input = await context(page);
  await page.goto("/app/match");
  await page.getByLabel("母版简历").selectOption(input.resumeId); await page.getByLabel("目标 JD").selectOption(input.jdId);
  await page.getByRole("button", { name: "创建并进入工作区" }).click();
  await page.waitForURL(/\/app\/match\/[^/]+$/);
  await expect(page.getByLabel("匹配得分")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("✓ /work/0/bullets/0").first()).toBeVisible();
  await page.getByRole("button", { name: "生成定向改写建议" }).click();
  try {
    await expect(page.getByText(/^共 1 条建议 · 已采纳 0 · 已拒绝 0 · 待审 1$/)).toBeVisible({ timeout: 20_000 });
  } catch (error) {
    await info.attach("rewrite-failure-task-states.json", { body: JSON.stringify(await rows(page, "taskStates"), null, 2), contentType: "application/json" });
    const failureGraph = { variants: await rows(page, "resumeVariants"), resumes: await rows<Resume>(page, "resumes") };
    await info.attach("rewrite-failure-entity-graph.json", { body: JSON.stringify(failureGraph, null, 2), contentType: "application/json" });
    expect(failureGraph.variants).toHaveLength(0);
    expect(failureGraph.resumes[0]!.content).toEqual(input.content);
    await info.attach("rewrite-failure-visible-ui.txt", { body: await page.locator("body").innerText(), contentType: "text/plain" });
    await verify(["06", "07", "08"], info);
    throw error;
  }
  expect(await rows(page, "resumeVariants")).toHaveLength(0);
  expect((await rows<Resume>(page, "resumes"))[0]!.content).toEqual(input.content);
  await page.getByRole("button", { name: "采纳", exact: true }).click();
  await expect(page.getByText(/^共 1 条建议 · 已采纳 1 · 已拒绝 0 · 待审 0$/)).toBeVisible();
  expect(await rows(page, "resumeVariants")).toHaveLength(0);
  await page.getByRole("button", { name: "生成定向版本" }).click();
  await expect(page.getByText("定向版本已生成", { exact: true })).toBeVisible();
  const variants = await rows<ResumeVariant>(page, "resumeVariants");
  expect(variants).toHaveLength(1);
  const variant = variants[0]!;
  expect(variant.parentResumeId).toBe(input.resumeId); expect(variant.targetJdId).toBe(input.jdId);
  expect(variant.content.work[0]!.bullets).toEqual([`${sourceBullet}。`]); expect(variant.acceptedChangeIds).toHaveLength(1);
  expect((await rows<Resume>(page, "resumes"))[0]!.content).toEqual(input.content);
  const taskRows = await rows<{ kind: string; payload: MatchTask }>(page, "taskStates");
  const task = taskRows.find((row) => row.kind === "matchTask")!.payload;
  expect(task.resumeId).toBe(input.resumeId); expect(task.jdId).toBe(input.jdId);
  await page.goto("/app/applications");
  await page.getByRole("button", { name: "新增投递", exact: true }).click();
  const create = page.getByRole("dialog", { name: "新增投递" });
  await create.getByLabel("关联 JD").selectOption(input.jdId); await create.getByLabel("使用简历变体").selectOption(variant.meta.id);
  await create.getByLabel("初始状态").selectOption("applied");
  await create.getByRole("button", { name: "创建投递", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "已创建投递" })).toBeVisible();
  const applications = await rows<Application>(page, "applications");
  expect(applications).toHaveLength(1);
  expect(applications[0]!.jdId).toBe(input.jdId); expect(applications[0]!.resumeVariantId).toBe(variant.meta.id);
  expect(applications[0]!.linkedAssetSnapshots).toHaveLength(2);
  expect(await rows(page, "applicationEvents")).toHaveLength(1);
  await verify(["06", "07", "08"], info);
});

test("real API interview candidates → confirmed bank/draft → answered turn → evidence report", async ({ page }, info) => {
  test.setTimeout(90_000);
  const verify = observeRealApi(page);
  const input = await context(page);
  const url = `/app/interview?jd=${input.jdId}&resume=${input.resumeId}`;
  await page.goto(url);
  await page.getByRole("button", { name: "AI 生成题目" }).click();
  const generate = page.getByRole("dialog", { name: "AI 生成候选题" });
  await generate.getByLabel("数量（1-30）").fill("1"); await generate.getByRole("button", { name: "开始生成" }).click();
  const candidates = page.getByRole("region", { name: "AI 候选题审核区" });
  await expect(candidates).toBeVisible({ timeout: 20_000 });
  expect(await rows(page, "questions")).toHaveLength(0);
  await candidates.getByRole("checkbox").first().check(); await candidates.getByRole("button", { name: "入库所选（1）" }).click();
  await expect(page.getByRole("status").filter({ hasText: "已入库 1/1 题" })).toBeVisible();
  expect(await rows(page, "questions")).toHaveLength(1);
  await page.goto(`${url}&tab=intro`);
  await page.getByRole("group", { name: "目标时长" }).getByRole("button", { name: "60 秒" }).click();
  await page.getByRole("button", { name: "生成自我介绍" }).click();
  const intro = page.getByRole("region", { name: "自我介绍候选" });
  await expect(intro.getByLabel("自我介绍候选稿")).toHaveValue(new RegExp(sourceBullet), { timeout: 20_000 });
  expect(await rows(page, "selfIntroDrafts")).toHaveLength(0);
  await intro.getByLabel("自我介绍候选稿").fill(`您好，我是实时合成用户。${sourceBullet}。（人工确认稿）`);
  await intro.getByRole("button", { name: "保存为草稿" }).click();
  await expect(page.getByRole("region", { name: "自我介绍草稿" }).getByText(/人工确认稿/)).toBeVisible();
  expect(await rows(page, "selfIntroDrafts")).toHaveLength(1);
  await page.goto(`${url}&tab=mock`);
  await page.getByRole("button", { name: "新建模拟面试" }).click();
  const create = page.getByRole("dialog", { name: "新建模拟面试" });
  await create.getByLabel("计划题量（1-30）").fill("1"); await create.getByRole("button", { name: "创建会话" }).click();
  const runner = page.getByRole("region", { name: "模拟面试会话" });
  await runner.getByRole("button", { name: "开始面试" }).click();
  await expect(runner.getByText(/当前问题：/)).toBeVisible({ timeout: 20_000 });
  const answer = `我${sourceBullet}。`;
  await runner.getByLabel("你的回答").fill(answer); await runner.getByRole("button", { name: "提交回答" }).click();
  await expect(runner.getByText(/已作答 1\/1 题/)).toBeVisible({ timeout: 20_000 });
  await runner.getByRole("button", { name: "结束并生成报告", exact: true }).click();
  const report = page.getByRole("region", { name: "面试报告" });
  await expect(report).toBeVisible({ timeout: 20_000 });
  await expect(report.getByText("总体评分（六维）")).toBeVisible();
  for (const label of ["相关性", "结构", "事实可信度", "证据充分性", "岗位匹配", "表达清晰度"]) await expect(report.getByText(label, { exact: true }).first()).toBeVisible();
  await expect(report.locator(".jd-evidence").first()).toBeVisible();
  const sessions = await rows<MockInterviewSession>(page, "mockInterviewSessions");
  expect(sessions).toHaveLength(1);
  const session = sessions[0]!;
  expect(session.status).toBe("completed"); expect(session.jdId).toBe(input.jdId); expect(session.resumeId).toBe(input.resumeId);
  expect(session.report!.partial).toBe(false); expect(session.report!.hiringProbabilityIncluded).toBe(false);
  const answered = session.turns.find((turn) => turn.answer === answer)!;
  expect(answered).toBeTruthy(); expect(session.report!.perTurn[0]!.turnId).toBe(answered.turnId);
  for (const score of session.report!.overallScores) {
    expect(score.evidenceRefs[0]!.entityId).toBe(answered.turnId); expect(score.evidenceRefs[0]!.quote).toBe(answer);
  }
  // Recommended questions are also candidates until separately confirmed.
  expect(await rows(page, "questions")).toHaveLength(1);
  await page.reload(); await page.getByRole("tab", { name: "模拟面试" }).click();
  await page.getByRole("button", { name: /查看|报告/ }).first().click();
  await expect(page.getByRole("region", { name: "面试报告" })).toBeVisible();
  await verify(["06", "09", "10", "11", "12"], info);
});
