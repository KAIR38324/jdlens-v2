/** CCR-13: pure selected-fact assembly. Schema validation and IDs/hashing are
 * injected; this module has no client, provider, persistence, clock or network IO.
 * Paths describe creation history, never a lock on later human edits.
 */
import type {
  CustomResume,
  ResumeAssemblyAllowedTarget,
  ResumeAssemblyCreationMeta,
  ResumeAssemblyEvidenceRef,
  ResumeAssemblyFieldMapping,
  ResumeAssemblyItemBinding,
  ResumeAssemblyItemLocator,
  ResumeAssemblyProposal,
  ResumeAssemblySelection,
  ResumeAssemblySource,
  ResumeComposeRequest,
  ResumeComposeResult,
  ResumeContent,
  ResumePresentation,
} from "@jdlens/contract-client/generated/current";
import { canonicalStringify } from "./backup.js";
import type { SchemaValidator } from "./backup.js";
import { numbersPreserved } from "./match.js";

export type AssemblyRewriteRequest = Extract<ResumeComposeRequest, { mode: "rewrite" }>;
export type AssemblyRewriteResult = Extract<ResumeComposeResult, { mode: "rewrite" }>;
type Entry = ResumeContent["work"][number];
const CATEGORIES = ["work", "projects", "education", "skills", "certifications", "awards", "languages"] as const;

export class ResumeAssemblyError extends Error {
  constructor(readonly code: "schema" | "selection" | "snapshot" | "target" | "evidence" | "fact-change", message: string) {
    super(message);
    this.name = "ResumeAssemblyError";
  }
}
function fail(code: ResumeAssemblyError["code"], message: string): never {
  throw new ResumeAssemblyError(code, message);
}
function schema(validator: SchemaValidator, title: string, value: unknown): void {
  if (!validator(title, value).valid) fail("schema", `Invalid ${title}`);
}
const clone = <T>(value: T): T => structuredClone(value);
const equal = (a: unknown, b: unknown) => canonicalStringify(a) === canonicalStringify(b);
const locatorKey = (locator: ResumeAssemblyItemLocator) => canonicalStringify(locator);

interface EntryNode {
  locator: ResumeAssemblyItemLocator;
  entry: Entry;
  path: string;
}
function entryNodes(content: ResumeContent): EntryNode[] {
  const nodes: EntryNode[] = [];
  for (const category of CATEGORIES) {
    (content[category] ?? []).forEach((entry, index) => nodes.push({ locator: { kind: "item", category, itemId: entry.itemId }, entry, path: `/${category}/${index}` }));
  }
  (content.customSections ?? []).forEach((section, sectionIndex) => {
    section.items.forEach((entry, index) => nodes.push({ locator: { kind: "item", category: "customSections", sectionId: section.sectionId, itemId: entry.itemId }, entry, path: `/customSections/${sectionIndex}/items/${index}` }));
  });
  return nodes;
}

/** Strict RFC6901 on own JSON properties; array indices must be canonical. */
function pointer(root: unknown, path: string): unknown {
  if (!path.startsWith("/") || /~(?:[^01]|$)/u.test(path)) return undefined;
  let node = root;
  for (const part of path.slice(1).split("/")) {
    const key = part.replace(/~1/gu, "/").replace(/~0/gu, "~");
    if (["__proto__", "prototype", "constructor"].includes(key)) return undefined;
    if (Array.isArray(node)) {
      if (!/^(?:0|[1-9][0-9]*)$/u.test(key)) return undefined;
      node = node[Number(key)];
    } else if (node !== null && typeof node === "object" && Object.hasOwn(node, key)) {
      node = (node as Record<string, unknown>)[key];
    } else return undefined;
  }
  return node;
}

export interface AssembleResumeInput {
  sourceContent: ResumeContent;
  sourcePresentation: ResumePresentation;
  selectedItems: readonly ResumeAssemblyItemLocator[];
  includeSummary: boolean;
  /** Must use the explicit current (2.1) strict validator, not legacy dispatch. */
  validator: SchemaValidator;
}
export type AssembledResume = Pick<CustomResume, "content" | "presentation" | "sourceContentSnapshot" | "selection"> & {
  fieldMappings: ResumeAssemblyFieldMapping[];
};

