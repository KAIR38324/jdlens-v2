import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  API_DEFINITIONS,
  CONTRACT_VERSION,
  STREAM_STAGES,
  WARNING_DEFINITIONS,
  buildSchemaBodies,
  makeSchemaDocument,
  schemaFileName,
} from "./contract-source.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const repo = resolve(root, "../..");
const docsRoot = join(repo, "docs", "prd-v2");
const sourceFiles = ["PRD-V2.0-P00.md", "TRD-Backend-V2.0.md", "TRD-Frontend-V2.0.md", "M0-Frontend-Contract-Review.md", "M0-Frontend-Contract-Candidate-Review.md", "M0-Frontend-Contract-Delta-Review.md"];
const sha = (value) => createHash("sha256").update(value).digest("hex");
const sourceHashes = Object.fromEntries(sourceFiles.map((file) => [file, sha(readFileSync(join(docsRoot, file)))]));
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const write = (path, value) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, typeof value === "string" ? value : json(value), "utf8"); };

for (const path of ["openapi", "schemas/v2", "errors", "warnings", "fixtures/v2", "review"]) {
  const target = join(root, path);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
}
mkdirSync(join(root, "baselines"), { recursive: true });

const schemas = buildSchemaBodies();
for (const [name, body] of Object.entries(schemas)) {
  write(join(root, "schemas", "v2", schemaFileName(name)), makeSchemaDocument(name, body, sourceHashes));
}

const errors = [
  ["VALIDATION_REQUIRED", 400, false, "必填字段缺失"],
  ["VALIDATION_SCHEMA", 400, false, "请求字段未通过校验"],
  ["VALIDATION_UNSUPPORTED_MEDIA_TYPE", 415, false, "不支持的媒体类型"],
  ["VALIDATION_PAYLOAD_TOO_LARGE", 413, false, "请求超过允许上限"],
  ["AI_KEY_MISSING", 401, false, "未提供 AI Key"],
  ["AI_KEY_INVALID", 401, false, "AI Key 无效"],
  ["AI_KEY_PERMISSION_DENIED", 403, false, "AI Key 权限不足"],
  ["PROVIDER_MODEL_NOT_FOUND", 422, false, "模型不存在"],
  ["PROVIDER_BALANCE_INSUFFICIENT", 402, false, "供应商余额不足"],
  ["PROVIDER_CONTENT_POLICY", 422, false, "内容被供应商安全策略拒绝"],
  ["PROVIDER_RESPONSE_INVALID", 502, true, "供应商结构化响应无效"],
  ["PROVIDER_UNAVAILABLE", 503, true, "供应商暂时不可用"],
  ["RATE_LIMITED", 429, true, "请求受到限流"],
  ["NETWORK_DNS_FAILED", 502, true, "DNS 解析失败"],
  ["NETWORK_CONNECTION_FAILED", 502, true, "连接上游失败"],
  ["NETWORK_UPSTREAM_RESET", 502, true, "上游连接中断"],
  ["PARSE_FILE_UNSUPPORTED", 422, false, "文件结构不受支持"],
  ["PARSE_FILE_ENCRYPTED", 422, false, "文件已加密"],
  ["PARSE_FILE_CORRUPT", 422, false, "文件已损坏"],
  ["PARSE_FILE_NO_TEXT", 422, false, "文件没有可提取文本"],
  ["PARSE_FILE_ORDER_UNCERTAIN", 200, false, "文本顺序需要重点校对", true],
  ["PARSE_URL_FETCH_FAILED", 422, true, "网页抓取失败"],
  ["PARSE_AI_OUTPUT_INVALID", 502, true, "AI 解析结果结构无效"],
  ["SECURITY_URL_SCHEME_BLOCKED", 400, false, "URL 协议被阻断"],
  ["SECURITY_PRIVATE_ADDRESS_BLOCKED", 403, false, "私有或受限地址被阻断"],
  ["SECURITY_REDIRECT_BLOCKED", 403, false, "重定向目标被阻断"],
  ["SECURITY_FILE_SIGNATURE_MISMATCH", 422, false, "文件类型与签名不一致"],
  ["SECURITY_MALICIOUS_DOCUMENT", 422, false, "文档被判定为恶意输入"],
  ["SECURITY_ENDPOINT_BLOCKED", 403, false, "Provider 端点被安全策略阻断"],
  ["TIMEOUT", 504, true, "请求超时"],
  ["INTERNAL_ERROR", 500, true, "服务内部错误"],
].map(([code, httpStatus, retryable, defaultMessage, warningOnly = false]) => ({ code, httpStatus, retryable, defaultMessage, warningOnly }));

const errorActions = Object.fromEntries(errors.map((error) => [error.code, {
  title: error.defaultMessage,
  preserveInput: true,
  primaryAction: error.code.startsWith("AI_KEY_") ? "打开 AI 设置" : error.retryable ? "重试" : "检查输入",
  fallbackAction: error.code.startsWith("PARSE_URL_") ? "粘贴正文" : error.code.startsWith("PARSE_FILE_") ? "改用向导" : "查看字段提示",
}]));
write(join(root, "errors", "error-codes.v2.json"), { contractVersion: CONTRACT_VERSION, sourceHashes, errors });
write(join(root, "errors", "error-actions.zh-CN.v2.json"), { contractVersion: CONTRACT_VERSION, locale: "zh-CN", actions: errorActions });
write(join(root, "warnings", "warning-codes.v2.json"), { contractVersion: CONTRACT_VERSION, warnings: WARNING_DEFINITIONS });
write(join(root, "warnings", "warning-actions.zh-CN.v2.json"), {
  contractVersion: CONTRACT_VERSION,
  locale: "zh-CN",
  actions: Object.fromEntries(WARNING_DEFINITIONS.map((warning) => [warning.code, {
    title: warning.message,
    behavior: warning.severity === "review_required" ? "highlight-and-require-review" : "display-inline",
  }])),
});

