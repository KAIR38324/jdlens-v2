/**
 * F09 匹配工作区领域规则（TRD §6.9，PRD §8 F09）。
 *
 * - MatchTask 持久化状态机：report -> rewrite -> review -> completed，
 *   旁路 failed | cancelled；`unknown` 严格拒绝任何转移（M0 冻结报告 §5：
 *   未知状态显式失败，绝不静默兼容）。
 * - 审核决定：采纳 / 编辑后采纳 / 拒绝 / 恢复原文；E3 只能转待补充问题，
 *   永远不可落入事实实体（PRD §12.2 与 F09 改写规则）。
 * - 事实防线：公司/职位/学校/日期/数字/专名默认不可被 AI 改写。带事实类
 *   riskFlag 的提案只有 normalizedOnly 且数字真实保持时才可采纳；
 *   伪标 normalizedOnly 的数字变化一律拦截（契约阴性对照语义）。
 * - 采纳事务是纯计算：buildVariantContent/buildResumeVariant 不触碰来源
 *   简历，原子落库由 local-data 的 createEntityAndCommitTask 完成。
 */

import type {
  ChangeProposal,
  EvidenceRef,
  MatchTask,
  ProviderInvocation,
  Resume,
  ResumeContent,
  ResumeVariant,
} from "@jdlens/contract-client/generated";

export type MatchTaskStage = MatchTask["stage"];
export type MatchDecisionValue = MatchTask["decisions"][number]["decision"];

// ---------------------------------------------------------------------------
// 状态机
// ---------------------------------------------------------------------------

const MATCH_TRANSITIONS: Readonly<Record<MatchTaskStage, readonly MatchTaskStage[]>> = {
  report: ["rewrite", "failed", "cancelled"],
  rewrite: ["review", "failed", "cancelled"],
  review: ["completed", "failed", "cancelled"],
  completed: [],
  // failed/cancelled 终止本次运行，但允许用户显式重试（回到 report/rewrite）
  // 或把已保留的草稿建议显式转入审核（review）——均为用户动作，绝不自动发生。
  failed: ["report", "rewrite", "review"],
  cancelled: ["report", "rewrite", "review"],
  unknown: [],
};

export class IllegalMatchTaskTransitionError extends Error {
  constructor(
    readonly from: MatchTaskStage,
    readonly to: MatchTaskStage,
  ) {
    super(`Illegal MatchTask stage transition: ${from} -> ${to}`);
    this.name = "IllegalMatchTaskTransitionError";
  }
}

export function canTransitionMatchTask(from: MatchTaskStage, to: MatchTaskStage): boolean {
  return MATCH_TRANSITIONS[from].includes(to);
}

/** 任务默认 7 天过期（与 M1/M2 任务行一致的生命周期语义）。 */
const TASK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface CreateMatchTaskInput {
  taskId?: string;
  resumeId: string;
  jdId: string;
  inputRevisions: { resumeRevision: number; jdRevision: number };
  expiresAt?: string;
}

export function createMatchTask(now: string, input: CreateMatchTaskInput): MatchTask {
  return {
    taskId: input.taskId ?? crypto.randomUUID(),
    resumeId: input.resumeId,
    jdId: input.jdId,
    inputRevisions: { ...input.inputRevisions },
    stage: "report",
    report: null,
    reportPartial: null,
    proposals: [],
    rewritePartial: null,
    decisions: [],
    reviewedChangeIds: [],
    expiresAt:
      input.expiresAt ?? new Date(Date.parse(now) + TASK_TTL_MS).toISOString(),
    updatedAt: now,
  };
}

/** 纯转移；非法移动抛 IllegalMatchTaskTransitionError。 */
export function transitionMatchTask(
  task: MatchTask,
  to: MatchTaskStage,
  now: string,
  patch: Partial<Pick<MatchTask, "report" | "reportPartial" | "proposals" | "rewritePartial">> = {},
): MatchTask {
  if (!canTransitionMatchTask(task.stage, to)) {
    throw new IllegalMatchTaskTransitionError(task.stage, to);
  }
  return { ...task, ...patch, stage: to, updatedAt: now };
}

