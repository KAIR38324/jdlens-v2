/**
 * Wizard draft persistence (F02-AC02/AC03).
 *
 * Drafts live in the local taskStates store (kind "wizardDraft") through the
 * BusinessGateway — components never touch Dexie (TRD §5.4). Payloads are
 * validated against the frozen WizardDraft schema on read; corrupt payloads
 * are skipped rather than crashing the wizard.
 */
import type { WizardDraft } from "@jdlens/contract-client/generated";
import { validateSchema } from "@jdlens/contract-client";
import type { BusinessGateway } from "@jdlens/local-data";

export async function loadResumableDrafts(
  gateway: BusinessGateway,
): Promise<WizardDraft[]> {
  const rows = await gateway.getResumableTaskStates("wizardDraft");
  const drafts: WizardDraft[] = [];
  for (const row of rows) {
    const check = validateSchema("WizardDraft", row.payload);
    if (check.valid) drafts.push(row.payload as unknown as WizardDraft);
  }
  return drafts;
}

/** Upserts the draft snapshot; stamps updatedAt on the row. */
export async function saveDraft(
  gateway: BusinessGateway,
  draft: WizardDraft,
): Promise<void> {
  await gateway.saveTaskState({
    id: draft.taskId,
    kind: "wizardDraft",
    status: "in-progress",
    expiresAt: draft.expiresAt,
    payload: draft as unknown as Record<string, unknown>,
  });
}

/**
 * Cross-tab compare-and-swap save (F-R2-B04). Commits only when the stored
 * row's updatedAt equals `expectedUpdatedAt` (null = caller expects no row
 * yet); a mismatch throws TaskStateConflictError instead of silently
 * overwriting the other tab's work. Returns the committed row stamp.
 */
export async function saveDraftCAS(
  gateway: BusinessGateway,
  draft: WizardDraft,
  expectedUpdatedAt: string | null,
): Promise<string> {
  const stamped = await gateway.saveTaskStateCAS(
    {
      id: draft.taskId,
      kind: "wizardDraft",
      status: "in-progress",
      expiresAt: draft.expiresAt,
      payload: draft as unknown as Record<string, unknown>,
    },
    expectedUpdatedAt,
  );
  return stamped.updatedAt;
}

/** Terminal state after the completion transaction created the resume. */
export async function markDraftCommitted(
  gateway: BusinessGateway,
  taskId: string,
): Promise<void> {
  const row = await gateway.getTaskState(taskId);
  if (!row) return;
  await gateway.saveTaskState({ ...row, status: "committed" });
}

/** User explicitly discarded the draft (F02: 用户可明确继续或丢弃). */
export async function discardDraft(
  gateway: BusinessGateway,
  taskId: string,
): Promise<void> {
  await gateway.deleteTaskState(taskId);
}
