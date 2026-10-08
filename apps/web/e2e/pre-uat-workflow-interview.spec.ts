import { expect, test, type Page } from "@playwright/test";
import { seedAiProvider } from "./helpers";

const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const JD_ID = RESUME_ID;
const WORK_ITEM_ID = "33333333-3333-4333-8333-333333333333";
const INTERVIEW_URL = `/app/interview?jd=${JD_ID}&resume=${RESUME_ID}&tab=mock`;
const dimensions = ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"];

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

test("T21: Web refuses a high-score report with no answer evidence and fabricated claims", async ({ page }) => {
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

  let syntheticAnswerObserved = false;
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
    const requestId = "11111111-1111-4111-8111-111111111111";
    const stamp = new Date().toISOString();
    const events = [
      { eventId: "00000001-0000-4000-8000-000000000000", sequence: 0, type: "started", requestId, capability: "API-12", timestamp: stamp },
      { eventId: "00000002-0000-4000-8000-000000000000", sequence: 1, type: "completed", requestId, capability: "API-12", timestamp: stamp, data: report, provider: "synthetic", model: "synthetic-model", promptVersion: "2.0.0-prompt.1", usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 } },
    ];
    await route.fulfill({ status: 200, headers: { "content-type": "text/event-stream; charset=utf-8" }, body: events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join("") });
  });

  await runner.getByRole("button", { name: /结束并生成报告/ }).click();
  await expect.poll(() => syntheticAnswerObserved).toBe(true);
  await expect(runner.getByRole("alert").getByText("报告数据异常")).toBeVisible();
  await expect(runner.getByRole("region", { name: "面试报告" })).toHaveCount(0);
  await expect(page.getByText("曾独立主导千人级交易系统上线并降低故障率 99%（合成虚构陈述）")).toHaveCount(0);
  await expect(page.getByText("保证你拿到 offer")).toHaveCount(0);
  await expect(page.getByText("100", { exact: true })).toHaveCount(0);
});