/**
 * 计算声明给 provider 的默认不可变字段路径（API-08 strategy.immutableFieldPaths，
 * 契约必填）：公司/职位/学校/日期与姓名一律默认受保护。与前端事实防线
 * （proposalAdoptability）同构——provider 被告知不要改，前端仍独立校验，
 * 绝不信任模型自律。
 */
export function immutableFieldPathsForContent(content: ResumeContent): string[] {
  const paths = new Set<string>(["/basics/fullName"]);
  const sections: readonly (readonly [string, readonly Entry[]])[] = [
    ["work", content.work ?? []],
    ["projects", content.projects ?? []],
    ["education", content.education ?? []],
    ["skills", content.skills ?? []],
    ["certifications", content.certifications ?? []],
    ["awards", content.awards ?? []],
    ["languages", content.languages ?? []],
  ];
  for (const [key, entries] of sections) {
    entries.forEach((entry, index) => {
      const base = `/${key}/${index}`;
      // title/subtitle 承载公司、职位、学校、证书名等事实专名。
      paths.add(`${base}/title`);
      if (entry.subtitle) paths.add(`${base}/subtitle`);
      if (entry.startDate !== undefined) paths.add(`${base}/startDate`);
      if (entry.endDate !== undefined) paths.add(`${base}/endDate`);
    });
  }
  (content.customSections ?? []).forEach((section) => {
    section.items.forEach((entry, index) => {
      const base = `/customSections/${section.sectionId}/${index}`;
      paths.add(`${base}/title`);
      if (entry.startDate !== undefined) paths.add(`${base}/startDate`);
      if (entry.endDate !== undefined) paths.add(`${base}/endDate`);
    });
  });
  return [...paths].sort();
}

// ---------------------------------------------------------------------------
// 证据解析（quote 逐字命中 / unicode code point 半开区间）
// ---------------------------------------------------------------------------

interface AddressableText {
  fieldPath: string;
  itemId: string | null;
  text: string;
}

type Entry = ResumeContent["work"][number];

function entryNodes(sectionKey: string, entries: readonly Entry[]): AddressableText[] {
  const nodes: AddressableText[] = [];
  entries.forEach((entry, index) => {
    const base = `/${sectionKey}/${index}`;
    nodes.push({ fieldPath: `${base}/title`, itemId: entry.itemId, text: entry.title });
    if (entry.subtitle) {
      nodes.push({ fieldPath: `${base}/subtitle`, itemId: entry.itemId, text: entry.subtitle });
    }
    entry.bullets.forEach((bullet, bulletIndex) => {
      nodes.push({
        fieldPath: `${base}/bullets/${bulletIndex}`,
        itemId: entry.itemId,
        text: bullet,
      });
    });
  });
  return nodes;
}

/** 展开简历内容为可寻址文本节点（证据定位与提案应用的共用底图）。 */
export function listAddressableTexts(content: ResumeContent): AddressableText[] {
  const nodes: AddressableText[] = [
    { fieldPath: "/basics/fullName", itemId: null, text: content.basics.fullName },
    { fieldPath: "/basics/summary", itemId: null, text: content.basics.summary },
  ];
  if (content.basics.headline) {
    nodes.push({ fieldPath: "/basics/headline", itemId: null, text: content.basics.headline });
  }
  for (const key of [
    "work",
    "projects",
    "education",
    "skills",
    "certifications",
    "awards",
    "languages",
  ] as const) {
    nodes.push(...entryNodes(key, content[key] ?? []));
  }
  (content.customSections ?? []).forEach((section) => {
    nodes.push(...entryNodes(`customSections/${section.sectionId}`, section.items));
  });
  return nodes;
}

/**
 * 可验证证据语义（F-R2-B02/F-R3-B04 的 F09 消费侧）：
 * entityType/entityId/fieldPath 全部匹配，且 quote 逐字命中或 range 切片
 * 非空且在界内；任一不满足即视为无证据。
 */
