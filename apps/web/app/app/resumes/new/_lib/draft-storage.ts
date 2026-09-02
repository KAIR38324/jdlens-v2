/**
 * Wizard draft persistence (F02-AC02/AC03, F-R3-B02).
 *
 * Drafts live in the local taskStates store (kind "wizardDraft") through the
 * BusinessGateway — components never touch Dexie (TRD §5.4). Payloads are
 * versioned form-state envelopes validated against a RELAXED local copy of
 * the frozen WizardDraft schema on read (half-filled drafts persist; see
 * wizard-form-state.ts); corrupt payloads are surfaced via `corruptIds`
 * rather than crashing the wizard.
 */
import type { WizardDraft } from "@jdlens/contract-client/generated";
import type { BusinessGateway } from "@jdlens/local-data";
import { decodeWizardFormState, encodeWizardFormState } from "./wizard-form-state";

/**
 * One resumable draft, atomically paired with the updatedAt stamp of the row
 * it was decoded from. The pair comes from a single row read, so the CAS
 * stamp can never drift from the payload it belongs to (chooser TOCTOU).
 */
export interface ResumableDraft {
  draft: WizardDraft;
  rowUpdatedAt: string;
}

export interface LoadResumableResult {
  items: ResumableDraft[];
  /** Ids of rows whose payload failed to decode (never loaded as drafts). */
  corruptIds: string[];
}

export async function loadResumableDrafts(
  gateway: BusinessGateway,
): Promise<LoadResumableResult> {
  const rows = await gateway.getResumableTaskStates("wizardDraft");
  const items: ResumableDraft[] = [];
  const corruptIds: string[] = [];
  for (const row of rows) {
    const decoded = decodeWizardFormState(row.payload);
    if (decoded.ok) items.push({ draft: decoded.draft, rowUpdatedAt: row.updatedAt });
    else corruptIds.push(row.id);
  }
  return { items, corruptIds };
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
      payload: encodeWizardFormState(draft) as Record<string, unknown>,
    },
    expectedUpdatedAt,
  );
  return stamped.updatedAt;
}

/**
 * CAS discard of a draft row (F-R3-B02): the delete commits only when the
 * stored row's updatedAt still equals the stamp the chooser paired with the
 * draft; a mismatch throws TaskStateConflictError and the row stays.
 */
export async function discardDraft(
  gateway: BusinessGateway,
  taskId: string,
  expectedUpdatedAt: string | null,
): Promise<void> {
  await gateway.deleteTaskStateCAS(taskId, expectedUpdatedAt);
}
