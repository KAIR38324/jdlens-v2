import { expect, test, type Page } from "@playwright/test";
import { assertValid } from "@jdlens/contract-client";
import { seedAiProvider } from "./helpers";

const RESUME_ID = "44444444-4444-4444-8444-444444444444";
const JD_ID = RESUME_ID;
const WORK_ITEM_ID = "55555555-5555-4555-8555-555555555555";
const INTERVIEW_URL = `/app/interview?jd=${JD_ID}&resume=${RESUME_ID}&tab=mock`;

function buildResumeRow(now: string) {
  const entity = {
    meta: { id: RESUME_ID, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
    name: "Luna T20 合成简历", language: "zh-CN", targetRoles: ["后端工程师"],
    content: {
      basics: { fullName: "合成用户", headline: "后端工程师", email: "synthetic@example.invalid", phone: null, location: "上海", summary: "合成面试恢复测试。", links: [] },
      targetRoles: ["后端工程师"],
      work: [{ itemId: WORK_ITEM_ID, title: "合成公司", subtitle: "工程师", startDate: { year: 2023, month: 1 }, endDate: null, current: true, bullets: ["参与服务端维护"], keywords: [], details: {} }],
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

async function readStore(page: Page, storeName: string) {
  return page.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains(name)) return [];
      return await new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const request = db.transaction(name, "readonly").objectStore(name).getAll();
        request.onsuccess = () => resolve(request.result as Record<string, unknown>[]);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, storeName);
}

function containsJsonValue(value: unknown, expected: unknown): boolean {
  if (equalJson(value, expected)) return true;
  if (Array.isArray(value)) return value.some((item) => containsJsonValue(item, expected));
  if (typeof value === "object" && value !== null) return Object.values(value).some((item) => containsJsonValue(item, expected));
  return false;
}

function equalJson(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((item, index) => equalJson(item, right[index]));
  }
  if (typeof left !== "object" || left === null || typeof right !== "object" || right === null) return false;
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const keys = Object.keys(leftRecord);
  return keys.length === Object.keys(rightRecord).length && keys.every((key) => Object.hasOwn(rightRecord, key) && equalJson(leftRecord[key], rightRecord[key]));
}

test("T20: API-12 partial failure survives refresh as recoverable non-final output", async ({ page }) => {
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

  const partialSummary = "合成 partial：本轮回答需补充可核验细节。";
  let api12RequestCount = 0;
  let capturedEvents: { type: string; sequence: number; requestId: string }[] = [];
  await page.route("**/api/v2/ai/interview/reports:generate", async (route) => {
    api12RequestCount += 1;
    const body = route.request().postDataJSON() as { input?: { partial?: boolean; turns?: { turnId?: string }[] } };
    expect(body.input?.partial).toBe(true);
    expect(body.input?.turns?.[0]?.turnId).toBeTruthy();
    const turnId = body.input!.turns![0]!.turnId!;
    const requestId = route.request().headers()["x-request-id"]!;
    const timestamp = new Date().toISOString();
    const events = [
      { eventId: "60000001-0000-4000-8000-000000000000", requestId, sequence: 0, type: "started", capability: "API-12", timestamp },
      { eventId: "60000002-0000-4000-8000-000000000000", requestId, sequence: 1, type: "progress", capability: "API-12", timestamp, progress: { stage: "validate", completed: 0, total: 1 } },
      { eventId: "60000003-0000-4000-8000-000000000000", requestId, sequence: 2, type: "partial", capability: "API-12", timestamp, data: { perTurn: [{ turnId, summary: partialSummary }] } },
      { eventId: "60000004-0000-4000-8000-000000000000", requestId, sequence: 3, type: "failed", capability: "API-12", timestamp, error: { code: "PROVIDER_RESPONSE_INVALID", message: "合成 provider 中断", retryable: true, details: [] } },
    ];
    for (const event of events) assertValid("API12StreamEvent", event);
    assertValid("API12PartialData", events[2]!.data);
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
  const response = await api12Response;
  expect(response.status()).toBe(200);
  expect(response.headers()["x-contract-version"]).toBe("2.0.0");
  expect(capturedEvents.map(({ type }) => type)).toEqual(["started", "progress", "partial", "failed"]);
  expect(capturedEvents.map(({ sequence }) => sequence)).toEqual([0, 1, 2, 3]);
  expect(capturedEvents.every(({ requestId }) => requestId === response.headers()["x-request-id"])).toBe(true);

  const sessions = await readStore(page, "mockInterviewSessions");
  const session = sessions.find((row) => row.jdId === JD_ID && row.resumeId === RESUME_ID);
  expect(session).toBeTruthy();
  expect(session?.status).toBe("active");
  expect(session?.report).toBeNull();
  const taskStates = await readStore(page, "taskStates");
  const api12Task = taskStates.find((row) => ((row.payload as { task?: { capability?: string } }).task?.capability) === "API-12");
  expect(api12Task).toBeTruthy();
  expect(api12Task?.status).toBe("failed");
  const taskPayload = api12Task?.payload as { draft?: unknown };
  expect.soft(containsJsonValue(taskPayload?.draft, eventsPartialData(capturedEvents, partialSummary))).toBe(true);

  await page.reload();
  const resumedTask = page.getByRole("status").filter({ hasText: "上次模拟面试请求" });
  await expect(resumedTask).toBeVisible();
  await expect(resumedTask).toContainText("failed");
  expect(api12RequestCount).toBe(1);
  await resumedTask.getByRole("button", { name: "恢复" }).click();
  await expect(page.getByRole("status").filter({ hasText: "该任务没有可恢复的草稿快照" })).toHaveCount(0);
  await expect.soft(page.getByText(partialSummary, { exact: true })).toBeVisible();
  await expect(resumedTask).toContainText("failed");
  await expect(page.getByRole("region", { name: "面试报告" })).toHaveCount(0);
  expect(api12RequestCount).toBe(1);
});

function eventsPartialData(events: { type: string; [key: string]: unknown }[], summary: string) {
  const event = events.find(({ type }) => type === "partial") as { data?: unknown } | undefined;
  expect(event?.data).toEqual({ perTurn: [expect.objectContaining({ summary })] });
  return event?.data;
}