const ids = {
  request: "11111111-1111-4111-8111-111111111111",
  entity: "22222222-2222-4222-8222-222222222222",
  item: "33333333-3333-4333-8333-333333333333",
  event: "44444444-4444-4444-8444-444444444444",
  task: "55555555-5555-4555-8555-555555555555",
  candidate: "66666666-6666-4666-8666-666666666666",
  proposal: "77777777-7777-4777-8777-777777777777",
  turn: "88888888-8888-4888-8888-888888888888",
};
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
};
const makeStoredZip = (entries) => {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const nameBytes = Buffer.from(name);
    const data = Buffer.from(content);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6); local.writeUInt16LE(0, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBytes.length, 26);
    const localRecord = Buffer.concat([local, nameBytes, data]);
    locals.push(localRecord);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0, 8); central.writeUInt16LE(0, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBytes.length, 28); central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, nameBytes]));
    offset += localRecord.length;
  }
  const centralBytes = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(centralBytes.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBytes, end]);
};
const makeMinimalDocx = () => makeStoredZip([
  ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
  ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
  ["word/document.xml", `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Synthetic resume text</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`],
]);
const makeMinimalPdf = () => {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length 54 >>\nstream\nBT /F1 12 Tf 72 720 Td (Synthetic resume text) Tj ET\nendstream",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(body)); body += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body);
};
const pdfBytes = makeMinimalPdf();
const docxBytes = makeMinimalDocx();
const meta = { id: ids.entity, schemaVersion: CONTRACT_VERSION, revision: 1, createdAt: "2026-08-14T08:00:00Z", updatedAt: "2026-08-14T08:00:00Z", archivedAt: null };
const item = { itemId: ids.item, title: "示例科技有限公司", subtitle: "后端工程师", startDate: { year: 2023, month: 1 }, endDate: null, current: true, bullets: ["将批处理耗时从 30 分钟降至 12 分钟"], keywords: ["TypeScript", "Node.js"], details: {} };
const resumeContent = {
  basics: { fullName: "林示例", headline: "后端工程师", email: "synthetic@example.invalid", phone: null, location: "上海", summary: "专注于可靠的服务端工程。", links: [] },
  targetRoles: ["后端工程师"], work: [item], projects: [], education: [item], skills: [{ ...item, title: "工程技能", subtitle: "", startDate: null, current: false, bullets: ["TypeScript", "Node.js"] }], certifications: [], awards: [], languages: [], customSections: [],
};
const presentation = { templateId: "ats-minimal", paper: "A4", appearance: {}, sectionOrder: ["basics", "work", "education", "skills"], hiddenSections: [] };
const resume = { meta, name: "合成技术简历", language: "zh-CN", targetRoles: ["后端工程师"], content: resumeContent, presentation, completeness: 0.8, warnings: [], lastCheckedAt: null, status: "active" };
const jd = { id: ids.entity, title: "后端工程师", company: "合成招聘公司", rawText: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。", responsibilities: ["开发可靠服务"], requirements: ["熟悉 TypeScript"], preferredQualifications: [], hardSkills: ["TypeScript", "Node.js"], softSkills: ["沟通协作"], education: ["本科及以上学历"], experienceYears: { minimumYears: 3, maximumYears: null, rawText: "3 年以上" }, languageRequirements: ["英语可读写"], keywords: ["TypeScript", "Node.js"] };
const provider = { providerId: "kimi", model: "synthetic-model", parameters: {} };
const evidence = { entityType: "resume", entityId: ids.entity, itemId: ids.item, fieldPath: "/work/0/bullets/0", quote: "将批处理耗时从 30 分钟降至 12 分钟", range: null };
const jdEvidence = { entityType: "jd", entityId: ids.entity, itemId: null, fieldPath: "/rawText", quote: "TypeScript 与 API 设计经验", range: null };
const turnEvidence = { entityType: "interviewTurn", entityId: ids.turn, itemId: null, fieldPath: "/answer", quote: "将批处理耗时从 30 分钟降至 12 分钟", range: null };
const warning = (code) => { const def = WARNING_DEFINITIONS.find((entry) => entry.code === code); return { code, message: def.message, severity: def.severity, path: null, action: null }; };
const errorEnvelope = (code, details = []) => { const def = errors.find((entry) => entry.code === code); return { requestId: ids.request, error: { code, message: def.defaultMessage, retryable: def.retryable, details } }; };
const aiEnvelope = (data) => ({ requestId: ids.request, data, warnings: [], provider: "kimi", model: "synthetic-model", promptVersion: "2.0.0-prompt.1", usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 } });
const plainEnvelope = (data, warnings = []) => ({ requestId: ids.request, data, warnings });
const fieldEvidence = (fieldPath, value, source = "extracted") => ({ fieldPath, value, confidence: 0.95, source, evidenceText: String(value), evidenceRange: { start: 0, end: String(value).length, unit: "unicodeCodePoint" }, unavailable: false });
const block = { blockId: ids.item, blockIndex: 0, pageNumber: 1, text: "林示例 后端工程师 TypeScript", bbox: null, styleHints: [], confidence: 0.98, warnings: [] };
const turn = { turnId: ids.turn, question: "请介绍一个性能优化案例。", answer: "我将批处理耗时从 30 分钟降至 12 分钟。", feedback: null, askedAt: "2026-08-14T08:00:00Z", answeredAt: "2026-08-14T08:01:00Z" };
const score = (dimension) => ({ dimension, score: 80, insufficientInformation: false, evidenceRefs: [turnEvidence], action: "补充约束条件与验证方法。" });
const scores = ["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"].map(score);
const proposal = { proposalId: ids.proposal, targetField: "/work/0/bullets/0", originalText: item.bullets[0], suggestedText: "优化批处理流程，将耗时从 30 分钟降至 12 分钟。", question: null, reason: "突出可量化结果", jdRequirement: "性能优化经验", evidenceRefs: [evidence], evidenceLevel: "E2", riskFlags: [], normalizedOnly: false };

