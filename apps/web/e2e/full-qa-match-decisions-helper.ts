import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { resolve } from "node:path";
import { buildApp } from "../../api/src/app.js";
import { ContractValidator, type ContractName } from "../../api/src/contracts.js";
import type { Provider } from "../../api/src/provider.js";
import { defaultRuntimeConfig } from "../../api/src/runtime.js";
import { assertValid } from "@jdlens/contract-client";
import type { EvidenceRef, JD, MatchReportRequest, Resume, ResumeContent, ResumeRewriteRequest } from "@jdlens/contract-client/generated";

export const matchValidator = new ContractValidator();
export const syntheticMatchKey = "sk-full-qa-match-decisions-synthetic-only";
export const matchApis = [
  { api: "07", path: "/api/v2/ai/matches:report", request: "MatchReportRequest", result: "MatchReport" },
  { api: "08", path: "/api/v2/ai/resumes:rewrite", request: "ResumeRewriteRequest", result: "ResumeRewriteResult" },
] as const;
export const missingSkill = "Rust";
export function matchSeed() {
  // Frozen fixtures supply input shapes only. AI results are constructed from incoming HTTP snapshots.
  const root = resolve(import.meta.dirname, "../../..");
  const input = JSON.parse(readFileSync(resolve(root, "packages/contracts/fixtures/v2/api-08/success.request.json"), "utf8")) as ResumeRewriteRequest;
  const content: ResumeContent = input.input.resume.content;
  content.basics.fullName = "审核合成用户";
  content.basics.summary = "专注于可靠的服务端工程。";
  const work = content.work[0]!;
  work.itemId = randomUUID();
  work.bullets = ["将批处理耗时从 40 分钟降至 15 分钟", "将接口延迟从 800 毫秒降至 200 毫秒", "将回归执行耗时从 20 分钟降至 8 分钟"];
  work.keywords = ["TypeScript"];
  content.education = []; content.skills = []; content.projects = [];
  const stamp = new Date().toISOString();
  const meta = () => ({ id: randomUUID(), schemaVersion: "2.0.0", revision: 1, createdAt: stamp, updatedAt: stamp, archivedAt: null });
  const resume: Resume = { meta: meta(), name: "真实 API 审核母版", language: "zh-CN", targetRoles: ["后端工程师"], content,
    presentation: { templateId: "template-ats", paper: "A4", appearance: {}, sectionOrder: ["work", "education", "skills"], hiddenSections: [] },
    completeness: 0.8, warnings: [], lastCheckedAt: null, status: "active" };
  const jd = JSON.parse(readFileSync(resolve(root, "packages/contracts/fixtures/v2/common/jd-complete.json"), "utf8")) as JD;
  Object.assign(jd, { meta: meta(), rawText: "后端工程师\n审核合成招聘公司\n性能优化经验\nTypeScript\nRust", company: "审核合成招聘公司",
    responsibilities: ["性能优化"], requirements: ["性能优化经验", "Rust"], hardSkills: ["TypeScript", "Rust"], softSkills: [],
    education: [], experienceYears: null, languageRequirements: [], keywords: ["TypeScript", "Rust"], evidence: [], confidence: 1 });
  assertValid("Resume", resume); assertValid("JD", jd);
  if (JSON.stringify(resume).includes(missingSkill)) throw new Error("Unsupported skill accidentally present in source input");
  return { resume, jd };
}

function reference(input: MatchReportRequest["input"], index = 0): EvidenceRef {
  const work = input.resume.content.work[0];
  if (!work?.bullets[index]) throw new Error("No actual bullet at requested evidence path");
  return { entityType: "resume", entityId: input.resume.id, itemId: work.itemId,
    fieldPath: `/work/0/bullets/${index}`, quote: work.bullets[index]!, range: null };
}