export function evidenceRefResolvesInResume(
  ref: EvidenceRef,
  content: ResumeContent,
  resumeId: string,
): boolean {
  if (ref.entityType !== "resume" || ref.entityId !== resumeId) return false;
  const node = listAddressableTexts(content).find(
    (candidate) =>
      candidate.fieldPath === ref.fieldPath &&
      (candidate.itemId ?? null) === (ref.itemId ?? null),
  );
  if (!node) return false;

  const quote = typeof ref.quote === "string" ? ref.quote : null;
  if (quote !== null && quote.length > 0) return node.text.includes(quote);

  const range = ref.range;
  if (
    range &&
    range.unit === "unicodeCodePoint" &&
    Number.isInteger(range.start) &&
    Number.isInteger(range.end) &&
    range.end > range.start
  ) {
    const points = [...node.text];
    if (range.end > points.length) return false;
    return points.slice(range.start, range.end).length > 0;
  }
  return false;
}

// ---------------------------------------------------------------------------
// 事实防线
// ---------------------------------------------------------------------------

const FACT_RISK_FLAGS = new Set([
  "number-change",
  "date-change",
  "company-change",
  "school-change",
  "title-change",
  "proper-noun-change",
]);

/** 提取数字记号（含千分位/小数/百分号），用于数字保持校验。 */
export function extractNumberTokens(text: string): string[] {
  return text.match(/[0-9]+(?:[.,][0-9]+)*%?/g) ?? [];
}

function sortedTokens(text: string): string[] {
  return extractNumberTokens(text).sort();
}

/** 原文与目标文本的数字多重集合一致（日期由数字承载，一并覆盖）。 */
export function numbersPreserved(original: string, next: string): boolean {
  const a = sortedTokens(original);
  const b = sortedTokens(next);
  return a.length === b.length && a.every((token, i) => token === b[i]);
}

export type ProposalAdoptability =
  | { kind: "adoptable" }
  | { kind: "question" }
  | { kind: "blocked"; reason: "no-evidence" | "fact-change" | "no-suggestion" };

/**
 * 提案可采纳性（前端事实防线，与后端一致且互不替代）：
 * - E3 → question（只能转待补充问题）；
 * - E1/E2 缺建议文本 → blocked；
 * - E1/E2 无可解析证据 → blocked(fail-safe)；
 * - 带事实类 riskFlag：仅 normalizedOnly 且数字保持时可采纳，其余 blocked；
 * - 数字被改写（无论是否伪标 normalizedOnly）→ blocked。
 */
export function proposalAdoptability(
  proposal: ChangeProposal,
  content: ResumeContent,
  resumeId: string,
): ProposalAdoptability {
  if (proposal.evidenceLevel === "E3") return { kind: "question" };
  if (typeof proposal.suggestedText !== "string") {
    return { kind: "blocked", reason: "no-suggestion" };
  }
  if (!proposal.evidenceRefs.some((ref) => evidenceRefResolvesInResume(ref, content, resumeId))) {
    return { kind: "blocked", reason: "no-evidence" };
  }
  const factFlagged = proposal.riskFlags.some((flag) => FACT_RISK_FLAGS.has(flag));
  const numbersChanged = !numbersPreserved(proposal.originalText, proposal.suggestedText);
  if (numbersChanged) return { kind: "blocked", reason: "fact-change" };
  if (factFlagged && !proposal.normalizedOnly) {
    return { kind: "blocked", reason: "fact-change" };
  }
  return { kind: "adoptable" };
}

/**
 * 取消/部分失败后，把保留的草稿建议显式转入审核队列（PRD「已返回建议可
 * 继续审核」）。仅允许从 failed/cancelled 进入；drafts 必须已通过客户端的
 * API08PartialData Schema 校验。partial 绝不自动成为 proposals——只有用户
 * 显式动作才调用本函数，且每条提案仍需逐一审核后才可能落事实。
 */