const requestSamples = {
  "API-01": { provider, outputLanguage: "zh-CN", promptVersion: "2.0.0-prompt.1", probe: { requireJson: true, requireStreaming: true } },
  "API-02": { provider, outputLanguage: "zh-CN", promptVersion: "2.0.0-prompt.1", input: { fieldPath: "/work/0/bullets/0", currentValue: item.bullets[0], factualContext: [{ entityId: ids.entity, itemId: ids.item, fieldPath: "/work/0/bullets/0", text: item.bullets[0] }], instruction: "在不改变事实的前提下精炼" } },
  "API-03": { fileName: "synthetic.pdf", mediaType: "application/pdf", sizeBytes: pdfBytes.length, contentBase64: pdfBytes.toString("base64"), options: { preserveCoordinates: true, includeStyleHints: true, languageHint: "zh-CN" } },
  "API-04": { provider, outputLanguage: "zh-CN", input: { blocks: [block], userHints: "" } },
  "API-05": { url: "https://jobs.example.invalid/position/1" },
  "API-06": { provider, outputLanguage: "zh-CN", input: { jd, confirmedFields: {} } },
  "API-07": { provider, outputLanguage: "zh-CN", input: { resume: { id: ids.entity, content: resumeContent }, jd, strategy: { targetLength: 2, targetLanguage: "zh-CN" } } },
  "API-08": { provider, outputLanguage: "zh-CN", input: { resume: { id: ids.entity, content: resumeContent }, jd, strategy: { targetLength: 2, emphasis: ["性能"], immutableFieldPaths: ["/work/0/title"] } } },
  "API-09": { provider, outputLanguage: "zh-CN", input: { jd, resumeSummary: "后端工程师", count: 1, categories: ["technical"], difficulty: "medium" } },
  "API-10": { provider, outputLanguage: "zh-CN", input: { resume: { id: ids.entity, content: resumeContent }, jd, targetDurationSec: 60, tone: "专业", focus: ["性能优化"] } },
  "API-11": { provider, outputLanguage: "zh-CN", input: { sessionSummary: "已完成一题", interviewPlan: ["性能优化"], recentTurns: [turn], currentQuestion: turn.question, currentAnswer: turn.answer, jd, resumeFacts: item.bullets[0] } },
  "API-12": { provider, outputLanguage: "zh-CN", input: { sessionId: ids.task, partial: false, jd, resumeFacts: item.bullets[0], turns: [turn] } },
};
const resultSamples = {
  "API-01": { providerId: "kimi", model: "synthetic-model", latencyMs: 120, capabilities: ["json", "streaming"], diagnosticWarnings: [] },
  "API-02": { candidates: [{ candidateId: ids.candidate, text: proposal.suggestedText, evidenceRefs: [evidence], evidenceLevel: "E2", rationale: "保持事实并提升表达", warnings: [] }], missingQuestions: [] },
  "API-03": { mediaType: "application/pdf", sizeBytes: pdfBytes.length, pageCount: 1, blocks: [block], warnings: [] },
  "API-04": { draft: resumeContent, fieldEvidence: [evidence], confidence: 0.94, warnings: [], unclassifiedFragments: [] },
  "API-05": { requestedUrl: requestSamples["API-05"].url, finalUrl: requestSamples["API-05"].url, canonicalUrl: null, titleCandidates: [jd.title], text: jd.rawText, contentType: "text/html", fetchedAt: "2026-08-14T08:00:00Z", redirectCount: 0, warnings: [] },
  "API-06": { title: fieldEvidence("/title", jd.title), company: fieldEvidence("/company", jd.company), responsibilities: [fieldEvidence("/responsibilities/0", jd.responsibilities[0])], requirements: [fieldEvidence("/requirements/0", jd.requirements[0])], preferredQualifications: [], hardSkills: [fieldEvidence("/hardSkills/0", jd.hardSkills[0])], softSkills: [fieldEvidence("/softSkills/0", jd.softSkills[0])], education: [fieldEvidence("/education/0", jd.education[0])], experienceYears: fieldEvidence("/experienceYears", jd.experienceYears), languageRequirements: [fieldEvidence("/languageRequirements/0", jd.languageRequirements[0])], keywords: [fieldEvidence("/keywords/0", "TypeScript")], warnings: [] },
  "API-07": { reportVersion: "2.0.0", score: 82, scoring: { weights: { keyword: 0.4, evidence: 0.6 }, explanation: "分数仅表示输入间覆盖度。", noHiringProbability: true }, basicFit: [{ criterion: "技术栈", status: "met", evidenceRefs: [evidence] }], keywordCoverage: { covered: ["TypeScript"], weak: ["Node.js"], missing: [] }, capabilities: [{ capability: "性能优化", status: "demonstrated", evidenceRefs: [evidence] }], risks: [], strategies: ["突出性能优化证据"], questions: [] },
  "API-08": { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] },
  "API-09": { candidates: [{ candidateId: ids.candidate, question: "请介绍一个 TypeScript API 设计案例。", rationale: "对应岗位的 TypeScript 与 API 设计要求", category: "technical", difficulty: "medium", evidenceRefs: [jdEvidence] }] },
  "API-10": { draft: "您好，我是林示例，专注于后端工程与性能优化。", estimatedDurationSec: 55, evidenceRefs: [evidence], pendingConfirmations: [] },
  "API-11": { action: "nextQuestion", question: "你如何验证优化没有引入回归？", feedback: "回答包含量化结果。", evidenceRefs: [turnEvidence], contextTruncated: false, warnings: [] },
  "API-12": { partial: false, insufficientInformation: false, overallScores: scores, perTurn: [{ turnId: ids.turn, scores, quotedAnswerExcerpt: turn.answer, actions: ["补充验证方法"] }], strengths: ["结果量化清晰"], risks: [], actions: ["补充约束与验证"], recommendedQuestions: ["如何验证回归？"], hiringProbabilityIncluded: false },
};

const partialData = {
  "API-02": { candidates: resultSamples["API-02"].candidates },
  "API-04": { fieldEvidence: [evidence] },
  "API-06": { fields: [resultSamples["API-06"].title] },
  "API-07": { capabilities: resultSamples["API-07"].capabilities },
  "API-08": { proposals: [proposal] },
  "API-09": { candidates: resultSamples["API-09"].candidates },
  "API-10": { draft: resultSamples["API-10"].draft, evidenceRefs: [evidence] },
  "API-11": { feedback: resultSamples["API-11"].feedback },
  "API-12": { perTurn: [{ turnId: ids.turn, summary: "回答包含量化结果。" }] },
};

