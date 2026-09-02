import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { API_DEFINITIONS } from "./contract-source.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const schemaDir = join(root, "schemas", "v2");
const schemas = readdirSync(schemaDir).filter((file) => file.endsWith(".schema.json")).map((file) => JSON.parse(readFileSync(join(schemaDir, file), "utf8")));
const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: true });
addFormats(ajv);
for (const keyword of ["x-jdlens-contract-version", "x-jdlens-source-hashes", "x-jdlens-map"]) ajv.addKeyword({ keyword, schemaType: ["string", "object", "boolean"], valid: true });
for (const schema of schemas) {
  if (!ajv.validateSchema(schema)) throw new Error(`${schema.title}: invalid schema\n${ajv.errorsText(ajv.errors)}`);
  ajv.addSchema(schema);
}
for (const schema of schemas) if (!ajv.getSchema(schema.$id)) throw new Error(`${schema.title}: schema did not compile`);
const manifestPath = join(root, "fixtures", "v2", "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const failures = [];
const sha = (value) => createHash("sha256").update(value).digest("hex");
const numericTokens = (value) => (value.match(/\d+(?:\.\d+)?/g) ?? []);
const normalizedOnlyChangesFacts = (proposal) => proposal.normalizedOnly === true && proposal.suggestedText !== null && JSON.stringify(numericTokens(proposal.originalText)) !== JSON.stringify(numericTokens(proposal.suggestedText));
const invalidDate = (value) => !Number.isFinite(Date.parse(value));
const api08EvidenceMismatch = (response) => response?.data?.proposals?.some((proposal) => proposal.evidenceRefs?.some((evidence) => evidence.entityType === "resume" && evidence.quote !== null && !proposal.originalText.includes(evidence.quote)));
const decodePointer = (value) => typeof value === "string" && (value === "" || value.startsWith("/"))
  ? (value === "" ? [] : value.slice(1).split("/").map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~")))
  : null;
const atPointer = (value, path) => {
  const parts = decodePointer(path);
  if (!parts) return undefined;
  let cursor = value;
  for (const part of parts) {
    if (Array.isArray(cursor) && /^\d+$/u.test(part)) cursor = cursor[Number(part)];
    else if (cursor && typeof cursor === "object" && Object.hasOwn(cursor, part)) cursor = cursor[part];
    else return undefined;
  }
  return cursor;
};
const collectEvidenceRefs = (value, refs = []) => {
  if (Array.isArray(value)) { value.forEach((item) => collectEvidenceRefs(item, refs)); return refs; }
  if (!value || typeof value !== "object") return refs;
  if (Array.isArray(value.evidenceRefs)) refs.push(...value.evidenceRefs);
  Object.entries(value).forEach(([key, item]) => { if (key !== "evidenceRefs") collectEvidenceRefs(item, refs); });
  return refs;
};
const evidenceSource = (ref, request) => {
  const input = request?.input;
  if (!input || typeof input !== "object") return null;
  if (ref.entityType === "jd" && input.jd?.id === ref.entityId) return input.jd;
  if (ref.entityType === "resume" && input.resume?.id === ref.entityId) return input.resume.content;
  if (ref.entityType === "interviewTurn") {
    const turns = Array.isArray(input.turns) ? input.turns : Array.isArray(input.recentTurns) ? input.recentTurns : [];
    return turns.find((turn) => turn?.turnId === ref.entityId) ?? null;
  }
  return null;
};
const evidenceBindingError = (value, request) => {
  for (const ref of collectEvidenceRefs(value?.data ?? value)) {
    const source = evidenceSource(ref, request);
    if (!source) return `EvidenceRef source is absent from request: ${ref?.entityType ?? "unknown"}/${ref?.entityId ?? "unknown"}`;
    const text = atPointer(source, ref.fieldPath);
    if (typeof text !== "string") return `EvidenceRef.fieldPath is not a request string: ${ref.fieldPath}`;
    if (typeof ref.quote === "string" && (ref.quote.length === 0 || !text.includes(ref.quote))) return `EvidenceRef.quote is absent from request source: ${ref.fieldPath}`;
    if (ref.range) {
      const points = Array.from(text);
      const excerpt = Number.isInteger(ref.range.start) && Number.isInteger(ref.range.end) && ref.range.start >= 0 && ref.range.end > ref.range.start && ref.range.end <= points.length
        ? points.slice(ref.range.start, ref.range.end).join("")
        : null;
      if (excerpt === null || (typeof ref.quote === "string" && excerpt !== ref.quote)) return `EvidenceRef.range is invalid for request source: ${ref.fieldPath}`;
    }
    if (ref.itemId !== null && ref.itemId !== undefined) {
      const parts = decodePointer(ref.fieldPath);
      const item = parts?.length >= 2 ? atPointer(source, `/${parts[0]}/${parts[1]}`) : null;
      if (!item || typeof item !== "object" || item.itemId !== ref.itemId) return `EvidenceRef.itemId does not match request source: ${ref.itemId}`;
    }
  }
  return null;
};
const handoffValidationError = (handoff, context) => {
  if (!context || typeof context !== "object" || typeof context.receivingOrigin !== "string" || typeof context.presentedNonce !== "string" || typeof context.now !== "string") return "missing or malformed validationContext";
  if (invalidDate(handoff.createdAt) || invalidDate(handoff.expiresAt) || invalidDate(context.now)) return "invalid handoff timestamp";
  if (context.receivingOrigin !== handoff.targetOrigin) return "receivingOrigin does not match targetOrigin";
  if (context.presentedNonce !== handoff.nonce) return "presentedNonce does not match nonce";
  if (Date.parse(handoff.createdAt) >= Date.parse(handoff.expiresAt)) return "createdAt must be before expiresAt";
  if (Date.parse(context.now) >= Date.parse(handoff.expiresAt)) return "handoff has expired at validation time";
  if (handoff.consumedAt !== null) return "handoff has already been consumed";
  return null;
};
const domainError = (fixture, value, request) => {
  if (fixture.capability === "API-08" && api08EvidenceMismatch(value)) return "resume EvidenceRef.quote is absent from proposal.originalText";
  if (fixture.capability === "API-08" && value?.data?.proposals?.some(normalizedOnlyChangesFacts)) return "normalizedOnly proposal changes numeric facts";
  if (["API-09", "API-10", "API-11", "API-12"].includes(fixture.capability)) return evidenceBindingError(value, request);
  if (fixture.capability === "EXTENSION" && fixture.tags?.includes("handoff")) return handoffValidationError(value, fixture.validationContext);
  return null;
};
for (const fixture of manifest.fixtures) {
  const request = fixture.requestFile ? JSON.parse(readFileSync(join(root, "fixtures", "v2", fixture.requestFile), "utf8")) : null;
  const files = [fixture.requestFile, fixture.responseFile].filter(Boolean);
  const schemaIds = fixture.schemaIds;
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const schemaName = schemaIds[index];
    const validate = ajv.getSchema(`https://schemas.jdlens.local/v2/${schemaName}.schema.json`);
    if (!validate) { failures.push(`${fixture.id}: unknown ${schemaName}`); continue; }
    const value = JSON.parse(readFileSync(join(root, "fixtures", "v2", file), "utf8"));
    const hashKey = index === 0 && fixture.requestFile ? "request" : "response";
    if (fixture.sha256?.[hashKey] !== sha(readFileSync(join(root, "fixtures", "v2", file)))) failures.push(`${fixture.id}: ${hashKey} hash mismatch`);
    const semanticError = domainError(fixture, value, request);
    const invalid = !validate(value) || semanticError !== null;
    const expectValidationFailure = fixture.expectValidationFailure && hashKey === "response";
    if (expectValidationFailure) {
      if (!invalid) failures.push(`${fixture.id}/${file}: expected validation failure`);
    } else if (invalid) {
      failures.push(`${fixture.id}/${file}: ${semanticError ?? ajv.errorsText(validate.errors, { separator: " | " })}`);
    }
  }
  if (fixture.streamFile) {
    const validate = ajv.getSchema(`https://schemas.jdlens.local/v2/${schemaIds[1]}.schema.json`);
    const streamBytes = readFileSync(join(root, "fixtures", "v2", fixture.streamFile));
    if (fixture.sha256?.stream !== sha(streamBytes)) failures.push(`${fixture.id}: stream hash mismatch`);
    const lines = streamBytes.toString("utf8").trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
    let last = -1;
    const eventIds = new Set();
    for (const event of lines) {
      if (!validate(event)) failures.push(`${fixture.id}: ${ajv.errorsText(validate.errors, { separator: " | " })}`);
      const semanticError = domainError(fixture, event, request);
      if (semanticError !== null) failures.push(`${fixture.id}: ${semanticError}`);
      if (event.sequence <= last) failures.push(`${fixture.id}: sequence is not increasing`);
      if (eventIds.has(event.eventId)) failures.push(`${fixture.id}: eventId is not unique`);
      eventIds.add(event.eventId);
      last = event.sequence;
    }
    const terminals = lines.filter((event) => event.type === "completed" || event.type === "failed");
    if (fixture.terminalState === "cancelled" && terminals.length !== 0) failures.push(`${fixture.id}: cancellation must have no terminal event`);
    if (fixture.terminalState !== "cancelled" && terminals.length !== 1) failures.push(`${fixture.id}: expected one terminal event`);
  }
}
for (const capability of ["API-09", "API-10", "API-11", "API-12"]) {
  const fixture = manifest.fixtures.find((entry) => entry.capability === capability && entry.scenario === "success");
  if (!fixture?.requestFile || !fixture?.responseFile) { failures.push(`${capability}: missing evidence-binding success fixture`); continue; }
  const request = JSON.parse(readFileSync(join(root, "fixtures", "v2", fixture.requestFile), "utf8"));
  const response = JSON.parse(readFileSync(join(root, "fixtures", "v2", fixture.responseFile), "utf8"));
  if (collectEvidenceRefs(response.data).length === 0) { failures.push(`${capability}: success fixture must exercise EvidenceRef binding`); continue; }
  for (const [label, mutate] of [
    ["entityId", (ref) => { ref.entityId = "99999999-9999-4999-8999-999999999999"; }],
    ["fieldPath", (ref) => { ref.fieldPath = "/missing"; }],
    ["quote", (ref) => { ref.quote = "not present in request source"; ref.range = null; }],
  ]) {
    const mutated = structuredClone(response);
    mutate(collectEvidenceRefs(mutated.data)[0]);
    if (evidenceBindingError(mutated, request) === null) failures.push(`${capability}: ${label} evidence-binding negative control was accepted`);
  }
}
for (const api of API_DEFINITIONS) {
  const entries = manifest.fixtures.filter((fixture) => fixture.capability === api.id);
  for (const scenario of ["success", "structure-error", "retryable-error"]) if (!entries.some((fixture) => fixture.scenario === scenario)) failures.push(`${api.id}: missing ${scenario}`);
  if (api.stream) for (const scenario of ["stream-complete", "stream-partial-failed", "stream-cancelled"]) if (!entries.some((fixture) => fixture.scenario === scenario)) failures.push(`${api.id}: missing ${scenario}`);
}
for (const capability of ["API-03", "API-05", "API-08", "API-12"]) if (!manifest.fixtures.some((fixture) => fixture.capability === capability && fixture.tags.includes("required-special"))) failures.push(`${capability}: missing special fixtures`);
if (manifest.fixtures.filter((fixture) => fixture.capability === "COMMON").length < 7) failures.push("missing common synthetic corpus");
if (manifest.fixtures.filter((fixture) => fixture.capability === "EXTENSION").length < 5) failures.push("missing extension capture fixtures");
if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log(`schema validation passed: ${schemas.length} schemas, ${manifest.fixtures.length} fixtures`);
