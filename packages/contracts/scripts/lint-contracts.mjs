import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { API_DEFINITIONS, CONTRACT_VERSION, WARNING_DEFINITIONS } from "./contract-source.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const openapi = JSON.parse(readFileSync(join(root, "openapi", "jdlens-api.v2.yaml"), "utf8"));
const failures = [];
const fail = (message) => failures.push(message);
if (!openapi.openapi?.startsWith("3.1.")) fail("OpenAPI must be 3.1.x");
if (openapi.info.version !== CONTRACT_VERSION || openapi.info["x-contract-status"] !== "frozen") fail("frozen contract identity mismatch");
for (const api of API_DEFINITIONS) {
  const operation = openapi.paths?.[`/api/v2${api.path}`]?.post;
  if (!operation) { fail(`missing ${api.id}`); continue; }
  if (!operation.responses?.["200"]?.headers?.["X-Contract-Version"]) fail(`${api.id} lacks contract header`);
  const expectedSecurity = api.id === "API-03" || api.id === "API-05" ? [] : [{ bearerAuth: [] }];
  if (JSON.stringify(operation.security) !== JSON.stringify(expectedSecurity)) fail(`${api.id} security mismatch`);
  if (api.stream && !operation.responses["200"].content?.["text/event-stream"]?.["x-sse-event-schema"]) fail(`${api.id} lacks typed SSE schema`);
}
for (const health of ["/health/live", "/health/ready"]) if (!openapi.paths?.[health]?.get) fail(`missing ${health}`);
if (openapi.paths?.["/api/v2/health"]) fail("unapproved /api/v2/health must not exist");

const schemaDir = join(root, "schemas", "v2");
const schemaFiles = readdirSync(schemaDir).filter((file) => file.endsWith(".schema.json"));
const requiredSchemas = [
  "EntityMeta", "SuccessEnvelope", "ErrorEnvelope", "ErrorObject", "Warning", "Usage", "StreamEvent", "EvidenceRef", "ProviderInvocation",
  "Resume", "ResumeVariant", "JD", "Application", "ApplicationEvent", "Question", "SelfIntroDraft", "MockInterviewSession", "Activity", "ViewConfig", "BackupPackage", "AIProviderConfigPublic",
  "WizardDraft", "ImportTask", "MatchTask", "AiTaskState", "ExtensionHandoff", "ConflictRecord", "CapturePayload",
  "ResumeContent", "ResumePresentation", "TemplateDescriptor", "LayoutIssue", "ChangeProposal", "MatchReport", "JdFieldEvidence",
  ...API_DEFINITIONS.flatMap((api) => [api.request, api.result, `${api.id.replace("-", "")}SuccessResponse`, ...(api.stream ? [`${api.id.replace("-", "")}PartialData`, `${api.id.replace("-", "")}StreamProgress`, `${api.id.replace("-", "")}StreamEvent`] : [])]),
];
for (const name of requiredSchemas) if (!schemaFiles.includes(`${name}.schema.json`)) fail(`missing required schema ${name}`);
const knownIds = new Set(schemaFiles.map((file) => JSON.parse(readFileSync(join(schemaDir, file), "utf8")).$id));
const walk = (value, path = "$") => {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) return value.forEach((entry, index) => walk(entry, `${path}/${index}`));
  if (value.$ref?.startsWith("https://schemas.jdlens.local/v2/") && !knownIds.has(value.$ref)) fail(`unresolved ref ${value.$ref} at ${path}`);
  if (value.properties && Object.keys(value.properties).some((key) => /^apiKey$/i.test(key))) fail(`forbidden apiKey field at ${path}`);
  if (value.type === "object" && value.properties && value.additionalProperties !== false && value["x-jdlens-map"] !== true) fail(`open object at ${path}`);
  for (const [key, entry] of Object.entries(value)) walk(entry, `${path}/${key}`);
};
for (const file of schemaFiles) {
  const schema = JSON.parse(readFileSync(join(schemaDir, file), "utf8"));
  if (schema["x-jdlens-contract-version"] !== CONTRACT_VERSION) fail(`${file} version mismatch`);
  walk(schema, file);
}
const walkOpenApi = (value, path = "$") => {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) return value.forEach((entry, index) => walkOpenApi(entry, `${path}/${index}`));
  if (typeof value.$ref === "string" && value.$ref.startsWith("../")) {
    const target = resolve(join(root, "openapi"), value.$ref);
    if (!existsSync(target)) fail(`unresolved OpenAPI ref ${value.$ref} at ${path}`);
  }
  for (const [key, entry] of Object.entries(value)) walkOpenApi(entry, `${path}/${key}`);
};
walkOpenApi(openapi);
const warningCatalog = JSON.parse(readFileSync(join(root, "warnings", "warning-codes.v2.json"), "utf8"));
if (warningCatalog.warnings.length !== WARNING_DEFINITIONS.length) fail("warning catalog drift");
const errorCatalog = JSON.parse(readFileSync(join(root, "errors", "error-codes.v2.json"), "utf8"));
const errorActions = JSON.parse(readFileSync(join(root, "errors", "error-actions.zh-CN.v2.json"), "utf8"));
if (errorCatalog.errors.length !== 31) fail("error catalog must contain the 31 TRD entries");
for (const error of errorCatalog.errors) if (!errorActions.actions[error.code]) fail(`missing zh-CN action for ${error.code}`);
if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log(`contract lint passed: ${API_DEFINITIONS.length} APIs, ${schemaFiles.length} schemas`);