/** Complete cards only, in source order. No direction/AI is needed. */
export function assembleResume(input: AssembleResumeInput): AssembledResume {
  const { sourceContent, sourcePresentation, selectedItems, includeSummary, validator } = input;
  schema(validator, "ResumeContent", sourceContent);
  schema(validator, "ResumePresentation", sourcePresentation);
  if (typeof includeSummary !== "boolean" || selectedItems.length === 0) fail("selection", "Select at least one non-basics card");
  const selected = new Set<string>();
  const sourceNodes = entryNodes(sourceContent);
  for (const locator of selectedItems) {
    schema(validator, "ResumeAssemblyItemLocator", locator);
    const key = locatorKey(locator);
    if (selected.has(key)) fail("selection", "Duplicate selected locator");
    const matches = sourceNodes.filter(node => locatorKey(node.locator) === key);
    if (matches.length !== 1) fail("selection", "Unknown or ambiguous selected locator");
    if (locator.category === "customSections" && (sourceContent.customSections ?? []).filter(s => s.sectionId === locator.sectionId).length !== 1) fail("selection", "Ambiguous selected custom section");
    selected.add(key);
  }
  const content = clone(sourceContent);
  if (!includeSummary) content.basics.summary = "";
  for (const category of CATEGORIES) {
    if (sourceContent[category] !== undefined) content[category] = clone((sourceContent[category] ?? []).filter(entry => selected.has(locatorKey({ kind: "item", category, itemId: entry.itemId }))));
  }
  if (sourceContent.customSections !== undefined) {
    content.customSections = sourceContent.customSections.flatMap(section => {
      const items = section.items.filter(entry => selected.has(locatorKey({ kind: "item", category: "customSections", sectionId: section.sectionId, itemId: entry.itemId })));
      return items.length ? [{ ...clone(section), items: clone(items) }] : [];
    });
  }
  const selection: ResumeAssemblySelection = {
    includeSummary,
    items: entryNodes(content).map(node => {
      const source = sourceNodes.find(candidate => locatorKey(candidate.locator) === locatorKey(node.locator))!;
      // The generated union repeats the same paths for each locator category;
      // construction preserves the whole locator rather than retyping that DTO.
      return { locator: clone(node.locator), sourcePath: source.path, snapshotPath: node.path, targetPath: node.path } as ResumeAssemblyItemBinding;
    }),
  };
  schema(validator, "ResumeAssemblySelection", selection);
  const activeSections = [
    ...CATEGORIES.filter(category => (content[category] ?? []).length > 0),
    ...(content.customSections ?? []).map(section => section.sectionId),
  ];
  const sectionOrder = [...new Set([...sourcePresentation.sectionOrder.filter(section => activeSections.includes(section)), ...activeSections])];
  const presentation = { ...clone(sourcePresentation), sectionOrder, hiddenSections: [] };
  schema(validator, "ResumePresentation", presentation);
  const fieldMappings: ResumeAssemblyFieldMapping[] = [];
  if (includeSummary) fieldMappings.push({ locator: { kind: "summary" }, sourceFieldPath: "/basics/summary", snapshotFieldPath: "/basics/summary", targetFieldPath: "/basics/summary" });
  for (const binding of selection.items) {
    const entry = pointer(content, binding.snapshotPath) as Entry;
    entry.bullets.forEach((_, index) => fieldMappings.push({ locator: clone(binding.locator), sourceFieldPath: `${binding.sourcePath}/bullets/${index}`, snapshotFieldPath: `${binding.snapshotPath}/bullets/${index}`, targetFieldPath: `${binding.targetPath}/bullets/${index}` } as ResumeAssemblyFieldMapping));
  }
  // Nonempty selection was checked before filtering; each selected locator was
  // proven to match exactly one source card. The saved DTO's tuple is nonempty.
  return { content, sourceContentSnapshot: clone(content), presentation, selection: selection as AssembledResume["selection"], fieldMappings };
}