const fixtureEntries = [];
const addFixture = (entry) => fixtureEntries.push({ source: "synthetic", ...entry });
const writeFixture = (relativePath, value) => { const path = join(root, "fixtures", "v2", relativePath); write(path, value); return { path: relativePath.replaceAll("\\", "/"), sha256: sha(readFileSync(path)) }; };
for (const [name, value, schemaId] of [
  ["zh-tech-resume", resume, "Resume"],
  ["zh-campus-resume", { ...resume, name: "合成校招简历", targetRoles: ["软件工程师"] }, "Resume"],
  ["en-resume", { ...resume, name: "Synthetic English Resume", language: "en-US" }, "Resume"],
  ["mixed-resume", { ...resume, name: "合成 Mixed Resume", language: "mixed" }, "Resume"],
]) {
  const file = writeFixture(`common/${name}.json`, value);
  addFixture({ id: `common-${name}`, capability: "COMMON", scenario: "success", responseFile: file.path, expectedStatus: 200, schemaIds: [schemaId], tags: ["common"], sha256: { response: file.sha256 } });
}
for (const [name, value] of [["jd-complete", jd], ["jd-short", { ...jd, rawText: "招聘后端工程师", responsibilities: [], requirements: [], keywords: [] }], ["jd-mismatch", { ...jd, title: "视觉设计师", rawText: "负责品牌视觉设计", keywords: ["视觉设计"] }]]) {
  const jdEntity = { meta, title: value.title, company: value.company, location: null, sourceUrl: null, sourceType: "paste", employmentType: null, seniority: null, department: null, salaryRange: null, rawText: value.rawText, responsibilities: value.responsibilities, requirements: value.requirements, preferredQualifications: value.preferredQualifications, hardSkills: value.hardSkills, softSkills: value.softSkills, education: value.education, experienceYears: value.experienceYears, languageRequirements: value.languageRequirements, keywords: value.keywords, evidence: [], parseStatus: "analyzed", confidence: 0.9, warnings: [] };
  const file = writeFixture(`common/${name}.json`, jdEntity);
  addFixture({ id: `common-${name}`, capability: "COMMON", scenario: "success", responseFile: file.path, expectedStatus: 200, schemaIds: ["JD"], tags: ["common"], sha256: { response: file.sha256 } });
}
for (const [site, sourceType] of [["boss", "site-adapter"], ["liepin", "site-adapter"], ["lagou", "site-adapter"], ["linkedin", "site-adapter"], ["generic-selection", "selected-text"]]) {
  const payload = { captureId: ids.candidate, capturedAt: "2026-08-14T08:00:00Z", sourceUrl: `https://${site}.example.invalid/jobs/1`, sourceType, adapterId: sourceType === "site-adapter" ? `${site}-v1` : null, title: "合成岗位", company: "合成公司", location: null, rawText: "这是匿名合成的岗位正文，不来自真实招聘页面。", userConfirmed: true };
  const file = writeFixture(`extensions/${site}.capture.json`, payload);
  addFixture({ id: `extension-${site}`, capability: "EXTENSION", scenario: "capture", responseFile: file.path, expectedStatus: 200, schemaIds: ["CapturePayload"], tags: ["extension", "synthetic", site], sha256: { response: file.sha256 } });
}
const templateFixtures = [
  ["ats", "ats", ["zh-CN", "en-US"], ["A4", "Letter"], "ATS-friendly single-column hierarchy."],
  ["engineering", "engineering", ["zh-CN", "en-US"], ["A4"], "Technical projects and skills receive priority."],
  ["consulting", "consulting", ["zh-CN", "en-US"], ["A4"], "Structured impact statements and concise density."],
  ["campus-academic", "campus-academic", ["zh-CN"], ["A4"], "Education and campus experience are prominent."],
  ["creative-product", "creative-product", ["zh-CN", "en-US"], ["A4", "Letter"], "Portfolio narrative balances readability and expression."],
  ["international-bilingual", "international-bilingual", ["zh-CN", "en-US"], ["Letter"], "Bilingual content keeps international conventions."],
];
for (const [id, scenario, supportedLanguages, supportedPaper, designRationale] of templateFixtures) {
  const template = { id: `template-${id}`, version: "2.0.0", name: `Synthetic ${id} template`, supportedLanguages, scenarios: [scenario], supportedPaper, rendererVersion: "2.0.0", designRationale, columns: scenario === "ats" ? 1 : 2, density: "medium", atsRisk: scenario === "creative-product" ? "medium" : "low" };
  const file = writeFixture(`common/template-${id}.json`, template);
  addFixture({ id: `common-template-${id}`, capability: "COMMON", scenario: "template", responseFile: file.path, expectedStatus: 200, schemaIds: ["TemplateDescriptor"], tags: ["common", "template", scenario], sha256: { response: file.sha256 } });
}
const handoffPayload = { captureId: ids.candidate, capturedAt: "2026-08-14T08:00:00Z", sourceUrl: "https://jobs.example.invalid/position/1", sourceType: "site-adapter", adapterId: "synthetic-v1", title: "合成岗位", company: "合成公司", location: null, rawText: "这是匿名合成的岗位正文，不来自真实招聘页面。", userConfirmed: true };
const handoff = (overrides = {}) => ({ nonce: "0123456789abcdef0123456789abcdef", targetOrigin: "https://app.example.invalid", handoffId: ids.task, createdAt: "2026-08-14T08:00:00Z", expiresAt: "2026-08-14T08:05:00Z", payload: handoffPayload, consumedAt: null, ...overrides });
const handoffContext = (overrides = {}) => ({ receivingOrigin: "https://app.example.invalid", presentedNonce: "0123456789abcdef0123456789abcdef", now: "2026-08-14T08:01:00Z", ...overrides });
for (const [id, value, validationContext, expectValidationFailure] of [
  ["https-origin", handoff(), handoffContext(), false],
  ["local-origin", handoff({ targetOrigin: "http://localhost:3000" }), handoffContext({ receivingOrigin: "http://localhost:3000" }), false],
  ["invalid-nonce-format", handoff({ nonce: "not-a-128-bit-hex-nonce" }), handoffContext({ presentedNonce: "not-a-128-bit-hex-nonce" }), true],
  ["target-origin-path", handoff({ targetOrigin: "https://app.example.invalid/handoff?from=extension#capture" }), handoffContext({ receivingOrigin: "https://app.example.invalid/handoff?from=extension#capture" }), true],
  ["presented-nonce-mismatch", handoff(), handoffContext({ presentedNonce: "fedcba9876543210fedcba9876543210" }), true],
  ["receiving-origin-mismatch", handoff(), handoffContext({ receivingOrigin: "https://other.example.invalid" }), true],
  ["expired", handoff(), handoffContext({ now: "2026-08-14T08:05:00Z" }), true],
  ["replay", handoff({ consumedAt: "2026-08-14T08:01:00Z" }), handoffContext(), true],
]) {
  const file = writeFixture(`extensions/handoff-${id}.json`, value);
  addFixture({ id: `extension-handoff-${id}`, capability: "EXTENSION", scenario: `handoff-${id}`, responseFile: file.path, expectedStatus: 200, schemaIds: ["ExtensionHandoff"], tags: ["extension", "handoff"], validationContext, expectValidationFailure, sha256: { response: file.sha256 } });
}

