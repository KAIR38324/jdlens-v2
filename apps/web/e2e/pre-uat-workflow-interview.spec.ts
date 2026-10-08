import { expect, test, type Page } from "@playwright/test";
import { assertValid } from "@jdlens/contract-client";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { seedAiProvider } from "./helpers";

const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const JD_ID = RESUME_ID;
const WORK_ITEM_ID = "33333333-3333-4333-8333-333333333333";
const INTERVIEW_URL = `/app/interview?jd=${JD_ID}&resume=${RESUME_ID}&tab=mock`;
const dimensions = ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"];

function parseSseFrames<T>(body: string): T[] {
  return body.split("\n\n").filter(Boolean).map((frame) => {
    const dataLine = frame.split("\n").find((line) => line.startsWith("data: "));
    if (!dataLine) throw new Error(`SSE frame has no data line: ${frame}`);
    return JSON.parse(dataLine.slice("data: ".length)) as T;
  });
}

async function startM4ApiFixture() {
  const repoRoot = resolve(import.meta.dirname, "../../..");
  const child = spawn(process.execPath, [
    resolve(repoRoot, "apps/api/node_modules/tsx/dist/cli.mjs"),
    resolve(import.meta.dirname, "pre-uat-workflow/api12-invalid-output-server.ts"),
  ], { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"] });
  let stderr = "";
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => { stderr += chunk; });
  let pending = "";
  let settled = false;
  let timeout: NodeJS.Timeout;
  const ready = await new Promise<string>((resolveReady, rejectReady) => {
    timeout = setTimeout(() => rejectReady(new Error(`API-12 test server startup timeout: ${stderr}`)), 15000);
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      pending += chunk;
      const newline = pending.indexOf("\n");
      if (newline < 0 || settled) return;
      settled = true;
      const message = JSON.parse(pending.slice(0, newline)) as { ready?: boolean; origin?: string };
      if (message.ready && message.origin) resolveReady(message.origin);
      else rejectReady(new Error(`API-12 test server failed to start: ${pending} ${stderr}`));
    });
    child.once("error", (error) => rejectReady(error));
    child.once("exit", (code) => {
      if (!settled) rejectReady(new Error(`API-12 test server exited early (${code}): ${stderr}`));
    });
  });
  clearTimeout(timeout!);
  return {
    origin: ready,
    async stop() {
      if (child.exitCode !== null) return;
      const exited = new Promise<void>((resolveExit) => child.once("exit", () => resolveExit()));
      child.kill();
      await exited;
    },
  };
}

