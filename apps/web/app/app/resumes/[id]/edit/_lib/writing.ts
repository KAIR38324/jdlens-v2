import type { JD, ResumeContent } from "@jdlens/contract-client/generated";
import type { ResumeAsset, ResumeAssetData } from "../../../_lib/resume-asset";
import { candidateAdoptability, evidenceRefResolves, type AssistCandidate, type FactualContextEntry } from "../../../new/_lib/assist";
import { createSetValueCommand } from "./paths";

export type WritingTarget = { sectionId: "work" | "projects"; itemId: string };
export type WritingJob = Pick<JD, "meta" | "title" | "company"> & Partial<Pick<JD, "rawText" | "hardSkills" | "keywords" | "softSkills">>;
type Entry = ResumeContent["work"][number];

export interface WritingSnapshot {
  target: WritingTarget;
  bulletIndex: number;
  bullets: readonly string[];
  fact: FactualContextEntry;
}

export function getWritingEntry(draft: ResumeAssetData, target: WritingTarget) {
  const entries = draft.content[target.sectionId];
  const index = entries.findIndex(item => item.itemId === target.itemId);
  const entry = entries[index];
  return entry ? { entry, index } : null;
}

export function snapshotWritingBullet(draft: ResumeAssetData, kind: ResumeAsset["kind"], target: WritingTarget, bulletIndex: number): WritingSnapshot | null {
  const found = getWritingEntry(draft, target);
  const text = found?.entry.bullets[bulletIndex];
  if (!found || !text?.trim()) return null;
  return {
    target,
    bulletIndex,
    bullets: [...found.entry.bullets],
    fact: {
      // API-02 uses "resume" for standalone resume text and "resumeVariant" for a variant.
      entityType: kind === "variant" ? "resumeVariant" : "resume",
      entityId: draft.meta.id,
      itemId: target.itemId,
      fieldPath: `/${target.sectionId}/${found.index}/bullets/${bulletIndex}`,
      text,
    },
  };
}

function singleBullet(value: string): string | null {
  const text = value.trim();
  return text && !/[\r\n\u2028\u2029]/u.test(text) && [...text].length <= 4000 ? text : null;
}

export function adoptableWritingText(candidate: AssistCandidate, snapshot: WritingSnapshot): string | null {
  const evidence = [snapshot.fact];
  if (candidateAdoptability(candidate, evidence) !== "adoptable" ||
      !candidate.evidenceRefs.every(ref => evidenceRefResolves(ref, evidence))) return null;
  const text = singleBullet(candidate.text);
  return text === snapshot.fact.text.trim() ? null : text;
}

export function createWritingCommand<T extends ResumeAssetData>(draft: T, snapshot: WritingSnapshot, proposed: string) {
  const text = singleBullet(proposed);
  if (!text || text === snapshot.fact.text.trim() || draft.meta.id !== snapshot.fact.entityId) return null;
  const found = getWritingEntry(draft, snapshot.target);
  // Bullets have no IDs. An entry may move, but a changed bullet list invalidates the selected index.
  if (!found || found.entry.bullets.length !== snapshot.bullets.length ||
      found.entry.bullets.some((value, index) => value !== snapshot.bullets[index]) ||
      found.entry.bullets[snapshot.bulletIndex] !== snapshot.fact.text) return null;
  return createSetValueCommand<T>(
    `/content/${snapshot.target.sectionId}/${found.index}/bullets/${snapshot.bulletIndex}`,
    snapshot.fact.text, text, "采用写作建议",
  );
}

function phrasePattern(term: string): RegExp {
  const literal = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const prefix = /^[\p{Script=Latin}\p{N}]/u.test(term) ? "(?<![\\p{Script=Latin}\\p{N}_#+])" : "";
  const suffix = /[\p{Script=Latin}\p{N}_#+]$/u.test(term) ? "(?![\\p{Script=Latin}\\p{N}_#+]|\\.[\\p{Script=Latin}\\p{N}_])" : "";
  return new RegExp(`${prefix}${literal}${suffix}`, "iu");
}

export function compareWritingKeywords(job: WritingJob, entry: Entry, bulletIndex: number) {
  const structured = [...(job.hardSkills ?? []), ...(job.keywords ?? []), ...(job.softSkills ?? [])];
  const raw = structured.length === 0;
  const source = raw ? (entry.keywords ?? []).filter(term => term.trim() && phrasePattern(term.trim()).test(job.rawText ?? "")) : structured;
  const unique = new Map<string, string>();
  for (const value of source) {
    const term = value.trim();
    const normalized = term.normalize("NFKC").toLocaleLowerCase();
    if (term && !unique.has(normalized)) unique.set(normalized, term);
  }
  const terms = [...unique.values()].map(term => {
    const pattern = phrasePattern(term);
    const current = pattern.exec(entry.bullets[bulletIndex] ?? "")?.[0] ?? null;
    return {
      term,
      current,
      otherBullet: current ? -1 : entry.bullets.findIndex((bullet, index) => index !== bulletIndex && pattern.test(bullet)),
      alreadyTagged: !current && (entry.keywords ?? []).some(keyword => pattern.test(keyword)),
    };
  });
  return { terms, raw };
}

export function writingInstruction(snapshot: WritingSnapshot, matchedTerms: readonly string[]): string {
  const priority = matchedTerms.filter(term => snapshot.fact.text.includes(term) && JSON.stringify(term).length <= 200).slice(0, 6);
  const useTerms = priority.length ? `保留原要点中与岗位相关的现有用语 ${JSON.stringify(priority)}。` : "";
  return `只改写当前的一条简历要点。用清晰的动词描述已完成的工作与已知结果，保留原文事实和数值。${useTerms}只有原文支持的内容可成为候选，缺失信息请提出问题。证据引用的 entityType 使用 ${snapshot.fact.entityType}，使用给定的原文位置。`;
}
