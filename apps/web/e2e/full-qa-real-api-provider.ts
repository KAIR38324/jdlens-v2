import { randomUUID } from "node:crypto";
import { buildApp } from "../../api/src/app.js";
import { ContractValidator, type ContractName } from "../../api/src/contracts.js";
import type { Provider } from "../../api/src/provider.js";
import { defaultRuntimeConfig } from "../../api/src/runtime.js";
import type { ResumeContent } from "@jdlens/contract-client/generated";

// Test-only Provider port. No network, paid credentials, fixture result, or mock route.
const validator = new ContractValidator();
type Turn = { turnId: string; question: string; answer: string | null };
type Input = {
  jd: { id: string; rawText: string; title: string; company: string; requirements: string[] };
  resume?: { id: string; content: ResumeContent };
  count?: number; categories?: string[]; difficulty?: string;
  currentQuestion?: string; currentAnswer?: string | null; recentTurns?: Turn[];
  partial?: boolean; turns?: Turn[];
};
const dimensions = ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"];
export const apiCases: Array<{ api: string; path: string; request: ContractName; result: ContractName }> = [
  { api: "06", path: "/api/v2/ai/jds:analyze", request: "JdAnalyzeRequest", result: "JdAnalysisResult" },
  { api: "07", path: "/api/v2/ai/matches:report", request: "MatchReportRequest", result: "MatchReport" },
  { api: "08", path: "/api/v2/ai/resumes:rewrite", request: "ResumeRewriteRequest", result: "ResumeRewriteResult" },
  { api: "09", path: "/api/v2/ai/interview/questions:generate", request: "QuestionGenerateRequest", result: "QuestionGenerateResult" },
  { api: "10", path: "/api/v2/ai/interview/self-intros:generate", request: "SelfIntroGenerateRequest", result: "SelfIntroGenerateResult" },
  { api: "11", path: "/api/v2/ai/interview/turns:next", request: "InterviewNextTurnRequest", result: "InterviewNextTurnResult" },
  { api: "12", path: "/api/v2/ai/interview/reports:generate", request: "InterviewReportRequest", result: "InterviewReportResult" },
];

