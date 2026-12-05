import type { LayoutIssue, ResumePresentation } from "@jdlens/contract-client/generated";
import { analyzeLayout } from "@jdlens/domain";
import type { DensityMode, PaperLayoutInfo } from "../../_components/PaginatedPaper";
import { paperTargets, type ResumeLocation } from "../../_lib/render/paper-location";
import { isOfficialTemplateId } from "../../_lib/templates";
import type { ResumeAssetData, ResumeEditableContent } from "./resume-asset";

export interface ProofIssue extends LayoutIssue {
  page?: number;
  location?: ResumeLocation;
}

const CONTENT_ISSUE_TYPES = new Set(["missing-contact", "long-link", "low-contrast"]);

export function contentProofIssues(content: ResumeEditableContent["content"], presentation: ResumePresentation): ProofIssue[] {
  return analyzeLayout(content, presentation).filter(issue => CONTENT_ISSUE_TYPES.has(issue.type)).map(issue => ({
    ...issue,
    issueId: "content-" + issue.type + "-" + issue.fieldPath,
    ...(issue.type === "missing-contact" || issue.type === "long-link" ? { page: 1, location: { sectionId: "basics" } } : {}),
  }));
}

export function paginatedProofIssues(layout: PaperLayoutInfo | null): ProofIssue[] {
  return (layout?.issues ?? []).map((issue, index) => ({
    ...issue,
    issueId: "page-" + issue.page + "-" + issue.fieldPath + "-" + index,
  }));
}

export function proofPaperTarget(pane: HTMLElement, issue: ProofIssue): HTMLElement | null {
  const sheet = issue.page ? pane.querySelector<HTMLElement>('.pp-sheets [data-page="' + issue.page + '"]') : null;
  const targets = issue.location ? paperTargets(pane, issue.location) : [];
  return targets.find(node => !sheet || sheet.contains(node)) ?? sheet ?? pane.querySelector<HTMLElement>(".pp-sheets .resume-page");
}

export type ProofRepair =
  | { kind: "style" }
  | { kind: "email" }
  | { kind: "link"; index: number }
  | { kind: "section"; location: ResumeLocation; focusText: boolean };

export interface ProofPreviewOverrides {
  templateId?: string;
  paper?: "A4" | "Letter";
  density?: DensityMode;
}

function appendPreviewOverrides(params: URLSearchParams, { templateId, paper, density }: ProofPreviewOverrides) {
  if (templateId) params.set("template", templateId);
  if (paper) params.set("paper", paper);
  if (density) params.set("density", density);
}

function readPreviewOverrides(params: URLSearchParams): ProofPreviewOverrides {
  const templateId = params.get("template");
  const paper = params.get("paper");
  const density = params.get("density");
  return {
    ...(templateId && isOfficialTemplateId(templateId) ? { templateId } : {}),
    ...(paper === "A4" || paper === "Letter" ? { paper } : {}),
    ...(density === "auto" || density === "relaxed" || density === "standard" || density === "compact" ? { density } : {}),
  };
}

export function repairForIssue(issue: ProofIssue): ProofRepair | null {
  if (issue.type === "low-contrast") return { kind: "style" };
  if (issue.type === "missing-contact") return { kind: "email" };
  if (issue.type === "long-link") {
    const index = issue.fieldPath?.match(/^\/basics\/links\/(\d+)\/url$/)?.[1];
    if (index !== undefined) return { kind: "link", index: Number(index) };
  }
  return issue.location ? { kind: "section", location: issue.location, focusText: issue.type === "overflow" } : null;
}

export function proofEditorHref(meta: ResumeAssetData["meta"], repair: ProofRepair | null, overrides: ProofPreviewOverrides): string {
  const editor = "/app/resumes/" + meta.id + "/edit";
  if (!repair) return editor;
  // The fragment is local to the browser and carries no resume text or URL.
  const params = new URLSearchParams({ proof: repair.kind });
  if (repair.kind === "section") {
    params.set("section", repair.location.sectionId);
    if (repair.location.itemId) params.set("item", repair.location.itemId);
    if (repair.focusText) params.set("focus", "text");
  }
  if (repair.kind === "link") {
    params.set("index", String(repair.index));
    params.set("revision", String(meta.revision));
    params.set("updatedAt", meta.updatedAt);
  }
  appendPreviewOverrides(params, overrides);
  return editor + "#" + params;
}

/** Translate an editor repair into a paper location to look up after repagination. */
export function proofRecheckFragment(repair: ProofRepair, origin: string): string {
  const params = new URLSearchParams({ recheck: "1" });
  appendPreviewOverrides(params, readPreviewOverrides(new URLSearchParams(origin.slice(1))));
  if (repair.kind === "section") {
    params.set("section", repair.location.sectionId);
    if (repair.location.itemId) params.set("item", repair.location.itemId);
  } else if (repair.kind === "email" || repair.kind === "link") {
    params.set("section", "basics");
  }
  return "#" + params;
}

export function readProofRecheck(fragment: string): (ProofPreviewOverrides & { location: ResumeLocation | null }) | null {
  if (!fragment.startsWith("#recheck=")) return null;
  const params = new URLSearchParams(fragment.slice(1));
  if (params.get("recheck") !== "1") return null;
  const sectionId = params.get("section");
  const itemId = params.get("item");
  return {
    ...readPreviewOverrides(params),
    location: sectionId ? { sectionId, ...(itemId ? { itemId } : {}) } : null,
  };
}

export function proofRecheckInHistory(): string {
  const fragment = window.history.state?.jdlensProofRecheck;
  return typeof fragment === "string" && readProofRecheck(fragment) ? fragment : "";
}

export function rememberProofRecheck(fragment: string) {
  const { pathname, search } = window.location;
  window.history.replaceState({ ...window.history.state, jdlensProofRecheck: fragment }, "", pathname + search);
}

export function readProofRepair(fragment: string, resume: ResumeAssetData): ProofRepair | "stale" | null {
  if (!fragment.startsWith("#proof=")) return null;
  const params = new URLSearchParams(fragment.slice(1));
  switch (params.get("proof")) {
    case "style": return { kind: "style" };
    case "email": return { kind: "email" };
    case "link": {
      const field = params.get("index");
      if (!field || !/^\d+$/.test(field) || params.get("revision") !== String(resume.meta.revision) ||
          params.get("updatedAt") !== resume.meta.updatedAt || !resume.content.basics.links?.[Number(field)]) return "stale";
      return { kind: "link", index: Number(field) };
    }
    case "section": {
      const sectionId = params.get("section");
      const itemId = params.get("item");
      if (!sectionId) return "stale";
      return { kind: "section", location: { sectionId, ...(itemId ? { itemId } : {}) }, focusText: params.get("focus") === "text" };
    }
    default: return "stale";
  }
}