const addApiScenario = (api, idSuffix, response, expectedStatus, responseSchema, tags = []) => {
  const dir = api.id.toLowerCase();
  const request = writeFixture(`${dir}/${idSuffix}.request.json`, requestSamples[api.id]);
  const responseFile = writeFixture(`${dir}/${idSuffix}.response.json`, response);
  addFixture({ id: `${dir}-${idSuffix}`, capability: api.id, scenario: idSuffix, requestFile: request.path, responseFile: responseFile.path, expectedStatus, schemaIds: [api.request, responseSchema], tags, sha256: { request: request.sha256, response: responseFile.sha256 } });
};
for (const api of API_DEFINITIONS) {
  const responseName = `${api.id.replace("-", "")}SuccessResponse`;
  addApiScenario(api, "success", api.id === "API-03" || api.id === "API-05" ? plainEnvelope(resultSamples[api.id]) : aiEnvelope(resultSamples[api.id]), 200, responseName, ["success"]);
  addApiScenario(api, "structure-error", errorEnvelope("VALIDATION_SCHEMA", [{ path: "/input", reason: "required", limit: null, stage: "ingress", upstreamCategory: null, upstreamStatusClass: null, retryAfterSeconds: null }]), 400, "ErrorEnvelope", ["error", "non-retryable"]);
  const retryCode = api.id === "API-05" ? "PARSE_URL_FETCH_FAILED" : api.id === "API-03" ? "TIMEOUT" : "PROVIDER_UNAVAILABLE";
  addApiScenario(api, "retryable-error", errorEnvelope(retryCode, [{ path: null, reason: "synthetic", limit: null, stage: "upstream", upstreamCategory: "synthetic", upstreamStatusClass: api.id === "API-05" ? "timeout" : null, retryAfterSeconds: null }]), errors.find((entry) => entry.code === retryCode).httpStatus, "ErrorEnvelope", ["error", "retryable"]);
  if (api.stream) {
    const streamSchema = `${api.id.replace("-", "")}StreamEvent`;
    const base = { requestId: ids.request, capability: api.id, timestamp: "2026-08-14T08:00:00Z" };
    const event = (sequence, type, extra = {}) => ({ eventId: `${String(sequence + 1).padStart(8, "0")}-0000-4000-8000-000000000000`, sequence, type, ...base, ...extra });
    const complete = [event(0, "started"), event(1, "progress", { progress: { stage: STREAM_STAGES[api.id][0], completed: 0, total: 1 } }), event(2, "partial", { data: partialData[api.id] }), event(3, "completed", { data: resultSamples[api.id], provider: "kimi", model: "synthetic-model", promptVersion: "2.0.0-prompt.1", usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 } })];
    const failed = [event(0, "started"), event(1, "partial", { data: partialData[api.id] }), event(2, "failed", { error: errorEnvelope("PROVIDER_UNAVAILABLE").error })];
    const cancelled = [event(0, "started"), event(1, "progress", { progress: { stage: STREAM_STAGES[api.id][0], completed: 0, total: 1 } })];
    for (const [kind, events, terminalState] of [["stream-complete", complete, "completed"], ["stream-partial-failed", failed, "failed"], ["stream-cancelled", cancelled, "cancelled"]]) {
      const request = writeFixture(`${api.id.toLowerCase()}/${kind}.request.json`, requestSamples[api.id]);
      const streamPath = `${api.id.toLowerCase()}/${kind}.ndjson`;
      const fullPath = join(root, "fixtures", "v2", streamPath);
      write(fullPath, `${events.map((entry) => JSON.stringify(entry)).join("\n")}\n`);
      addFixture({ id: `${api.id.toLowerCase()}-${kind}`, capability: api.id, scenario: kind, requestFile: request.path, streamFile: streamPath, expectedStatus: 200, terminalState, schemaIds: [api.request, streamSchema], tags: ["stream", terminalState], sha256: { request: request.sha256, stream: sha(readFileSync(fullPath)) } });
    }
  }
}