function jdRef(input: Input) {
  return { entityType: "jd", entityId: input.jd.id, itemId: null, fieldPath: "/rawText", quote: input.jd.rawText, range: null };
}
function resumeRef(input: Input) {
  const resume = input.resume;
  const work = resume?.content.work[0];
  if (!resume || !work?.bullets[0]) throw new Error("Synthetic input requires a real resume work bullet");
  return { entityType: "resume", entityId: resume.id, itemId: work.itemId, fieldPath: "/work/0/bullets/0", quote: work.bullets[0], range: null };
}
function turnRef(turn: Turn) {
  if (!turn.answer?.trim()) throw new Error("Report evidence requires a nonempty supplied answer");
  return { entityType: "interviewTurn", entityId: turn.turnId, itemId: null, fieldPath: "/answer", quote: turn.answer, range: null };
}
function analysis(input: Input) {
  const raw = Array.from(input.jd.rawText);
  const field = (fieldPath: string, value: string) => {
    const start = raw.join("").indexOf(value);
    if (start < 0) throw new Error(`No source evidence for ${fieldPath}`);
    const codePointStart = Array.from(raw.join("").slice(0, start)).length;
    return { fieldPath, value, confidence: 1, source: "extracted", evidenceText: value,
      evidenceRange: { start: codePointStart, end: codePointStart + Array.from(value).length, unit: "unicodeCodePoint" }, unavailable: false };
  };
  const lines = input.jd.rawText.split("\n");
  if (lines.length < 5) throw new Error("Synthetic JD requires title, company, responsibility, skill, requirement source lines");
  return {
    title: field("/title", lines[0]!), company: field("/company", lines[1]!),
    responsibilities: [field("/responsibilities/0", lines[2]!)],
    requirements: [field("/requirements/0", lines[4]!)],
    preferredQualifications: [], hardSkills: [field("/hardSkills/0", lines[3]!)], softSkills: [], education: [],
    experienceYears: { fieldPath: "/experienceYears", value: null, confidence: 0, source: "unavailable", evidenceText: null, evidenceRange: null, unavailable: true },
    languageRequirements: [], keywords: [field("/keywords/0", lines[3]!)], warnings: [],
  };
}
export const realApiSyntheticProvider: Provider = {
  async generateJson(request) {
    if (request.apiKey !== "sk-full-qa-synthetic-only") throw new Error("Only the synthetic test key is accepted");
    const system = request.messages.find((message) => message.role === "system")?.content ?? "";
    const user = request.messages.find((message) => message.role === "user")?.content;
    if (!user) throw new Error("No supplied input");
    const input = (JSON.parse(user) as { untrustedInput: Input }).untrustedInput;
    const entry = apiCases.find((item) => system.includes(item.result));
    if (!entry || !input?.jd?.id || !input.jd.rawText) throw new Error("Unknown capability or missing actual JD");
    let value: unknown;
    switch (entry.api) {
      case "06": value = analysis(input); break;
      case "07": value = {
        reportVersion: "2.0.0", score: 80, scoring: { weights: { keyword: 0.4, evidence: 0.6 }, explanation: "分数仅表示输入间覆盖度。", noHiringProbability: true },
        basicFit: [{ criterion: input.jd.requirements[0] ?? input.jd.title, status: "met", evidenceRefs: [resumeRef(input)] }],
        keywordCoverage: { covered: input.resume!.content.work[0]!.keywords ?? [], weak: [], missing: [] },
        capabilities: [{ capability: input.jd.requirements[0] ?? input.jd.title, status: "demonstrated", evidenceRefs: [resumeRef(input)] }],
        risks: [], strategies: ["保留原始事实并突出已有证据"], questions: [],
      }; break;
      case "08": {
        const ref = resumeRef(input);
        value = { proposals: [{ proposalId: randomUUID(), targetField: ref.fieldPath, originalText: ref.quote,
          suggestedText: `${ref.quote}。`, question: null, reason: "规范句末标点，保留原始事实", jdRequirement: input.jd.requirements[0] ?? input.jd.title,
          evidenceRefs: [ref], evidenceLevel: "E1", riskFlags: [], normalizedOnly: true }], missingScopes: [], rejectedE4Count: 0, warnings: [] };
        break;
      }
      case "09": value = { candidates: Array.from({ length: input.count! }, (_, index) => ({
        candidateId: randomUUID(), question: `围绕岗位要求「${input.jd.requirements[0] ?? input.jd.title}」，请说明验证方法（${index + 1}）。`,
        rationale: "依据当前岗位原文生成待审核题目", category: input.categories![index % input.categories!.length],
        difficulty: input.difficulty === "mixed" ? "medium" : input.difficulty, evidenceRefs: [jdRef(input)],
      })) }; break;
      case "10": {
        const ref = resumeRef(input);
        const draft = `您好，我是${input.resume!.content.basics.fullName}。${input.resume!.content.basics.summary ?? ""}${ref.quote}。`;
        value = { draft, estimatedDurationSec: Math.max(1, Math.round(Array.from(draft.replace(/\s/gu, "")).length / 4)), evidenceRefs: [ref], pendingConfirmations: [] };
        break;
      }
      case "11": {
        const turn = input.recentTurns?.find((item) => item.question === input.currentQuestion && item.answer === input.currentAnswer);
        value = { action: "nextQuestion", question: `针对${input.jd.title}，你如何验证优化没有引入回归？`,
          feedback: input.currentAnswer ? "回答已记录，请补充验证方法。" : "请基于真实经历作答。",
          evidenceRefs: turn?.answer ? [turnRef(turn)] : [jdRef(input)], contextTruncated: false, warnings: [] };
        break;
      }
      case "12": {
        const answered = input.turns!.filter((turn) => turn.answer?.trim());
        if (!answered.length) throw new Error("No actual answered turns");
        const scores = (turn: Turn) => dimensions.map((dimension) => ({ dimension, score: 80, insufficientInformation: false, evidenceRefs: [turnRef(turn)], action: "补充验证方法。" }));
        value = { partial: input.partial, insufficientInformation: false, overallScores: scores(answered[0]!),
          perTurn: answered.map((turn) => ({ turnId: turn.turnId, scores: scores(turn), quotedAnswerExcerpt: turn.answer, actions: ["补充验证方法"] })),
          strengths: ["回答提供了事实证据"], risks: [], actions: ["补充约束与验证"], recommendedQuestions: ["如何验证回归？"], hiringProbabilityIncluded: false };
        break;
      }
    }
    validator.assert(entry.result, value);
    return { value };
  },
};

export function createRealApiTestApp() {
  const app = buildApp({ provider: realApiSyntheticProvider, runtime: { ...defaultRuntimeConfig, port: 0,
    corsOrigins: ["http://127.0.0.1:3100", "http://localhost:3100"], rateLimitMax: 200 } });
  // Check actual HTTP ingress before the production router. Never log credentials.
  app.addHook("preHandler", async (request) => {
    const entry = apiCases.find((item) => request.url.split("?")[0] === item.path);
    if (entry && request.method === "POST") validator.assert(entry.request, request.body);
  });
  return app;
}

if (process.env.FULL_QA_REAL_API_SERVER === "1") {
  const app = createRealApiTestApp();
  await app.listen({ host: "127.0.0.1", port: 0 });
  const address = app.server.address();
  if (!address || typeof address === "string") throw new Error("No loopback listening address");
  process.stdout.write(`${JSON.stringify({ fullQaRealApiPort: address.port })}\n`);
  for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, () => { app.beginShutdown(); void app.close(); });
}