const provider: Provider = {
  async generateJson(request) {
    if (request.apiKey !== syntheticMatchKey) throw new Error("Only a synthetic credential is permitted");
    const system = request.messages.find((message) => message.role === "system")?.content ?? "";
    const user = request.messages.find((message) => message.role === "user")?.content;
    if (!user) throw new Error("No actual invocation input");
    const input = (JSON.parse(user) as { untrustedInput: MatchReportRequest["input"] }).untrustedInput;
    const requirements = input.jd.requirements;
    if (!requirements?.includes(missingSkill) || JSON.stringify(input.resume.content).includes(missingSkill)) throw new Error("Missing-skill control invalid");
    let value: unknown;
    let schema: ContractName;
    if (system.includes("MatchReport")) {
      schema = "MatchReport";
      value = { reportVersion: "2.0.0", score: 55, scoring: { weights: { evidence: 0.6, keyword: 0.4 }, explanation: "输入简历与 JD 的覆盖度包含已有证据和未覆盖要求。", noHiringProbability: true },
        basicFit: [{ criterion: requirements[0], status: "met", evidenceRefs: [reference(input)] }],
        keywordCoverage: { covered: input.resume.content.work[0]!.keywords, weak: [], missing: [missingSkill] },
        capabilities: [{ capability: requirements[0], status: "demonstrated", evidenceRefs: [reference(input)] },
          { capability: missingSkill, status: "missing", evidenceRefs: [] }], risks: [`${missingSkill} 无来源证据`],
        strategies: ["保留原始事实，先澄清未覆盖要求"], questions: [`是否有 ${missingSkill} 相关真实经历？请补充来源。`] };
    } else if (system.includes("ResumeRewriteResult")) {
      schema = "ResumeRewriteResult";
      value = { proposals: [0, 1, 2].map((index) => {
        const ref = reference(input, index);
        return { proposalId: randomUUID(), targetField: ref.fieldPath, originalText: ref.quote, suggestedText: `${ref.quote}。`,
          question: null, reason: "规范句末标点，保留原始事实", jdRequirement: requirements[0], evidenceRefs: [ref], evidenceLevel: "E1", riskFlags: [], normalizedOnly: true };
      }), missingScopes: [], rejectedE4Count: 0, warnings: [] };
    } else throw new Error("Unrecognized production prompt");
    matchValidator.assert(schema, value);
    return { value };
  },
};

export type MatchWire = { api: string; version: string | null; input: unknown; sourceEvents: Array<Record<string, unknown>>;
  deliveredEvents: Array<Record<string, unknown>>; networkFault: "eof-after-first-partial" | null };