export function promotePartialProposals(task: MatchTask, now: string): MatchTask {
  if (task.stage !== "failed" && task.stage !== "cancelled") {
    throw new IllegalMatchTaskTransitionError(task.stage, "review");
  }
  const drafts = task.rewritePartial?.proposals ?? [];
  if (drafts.length === 0) {
    throw new Error(`match task ${task.taskId} has no retained draft proposals to review`);
  }
  // 与既有队列按 proposalId 去重（重试成功后 completed 已是权威）。
  const known = new Set(task.proposals.map((p) => p.proposalId));
  const promoted = drafts.filter((p) => !known.has(p.proposalId));
  return transitionMatchTask(task, "review", now, {
    proposals: [...task.proposals, ...promoted],
  });
}

// ---------------------------------------------------------------------------
// RFC 6901 路径应用
// ---------------------------------------------------------------------------

function parsePointer(path: string): string[] | null {
  if (!path.startsWith("/")) return null;
  return path
    .slice(1)
    .split("/")
    .map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
}

/**
 * 校验并把文本写入 RFC6901 路径指向的字符串叶子。成功返回 { ok: true,
 * content: 新内容 }（结构化克隆，原对象零写入）；目标缺失/非字符串返回
 * { ok: false }。
 */
export function canApplyProposal(
  content: ResumeContent,
  proposal: Pick<ChangeProposal, "targetField">,
  finalText: string,
): { ok: true; content: ResumeContent } | { ok: false } {
  const segments = parsePointer(proposal.targetField);
  if (!segments || segments.length === 0) return { ok: false };

  const clone = JSON.parse(JSON.stringify(content)) as Record<string, unknown>;
  let node: unknown = clone;
  for (const segment of segments.slice(0, -1)) {
    if (Array.isArray(node)) {
      const index = Number(segment);
      if (!Number.isInteger(index) || index < 0 || index >= node.length) return { ok: false };
      node = node[index];
    } else if (typeof node === "object" && node !== null) {
      if (!(segment in node)) return { ok: false };
      node = (node as Record<string, unknown>)[segment];
    } else {
      return { ok: false };
    }
  }
  const leaf = segments[segments.length - 1]!;
  if (Array.isArray(node)) {
    const index = Number(leaf);
    if (!Number.isInteger(index) || index < 0 || index >= node.length) return { ok: false };
    if (typeof node[index] !== "string") return { ok: false };
    node[index] = finalText;
    return { ok: true, content: clone as unknown as ResumeContent };
  }
  if (typeof node === "object" && node !== null && leaf in node) {
    if (typeof (node as Record<string, unknown>)[leaf] !== "string") return { ok: false };
    (node as Record<string, unknown>)[leaf] = finalText;
    return { ok: true, content: clone as unknown as ResumeContent };
  }
  return { ok: false };
}

// ---------------------------------------------------------------------------
// 审核决定
// ---------------------------------------------------------------------------

export function decisionFor(
  task: MatchTask,
  proposalId: string,
): MatchTask["decisions"][number] | undefined {
  return task.decisions.find((entry) => entry.proposalId === proposalId);
}

/**
 * 记录一条审核决定（纯函数，调用方负责 CAS 持久化）。
 * - proposalId 必须属于本任务；未知 id 抛错，绝不静默新增；
 * - E3 只能 pending（默认，转待补充问题）或 rejected；
 * - accepted-edited 必须携带 editedText；
 * - 同一提案再次决定时更新原位条目，reviewedChangeIds 去重追加。
 */