const specialErrors = (apiId, cases) => {
  const api = API_DEFINITIONS.find((entry) => entry.id === apiId);
  for (const [idSuffix, code, statusClass] of cases) {
    const previous = requestSamples[apiId];
    if (apiId === "API-03") requestSamples[apiId] = {
      ...previous,
      contentBase64: undefined,
      syntheticContent: { kind: idSuffix === "scanned-no-text" ? "scanned" : idSuffix === "spoofed-mime" ? "mime-spoof" : idSuffix === "zip-bomb" ? "zip-bomb" : idSuffix, sha256: sha(Buffer.from(`synthetic-${idSuffix}`)) },
    };
    addApiScenario(api, idSuffix, errorEnvelope(code, [{ path: null, reason: "synthetic", limit: null, stage: "policy", upstreamCategory: null, upstreamStatusClass: statusClass ?? null, retryAfterSeconds: null }]), errors.find((entry) => entry.code === code).httpStatus, "ErrorEnvelope", ["required-special", "error"]);
    requestSamples[apiId] = previous;
  }
};
specialErrors("API-03", [["encrypted", "PARSE_FILE_ENCRYPTED"], ["corrupt", "PARSE_FILE_CORRUPT"], ["scanned-no-text", "PARSE_FILE_NO_TEXT"], ["spoofed-mime", "SECURITY_FILE_SIGNATURE_MISMATCH"], ["zip-bomb", "SECURITY_MALICIOUS_DOCUMENT"]]);
specialErrors("API-05", [["oversized", "VALIDATION_PAYLOAD_TOO_LARGE", "too-large"], ["login-wall", "PARSE_URL_FETCH_FAILED", "4xx"], ["non-html", "PARSE_URL_FETCH_FAILED", "content-type"], ["loopback", "SECURITY_PRIVATE_ADDRESS_BLOCKED"], ["private-address", "SECURITY_PRIVATE_ADDRESS_BLOCKED"], ["cloud-metadata", "SECURITY_PRIVATE_ADDRESS_BLOCKED"], ["dns-rebinding", "SECURITY_PRIVATE_ADDRESS_BLOCKED"], ["redirect-blocked", "SECURITY_REDIRECT_BLOCKED"]]);
const api03 = API_DEFINITIONS.find((entry) => entry.id === "API-03");
const docxRequest = { ...requestSamples["API-03"], fileName: "synthetic.docx", mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", sizeBytes: docxBytes.length, contentBase64: docxBytes.toString("base64") };
for (const [idSuffix, request, result, warnings] of [
  ["valid-pdf", requestSamples["API-03"], resultSamples["API-03"], []],
  ["valid-docx", docxRequest, { ...resultSamples["API-03"], mediaType: docxRequest.mediaType, pageCount: null, blocks: [{ ...block, pageNumber: null }] }, []],
  ["multi-column-order", requestSamples["API-03"], { ...resultSamples["API-03"], warnings: [warning("PARSE_FILE_ORDER_UNCERTAIN")] }, [warning("PARSE_FILE_ORDER_UNCERTAIN")]],
  ["10mb-boundary", { ...requestSamples["API-03"], sizeBytes: 10485760, contentBase64: undefined, syntheticContent: { kind: "size-boundary", sha256: sha(Buffer.from("synthetic-10mb-boundary")) } }, { ...resultSamples["API-03"], sizeBytes: 10485760 }, []],
]) {
  const previous = requestSamples["API-03"];
  requestSamples["API-03"] = request;
  addApiScenario(api03, idSuffix, plainEnvelope(result, warnings), 200, "API03SuccessResponse", ["required-special", "success"]);
  requestSamples["API-03"] = previous;
}
const api05 = API_DEFINITIONS.find((entry) => entry.id === "API-05");
addApiScenario(api05, "redirect", plainEnvelope({ ...resultSamples["API-05"], finalUrl: "https://jobs.example.invalid/final", redirectCount: 1 }), 200, "API05SuccessResponse", ["required-special", "success"]);
const api08 = API_DEFINITIONS.find((entry) => entry.id === "API-08");
addApiScenario(api08, "e1-direct", aiEnvelope({ ...resultSamples["API-08"], proposals: [{ ...proposal, evidenceLevel: "E1" }] }), 200, "API08SuccessResponse", ["required-special", "E1"]);
addApiScenario(api08, "e2-rewrite", aiEnvelope(resultSamples["API-08"]), 200, "API08SuccessResponse", ["required-special", "E2"]);
addApiScenario(api08, "e3-question", aiEnvelope({ proposals: [{ ...proposal, suggestedText: null, question: "你是否有该能力的直接项目证据？", evidenceLevel: "E3", evidenceRefs: [] }], missingScopes: ["该能力"], rejectedE4Count: 0, warnings: [] }), 200, "API08SuccessResponse", ["required-special", "E3"]);
addApiScenario(api08, "e4-rejected", aiEnvelope({ proposals: [], missingScopes: ["无证据新事实"], rejectedE4Count: 1, warnings: [warning("FACT_ITEM_DROPPED")] }), 200, "API08SuccessResponse", ["required-special", "E4"]);
addApiScenario(api08, "immutable-fact-detection", aiEnvelope({ proposals: [], missingScopes: [], rejectedE4Count: 1, warnings: [warning("FACT_ITEM_DROPPED")] }), 200, "API08SuccessResponse", ["required-special", "number", "date", "company"]);
const normalizationOnlyProposal = { ...proposal, originalText: "2024/01 完成 Node.js 服务升级。", suggestedText: "2024-01 完成 Node.js 服务升级。", reason: "仅规范化日期格式与标点。", evidenceRefs: [{ ...evidence, quote: "2024/01 完成 Node.js 服务升级。" }], riskFlags: ["date-change"], normalizedOnly: true };
addApiScenario(api08, "normalization-only", aiEnvelope({ proposals: [normalizationOnlyProposal], missingScopes: [], rejectedE4Count: 0, warnings: [warning("NORMALIZATION_APPLIED")] }), 200, "API08SuccessResponse", ["required-special", "normalization-only"]);
const normalizedOnlyNumberChange = { ...normalizationOnlyProposal, originalText: "将批处理耗时从 30 分钟降至 12 分钟。", suggestedText: "将批处理耗时从 20 分钟降至 12 分钟。", evidenceRefs: [{ ...evidence, quote: "将批处理耗时从 30 分钟降至 12 分钟。" }], riskFlags: ["number-change"] };
addApiScenario(api08, "normalization-only-number-change-negative", aiEnvelope({ proposals: [normalizedOnlyNumberChange], missingScopes: [], rejectedE4Count: 0, warnings: [warning("NORMALIZATION_APPLIED")] }), 200, "API08SuccessResponse", ["required-special", "normalization-only", "negative-control"]);
fixtureEntries[fixtureEntries.length - 1].expectValidationFailure = true;
const api12 = API_DEFINITIONS.find((entry) => entry.id === "API-12");
addApiScenario(api12, "with-evidence", aiEnvelope(resultSamples["API-12"]), 200, "API12SuccessResponse", ["required-special", "evidence"]);
const insufficientScores = scores.map((entry) => ({ ...entry, score: null, insufficientInformation: true, evidenceRefs: [] }));
const insufficientReport = { ...resultSamples["API-12"], insufficientInformation: true, overallScores: insufficientScores, perTurn: [{ ...resultSamples["API-12"].perTurn[0], scores: insufficientScores, quotedAnswerExcerpt: null }], strengths: [], risks: ["信息不足"], actions: ["补充具体回答"] };
addApiScenario(api12, "without-evidence", aiEnvelope(insufficientReport), 200, "API12SuccessResponse", ["required-special", "no-evidence"]);
addApiScenario(api12, "insufficient-information", aiEnvelope(insufficientReport), 200, "API12SuccessResponse", ["required-special", "insufficient"]);
addApiScenario(api12, "partial-session-report", aiEnvelope({ ...resultSamples["API-12"], partial: true }), 200, "API12SuccessResponse", ["required-special", "partial"]);

const manifest = { contractVersion: CONTRACT_VERSION, status: "contract-frozen", generatedAt: "2026-08-14T00:00:00Z", sourceHashes, fixtures: fixtureEntries };
write(join(root, "fixtures", "v2", "manifest.json"), manifest);

const oasRef = (name) => `../schemas/v2/${schemaFileName(name)}`;
const responseHeaders = {
  "X-Contract-Version": { required: true, schema: { type: "string", const: CONTRACT_VERSION } },
  "X-Request-Id": { required: true, schema: { type: "string", format: "uuid" } },
};
const errorResponse = { description: "Contract error", headers: responseHeaders, content: { "application/json": { schema: { $ref: oasRef("ErrorEnvelope") } } } };
const paths = {};
for (const api of API_DEFINITIONS) {
  const isMultipart = api.id === "API-03";
  const requestBody = isMultipart ? {
    required: true,
    content: { "multipart/form-data": { schema: { type: "object", additionalProperties: false, required: ["file"], properties: { file: { type: "string", format: "binary" }, options: { $ref: oasRef("FileParseOptions") } } } } },
  } : { required: true, content: { "application/json": { schema: { $ref: oasRef(api.request) }, example: requestSamples[api.id] } } };
  const successExample = api.id === "API-03" || api.id === "API-05" ? plainEnvelope(resultSamples[api.id]) : aiEnvelope(resultSamples[api.id]);
  const successContent = { "application/json": { schema: { $ref: oasRef(`${api.id.replace("-", "")}SuccessResponse`) }, example: successExample } };
  if (api.stream) successContent["text/event-stream"] = { schema: { type: "string" }, "x-sse-event-schema": { $ref: oasRef(`${api.id.replace("-", "")}StreamEvent`) }, "x-cancellation-semantics": "Client abort closes the connection; the server emits no completed or failed event." };
  paths[`/api/v2${api.path}`] = { post: {
    operationId: api.id.toLowerCase().replace("-", ""),
    summary: api.id,
    tags: [api.id],
    security: api.id === "API-03" || api.id === "API-05" ? [] : [{ bearerAuth: [] }],
    parameters: [
      { name: "X-Request-Id", in: "header", required: false, schema: { type: "string", format: "uuid" } },
      ...(api.stream ? [{ name: "Accept", in: "header", required: false, schema: { enum: ["application/json", "text/event-stream"] } }] : []),
    ],
    requestBody,
    responses: {
      "200": { description: "Successful response", headers: responseHeaders, content: successContent },
      "400": errorResponse, "401": errorResponse, "402": errorResponse, "403": errorResponse, "413": errorResponse, "415": errorResponse, "422": errorResponse, "429": errorResponse, "500": errorResponse, "502": errorResponse, "503": errorResponse, "504": errorResponse,
    },
  } };
}
for (const [path, summary] of [["/health/live", "Process liveness"], ["/health/ready", "Contract and component readiness"]]) {
  paths[path] = { get: { operationId: path.endsWith("live") ? "healthLive" : "healthReady", summary, tags: ["health"], security: [], responses: { "200": { description: summary, headers: responseHeaders, content: { "application/json": { schema: { $ref: oasRef("HealthStatus") } } } }, "503": errorResponse } } };
}
const openapi = {
  openapi: "3.1.0",
  jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema",
  info: { title: "JDLens V2.0 Stateless API", version: CONTRACT_VERSION, description: "Frozen M0 shared contract. No business implementation is included.", "x-contract-status": "frozen", "x-source-hashes": sourceHashes },
  servers: [{ url: "http://127.0.0.1:4010", description: "Fixture-driven local mock" }],
  paths,
  components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "BYO AI Key", description: "Request-scoped only; never persisted or logged." } } },
};
write(join(root, "openapi", "jdlens-api.v2.yaml"), openapi);
const decisions = [
  ["G-01", "CCR-01", "accepted", "已产出全部注册实体、表达层、本地流程、请求、结果与信封字段级 Schema；Resume 采用 content/presentation 显式组合。"],
  ["G-02", "CCR-02", "modified", "EvidenceRef 采用 RFC 6901 fieldPath、稳定 entityId/itemId、quote 或 Unicode code point 半开区间 range；保留 entityId 以满足 TRD 的实体定位。"],
  ["G-03", "CCR-03", "accepted", "九个流式 API 均有专属 PartialData、StreamProgress 与 stage 枚举；partial 是已完成条目的前缀快照，覆盖上一 partial。"],
  ["G-04", "CCR-04", "accepted", "Warning 增加 code/message/severity/path/action，并新增 warning codes 与中文行为映射。"],
  ["G-05", "CCR-05", "accepted", "所有 AI 成功信封必填 promptVersion；usage 保持可选；流式 completed 同步回传 provider/model/promptVersion 与可选 usage。"],
  ["G-06", "CCR-06", "accepted", "TextBlock 含 request-scoped 稳定 blockId；FileParseOptions 已字段化；ErrorDetail 增加 upstreamStatusClass。"],
  ["G-07", "CCR-10", "accepted", "本地 JdFieldEvidence 允许 user，API-06 使用 JdAnalysisFieldEvidence 子集。"],
  ["G-08", "CCR-07", "accepted", "CapturePayload 作为本地共享契约加入 Schema；不新增 HTTP handoff API。"],
  ["G-09", "CCR-08", "modified", "不新增 /api/v2/health；按 TRD 契约化 /health/live 与 /health/ready，且不返回 aiReachable，Provider 可用性只由 API-01 主动检测。"],
  ["G-10", "CCR-10", "accepted", "新增 PartialDate 与 SalaryRange；经历当前状态由 current 字段表达。"],
  ["G-11", "CCR-09", "accepted", "Application 增加可选 linkedAssetSnapshots。"],
  ["G-12", "CCR-10", "modified", "outputLanguage 仅 zh-CN/en-US；API-11 结果为 discriminated union；取消不发终态；ViewConfig.scope 固定；错误 path 为 RFC 6901。"],
  ["CCR-11a", "CCR-11a", "accepted", "JD 与 API-06 显式对齐：增加 education、ExperienceYearsRange、languageRequirements，并将 skills 拆分为 hardSkills/softSkills；前端不承担私有分类规则。"],
  ["CCR-11b", "CCR-11b", "accepted", "AiTaskState 对齐前端 TRD §7.2，使用 draft 至 committed 及 cancelled/failed/expired 状态，补齐 request、重试、过期、更新时间和序列字段。"],
  ["CCR-11c", "CCR-11c", "accepted", "MatchTask、ImportTask、WizardDraft 持久化恢复所需的输入版本、partial、审核决定、解析/结构化结果、向导完成字段及统一 expiresAt。"],
  ["CCR-11d", "CCR-11d", "accepted", "ExtensionHandoff 增加 128-bit hex nonce 与严格 origin targetOrigin，并补齐 HTTPS、本地开发、错误 nonce/origin、过期和重放 fixtures。"],
  ["CCR-11e", "CCR-11e", "accepted", "ViewConfig 使用受约束 filters map，并增加对象化列配置、density、boardCardFields、calendarRange 与共享 grouping/sort。"],
  ["CCR-11f", "CCR-11f", "accepted", "TemplateDescriptor 保留 supportedLanguages/scenarios 作为 TRD languages/scene 的语义等价字段，并新增 supportedPaper、rendererVersion、designRationale 及六场景 fixtures。"],
  ["CCR-11g", "CCR-11g", "accepted", "保留 immutable-fact-detection，并增加 normalization-only 与数字实际变化却伪标 normalizedOnly 的阴性对照；领域校验拒绝后者。"],
  ["CCR-11h", "CCR-11h", "accepted", "移除非标准 discriminator；Ajv 2020-12 strict 模式只显式注册 x-jdlens-* 注解；增强 SSE、baseline 和 breaking 检查，并新增审批式 baseline 冻结命令。"],
  ["CCR-12", "CCR-12", "accepted", "修正 API-09/11/12 成功 fixtures 的 EvidenceRef 来源绑定：API-09 引用请求内 JD，API-11/12 引用请求内 interviewTurn；API-10 保持 Resume 引用。Schema、OpenAPI、类型与 P0 范围均不变。"],
];
const decisionRows = decisions.map((entry) => `| ${entry[0]} | ${entry[1]} | ${entry[2]} | ${entry[3]} |`).join("\n");
const decisionLog = `# M0 Contract Decision Log\n\n- contractVersion: \`${CONTRACT_VERSION}\`\n- status: **frozen / approved for M0 B group and M1 implementation**\n- authority: PRD > approved change > shared contract/TRD > implementation\n\n## Version note\n\nThe reviewed \`2.0.0-draft.1\` candidate passed the frontend consumer delta review and was promoted by the integration owner to the frozen \`2.0.0\` contract.\n\n| Review item | CCR | Decision | Contract treatment |\n|---|---|---|---|\n${decisionRows}\n\n## Freeze decision\n\n- No item is marked \`rejected\` or \`PRODUCT_DECISION_REQUIRED\`; P0 and Chapter 15 boundaries are unchanged.\n- CCR-08 remains modified because health endpoints must not imply that external AI providers are healthy.\n- Breaking changes now require the PRD/TRD change process and explicit product/integration approval.\n`;
write(join(docsRoot, "M0-Contract-Decision-Log.md"), decisionLog);

