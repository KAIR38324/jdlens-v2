/**
 * Shared props for the seven wizard step components (F02).
 */
import type { ResumeContent, WizardDraft } from "@jdlens/contract-client/generated";
import type { WizardIssue } from "@jdlens/domain";

/** A request to open the AI candidate review area for one field. */
export interface AssistRequest {
  /** Contract field path, e.g. "/basics/summary" or "/work/0/bullets". */
  fieldPath: string;
  currentValue: string;
  /** Human label of the field, used in the panel heading. */
  contextLabel: string;
  /** Entry itemId when assisting an entry field (factual context). */
  itemId: string | null;
  /** The ONLY path by which accepted text reaches the draft. */
  onAccept: (text: string) => void;
}

export interface WizardStepProps {
  draft: WizardDraft;
  issues: WizardIssue[];
  patchContent: (fn: (content: ResumeContent) => ResumeContent) => void;
  patchDraft: (fn: (draft: WizardDraft) => WizardDraft) => void;
  requestAssist: (request: AssistRequest) => void;
}

/** Issues belonging to one section prefix, e.g. "/work". */
export function issuesFor(issues: WizardIssue[], prefix: string): WizardIssue[] {
  return issues.filter((issue) => issue.fieldPath === prefix || issue.fieldPath.startsWith(`${prefix}/`));
}

/** First issue message for an exact field path. */
export function issueAt(issues: WizardIssue[], fieldPath: string): string | undefined {
  return issues.find((issue) => issue.fieldPath === fieldPath)?.message;
}