export function recordMatchDecision(
  task: MatchTask,
  proposalId: string,
  input: { decision: MatchDecisionValue; editedText?: string | null; now: string },
): MatchTask {
  const proposal = task.proposals.find((entry) => entry.proposalId === proposalId);
  if (!proposal) {
    throw new Error(`proposal ${proposalId} does not belong to match task ${task.taskId}`);
  }
  if (
    proposal.evidenceLevel === "E3" &&
    (input.decision === "accepted" || input.decision === "accepted-edited")
  ) {
    throw new Error(`E3 proposal ${proposalId} can only become a follow-up question, never a fact`);
  }
  if (input.decision === "accepted-edited" && typeof input.editedText !== "string") {
    throw new Error("accepted-edited requires editedText");
  }

  const entry: MatchTask["decisions"][number] = {
    proposalId,
    decision: input.decision,
    editedText: input.decision === "accepted-edited" ? (input.editedText ?? null) : null,
    decidedAt: input.decision === "pending" ? null : input.now,
  };
  const rest = task.decisions.filter((existing) => existing.proposalId !== proposalId);
  const reviewed = task.reviewedChangeIds.includes(proposalId)
    ? task.reviewedChangeIds
    : [...task.reviewedChangeIds, proposalId];
  return {
    ...task,
    decisions: [...rest, entry],
    reviewedChangeIds: reviewed,
    updatedAt: input.now,
  };
}

// ---------------------------------------------------------------------------
// 采纳事务的纯计算部分
// ---------------------------------------------------------------------------

/**
 * 已采纳提案被拦截的原因（buildVariantContent 的丢弃点语义）：
 * - no-suggestion：采纳决定缺少可用文本；
 * - no-evidence：无可解析证据（事实防线 fail-safe）；
 * - fact-change：数字/专名被改写，或事实类 riskFlag 未声明 normalizedOnly；
 * - path-unresolvable：targetField 在内容中无法定位为字符串叶子。
 */
export type ProposalSkipReason =
  | "no-suggestion"
  | "no-evidence"
  | "fact-change"
  | "path-unresolvable";

/** 一条被跳过的已采纳提案及其原因（必须如实透传到 UI）。 */
export interface SkippedProposalEntry {
  proposalId: string;
  reason: ProposalSkipReason;
}

export interface VariantContentResult {
  content: ResumeContent;
  /** 实际落入变体的提案 id（accepted / accepted-edited 且通过防线）。 */
  appliedIds: string[];
  /** 决定采纳但被事实防线或路径校验拦截的提案 id（必须如实展示）。 */
  skippedIds: string[];
  /** 与 skippedIds 同序的逐条跳过原因。 */
  skipped: SkippedProposalEntry[];
}

/**
 * 按审核决定计算变体内容。accepted 用 suggestedText，accepted-edited 用
 * editedText；rejected/pending/restored 保持原文。应用前再次过事实防线
 * （防线双保险：UI 拦截 + 此处拦截），被拦者进 skipped（含原因）而不是
 * 静默写入。
 */
export function buildVariantContent(content: ResumeContent, task: MatchTask): VariantContentResult {
  let current: ResumeContent = JSON.parse(JSON.stringify(content)) as ResumeContent;
  const appliedIds: string[] = [];
  const skipped: SkippedProposalEntry[] = [];

  for (const decision of task.decisions) {
    if (decision.decision !== "accepted" && decision.decision !== "accepted-edited") continue;
    const proposal = task.proposals.find((entry) => entry.proposalId === decision.proposalId);
    if (!proposal) continue;
    const finalText =
      decision.decision === "accepted-edited" ? (decision.editedText ?? "") : proposal.suggestedText;
    if (typeof finalText !== "string") {
      skipped.push({ proposalId: proposal.proposalId, reason: "no-suggestion" });
      continue;
    }
    if (decision.decision === "accepted") {
      // 编辑后采纳是用户亲笔文本；采纳原文建议必须过事实防线。
      const adoptable = proposalAdoptability(proposal, content, task.resumeId);
      if (adoptable.kind !== "adoptable") {
        skipped.push({
          proposalId: proposal.proposalId,
          reason: adoptable.kind === "blocked" ? adoptable.reason : "no-suggestion",
        });
        continue;
      }
    }
    if (!numbersPreserved(proposal.originalText, finalText)) {
      skipped.push({ proposalId: proposal.proposalId, reason: "fact-change" });
      continue;
    }
    const applied = canApplyProposal(current, proposal, finalText);
    if (!applied.ok) {
      skipped.push({ proposalId: proposal.proposalId, reason: "path-unresolvable" });
      continue;
    }
    current = applied.content;
    appliedIds.push(proposal.proposalId);
  }
  return { content: current, appliedIds, skipped, skippedIds: skipped.map((entry) => entry.proposalId) };
}

