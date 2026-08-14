export const CONTRACT_VERSION = "2.0.0";
export const SCHEMA_BASE = "https://schemas.jdlens.local/v2/";
export const ref = (name) => `${SCHEMA_BASE}${name}.schema.json`;

const text = (min = 0, max = 20000) => ({ type: "string", minLength: min, maxLength: max });
const nullable = (schema) => ({ anyOf: [schema, { type: "null" }] });
const uuid = { type: "string", format: "uuid", pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$" };
const dateTime = { type: "string", format: "date-time" };
const language = { enum: ["zh-CN", "en-US", "mixed", "unknown"] };
const outputLanguage = { enum: ["zh-CN", "en-US"] };
const jsonPointer = { type: "string", pattern: "^(?:/(?:[^~/]|~0|~1)*)*$", maxLength: 500 };
const obj = (properties, required = Object.keys(properties), extra = {}) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required,
  ...extra,
});
const arr = (items, minItems = 0, maxItems = 200) => ({ type: "array", items, minItems, maxItems });
const stringMap = {
  type: "object",
  propertyNames: { pattern: "^[A-Za-z][A-Za-z0-9_.-]{0,63}$" },
  additionalProperties: { anyOf: [text(0, 2000), { type: "number" }, { type: "boolean" }, { type: "null" }] },
  maxProperties: 64,
  "x-jdlens-map": true,
};

const item = obj({
  itemId: uuid,
  title: text(0, 300),
  subtitle: text(0, 300),
  startDate: nullable({ $ref: ref("PartialDate") }),
  endDate: nullable({ $ref: ref("PartialDate") }),
  current: { type: "boolean" },
  bullets: arr(text(1, 4000), 0, 100),
  keywords: arr(text(1, 100), 0, 100),
  details: stringMap,
}, ["itemId", "title", "bullets"]);

const resumeContent = obj({
  basics: obj({
    fullName: text(1, 200),
    headline: text(0, 300),
    email: nullable({ type: "string", format: "email" }),
    phone: nullable(text(0, 80)),
    location: nullable(text(0, 200)),
    summary: text(0, 6000),
    links: arr(obj({ label: text(1, 80), url: { type: "string", format: "uri" } }), 0, 30),
  }, ["fullName", "summary"]),
  targetRoles: arr(text(1, 120), 0, 20),
  work: arr(item, 0, 100),
  projects: arr(item, 0, 100),
  education: arr(item, 0, 50),
  skills: arr(item, 0, 100),
  certifications: arr(item, 0, 50),
  awards: arr(item, 0, 50),
  languages: arr(item, 0, 30),
  customSections: arr(obj({ sectionId: uuid, title: text(1, 100), items: arr(item, 0, 100) }), 0, 30),
}, ["basics", "work", "projects", "education", "skills"]);

const jdSnapshot = obj({
  id: uuid,
  title: text(1, 300),
  company: text(1, 300),
  rawText: text(1, 200000),
  responsibilities: arr(text(1, 4000), 0, 100),
  requirements: arr(text(1, 4000), 0, 100),
  preferredQualifications: arr(text(1, 4000), 0, 100),
  hardSkills: arr(text(1, 120), 0, 200),
  softSkills: arr(text(1, 120), 0, 200),
  education: arr(text(1, 1000), 0, 50),
  experienceYears: nullable({ $ref: ref("ExperienceYearsRange") }),
  languageRequirements: arr(text(1, 1000), 0, 50),
  keywords: arr(text(1, 120), 0, 200),
}, ["id", "title", "company", "rawText"]);

const aiRequest = (input) => obj({
  provider: { $ref: ref("ProviderInvocation") },
  outputLanguage,
  promptVersion: text(1, 80),
  input,
}, ["provider", "outputLanguage", "input"]);

export const WARNING_DEFINITIONS = [
  ["PARSE_FILE_ORDER_UNCERTAIN", "review_required", "文本块阅读顺序可信度较低，需要重点校对"],
  ["CONTEXT_TRUNCATED", "warning", "上下文已按契约优先级截断"],
  ["CAPABILITY_DEGRADED", "warning", "当前模型能力受限，结果采用兼容路径生成"],
  ["FETCH_CONTENT_LOW_CONFIDENCE", "review_required", "网页正文提取可信度较低，请与原页面核对"],
  ["STRUCTURE_PARTIAL", "review_required", "仅完成部分结构化，未归类内容已保留"],
  ["FACT_ITEM_DROPPED", "warning", "事实校验未通过的单项已从候选结果移除"],
  ["PROVIDER_CAPABILITY_LIMITED", "info", "供应商未提供部分可选能力"],
  ["USAGE_UNAVAILABLE", "info", "供应商未返回用量统计"],
  ["PARTIAL_RESULT", "review_required", "请求仅产生部分可用结果"],
  ["NORMALIZATION_APPLIED", "info", "仅进行了不改变事实的格式规范化"],
].map(([code, severity, message]) => ({ code, severity, message }));

export const STREAM_STAGES = {
  "API-02": ["prepare", "draft", "validate"],
  "API-04": ["map", "evidence", "validate"],
  "API-06": ["extract", "infer", "validate"],
  "API-07": ["analyze", "evidence", "score", "validate"],
  "API-08": ["analyze", "evidence", "draft", "validate"],
  "API-09": ["plan", "generate", "validate"],
  "API-10": ["select-evidence", "draft", "validate"],
  "API-11": ["context", "evaluate", "generate", "validate"],
  "API-12": ["aggregate", "score", "evidence", "validate"],
};