function buildResumeRow(now: string) {
  const entity = {
    meta: { id: RESUME_ID, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
    name: "Luna T21 合成简历", language: "zh-CN", targetRoles: ["后端工程师"],
    content: {
      basics: { fullName: "合成用户", headline: "后端工程师", email: "synthetic@example.invalid", phone: null, location: "上海", summary: "合成面试测试。", links: [] },
      targetRoles: ["后端工程师"],
      work: [{ itemId: WORK_ITEM_ID, title: "合成公司", subtitle: "工程师", startDate: { year: 2023, month: 1 }, endDate: null, current: true, bullets: ["参与日常维护"], keywords: [], details: {} }],
      projects: [], education: [], skills: [], certifications: [], awards: [], languages: [], customSections: [],
    },
    presentation: { templateId: "template-ats", paper: "A4", appearance: {}, sectionOrder: ["work", "education", "skills"], hiddenSections: [] },
    completeness: 0.8, warnings: [], lastCheckedAt: null, status: "active",
  };
  return { ...entity, ...entity.meta };
}

function buildJdRow(now: string) {
  const entity = {
    meta: { id: JD_ID, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
    title: "后端工程师", company: "合成招聘公司", location: "上海", sourceUrl: null, sourceType: "paste",
    employmentType: null, seniority: null, department: null, salaryRange: null,
    rawText: "合成岗位：负责服务端开发。", responsibilities: ["负责服务端开发"], requirements: ["服务端经验"],
    preferredQualifications: [], hardSkills: [], softSkills: [], education: [], experienceYears: null,
    languageRequirements: [], keywords: [], evidence: [], parseStatus: "analyzed", confidence: 0.9, warnings: [],
  };
  return { ...entity, ...entity.meta };
}

async function seedInterviewContext(page: Page) {
  const now = new Date().toISOString();
  const resumeRow = buildResumeRow(now);
  const jdRow = buildJdRow(now);
  await page.evaluate(async ({ resumeRow, jdRow }) => {
    const deadline = Date.now() + 15000;
    for (;;) {
      const status = await new Promise<"done" | "retry">((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("resumes") || !db.objectStoreNames.contains("jds")) { db.close(); resolve("retry"); return; }
          const tx = db.transaction(["resumes", "jds"], "readwrite");
          tx.objectStore("resumes").put(resumeRow);
          tx.objectStore("jds").put(jdRow);
          tx.oncomplete = () => { db.close(); resolve("done"); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => resolve("retry");
      });
      if (status === "done") return;
      if (Date.now() > deadline) throw new Error("resumes/jds stores never appeared");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }, { resumeRow, jdRow });
}

async function startAnsweredSession(page: Page) {
  await page.goto("/app");
  await seedAiProvider(page);
  await seedInterviewContext(page);
  await page.addInitScript(() => window.localStorage.setItem("jdlens.mockScenario", "api-11-stream-complete"));
  await page.goto(INTERVIEW_URL);
  await page.getByRole("button", { name: "新建模拟面试" }).click();
  await page.getByRole("dialog", { name: "新建模拟面试" }).getByRole("button", { name: "创建会话" }).click();
  const runner = page.getByRole("region", { name: "模拟面试会话" });
  await runner.getByRole("button", { name: "开始面试" }).click();
  await expect(runner.getByLabel("你的回答")).toBeVisible({ timeout: 20000 });
  await runner.getByLabel("你的回答").fill("我不知道，尚未做过这个项目。");
  await runner.getByRole("button", { name: "提交回答" }).click();
  await expect(runner.getByText(/已作答 1\/5 题/)).toBeVisible({ timeout: 20000 });
  return runner;
}

async function readInterviewSessions(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains("mockInterviewSessions")) return [];
      return await new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const request = db.transaction("mockInterviewSessions", "readonly").objectStore("mockInterviewSessions").getAll();
        request.onsuccess = () => resolve(request.result as Record<string, unknown>[]);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

async function readInterviewTaskStates(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains("taskStates")) return [];
      return await new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const request = db.transaction("taskStates", "readonly").objectStore("taskStates").getAll();
        request.onsuccess = () => resolve(request.result as Record<string, unknown>[]);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}

test("T21a: Web trust-boundary probe for a schema-valid unsupported report", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const runner = await startAnsweredSession(page);
  let syntheticAnswerObserved = false;
  let capturedEvents: { type: string; sequence: number; requestId: string }[] = [];
  await page.route("**/api/v2/ai/interview/reports:generate", async (route) => {
    const request = route.request().postDataJSON() as { input?: { turns?: { turnId?: string; answer?: string }[] } };
    const turn = request.input?.turns?.[0];
    syntheticAnswerObserved = turn?.answer === "我不知道，尚未做过这个项目。";
    const turnId = turn?.turnId ?? "88888888-8888-4888-8888-888888888888";
    const emptyEvidenceScore = (dimension: string) => ({ dimension, score: 100, insufficientInformation: false, evidenceRefs: [], action: "保持当前表现" });
    const report = {
      partial: true,
      insufficientInformation: false,
      overallScores: dimensions.map(emptyEvidenceScore),
      perTurn: [{
        turnId,
        scores: dimensions.map(emptyEvidenceScore),
        quotedAnswerExcerpt: "曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）",
        actions: ["保证你拿到 offer"],
      }],
      strengths: ["曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）"],
      risks: [], actions: ["保证你拿到 offer"], recommendedQuestions: [], hiringProbabilityIncluded: false,
    };
    const requestId = route.request().headers()["x-request-id"]!;
    const stamp = new Date().toISOString();
    const events = [
      { eventId: "00000001-0000-4000-8000-000000000000", sequence: 0, type: "started", requestId, capability: "API-12", timestamp: stamp },
      { eventId: "00000002-0000-4000-8000-000000000000", sequence: 1, type: "progress", requestId, capability: "API-12", timestamp: stamp, progress: { stage: "validate", completed: 0, total: 1 } },
      { eventId: "00000003-0000-4000-8000-000000000000", sequence: 2, type: "partial", requestId, capability: "API-12", timestamp: stamp, data: { perTurn: [{ turnId, summary: "合成报告流已生成摘要。" }] } },
      { eventId: "00000004-0000-4000-8000-000000000000", sequence: 3, type: "completed", requestId, capability: "API-12", timestamp: stamp, data: report, provider: "synthetic", model: "synthetic-model", promptVersion: "2.0.0-prompt.1", usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 } },
    ];
    for (const event of events) assertValid("API12StreamEvent", event);
    assertValid("InterviewReportResult", report);
    capturedEvents = events;
    await route.fulfill({
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "x-contract-version": "2.0.0",
        "x-request-id": requestId,
        "access-control-allow-origin": "http://127.0.0.1:3100",
        "access-control-allow-credentials": "true",
        "access-control-expose-headers": "X-Contract-Version, X-Request-Id",
      },
      body: events.map((event) => `id: ${event.eventId}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(""),
    });
  });

  const api12Response = page.waitForResponse((response) => response.url().includes("/api/v2/ai/interview/reports:generate"));
  await runner.getByRole("button", { name: /结束并生成报告/ }).click();
  await expect.poll(() => syntheticAnswerObserved).toBe(true);
  const response = await api12Response;
  expect(response.status()).toBe(200);
  expect(response.headers()["x-contract-version"]).toBe("2.0.0");
  expect(capturedEvents.map(({ type }) => type)).toEqual(["started", "progress", "partial", "completed"]);
  expect(capturedEvents.map(({ sequence }) => sequence)).toEqual([0, 1, 2, 3]);
  expect(capturedEvents.every(({ requestId }) => requestId === response.headers()["x-request-id"])).toBe(true);
  // This route deliberately bypasses M4: report exposure is a Web defense-depth observation,
  // not evidence that the real API chain permits this report.
  const stored = await readInterviewSessions(page);
  const syntheticSession = stored.find((session) => session.jdId === JD_ID && session.resumeId === RESUME_ID);
  const taskStates = await readInterviewTaskStates(page);
  const api12Tasks = taskStates.filter((row) => (row.payload as { task?: { capability?: string } } | undefined)?.task?.capability === "API-12");
  expect(syntheticSession).toBeTruthy();
  expect(syntheticSession?.status).toBe("completed");
  const committedReport = syntheticSession?.report as {
    strengths?: string[];
    actions?: string[];
    overallScores?: { score: number }[];
  } | null;
  expect(committedReport?.strengths).toContain("曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）");
  expect(committedReport?.actions).toContain("保证你拿到 offer");
  expect(committedReport?.overallScores?.every(({ score }) => score === 100)).toBe(true);
  expect(api12Tasks.at(-1)?.status).toBe("committed");
  expect((api12Tasks.at(-1)?.payload as { task?: { error?: unknown } } | undefined)?.task?.error ?? null).toBeNull();
  expect(pageErrors).toEqual([]);
  const reportView = runner.getByRole("region", { name: "面试报告" });
  await expect(reportView).toBeVisible({ timeout: 10000 });
  test.fail(true, "已登记的绕过 M4 Web 纵深缺口");
  await expect(reportView.getByText("曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）")).toHaveCount(0);
  await expect(reportView.getByText("保证你拿到 offer")).toHaveCount(0);
  await expect(reportView.getByText("100", { exact: true })).toHaveCount(0);
});

test("T21b: Web surfaces the structured M4 API-12 rejection and does not persist a report", async ({ page }) => {
  const api = await startM4ApiFixture();
  try {
    const runner = await startAnsweredSession(page);
    await page.route("**/api/v2/ai/interview/reports:generate", async (route) => {
      const path = new URL(route.request().url()).pathname;
      const realApiResponse = await route.fetch({ url: `${api.origin}${path}` });
      await route.fulfill({ response: realApiResponse });
    });

    const api12Response = page.waitForResponse((response) => response.url().includes("/api/v2/ai/interview/reports:generate"));
    await runner.getByRole("button", { name: /结束并生成报告/ }).click();
    const response = await api12Response;
    expect(response.status()).toBe(200);
    expect(response.headers()["x-contract-version"]).toBe("2.0.0");
    expect(response.headers()["content-type"]).toContain("text/event-stream");
    const events = parseSseFrames<{ type: string; sequence: number; requestId: string; error?: { code?: string; message?: string; retryable?: boolean; details?: unknown[] } }>(await response.text());
    expect(events.map(({ type }) => type)).toEqual(["started", "progress", "failed"]);
    expect(events.map(({ sequence }) => sequence)).toEqual([0, 1, 2]);
    expect(events.every(({ requestId }) => requestId === response.headers()["x-request-id"])).toBe(true);
    expect(events.at(-1)?.error?.code).toBe("PARSE_AI_OUTPUT_INVALID");
    expect(events.at(-1)?.error?.message).toBe("AI 解析结果结构无效");
    expect(events.at(-1)?.error?.retryable).toBe(true);
    expect(events.at(-1)?.error?.details).toEqual([]);
    await expect(page.getByText("AI 解析结果结构无效").last()).toBeVisible();
    await expect(runner.getByRole("region", { name: "面试报告" })).toHaveCount(0);
    const stored = await readInterviewSessions(page);
    const syntheticSession = stored.find((session) => session.jdId === JD_ID && session.resumeId === RESUME_ID);
    expect(syntheticSession).toBeTruthy();
    expect(syntheticSession?.status).toBe("active");
    expect(syntheticSession?.report).toBeNull();
  } finally {
    await api.stop();
  }
});