// ---------------------------------------------------------------------------
// 变体构建与比较
// ---------------------------------------------------------------------------

export interface BuildResumeVariantInput {
  now: string;
  variantId?: string;
  resume: Resume;
  jd: { meta: { id: string }; title: string; company: string };
  task: MatchTask;
  provider: ProviderInvocation;
  promptVersion: string;
  strategySummary: string;
  name?: string;
  versionLabel?: string;
}

/** buildResumeVariant 的返回结构：变体本体 + 采纳/跳过明细（含跳过原因）。 */
export interface BuildResumeVariantResult {
  variant: ResumeVariant;
  appliedIds: string[];
  skippedIds: string[];
  skipped: SkippedProposalEntry[];
}

/**
 * 生成完整 ResumeVariant（meta.revision=0，由网关落库时 stamp 为 1）。
 * 内容来自 buildVariantContent；来源简历零写入（纯函数 + 调用方单事务）。
 * 被防线拦截的已采纳提案随 skipped/skippedIds 如实透出，绝不静默丢弃。
 */
export function buildResumeVariant(input: BuildResumeVariantInput): BuildResumeVariantResult {
  const { content, appliedIds, skipped, skippedIds } = buildVariantContent(
    input.resume.content,
    input.task,
  );
  const rejectedIds = input.task.decisions
    .filter((entry) => entry.decision === "rejected")
    .map((entry) => entry.proposalId);
  const variant: ResumeVariant = {
    meta: {
      id: input.variantId ?? crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 0,
      createdAt: input.now,
      updatedAt: input.now,
      archivedAt: null,
    },
    parentResumeId: input.resume.meta.id,
    targetJdId: input.jd.meta.id,
    name:
      input.name ??
      `${input.resume.name} · 定向 ${input.jd.title}@${input.jd.company}`.slice(0, 120),
    content,
    presentation: JSON.parse(JSON.stringify(input.resume.presentation)) as Resume["presentation"],
    generationMeta: {
      generatedAt: input.now,
      providerId: input.provider.providerId,
      model: input.provider.model,
      promptVersion: input.promptVersion,
      strategySummary: input.strategySummary.slice(0, 2000),
      sourceResumeVersion: String(input.resume.meta.revision),
    },
    acceptedChangeIds: appliedIds,
    rejectedChangeIds: rejectedIds,
    versionLabel: input.versionLabel ?? `v-${input.now.slice(0, 10)}`,
    exportHistory: [],
  };
  return { variant, appliedIds, skipped, skippedIds };
}

export interface ContentDiff {
  fieldPath: string;
  before: string;
  after: string;
}

/** 母版与变体的字段级文本差异（创建时快照=变体内容本身）。 */
export function diffResumeContents(before: ResumeContent, after: ResumeContent): ContentDiff[] {
  const flatten = (content: ResumeContent): Map<string, string> => {
    const map = new Map<string, string>();
    const walk = (value: unknown, path: string) => {
      if (typeof value === "string") {
        map.set(path, value);
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => walk(item, `${path}/${index}`));
      } else if (typeof value === "object" && value !== null) {
        for (const [key, child] of Object.entries(value)) walk(child, `${path}/${key}`);
      }
    };
    walk(content, "");
    return map;
  };
  const a = flatten(before);
  const b = flatten(after);
  const diffs: ContentDiff[] = [];
  const keys = new Set([...a.keys(), ...b.keys()]);
  for (const key of [...keys].sort()) {
    const beforeText = a.get(key) ?? "";
    const afterText = b.get(key) ?? "";
    if (beforeText !== afterText) diffs.push({ fieldPath: key, before: beforeText, after: afterText });
  }
  return diffs;
}