const candidate = obj({
  candidateId: uuid,
  text: text(1, 12000),
  evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50),
  evidenceLevel: { enum: ["E1", "E2", "E3", "unknown"] },
  rationale: text(1, 2000),
  warnings: arr({ $ref: ref("Warning") }, 0, 20),
});

export const API_DEFINITIONS = [
  ["API-01", "/ai/connections:test", "ConnectionTestRequest", "ConnectionTestResult", false],
  ["API-02", "/ai/resume-fields:assist", "ResumeFieldAssistRequest", "ResumeFieldAssistResult", true],
  ["API-03", "/files/resumes:parse", "FileParseRequest", "FileParseResult", false],
  ["API-04", "/ai/resumes:structure", "ResumeStructureRequest", "ResumeStructureResult", true],
  ["API-05", "/web/jds:fetch", "JdFetchRequest", "JdFetchResult", false],
  ["API-06", "/ai/jds:analyze", "JdAnalyzeRequest", "JdAnalysisResult", true],
  ["API-07", "/ai/matches:report", "MatchReportRequest", "MatchReport", true],
  ["API-08", "/ai/resumes:rewrite", "ResumeRewriteRequest", "ResumeRewriteResult", true],
  ["API-09", "/ai/interview/questions:generate", "QuestionGenerateRequest", "QuestionGenerateResult", true],
  ["API-10", "/ai/interview/self-intros:generate", "SelfIntroGenerateRequest", "SelfIntroGenerateResult", true],
  ["API-11", "/ai/interview/turns:next", "InterviewNextTurnRequest", "InterviewNextTurnResult", true],
  ["API-12", "/ai/interview/reports:generate", "InterviewReportRequest", "InterviewReportResult", true],
].map(([id, path, request, result, stream]) => ({ id, path, request, result, stream }));