export type PrepareAssemblyRewriteInput = AssembleResumeInput & {
  request: Omit<AssemblyRewriteRequest, "input"> & {
    input: Omit<AssemblyRewriteRequest["input"], "snapshot" | "selection" | "allowedTargets">;
  };
  /** IDs are allocated by the runner before dispatch and remain in its snapshot. */
  newTargetId: () => ResumeAssemblyAllowedTarget["targetId"];
};
/** Produces the exact generated request; callers persist it before network IO. */
export function prepareAssemblyRewrite(input: PrepareAssemblyRewriteInput): AssemblyRewriteRequest {
  const assembly = assembleResume(input);
  // The frozen 2.1 target/proposal originalText has minLength 1. An included
  // empty summary stays in the factual snapshot but is never a fabricated target.
  const targets: ResumeAssemblyAllowedTarget[] = assembly.fieldMappings
    .filter(mapping => (pointer(assembly.sourceContentSnapshot, mapping.snapshotFieldPath) as string).length > 0)
    .map(mapping => ({ targetId: input.newTargetId(), mapping: clone(mapping), originalText: pointer(assembly.sourceContentSnapshot, mapping.snapshotFieldPath) as string }));
  if (!targets.length) fail("target", "No existing text target is available for AI expression");
  const request: AssemblyRewriteRequest = { ...clone(input.request), input: { ...clone(input.request.input), snapshot: clone(assembly.sourceContentSnapshot), selection: clone(assembly.selection), allowedTargets: targets as AssemblyRewriteRequest["input"]["allowedTargets"] } };
  schema(input.validator, "ResumeComposeRequest", request);
  validateTargets(assembly, request);
  return request;
}

/** A deliberately conservative E2 grammar: reorder complete independent clauses,
 * change separators/spacing/full-width formatting, add a neutral heading, or
 * use the frozen fixture's batch-duration wording and two registered complete
 * customer/batch-maintenance expressions. All metric values, units and
 * relationships remain in the same clause. Question and quotation markers are
 * retained, because removing them can promote uncertain text into an assertion.
 * Unknown synonym rewrites fail closed; this is not general semantic validation.
 */