export function matchEvents(text: string, api: string) {
  const events = text.split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as Record<string, unknown>);
  for (const event of events) matchValidator.assert(`API${api}StreamEvent` as ContractName, event);
  if (events[0]?.type !== "started" || new Set(events.map((event) => event.eventId)).size !== events.length
    || new Set(events.map((event) => event.requestId)).size !== 1 || events.some((event, index) => index > 0 && Number(event.sequence) <= Number(events[index - 1]!.sequence))) {
    throw new Error("Invalid source stream identity/order");
  }
  return events;
}
export async function startMatchDecisionsStack(faultFirstRewrite = true) {
  const wire: MatchWire[] = [];
  let faultUsed = false;
  const app = buildApp({ provider, runtime: { ...defaultRuntimeConfig, port: 0,
    corsOrigins: ["http://127.0.0.1:3100", "http://localhost:3100"], rateLimitMax: 200 } });
  app.addHook("preHandler", async (request) => {
    const entry = matchApis.find((item) => request.url.split("?")[0] === item.path);
    if (entry && request.method === "POST") matchValidator.assert(entry.request, request.body);
  });
  await app.listen({ host: "127.0.0.1", port: 0 });
  const address = app.server.address();
  if (!address || typeof address === "string") throw new Error("No actual Fastify listening address");
  const backendBase = `http://127.0.0.1:${address.port}`;
  // Test-only forwarding transport. The only injected failure is an EOF at a genuine partial boundary.
  const proxy: Server = createServer((request, response) => {
    void (async () => {
      response.setHeader("access-control-allow-origin", request.headers.origin ?? "http://127.0.0.1:3100");
      response.setHeader("access-control-allow-headers", "authorization,content-type,x-request-id,x-contract-version");
      response.setHeader("access-control-allow-methods", "POST,GET,OPTIONS");
      response.setHeader("access-control-expose-headers", "x-contract-version,x-request-id");
      if (request.method === "OPTIONS") { response.writeHead(204); response.end(); return; }
      if (request.url === "/__full-qa-wire") { response.setHeader("content-type", "application/json"); response.end(JSON.stringify(wire)); return; }
      const entry = matchApis.find((item) => request.url?.split("?")[0] === item.path);
      if (!entry || request.method !== "POST") { response.writeHead(404); response.end(); return; }
      if (request.headers["x-mock-scenario"] !== undefined) throw new Error("Real API test must not send a mock scenario flag");
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks).toString("utf8");
      matchValidator.assert(entry.request, JSON.parse(body));
      const upstream = await fetch(`${backendBase}${entry.path}`, { method: "POST", body,
        headers: { "content-type": "application/json", accept: String(request.headers.accept ?? "application/json"), authorization: String(request.headers.authorization ?? ""),
          ...(typeof request.headers["x-request-id"] === "string" ? { "x-request-id": request.headers["x-request-id"] } : {}) } });
      if (upstream.status !== 200 || upstream.headers.get("x-contract-version") !== "2.0.0") throw new Error(`Actual API${entry.api} did not return frozen success: ${upstream.status} ${await upstream.text()}`);
      const source = await upstream.text();
      let delivered = source;
      let networkFault: MatchWire["networkFault"] = null;
      if (upstream.headers.get("content-type")?.includes("text/event-stream")) {
        const sourceEvents = matchEvents(source, entry.api);
        if (sourceEvents.at(-1)?.type !== "completed" || sourceEvents.filter((event) => ["completed", "failed", "cancelled"].includes(String(event.type))).length !== 1) throw new Error("Actual API missing unique completed terminal");
        matchValidator.assert(entry.result, sourceEvents.at(-1)!.data);
        if (entry.api === "08" && faultFirstRewrite && !faultUsed) {
          const frames = source.replace(/\r\n/gu, "\n").split("\n\n");
          const index = frames.findIndex((frame) => frame.split("\n").some((line) => line.startsWith("data: ") && (JSON.parse(line.slice(6)) as { type: string }).type === "partial"));
          if (index < 0) throw new Error("No real partial frame available for fault injection");
          delivered = `${frames.slice(0, index + 1).join("\n\n")}\n\n`;
          faultUsed = true; networkFault = "eof-after-first-partial";
        }
        wire.push({ api: entry.api, version: upstream.headers.get("x-contract-version"), input: JSON.parse(body), sourceEvents,
          deliveredEvents: matchEvents(delivered, entry.api), networkFault });
      } else {
        const json = JSON.parse(source) as { data: unknown };
        matchValidator.assert(entry.api === "07" ? "API07SuccessResponse" : "API08SuccessResponse", json);
        matchValidator.assert(entry.result, json.data);
        wire.push({ api: entry.api, version: upstream.headers.get("x-contract-version"), input: JSON.parse(body), sourceEvents: [], deliveredEvents: [], networkFault });
      }
      response.setHeader("content-type", upstream.headers.get("content-type")!);
      response.setHeader("x-contract-version", "2.0.0"); response.setHeader("x-request-id", upstream.headers.get("x-request-id")!);
      response.writeHead(upstream.status); response.end(delivered);
    })().catch((error: unknown) => { response.writeHead(500, { "content-type": "text/plain" }); response.end(error instanceof Error ? error.message : "Test forwarding error"); });
  });
  await new Promise<void>((resolveListen) => proxy.listen(0, "127.0.0.1", resolveListen));
  const proxyAddress = proxy.address();
  if (!proxyAddress || typeof proxyAddress === "string") throw new Error("No forwarding address");
  return { apiBase: `http://127.0.0.1:${proxyAddress.port}`, backendBase, wire,
    async close() { proxy.closeAllConnections(); await new Promise<void>((resolveClose, reject) => proxy.close((error) => error ? reject(error) : resolveClose())); app.beginShutdown(); await app.close(); } };
}

if (process.env.FULL_QA_MATCH_DECISIONS_SERVER === "1") {
  const stack = await startMatchDecisionsStack();
  process.stdout.write(`${JSON.stringify({ fullQaMatchDecisionsPort: new URL(stack.apiBase).port, backendPort: new URL(stack.backendBase).port })}\n`);
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => { void stack.close(); });
}