export function buildSchemaBodies() {
  const schemas = {};
  const add = (name, body) => { schemas[name] = body; };

  add("PartialDate", obj({ year: { type: "integer", minimum: 1900, maximum: 2200 }, month: { type: "integer", minimum: 1, maximum: 12 }, day: { type: "integer", minimum: 1, maximum: 31 } }, ["year"], {
    allOf: [{ if: { properties: { day: {} }, required: ["day"] }, then: { properties: { month: {} }, required: ["month"] } }],
  }));
  add("ExperienceYearsRange", obj({ minimumYears: nullable({ type: "number", minimum: 0 }), maximumYears: nullable({ type: "number", minimum: 0 }), rawText: nullable(text(0, 1000)) }, ["minimumYears", "maximumYears", "rawText"], {
    anyOf: [
      { properties: { minimumYears: { type: "number", minimum: 0 } }, required: ["minimumYears"] },
      { properties: { maximumYears: { type: "number", minimum: 0 } }, required: ["maximumYears"] },
      { properties: { rawText: text(1, 1000) }, required: ["rawText"] },
    ],
  }));
  add("SalaryRange", obj({ minimum: nullable({ type: "number" }), maximum: nullable({ type: "number" }), currency: { type: "string", pattern: "^[A-Z]{3}$" }, period: { enum: ["hour", "day", "month", "year", "unknown"] } }, ["currency", "period"]));
  add("EntityMeta", obj({ id: uuid, schemaVersion: text(1, 40), revision: { type: "integer", minimum: 0 }, createdAt: dateTime, updatedAt: dateTime, archivedAt: nullable(dateTime) }));
  add("Warning", obj({ code: { enum: WARNING_DEFINITIONS.map((warning) => warning.code) }, message: text(1, 1000), severity: { enum: ["info", "warning", "review_required"] }, path: nullable(jsonPointer), action: nullable(text(0, 1000)) }, ["code", "message", "severity"]));
  add("Usage", obj({ inputTokens: { type: "integer", minimum: 0 }, outputTokens: { type: "integer", minimum: 0 }, totalTokens: { type: "integer", minimum: 0 } }));
  add("ErrorDetail", obj({ path: nullable(jsonPointer), reason: text(1, 200), limit: { anyOf: [{ type: "number" }, text(0, 100), { type: "null" }] }, stage: nullable(text(0, 100)), upstreamCategory: nullable(text(0, 100)), upstreamStatusClass: nullable({ enum: ["4xx", "5xx", "timeout", "tls", "dns", "connection", "content-type", "too-large", "unknown"] }), retryAfterSeconds: nullable({ type: "integer", minimum: 0 }) }, ["reason"]));
  add("ErrorObject", obj({ code: { type: "string", pattern: "^[A-Z][A-Z0-9_]+$" }, message: text(1, 1000), retryable: { type: "boolean" }, details: arr({ $ref: ref("ErrorDetail") }, 0, 50) }));
  add("ErrorEnvelope", obj({ requestId: uuid, error: { $ref: ref("ErrorObject") } }));
  add("SuccessEnvelope", obj({ requestId: uuid, data: {}, warnings: arr({ $ref: ref("Warning") }, 0, 50), provider: text(1, 80), model: text(1, 200), promptVersion: text(1, 80), usage: { $ref: ref("Usage") } }, ["requestId", "data", "warnings"]));
  add("StreamProgress", obj({ stage: text(1, 80), completed: { type: "integer", minimum: 0 }, total: nullable({ type: "integer", minimum: 0 }) }, ["stage", "completed"]));
  add("StreamEvent", obj({ eventId: uuid, requestId: uuid, sequence: { type: "integer", minimum: 0 }, type: { enum: ["started", "progress", "partial", "warning", "completed", "failed"] }, capability: { enum: API_DEFINITIONS.map((a) => a.id) }, timestamp: dateTime, progress: { $ref: ref("StreamProgress") }, data: {}, warning: { $ref: ref("Warning") }, error: { $ref: ref("ErrorObject") }, provider: text(1, 80), model: text(1, 200), promptVersion: text(1, 80), usage: { $ref: ref("Usage") } }, ["eventId", "requestId", "sequence", "type", "capability", "timestamp"], {
    allOf: [
      { if: { properties: { type: { const: "progress" } }, required: ["type"] }, then: { properties: { progress: {} }, required: ["progress"] } },
      { if: { properties: { type: { const: "warning" } }, required: ["type"] }, then: { properties: { warning: {} }, required: ["warning"] } },
      { if: { properties: { type: { const: "failed" } }, required: ["type"] }, then: { properties: { error: {} }, required: ["error"] } },
      { if: { properties: { type: { enum: ["partial", "completed"] } }, required: ["type"] }, then: { properties: { data: {} }, required: ["data"] } },
    ],
  }));
  add("EvidenceRef", obj({ entityType: { enum: ["resume", "resumeVariant", "jd", "application", "question", "selfIntro", "interviewTurn", "sourceText", "unknown"] }, entityId: uuid, itemId: nullable(uuid), fieldPath: jsonPointer, quote: nullable(text(0, 1000)), range: nullable(obj({ start: { type: "integer", minimum: 0 }, end: { type: "integer", minimum: 0 }, unit: { const: "unicodeCodePoint" } })) }, ["entityType", "entityId", "fieldPath"], {
    anyOf: [{ properties: { quote: {} }, required: ["quote"] }, { properties: { range: {} }, required: ["range"] }],
  }));
  add("ProviderInvocation", obj({ providerId: { enum: ["kimi", "deepseek", "qwen", "glm", "custom", "unknown"] }, baseUrl: { type: "string", format: "uri", maxLength: 2048 }, model: text(1, 200), parameters: stringMap }, ["providerId", "model"], {
    allOf: [{ if: { properties: { providerId: { const: "custom" } }, required: ["providerId"] }, then: { properties: { baseUrl: {} }, required: ["baseUrl"] } }],
  }));

  add("ResumeContent", resumeContent);
  add("ResumePresentation", obj({ templateId: text(1, 100), paper: { enum: ["A4", "Letter", "unknown"] }, appearance: stringMap, sectionOrder: arr(text(1, 100), 0, 50), hiddenSections: arr(text(1, 100), 0, 50) }));
  add("TemplateDescriptor", obj({ id: text(1, 100), version: text(1, 40), name: text(1, 200), supportedLanguages: arr(language, 1, 4), scenarios: arr({ enum: ["ats", "engineering", "consulting", "campus-academic", "creative-product", "international-bilingual", "unknown"] }, 1, 20), supportedPaper: { ...arr({ enum: ["A4", "Letter"] }, 1, 2), uniqueItems: true }, rendererVersion: text(1, 80), designRationale: text(1, 4000), columns: { enum: [1, 2] }, density: { enum: ["low", "medium", "high", "unknown"] }, atsRisk: { enum: ["low", "medium", "high", "unknown"] } }));
  add("LayoutIssue", obj({ issueId: uuid, type: { enum: ["orphan", "split-item", "missing-contact", "long-link", "low-contrast", "overflow", "unknown"] }, severity: { enum: ["warning", "blocking", "unknown"] }, fieldPath: nullable(text(0, 500)), message: text(1, 1000) }));
  add("Resume", obj({ meta: { $ref: ref("EntityMeta") }, name: text(1, 200), language, targetRoles: arr(text(1, 120), 0, 20), content: { $ref: ref("ResumeContent") }, presentation: { $ref: ref("ResumePresentation") }, completeness: { type: "number", minimum: 0, maximum: 1 }, warnings: arr({ $ref: ref("Warning") }, 0, 100), lastCheckedAt: nullable(dateTime), status: { enum: ["active", "archived", "unknown"] } }));
  add("ResumeVariant", obj({ meta: { $ref: ref("EntityMeta") }, parentResumeId: uuid, targetJdId: uuid, name: text(1, 200), content: { $ref: ref("ResumeContent") }, presentation: { $ref: ref("ResumePresentation") }, generationMeta: obj({ generatedAt: dateTime, providerId: text(1, 80), model: text(1, 200), promptVersion: text(1, 80), strategySummary: text(0, 2000), sourceResumeVersion: text(1, 80) }), acceptedChangeIds: arr(uuid, 0, 500), rejectedChangeIds: arr(uuid, 0, 500), versionLabel: text(1, 100), exportHistory: arr(obj({ exportedAt: dateTime, format: { enum: ["pdf", "text", "unknown"] } }), 0, 100) }));
  add("JdFieldEvidence", obj({ fieldPath: jsonPointer, value: {}, confidence: { type: "number", minimum: 0, maximum: 1 }, source: { enum: ["extracted", "inferred", "user", "unavailable", "unknown"] }, evidenceText: nullable(text(0, 2000)), evidenceRange: nullable(obj({ start: { type: "integer", minimum: 0 }, end: { type: "integer", minimum: 0 }, unit: { const: "unicodeCodePoint" } })), unavailable: { type: "boolean" } }, ["fieldPath", "confidence", "source", "unavailable"]));
  add("JdAnalysisFieldEvidence", obj({ fieldPath: jsonPointer, value: {}, confidence: { type: "number", minimum: 0, maximum: 1 }, source: { enum: ["extracted", "inferred", "unavailable", "unknown"] }, evidenceText: nullable(text(0, 2000)), evidenceRange: nullable(obj({ start: { type: "integer", minimum: 0 }, end: { type: "integer", minimum: 0 }, unit: { const: "unicodeCodePoint" } })), unavailable: { type: "boolean" } }, ["fieldPath", "confidence", "source", "unavailable"]));
  add("JD", obj({ meta: { $ref: ref("EntityMeta") }, title: text(1, 300), company: text(1, 300), location: nullable(text(0, 300)), sourceUrl: nullable({ type: "string", format: "uri" }), sourceType: { enum: ["paste", "url", "extension", "manual", "unknown"] }, employmentType: nullable(text(0, 100)), seniority: nullable(text(0, 100)), department: nullable(text(0, 200)), salaryRange: nullable({ $ref: ref("SalaryRange") }), rawText: text(1, 200000), responsibilities: arr(text(1, 4000), 0, 100), requirements: arr(text(1, 4000), 0, 100), preferredQualifications: arr(text(1, 4000), 0, 100), hardSkills: arr(text(1, 120), 0, 200), softSkills: arr(text(1, 120), 0, 200), education: arr(text(1, 1000), 0, 50), experienceYears: nullable({ $ref: ref("ExperienceYearsRange") }), languageRequirements: arr(text(1, 1000), 0, 50), keywords: arr(text(1, 120), 0, 200), evidence: arr({ $ref: ref("JdFieldEvidence") }, 0, 500), parseStatus: { enum: ["raw", "analyzed", "partial", "failed", "unknown"] }, confidence: { type: "number", minimum: 0, maximum: 1 }, warnings: arr({ $ref: ref("Warning") }, 0, 100) }));
  add("ApplicationEvent", obj({ meta: { $ref: ref("EntityMeta") }, applicationId: uuid, type: { enum: ["created", "status_changed", "assessment", "interview", "follow_up", "offer", "note", "custom", "unknown"] }, occurredAt: dateTime, title: text(1, 300), note: text(0, 4000), fromStatus: nullable(text(0, 80)), toStatus: nullable(text(0, 80)), source: { enum: ["manual", "derived", "unknown"] } }));
  add("Application", obj({ meta: { $ref: ref("EntityMeta") }, company: text(1, 300), position: text(1, 300), location: nullable(text(0, 300)), salary: nullable({ $ref: ref("SalaryRange") }), source: nullable(text(0, 200)), url: nullable({ type: "string", format: "uri" }), jdId: nullable(uuid), resumeVariantId: nullable(uuid), linkedAssetSnapshots: arr(obj({ assetType: { enum: ["jd", "resumeVariant", "unknown"] }, assetId: uuid, deleted: { type: "boolean" }, title: text(1, 300), company: nullable(text(0, 300)), capturedAt: dateTime }), 0, 2), status: { enum: ["saved", "applied", "assessment", "interview", "offer", "rejected", "withdrawn", "unknown"] }, appliedAt: nullable(dateTime), nextStepAt: nullable(dateTime), nextStepType: nullable(text(0, 100)), priority: { enum: ["low", "medium", "high", "unknown"] }, contactName: nullable(text(0, 200)), contactRole: nullable(text(0, 200)), contactInfo: nullable(text(0, 500)), notes: text(0, 10000), tags: arr(text(1, 100), 0, 100), customFields: stringMap, events: arr({ $ref: ref("ApplicationEvent") }, 0, 1000) }));
  add("Question", obj({ meta: { $ref: ref("EntityMeta") }, question: text(1, 5000), answerOutline: text(0, 10000), fullAnswer: text(0, 30000), category: { enum: ["behavioral", "technical", "project", "business", "company-role", "hr", "other", "unknown"] }, tags: arr(text(1, 100), 0, 100), difficulty: { enum: ["easy", "medium", "hard", "unknown"] }, mastery: { enum: ["not-started", "learning", "mastered", "unknown"] }, lastReviewedAt: nullable(dateTime), source: { enum: ["manual", "ai", "mock_interview", "unknown"] }, jdId: nullable(uuid), mockInterviewSessionId: nullable(uuid) }));
  add("SelfIntroDraft", obj({ meta: { $ref: ref("EntityMeta") }, resumeId: uuid, jdId: nullable(uuid), language, targetDurationSec: { enum: [30, 60, 90, 180] }, tone: text(1, 100), focus: arr(text(1, 200), 0, 20), content: text(1, 30000), evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 100) }));
  add("MockInterviewTurn", obj({ turnId: uuid, question: text(1, 5000), answer: nullable(text(0, 30000)), feedback: nullable(text(0, 10000)), askedAt: dateTime, answeredAt: nullable(dateTime) }));
  add("MockInterviewSession", obj({ meta: { $ref: ref("EntityMeta") }, jdId: uuid, resumeId: uuid, applicationId: nullable(uuid), interviewType: text(1, 100), difficulty: { enum: ["easy", "medium", "hard", "unknown"] }, plannedQuestionCount: { type: "integer", minimum: 1, maximum: 30 }, status: { enum: ["draft", "active", "completed", "abandoned", "unknown"] }, turns: arr({ $ref: ref("MockInterviewTurn") }, 0, 100), report: nullable({ $ref: ref("InterviewReportResult") }), providerId: nullable(text(0, 80)), model: nullable(text(0, 200)), promptVersion: nullable(text(0, 80)) }));
  add("Activity", obj({ meta: { $ref: ref("EntityMeta") }, type: text(1, 100), message: text(1, 1000), entityType: nullable(text(0, 100)), entityId: nullable(uuid) }));
  add("ViewConfig", obj({ meta: { $ref: ref("EntityMeta") }, scope: { enum: ["applications", "resumes", "jds", "questions", "interview", "unknown"] }, viewType: { enum: ["table", "board", "calendar", "statistics", "unknown"] }, name: text(1, 200), filters: stringMap, grouping: nullable(text(0, 100)), columns: arr(obj({ id: text(1, 100), visible: { type: "boolean" }, width: nullable({ type: "number", minimum: 0, maximum: 5000 }), frozen: { enum: ["none", "left", "right"] } }), 0, 100), density: { enum: ["compact", "comfortable", "spacious"] }, boardCardFields: arr(text(1, 100), 0, 100), calendarRange: nullable(obj({ startDate: { type: "string", format: "date" }, endDate: { type: "string", format: "date" } })), sort: arr(obj({ field: text(1, 100), direction: { enum: ["asc", "desc"] } }), 0, 20) }));
  add("BackupPackage", obj({ schemaVersion: text(1, 40), appVersion: text(1, 40), exportedAt: dateTime, source: text(1, 200), entities: obj({ resumes: arr({ $ref: ref("Resume") }, 0, 10000), resumeVariants: arr({ $ref: ref("ResumeVariant") }, 0, 10000), jds: arr({ $ref: ref("JD") }, 0, 10000), applications: arr({ $ref: ref("Application") }, 0, 10000), applicationEvents: arr({ $ref: ref("ApplicationEvent") }, 0, 100000), questions: arr({ $ref: ref("Question") }, 0, 10000), selfIntroDrafts: arr({ $ref: ref("SelfIntroDraft") }, 0, 10000), mockInterviewSessions: arr({ $ref: ref("MockInterviewSession") }, 0, 10000), activities: arr({ $ref: ref("Activity") }, 0, 10000), viewConfigs: arr({ $ref: ref("ViewConfig") }, 0, 10000) }), counts: stringMap, dependencyCheck: obj({ valid: { type: "boolean" }, issues: arr(text(1, 1000), 0, 10000) }), checksum: { type: "string", pattern: "^[a-f0-9]{64}$" }, exclusions: arr({ enum: ["apiKeys", "originalFiles", "caches", "temporaryAiResponses", "runtimeLogs"] }, 5, 5) }));
  add("AIProviderConfigPublic", obj({ id: uuid, providerId: { enum: ["kimi", "deepseek", "qwen", "glm", "custom", "unknown"] }, displayName: text(1, 200), baseUrl: { type: "string", format: "uri" }, model: text(1, 200), capabilities: arr({ enum: ["json", "streaming", "long-context", "unknown"] }, 0, 20), isDefault: { type: "boolean" }, lastTestedAt: nullable(dateTime) }, ["id", "providerId", "displayName", "model", "capabilities", "isDefault"]));

  add("WizardDraft", obj({ taskId: uuid, masterResumeName: text(1, 200), language, templateId: text(1, 100), paper: { enum: ["A4", "Letter"] }, currentStep: { type: "integer", minimum: 0 }, content: { $ref: ref("ResumeContent") }, expiresAt: dateTime, updatedAt: dateTime }));
  add("ImportTask", obj({ taskId: uuid, stage: { enum: ["selected", "uploading", "extracting", "structuring", "reviewing", "committing", "completed", "failed", "cancelled", "unknown"] }, progress: { type: "number", minimum: 0, maximum: 1 }, parseResult: nullable({ $ref: ref("FileParseResult") }), structureResult: nullable({ $ref: ref("ResumeStructureResult") }), reviewDraft: nullable({ $ref: ref("ResumeContent") }), unclassifiedFragmentDecisions: arr(obj({ fragmentId: uuid, disposition: { enum: ["pending", "included", "excluded", "mapped"] }, targetField: nullable(jsonPointer) }), 0, 1000), error: nullable({ $ref: ref("ErrorObject") }), expiresAt: dateTime, updatedAt: dateTime }));
  add("MatchTask", obj({ taskId: uuid, resumeId: uuid, jdId: uuid, inputRevisions: obj({ resumeRevision: { type: "integer", minimum: 0 }, jdRevision: { type: "integer", minimum: 0 } }), stage: { enum: ["report", "rewrite", "review", "completed", "failed", "cancelled", "unknown"] }, report: nullable({ $ref: ref("MatchReport") }), reportPartial: nullable({ $ref: ref("API07PartialData") }), proposals: arr({ $ref: ref("ChangeProposal") }, 0, 200), rewritePartial: nullable({ $ref: ref("API08PartialData") }), decisions: arr(obj({ proposalId: uuid, decision: { enum: ["pending", "accepted", "accepted-edited", "rejected", "restored"] }, editedText: nullable(text(0, 12000)), decidedAt: nullable(dateTime) }), 0, 200), reviewedChangeIds: arr(uuid, 0, 1000), expiresAt: dateTime, updatedAt: dateTime }));
  add("AiTaskState", obj({ taskId: uuid, requestId: uuid, retryOfRequestId: nullable(uuid), capability: { enum: API_DEFINITIONS.map((a) => a.id) }, status: { enum: ["draft", "queued", "running", "partial", "validating", "reviewable", "committed", "cancelled", "failed", "expired"] }, expiresAt: nullable(dateTime), updatedAt: dateTime, lastSequence: { type: "integer", minimum: -1 }, warnings: arr({ $ref: ref("Warning") }, 0, 100), error: nullable({ $ref: ref("ErrorObject") }) }));
  add("ExtensionHandoff", obj({ nonce: { type: "string", pattern: "^[0-9a-fA-F]{32}$" }, targetOrigin: { type: "string", pattern: "^(?:https:\\/\\/(?:[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*|\\[[0-9A-Fa-f:.]+\\])(?::[1-9][0-9]{0,4})?|http:\\/\\/(?:localhost|127\\.0\\.0\\.1)(?::[1-9][0-9]{0,4})?)$" }, handoffId: uuid, createdAt: dateTime, expiresAt: dateTime, payload: { $ref: ref("CapturePayload") }, consumedAt: nullable(dateTime) }));
  add("CapturePayload", obj({ captureId: uuid, capturedAt: dateTime, sourceUrl: { type: "string", format: "uri" }, sourceType: { enum: ["site-adapter", "reader-mode", "selected-text", "manual", "unknown"] }, adapterId: nullable(text(0, 100)), title: text(0, 300), company: text(0, 300), location: nullable(text(0, 300)), rawText: text(1, 200000), userConfirmed: { const: true } }));
  add("ConflictRecord", obj({ conflictId: uuid, entityType: text(1, 100), entityId: uuid, localUpdatedAt: dateTime, incomingUpdatedAt: dateTime, fields: arr(text(1, 500), 1, 200), resolution: { enum: ["pending", "keep-local", "use-incoming", "merge", "unknown"] } }));
  add("HealthStatus", obj({ status: { enum: ["ok", "degraded"] }, contractVersion: { const: CONTRACT_VERSION }, checkedAt: dateTime }));

  add("ConnectionTestRequest", obj({ provider: { $ref: ref("ProviderInvocation") }, outputLanguage, promptVersion: text(1, 80), probe: obj({ requireJson: { type: "boolean" }, requireStreaming: { type: "boolean" } }) }, ["provider", "outputLanguage"]));
  add("ConnectionTestResult", obj({ providerId: text(1, 80), model: text(1, 200), latencyMs: { type: "integer", minimum: 0 }, capabilities: arr({ enum: ["json", "streaming", "long-context", "unknown"] }, 0, 20), diagnosticWarnings: arr({ $ref: ref("Warning") }, 0, 20) }));
  add("ResumeFieldAssistRequest", aiRequest(obj({ fieldPath: text(1, 500), currentValue: text(0, 12000), factualContext: arr(obj({ entityId: uuid, itemId: nullable(uuid), fieldPath: text(1, 500), text: text(1, 12000) }), 0, 100), instruction: text(1, 2000) })));
  add("ResumeFieldAssistResult", obj({ candidates: arr(candidate, 0, 10), missingQuestions: arr(text(1, 1000), 0, 20) }));
  add("FileParseOptions", obj({ preserveCoordinates: { type: "boolean" }, includeStyleHints: { type: "boolean" }, languageHint: language }, [], {}));
  add("FileParseRequest", obj({ fileName: text(1, 255), mediaType: { enum: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] }, sizeBytes: { type: "integer", minimum: 1, maximum: 10485760 }, contentBase64: { type: "string", contentEncoding: "base64" }, syntheticContent: obj({ kind: { enum: ["size-boundary", "encrypted", "corrupt", "scanned", "mime-spoof", "zip-bomb", "unknown"] }, sha256: { type: "string", pattern: "^[a-f0-9]{64}$" } }), options: { $ref: ref("FileParseOptions") } }, ["fileName", "mediaType", "sizeBytes"], {
    oneOf: [{ properties: { contentBase64: {} }, required: ["contentBase64"] }, { properties: { syntheticContent: {} }, required: ["syntheticContent"] }],
    description: "Fixture representation of the multipart request. Real HTTP uses a binary file part; syntheticContent avoids committing very large or malicious binaries.",
  }));
  add("TextBlock", obj({ blockId: uuid, blockIndex: { type: "integer", minimum: 0 }, pageNumber: nullable({ type: "integer", minimum: 1 }), text: text(1, 20000), bbox: nullable(obj({ x: { type: "number" }, y: { type: "number" }, width: { type: "number", minimum: 0 }, height: { type: "number", minimum: 0 } })), styleHints: arr(text(1, 100), 0, 20), confidence: { type: "number", minimum: 0, maximum: 1 }, warnings: arr({ $ref: ref("Warning") }, 0, 20) }, ["blockId", "blockIndex", "pageNumber", "text", "confidence", "warnings"]));
  add("FileParseResult", obj({ mediaType: { enum: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] }, sizeBytes: { type: "integer", minimum: 1, maximum: 10485760 }, pageCount: nullable({ type: "integer", minimum: 1 }), blocks: arr({ $ref: ref("TextBlock") }, 1, 10000), warnings: arr({ $ref: ref("Warning") }, 0, 100) }));
  add("ResumeStructureRequest", aiRequest(obj({ blocks: arr({ $ref: ref("TextBlock") }, 1, 10000), userHints: text(0, 4000) }, ["blocks"])));
  add("ResumeStructureResult", obj({ draft: { $ref: ref("ResumeContent") }, fieldEvidence: arr({ $ref: ref("EvidenceRef") }, 0, 1000), confidence: { type: "number", minimum: 0, maximum: 1 }, warnings: arr({ $ref: ref("Warning") }, 0, 100), unclassifiedFragments: arr(obj({ fragmentId: uuid, text: text(1, 20000), sourceBlockIds: arr(uuid, 1, 100) }), 0, 1000) }));
  add("JdFetchRequest", obj({ url: { type: "string", format: "uri", maxLength: 2048 } }));
  add("JdFetchResult", obj({ requestedUrl: { type: "string", format: "uri" }, finalUrl: { type: "string", format: "uri" }, canonicalUrl: nullable({ type: "string", format: "uri" }), titleCandidates: arr(text(1, 300), 0, 20), text: text(1, 200000), contentType: text(1, 100), fetchedAt: dateTime, redirectCount: { type: "integer", minimum: 0, maximum: 5 }, warnings: arr({ $ref: ref("Warning") }, 0, 50) }));
  add("JdAnalyzeRequest", aiRequest(obj({ jd: jdSnapshot, confirmedFields: stringMap })));
  add("JdAnalysisResult", obj({ title: { $ref: ref("JdAnalysisFieldEvidence") }, company: { $ref: ref("JdAnalysisFieldEvidence") }, responsibilities: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 100), requirements: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 100), preferredQualifications: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 100), hardSkills: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 200), softSkills: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 200), education: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 50), experienceYears: { $ref: ref("JdAnalysisFieldEvidence") }, languageRequirements: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 50), keywords: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 0, 200), warnings: arr({ $ref: ref("Warning") }, 0, 100) }));
  add("MatchReportRequest", aiRequest(obj({ resume: obj({ id: uuid, content: { $ref: ref("ResumeContent") } }), jd: jdSnapshot, strategy: obj({ targetLength: nullable({ type: "integer", minimum: 1, maximum: 10 }), targetLanguage: language }, ["targetLanguage"]) })));
  add("MatchReport", obj({ reportVersion: text(1, 40), score: { type: "number", minimum: 0, maximum: 100 }, scoring: obj({ weights: stringMap, explanation: text(1, 4000), noHiringProbability: { const: true } }), basicFit: arr(obj({ criterion: text(1, 300), status: { enum: ["met", "partial", "not-met", "unknown"] }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50) }), 0, 100), keywordCoverage: obj({ covered: arr(text(1, 120), 0, 200), weak: arr(text(1, 120), 0, 200), missing: arr(text(1, 120), 0, 200) }), capabilities: arr(obj({ capability: text(1, 300), status: { enum: ["demonstrated", "partial", "missing", "unknown"] }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50) }), 0, 200), risks: arr(text(1, 2000), 0, 100), strategies: arr(text(1, 2000), 0, 100), questions: arr(text(1, 1000), 0, 100) }));
  add("ResumeRewriteRequest", aiRequest(obj({ resume: obj({ id: uuid, content: { $ref: ref("ResumeContent") } }), jd: jdSnapshot, strategy: obj({ targetLength: nullable({ type: "integer", minimum: 1, maximum: 10 }), emphasis: arr(text(1, 200), 0, 20), immutableFieldPaths: arr(text(1, 500), 0, 200) }, ["immutableFieldPaths"]) })));
  add("ChangeProposal", obj({ proposalId: uuid, targetField: jsonPointer, originalText: text(0, 12000), suggestedText: nullable(text(0, 12000)), question: nullable(text(0, 2000)), reason: text(1, 2000), jdRequirement: text(1, 4000), evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50), evidenceLevel: { enum: ["E1", "E2", "E3"] }, riskFlags: arr({ enum: ["number-change", "date-change", "company-change", "school-change", "title-change", "proper-noun-change", "insufficient-evidence", "unknown"] }, 0, 20), normalizedOnly: { type: "boolean" } }, ["proposalId", "targetField", "originalText", "reason", "jdRequirement", "evidenceRefs", "evidenceLevel", "riskFlags", "normalizedOnly"], {
    allOf: [
      { if: { properties: { evidenceLevel: { enum: ["E1", "E2"] } }, required: ["evidenceLevel"] }, then: { properties: { suggestedText: {} }, required: ["suggestedText"] } },
      { if: { properties: { evidenceLevel: { const: "E3" } }, required: ["evidenceLevel"] }, then: { properties: { question: {}, suggestedText: { type: "null" } }, required: ["question"] } },
    ],
  }));
  add("ResumeRewriteResult", obj({ proposals: arr({ $ref: ref("ChangeProposal") }, 0, 200), missingScopes: arr(text(1, 500), 0, 100), rejectedE4Count: { type: "integer", minimum: 0 }, warnings: arr({ $ref: ref("Warning") }, 0, 100) }));
  add("QuestionGenerateRequest", aiRequest(obj({ jd: jdSnapshot, resumeSummary: nullable(text(0, 30000)), count: { type: "integer", minimum: 1, maximum: 30 }, categories: arr({ enum: ["behavioral", "technical", "project", "business", "company-role", "hr", "other", "unknown"] }, 1, 8), difficulty: { enum: ["easy", "medium", "hard", "mixed", "unknown"] } })));
  add("QuestionGenerateResult", obj({ candidates: arr(obj({ candidateId: uuid, question: text(1, 5000), rationale: text(1, 2000), category: { enum: ["behavioral", "technical", "project", "business", "company-role", "hr", "other", "unknown"] }, difficulty: { enum: ["easy", "medium", "hard", "unknown"] }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50) }), 1, 30) }));
  add("SelfIntroGenerateRequest", aiRequest(obj({ resume: obj({ id: uuid, content: { $ref: ref("ResumeContent") } }), jd: nullable(jdSnapshot), targetDurationSec: { enum: [30, 60, 90, 180] }, tone: text(1, 100), focus: arr(text(1, 200), 0, 20) })));
  add("SelfIntroGenerateResult", obj({ draft: text(1, 30000), estimatedDurationSec: { type: "integer", minimum: 1, maximum: 360 }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 1, 100), pendingConfirmations: arr(text(1, 1000), 0, 50) }));
  add("InterviewNextTurnRequest", aiRequest(obj({ sessionSummary: text(1, 30000), interviewPlan: arr(text(1, 2000), 1, 30), recentTurns: arr({ $ref: ref("MockInterviewTurn") }, 0, 30), currentQuestion: text(1, 5000), currentAnswer: text(0, 30000), jd: jdSnapshot, resumeFacts: text(1, 30000) })));
  const nextTurnBase = {
    feedback: text(0, 10000),
    evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50),
    contextTruncated: { type: "boolean" },
    warnings: arr({ $ref: ref("Warning") }, 0, 50),
  };
  add("InterviewNextTurnResult", {
    oneOf: [
      obj({ action: { const: "clarification" }, question: text(1, 5000), ...nextTurnBase }),
      obj({ action: { const: "followUp" }, question: text(1, 5000), ...nextTurnBase }),
      obj({ action: { const: "nextQuestion" }, question: text(1, 5000), ...nextTurnBase }),
      obj({ action: { const: "finishSuggested" }, ...nextTurnBase }),
    ],
  });
  add("InterviewReportRequest", aiRequest(obj({ sessionId: uuid, partial: { type: "boolean" }, jd: jdSnapshot, resumeFacts: text(1, 30000), turns: arr({ $ref: ref("MockInterviewTurn") }, 1, 100) })));
  const score = obj({ dimension: { enum: ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"] }, score: nullable({ type: "number", minimum: 0, maximum: 100 }), insufficientInformation: { type: "boolean" }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50), action: text(1, 2000) });
  add("InterviewReportResult", obj({ partial: { type: "boolean" }, insufficientInformation: { type: "boolean" }, overallScores: arr(score, 6, 6), perTurn: arr(obj({ turnId: uuid, scores: arr(score, 1, 6), quotedAnswerExcerpt: nullable(text(0, 1000)), actions: arr(text(1, 2000), 0, 20) }), 1, 100), strengths: arr(text(1, 2000), 0, 50), risks: arr(text(1, 2000), 0, 50), actions: arr(text(1, 2000), 1, 100), recommendedQuestions: arr(text(1, 5000), 0, 50), hiringProbabilityIncluded: { const: false } }));

  for (const api of API_DEFINITIONS) {
    const isAi = api.id !== "API-03" && api.id !== "API-05";
    add(`${api.id.replace("-", "")}SuccessResponse`, obj({ requestId: uuid, data: { $ref: ref(api.result) }, warnings: arr({ $ref: ref("Warning") }, 0, 50), provider: text(1, 80), model: text(1, 200), promptVersion: text(1, 80), usage: { $ref: ref("Usage") } }, ["requestId", "data", "warnings", ...(isAi ? ["provider", "model", "promptVersion"] : [])]));
    if (api.stream) {
      const name = `${api.id.replace("-", "")}StreamEvent`;
      const partialName = `${api.id.replace("-", "")}PartialData`;
      const partialProperties = {
        "API-02": { candidates: arr(candidate, 1, 10) },
        "API-04": { fieldEvidence: arr({ $ref: ref("EvidenceRef") }, 1, 1000) },
        "API-06": { fields: arr({ $ref: ref("JdAnalysisFieldEvidence") }, 1, 500) },
        "API-07": { capabilities: arr(obj({ capability: text(1, 300), status: { enum: ["demonstrated", "partial", "missing", "unknown"] }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50) }), 1, 200) },
        "API-08": { proposals: arr({ $ref: ref("ChangeProposal") }, 1, 200) },
        "API-09": { candidates: arr(obj({ candidateId: uuid, question: text(1, 5000), rationale: text(1, 2000), category: { enum: ["behavioral", "technical", "project", "business", "company-role", "hr", "other", "unknown"] }, difficulty: { enum: ["easy", "medium", "hard", "unknown"] }, evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 50) }), 1, 30) },
        "API-10": { draft: text(1, 30000), evidenceRefs: arr({ $ref: ref("EvidenceRef") }, 0, 100) },
        "API-11": { feedback: text(1, 10000) },
        "API-12": { perTurn: arr(obj({ turnId: uuid, summary: text(1, 4000) }), 1, 100) },
      }[api.id];
      add(partialName, obj(partialProperties, Object.keys(partialProperties), { description: "Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear." }));
      const progressName = `${api.id.replace("-", "")}StreamProgress`;
      add(progressName, obj({ stage: { enum: STREAM_STAGES[api.id] }, completed: { type: "integer", minimum: 0 }, total: nullable({ type: "integer", minimum: 0 }) }, ["stage", "completed"]));
      add(name, obj({ eventId: uuid, requestId: uuid, sequence: { type: "integer", minimum: 0 }, type: { enum: ["started", "progress", "partial", "warning", "completed", "failed"] }, capability: { const: api.id }, timestamp: dateTime, progress: { $ref: ref(progressName) }, data: {}, warning: { $ref: ref("Warning") }, error: { $ref: ref("ErrorObject") }, provider: text(1, 80), model: text(1, 200), promptVersion: text(1, 80), usage: { $ref: ref("Usage") } }, ["eventId", "requestId", "sequence", "type", "capability", "timestamp"], {
        allOf: [
          { if: { properties: { type: { const: "progress" } }, required: ["type"] }, then: { properties: { progress: {} }, required: ["progress"] } },
          { if: { properties: { type: { const: "completed" } }, required: ["type"] }, then: { properties: { data: { $ref: ref(api.result) }, provider: {}, model: {}, promptVersion: {} }, required: ["data", "provider", "model", "promptVersion"] } },
          { if: { properties: { type: { const: "partial" } }, required: ["type"] }, then: { properties: { data: { $ref: ref(partialName) } }, required: ["data"] } },
          { if: { properties: { type: { const: "warning" } }, required: ["type"] }, then: { properties: { warning: {} }, required: ["warning"] } },
          { if: { properties: { type: { const: "failed" } }, required: ["type"] }, then: { properties: { error: {} }, required: ["error"] } },
        ],
      }));
    }
  }
  return schemas;
}

export const schemaFileName = (name) => `${name}.schema.json`;
export const makeSchemaDocument = (name, body, sourceHashes) => ({
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: ref(name),
  title: name,
  ...body,
  "x-jdlens-contract-version": CONTRACT_VERSION,
  "x-jdlens-source-hashes": sourceHashes,
});