export function assemblyExpressionSafety(original: string, suggested: string): { safe: true } | { safe: false; reason: "number-change" | "hiring-guarantee" | "unsupported-expression" } {
  const normalize = (text: string) => text.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/gu, "");
  const before = normalize(original); const after = normalize(suggested);
  if (/(?:保证|确保|必定|一定|必过|guarantee(?:d)?|definitely|certain(?:ly)?).{0,30}(?:录用|录取|面试|offer|hired|hire|job)|(?:录用|面试|hiring|interview).{0,15}(?:概率|通过率|probability|odds)/iu.test(after)) return { safe: false, reason: "hiring-guarantee" };
  if (!numbersPreserved(before, after)) return { safe: false, reason: "number-change" };
  const canonicalClause = (clause: string) => {
    // Match the complete clause: never discard a subject, object, condition or
    // appended responsibility. These two E2 forms retain their full relation;
    // they do not authorize generic 对接/沟通 or 使用/用 synonym substitution.
    if (clause === "沟通企业客户需求") return "对接企业客户需求";
    if (clause === "用 TypeScript 进行批处理维护") return "使用 TypeScript 维护批处理";
    return clause;
  };
  const clauses = (text: string) => text.replace(/^(?:工作内容|经历要点|Work details)\s*[:：]\s*/iu, "").split(/[;；。!！\n]+|\.(?=\s|$)/u).map(clause => clause
    .replace(/\s+/gu, " ")
    .replace(/ *([,，、:：]) */gu, "$1")
    // One authorized E2 form from the frozen fixture, preserving its exact
    // batch subject and complete duration relationship. No generic verb removal.
    .replace(/^优化批处理[,，]将耗时从/u, "将批处理耗时从")
    .trim()).filter(Boolean).map(canonicalClause);
  const left = clauses(before); const right = clauses(after);
  // Dependent sentences are only accepted in their original order.
  const dependent = /(?:因此|从而|随后|前者|后者|以上|上述|其|如果|除非|否则|因为|虽然|即使|一旦|然后|接着|[“”‘’()（）"'?？]|\b(?:therefore|thus|then|former|latter|above|if|unless|when|because|before|after|although|this|that|it|they|them)\b)/iu.test(before);
  if (!dependent) { left.sort(); right.sort(); }
  return equal(left, right) && right.length > 0 ? { safe: true } : { safe: false, reason: "unsupported-expression" };
}

function validateTargets(assembly: AssembledResume, request: AssemblyRewriteRequest): Map<string, ResumeAssemblyAllowedTarget> {
  const ids = new Map<string, ResumeAssemblyAllowedTarget>(); const paths = new Set<string>();
  for (const target of request.input.allowedTargets) {
    if (!assembly.fieldMappings.some(mapping => equal(mapping, target.mapping))) fail("target", "Target mapping differs from captured selection");
    if (ids.has(target.targetId) || paths.has(target.mapping.targetFieldPath)) fail("target", "Duplicate or conflicting allowed target");
    if (pointer(assembly.sourceContentSnapshot, target.mapping.snapshotFieldPath) !== target.originalText) fail("target", "Target original text differs from request snapshot");
    ids.set(target.targetId, target); paths.add(target.mapping.targetFieldPath);
  }
  return ids;
}
export type AssemblyEvidenceTrace = Pick<ResumeAssemblyFieldMapping, "sourceFieldPath" | "snapshotFieldPath"> & Pick<ResumeAssemblyProposal, "proposalId">;

function evidenceTrace(ref: ResumeAssemblyEvidenceRef, target: ResumeAssemblyAllowedTarget, assembly: AssembledResume, request: AssemblyRewriteRequest, sourceContent: ResumeContent): Omit<AssemblyEvidenceTrace, "proposalId"> | null {
  if (ref.entityType !== "resume" || ref.entityId !== request.input.source.resumeId) return null;
  let sourceFieldPath: string;
  if (ref.fieldPath === "/basics/summary") {
    if (!assembly.selection.includeSummary || target.mapping.locator.kind !== "summary" || ref.itemId != null) return null;
    sourceFieldPath = ref.fieldPath;
  } else {
    const binding = assembly.selection.items.find(candidate => ref.fieldPath.startsWith(`${candidate.snapshotPath}/`));
    if (!binding || ref.itemId !== binding.locator.itemId) return null;
    if (target.mapping.locator.kind === "item" && !equal(binding.locator, target.mapping.locator)) return null;
    const suffix = ref.fieldPath.slice(binding.snapshotPath.length);
    // identity fields are not textual factual evidence; only real string leaves.
    if (!/^\/(?:title|subtitle|bullets\/(?:0|[1-9][0-9]*)|keywords\/(?:0|[1-9][0-9]*)|details\/[^/]+)$/u.test(suffix)) return null;
    sourceFieldPath = `${binding.sourcePath}${suffix}`;
  }
  const text = pointer(request.input.snapshot, ref.fieldPath);
  if (typeof text !== "string" || pointer(sourceContent, sourceFieldPath) !== text) return null;
  const quote = ref.quote; const range = ref.range;
  let ranged: string | undefined;
  if (range != null) {
    const points = [...text];
    if (range.unit !== "unicodeCodePoint" || !Number.isInteger(range.start) || !Number.isInteger(range.end) || range.start < 0 || range.end <= range.start || range.end > points.length) return null;
    ranged = points.slice(range.start, range.end).join("");
  }
  if (quote != null && (typeof quote !== "string" || !quote.length || !text.includes(quote) || ranged !== undefined && quote !== ranged)) return null;
  if (quote == null && ranged === undefined) return null;
  return { sourceFieldPath, snapshotFieldPath: ref.fieldPath };
}

export interface ApplyAssemblyRewriteInput {
  sourceContent: ResumeContent;
  sourcePresentation: ResumePresentation;
  source: ResumeAssemblySource;
  request: AssemblyRewriteRequest;
  result: AssemblyRewriteResult;
  validator: SchemaValidator;
}
export type AppliedAssemblyRewrite = AssembledResume & Pick<AssemblyRewriteResult, "missingQuestions" | "warnings"> & {
  appliedIds: ResumeAssemblyProposal["proposalId"][];
  retainedTargetIds: ResumeAssemblyAllowedTarget["targetId"][];
  evidenceTraces: AssemblyEvidenceTrace[];
};

/** All validation finishes before any writes, including writes to the local clone. */
export function applyAssemblyRewrite(input: ApplyAssemblyRewriteInput): AppliedAssemblyRewrite {
  const { request, result, validator } = input;
  schema(validator, "ResumeComposeRequest", request); schema(validator, "ResumeComposeResult", result); schema(validator, "ResumeAssemblySource", input.source);
  if (request.mode !== "rewrite" || result.mode !== "rewrite") fail("snapshot", "Expected a complete rewrite exchange");
  for (const key of ["assemblyTaskId", "resultId", "inputRevision", "snapshotId"] as const) if (request.input[key] !== result[key]) fail("snapshot", "Stale rewrite result identity");
  if (!equal(input.source, request.input.source)) fail("snapshot", "Request source differs from captured source identity");
  const assembly = assembleResume({ sourceContent: input.sourceContent, sourcePresentation: input.sourcePresentation, selectedItems: request.input.selection.items.map(binding => binding.locator), includeSummary: request.input.selection.includeSummary, validator });
  if (!equal(assembly.selection, request.input.selection) || !equal(assembly.sourceContentSnapshot, request.input.snapshot)) fail("snapshot", "Request snapshot or selection differs from captured original");
  const targets = validateTargets(assembly, request);
  const questionIds = new Set<string>();
  for (const question of result.missingQuestions) {
    if (questionIds.has(question.questionId)) fail("target", "Duplicate missing-question identity");
    if (question.locator && (question.locator.kind === "summary" ? !assembly.selection.includeSummary : !assembly.selection.items.some(binding => equal(binding.locator, question.locator)))) fail("selection", "Missing question refers to unselected content");
    questionIds.add(question.questionId);
  }
  const proposalIds = new Set<string>(); const targetIds = new Set<string>(); const evidenceTraces: AssemblyEvidenceTrace[] = [];
  for (const proposal of result.proposals) {
    const target = targets.get(proposal.targetId);
    if (!target || !equal(target.mapping, proposal.mapping) || target.originalText !== proposal.originalText) fail("target", "Proposal differs from allowed target or original text");
    if (proposalIds.has(proposal.proposalId) || targetIds.has(proposal.targetId)) fail("target", "Duplicate proposal identity or conflicting target");
    proposalIds.add(proposal.proposalId); targetIds.add(proposal.targetId);
    for (const ref of proposal.evidenceRefs) {
      const trace = evidenceTrace(ref, target, assembly, request, input.sourceContent);
      if (!trace) fail("evidence", "Evidence does not resolve in the scoped original request snapshot");
      evidenceTraces.push({ ...trace, proposalId: proposal.proposalId });
    }
    if (!assemblyExpressionSafety(proposal.originalText, proposal.suggestedText).safe) fail("fact-change", "Expression changes facts or exceeds the supported safe grammar");
  }
  const content = clone(assembly.content);
  for (const proposal of result.proposals) {
    const mapping = proposal.mapping;
    if (mapping.locator.kind === "summary") content.basics.summary = proposal.suggestedText;
    else {
      const prefix = mapping.targetFieldPath.slice(0, mapping.targetFieldPath.lastIndexOf("/bullets/"));
      const entry = pointer(content, prefix) as Entry;
      const index = Number(mapping.targetFieldPath.slice(mapping.targetFieldPath.lastIndexOf("/") + 1));
      entry.bullets[index] = proposal.suggestedText;
    }
  }
  schema(validator, "ResumeContent", content);
  const retainedTargetIds = [...targets.keys()].filter(id => !targetIds.has(id));
  const warnings = clone(result.warnings);
  if (retainedTargetIds.length) warnings.push({ code: "PARTIAL_RESULT", message: "部分可选表达未改写，保留创建时原文。", severity: "warning" });
  return { ...assembly, content, appliedIds: [...proposalIds], retainedTargetIds, evidenceTraces, missingQuestions: clone(result.missingQuestions), warnings };
}

type CreationInput = Omit<Extract<ResumeAssemblyCreationMeta, { method: "facts" }>, "snapshotHash"> | Omit<Extract<ResumeAssemblyCreationMeta, { method: "direction-ai" }>, "snapshotHash">;
export type BuildCustomResumeInput = AssembleResumeInput & Pick<CustomResume, "name" | "language" | "assemblyTaskId" | "resultId" | "direction"> & {
  source: ResumeAssemblySource;
  now: CustomResume["meta"]["createdAt"];
  creationMeta: CreationInput;
  /** SHA256 of the supplied canonical UTF-8 string. No IO belongs in this module. */
  hashSnapshot: (canonical: string) => ResumeAssemblyCreationMeta["snapshotHash"];
  rewrite?: Pick<ApplyAssemblyRewriteInput, "request" | "result">;
};
export type BuiltCustomResume = Pick<AppliedAssemblyRewrite, "warnings" | "missingQuestions"> & { customResume: CustomResume };

/** Constructs a complete independent asset, still awaiting the gateway transaction. */
export function buildCustomResume(input: BuildCustomResumeInput): BuiltCustomResume {
  schema(input.validator, "ResumeAssemblySource", input.source);
  const assembly = assembleResume(input);
  let content = assembly.content; let warnings: AppliedAssemblyRewrite["warnings"] = []; let missingQuestions: AppliedAssemblyRewrite["missingQuestions"] = [];
  if (input.creationMeta.method === "facts") {
    if (input.rewrite) fail("snapshot", "Facts metadata cannot represent AI expression");
  } else {
    const rewrite = input.rewrite;
    if (!rewrite || !input.direction || !equal(input.direction, rewrite.request.input.direction) || input.assemblyTaskId !== rewrite.request.input.assemblyTaskId || input.resultId !== rewrite.request.input.resultId || !equal(assembly.selection, rewrite.request.input.selection)) fail("snapshot", "AI creation differs from the authorized selection or direction");
    if (input.creationMeta.providerId !== rewrite.request.provider.providerId || input.creationMeta.model !== rewrite.request.provider.model || rewrite.request.promptVersion !== undefined && input.creationMeta.promptVersion !== rewrite.request.promptVersion) fail("snapshot", "AI creation metadata differs from the request");
    const applied = applyAssemblyRewrite({ sourceContent: input.sourceContent, sourcePresentation: input.sourcePresentation, source: input.source, ...rewrite, validator: input.validator });
    content = applied.content; warnings = applied.warnings; missingQuestions = applied.missingQuestions;
  }
  const customResume: CustomResume = {
    meta: { id: input.resultId, schemaVersion: "2.1.0", revision: 0, createdAt: input.now, updatedAt: input.now, archivedAt: null },
    name: input.name.trim(), language: input.language, parentResumeId: input.source.resumeId, sourceResumeVersion: input.source.sourceResumeVersion,
    selection: clone(assembly.selection), sourceContentSnapshot: clone(assembly.sourceContentSnapshot), content: clone(content), presentation: clone(assembly.presentation),
    ...(input.direction === undefined ? {} : { direction: clone(input.direction) }), creationMeta: { ...clone(input.creationMeta), snapshotHash: input.hashSnapshot(canonicalStringify(assembly.sourceContentSnapshot)) },
    assemblyTaskId: input.assemblyTaskId, resultId: input.resultId, exportHistory: [],
  };
  schema(input.validator, "CustomResume", customResume);
  return { customResume, warnings: clone(warnings), missingQuestions: clone(missingQuestions) };
}
