/** Shared API-12 fact/evidence rules, extracted unchanged from the API boundary. */
import { reportNarrativeSupported } from "./interview-report-facts.js";
export { reportNarrativeSupported } from "./interview-report-facts.js";

type JsonRecord = Record<string, unknown>;
const DIMENSIONS = new Set(["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"]);
const hiringOutcome = /(?:offer|hired|hire\s+you|guarantee(?:d)?|employment\s+chance|hiring\s+(?:probability|odds|likelihood)|(?:very|highly)\s+likely.{0,24}(?:role|position|job|offer)|录用|被录取|录取机会|岗位.{0,12}(?:机会|可能性).{0,8}(?:高|大)|保证.{0,8}(?:录用|通过|offer)|确保.{0,8}(?:录用|通过)|通过(?:率|概率)|拿到\s*offer|面试成功率|入职概率)/iu;
function record(value: unknown): JsonRecord | undefined { return typeof value === "object" && value !== null && !Array.isArray(value) ? value as JsonRecord : undefined; }
function pointer(path: unknown): string[] | undefined { if (typeof path !== "string" || (path !== "" && !path.startsWith("/"))) return undefined; return path === "" ? [] : path.slice(1).split("/").map((part) => part.replace(/~1/gu, "/").replace(/~0/gu, "~")); }
function at(value: unknown, path: unknown): unknown { let cursor = value; for (const part of pointer(path) ?? []) { if (Array.isArray(cursor) && /^\d+$/u.test(part)) cursor = cursor[Number(part)]; else { const item = record(cursor); if (!item || !Object.hasOwn(item, part)) return undefined; cursor = item[part]; } } return cursor; }
function sliceCodePoints(value: string, start: unknown, end: unknown): string | undefined { const points = Array.from(value); return Number.isInteger(start) && Number.isInteger(end) && Number(start) >= 0 && Number(end) > Number(start) && Number(end) <= points.length ? points.slice(Number(start), Number(end)).join("") : undefined; }
function evidenceMatches(refValue: unknown, entityType: string, entityId: unknown, source: unknown, requireItem = false): boolean {
  const ref = record(refValue); if (!ref || ref.entityType !== entityType || ref.entityId !== entityId || typeof ref.fieldPath !== "string") return false;
  const text = at(source, ref.fieldPath); if (typeof text !== "string") return false;
  const quote = ref.quote; const range = record(ref.range); if (typeof quote !== "string" && !range) return false;
  if (typeof quote === "string" && (quote.length === 0 || !text.includes(quote))) return false;
  if (range && (sliceCodePoints(text, range.start, range.end) === undefined || (typeof quote === "string" && sliceCodePoints(text, range.start, range.end) !== quote))) return false;
  if (requireItem && ref.itemId === null) return false;
  if (ref.itemId !== undefined && ref.itemId !== null) { const parts = pointer(ref.fieldPath); const item = parts && parts.length >= 2 ? record(at(source, `/${parts[0]}/${parts[1]}`)) : undefined; if (!item || item.itemId !== ref.itemId) return false; }
  return true;
}
function containsOutcome(value: unknown): boolean { if (typeof value === "string") return hiringOutcome.test(value); if (Array.isArray(value)) return value.some(containsOutcome); const item = record(value); return !!item && Object.values(item).some(containsOutcome); }
function interviewEvidence(ref: unknown, input: JsonRecord): boolean {
  const item = record(ref); const turns = Array.isArray(input.turns) ? input.turns : Array.isArray(input.recentTurns) ? input.recentTurns : [];
  if (!item || item.entityType !== "interviewTurn" || item.fieldPath !== "/answer" || item.itemId !== null) return false; const turn = turns.find((value) => record(value)?.turnId === item.entityId); return !!turn && evidenceMatches(ref, "interviewTurn", item.entityId, turn);
}
function scoreValid(value: unknown, evidence: (ref: unknown) => boolean): boolean { const score = record(value); if (!score || !DIMENSIONS.has(String(score.dimension)) || typeof score.action !== "string" || score.action.length === 0) return false; if (score.score === null) return score.insufficientInformation === true; return typeof score.score === "number" && score.insufficientInformation === false && Array.isArray(score.evidenceRefs) && score.evidenceRefs.some(evidence); }
function reportSupported(value: unknown, request: JsonRecord): boolean {
  const result = record(value); const input = record(request.input); if (!result || !input || result.partial !== input.partial || result.hiringProbabilityIncluded !== false || containsOutcome(result)) return false;
  const evidence = (ref: unknown) => interviewEvidence(ref, input);
  const overall = Array.isArray(result.overallScores) ? result.overallScores : []; if (overall.length !== 6 || new Set(overall.map((score) => String(record(score)?.dimension))).size !== 6 || !overall.every((score) => scoreValid(score, evidence))) return false;
  const fullyInsufficient = overall.every((score) => record(score)?.score === null && record(score)?.insufficientInformation === true);
  if (result.insufficientInformation !== fullyInsufficient) return false;
  const turns = new Map((Array.isArray(input.turns) ? input.turns : []).map((turn) => [record(turn)?.turnId, record(turn)]));
  // A valid score citation cannot authorize unrelated narrative experience.
  // Questions, JD requirements and previous model feedback are not user facts.
  const sources = [input.resumeFacts, ...Array.from(turns.values(), (turn) => turn?.answer)].filter((text): text is string => typeof text === "string");
  const narrativesValid = (values: unknown, localSources: readonly string[], allowAdvice = false) => Array.isArray(values) && values.every((text) => typeof text === "string" && reportNarrativeSupported(text, localSources, allowAdvice));
  if (!narrativesValid(result.strengths, sources) || !narrativesValid(result.risks, sources) || !narrativesValid(result.actions, sources, true) || !narrativesValid(result.recommendedQuestions, sources, true) || !overall.every((score) => reportNarrativeSupported(String(record(score)?.action ?? ""), sources, true))) return false;
  const perTurn = Array.isArray(result.perTurn) ? result.perTurn : []; if (perTurn.length === 0) return false;
  if (new Set(perTurn.map((entry) => String(record(entry)?.turnId))).size !== perTurn.length) return false;
  for (const value of perTurn) { const entry = record(value); const turn = turns.get(entry?.turnId); const scores = Array.isArray(entry?.scores) ? entry.scores : []; const localEvidence = (ref: unknown) => interviewEvidence(ref, input) && record(ref)?.entityId === entry?.turnId; if (!entry || !turn || scores.length === 0 || new Set(scores.map((score) => String(record(score)?.dimension))).size !== scores.length || !scores.every((score) => scoreValid(score, localEvidence))) return false; if (entry.quotedAnswerExcerpt !== null && (typeof entry.quotedAnswerExcerpt !== "string" || !String(turn.answer ?? "").includes(entry.quotedAnswerExcerpt))) return false; }
  for (const value of perTurn) {
    const entry = record(value)!; const localSources = [String(turns.get(entry.turnId)?.answer ?? "")];
    if (!narrativesValid(entry.actions, localSources, true) || !(entry.scores as unknown[]).every((score) => reportNarrativeSupported(String(record(score)?.action ?? ""), localSources, true))) return false;
  }
  return true;
}


/** Schema narrowing remains at the caller; this validates request-bound semantics. */
export function interviewReportSupported(value: unknown, input: unknown): boolean {
  return reportSupported(value, { input });
}