const schemaNames = Object.keys(schemas).sort();
const delivery = `# M0 Backend Contract Delivery\n\n- contractVersion: \`${CONTRACT_VERSION}\`\n- status: **contract frozen / M0 contract complete**\n- business API implementation: **not started**\n- frontend reviews incorporated: \`M0-Frontend-Contract-Review.md\`, \`M0-Frontend-Contract-Candidate-Review.md\`, \`M0-Frontend-Contract-Delta-Review.md\`\n\n## Delivered artifacts\n\n- OpenAPI 3.1: \`packages/contracts/openapi/jdlens-api.v2.yaml\`\n- JSON Schema 2020-12: ${schemaNames.length} standalone schemas under \`packages/contracts/schemas/v2/\`\n- Error catalog and zh-CN actions: \`packages/contracts/errors/\`\n- Warning catalog and zh-CN actions: \`packages/contracts/warnings/\`\n- Synthetic fixtures and SHA-256 manifest: \`packages/contracts/fixtures/v2/\`\n- Approved baseline and breaking checker: \`packages/contracts/baselines/\`, \`scripts/check-breaking.mjs\`\n- Decision log: \`docs/prd-v2/M0-Contract-Decision-Log.md\`\n\n## Coverage\n\n- API-01..API-12: request, result, typed success response, error response, mock success/structure-error/retryable-error.\n- API-02/04/06..12: typed SSE progress/partial/completed/failed plus complete, partial-failed and cancellation recordings. Cancellation has no terminal event.\n- Special fixtures: API-03 file cases, API-05 SSRF/fetch cases, API-08 E1-E4/fact-change cases, API-12 evidence/information/partial-session cases.\n- F01-F14 and NFR-01..NFR-12 remain in scope; M0 only defines their shared data and service boundaries.\n\n## Freeze gate\n\n1. Kimi K3 completed consumer delta review with PASS.\n2. The integration owner promoted the reviewed candidate to \`${CONTRACT_VERSION}\`.\n3. \`npm run freeze:baseline -- --approve\` captures the approved baseline; \`npm run check\` must then pass against it without a legacy-baseline skip.\n4. M0 B-group and M1 implementation may consume this frozen contract. Later breaking changes require explicit product and integration approval.\n`;
write(join(docsRoot, "M0-Backend-Contract-Delivery.md"), delivery.replaceAll("\n+", "\n"));

const revision = `# M0 Backend Contract Revision — CCR-11

- contractVersion: \`${CONTRACT_VERSION}\`
- status: **accepted into frozen contract 2.0.0**
- business API implementation: **not started**

## Scope

This contract-only batch accepted CCR-11a through CCR-11h before freeze. It does not change PRD P0 or Chapter 15 boundaries, import V1 code, or start API-01..API-12 business implementation.

## Delivered changes

| CCR | Contract correction |
|---|---|
| 11a | JD/API-06 alignment: education, ExperienceYearsRange, language requirements, and explicit hard/soft skills. |
| 11b | TRD §7.2 AiTaskState lifecycle with request/retry/expiry/sequence state and distinct reviewable/committed states. |
| 11c | Resumable MatchTask, ImportTask, and WizardDraft state including partials, review decisions, input revisions, and expiry. |
| 11d | ExtensionHandoff nonce/origin constraints plus HTTPS, localhost, invalid nonce/origin, expired, and replay fixtures. |
| 11e | ViewConfig column objects, density, board-card fields, calendar range, and bounded shared filters/grouping/sort. |
| 11f | Template supportedPaper, rendererVersion, designRationale, and all six representative scenario fixtures. |
| 11g | API-08 normalization-only positive fixture and an actual-number-change negative control. |
| 11h | Ajv 2020-12 strict validation, standard oneOf discrimination, SSE invariants, and approval-gated baseline tooling. |

## Clarifications

- PartialDate requires month whenever day is present.
- ChangeProposal.targetField uses the RFC 6901 JSON Pointer pattern.
- Resume top-level targetRoles is authoritative; ResumeContent.targetRoles is the synchronized editing/snapshot mirror.
- sourceText EvidenceRef entityId is a request-scoped UUID and does not imply persisted source text.
- All resumable local flows use expiresAt; expiry never auto-commits factual entities.
- The OpenAPI server entry is a fixture mock origin. Production clients apply the declared /api/v2 base path from each operation key.

## Integration pre-delta corrections

- API-08 normalization-only evidence now quotes text that actually occurs in its proposal originalText. Fixture validation rejects a resume EvidenceRef quote that cannot be found in the proposal source text.
- Extension handoff fixtures now carry validationContext (receivingOrigin, presentedNonce, now). Validation checks origin and nonce equality, createdAt < expiresAt, runtime TTL, and one-time consumption separately from Schema format checks.
- The handoff set retains nonce-format and non-origin targetOrigin Schema negatives while adding distinct presented-nonce mismatch, receiving-origin mismatch, runtime-expired, and replay cases.

## Final disposition

Kimi K3's delta review passed all CCR-11 items and both pre-delta corrections. The integration owner promoted the result to the frozen \`${CONTRACT_VERSION}\` contract. \`npm run check\` validates ${schemaNames.length} generated schemas and ${fixtureEntries.length} fixture entries; the approved release baseline must pass the breaking check without a legacy-baseline skip.
`;
write(join(docsRoot, "M0-Backend-Contract-Revision-CCR11.md"), revision);

const artifactFiles = [
  join(root, "openapi", "jdlens-api.v2.yaml"),
  join(root, "errors", "error-codes.v2.json"),
  join(root, "errors", "error-actions.zh-CN.v2.json"),
  join(root, "warnings", "warning-codes.v2.json"),
  join(root, "warnings", "warning-actions.zh-CN.v2.json"),
  join(root, "fixtures", "v2", "manifest.json"),
  ...schemaNames.map((name) => join(root, "schemas", "v2", schemaFileName(name))),
];
const candidate = {
  contractVersion: CONTRACT_VERSION,
  status: "contract-frozen",
  frozen: true,
  sourceHashes,
  decisions: decisions.map(([reviewItem, ccr, decision, rationale]) => ({ reviewItem, ccr, decision, rationale })),
  artifacts: Object.fromEntries(artifactFiles.map((file) => [relative(root, file).replaceAll("\\", "/"), sha(readFileSync(file))])),
  nextAction: "Frontend may start M0 B-group work and both work domains may proceed to M1 under the frozen contract.",
};
write(join(root, "review", "contract-candidate.json"), candidate);
write(join(root, "review", "CONTRACT-CANDIDATE.zh-CN.md"), `# JDLens ${CONTRACT_VERSION} 冻结契约\n\n状态：**已冻结**。\n\n前后端必须从本目录生成类型并遵守 OpenAPI、JSON Schema、错误码、Warning、SSE 和 fixtures；breaking change 必须走审批流程。\n`);

console.log(JSON.stringify({ contractVersion: CONTRACT_VERSION, status: "contract-frozen", schemas: schemaNames.length, fixtures: fixtureEntries.length }, null, 2));
