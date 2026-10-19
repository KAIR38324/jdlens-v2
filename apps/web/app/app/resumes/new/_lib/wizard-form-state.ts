/**
 * Wizard form-state envelope + relaxed local validation (F-R3-B03).
 *
 * Half-filled drafts must persist (PRD §14.2), but the frozen WizardDraft
 * schema enforces completion-time constraints (minLength 1 on names/titles,
 * email/uri formats). The frozen contract is untouched: drafts are stored as
 * a versioned envelope whose draft is validated locally against a RELAXED
 * build-time deep-copy of WizardDraft/ResumeContent/PartialDate (minLength 1 -> 0,
 * `format: "email"` / `format: "uri"` dropped; every other constraint —
 * types, maxLength, maxItems, additionalProperties, required, patterns,
 * date/date-time formats — is kept verbatim). The completion gate still runs
 * the frozen strict validation, so nothing half-filled can become a Resume.
 */
import type { WizardDraft } from "@jdlens/contract-client/generated";
import { validateRelaxedWizardDraft, validateSchema } from "@jdlens/contract-client";

/** Versioned payload envelope stored in taskStates rows (kind "wizardDraft"). */
export interface WizardFormStateEnvelope {
  kind: "jdlens.wizard-form-state";
  version: 1;
  savedAt: string;
  draft: WizardDraft;
}

const ENVELOPE_KIND = "jdlens.wizard-form-state";

/** Wraps the draft into the versioned envelope persisted in the task row. */
export function encodeWizardFormState(draft: WizardDraft): unknown {
  const envelope: WizardFormStateEnvelope = {
    kind: ENVELOPE_KIND,
    version: 1,
    savedAt: new Date().toISOString(),
    draft,
  };
  return envelope;
}

/**
 * Decodes a stored payload back into a draft:
 * - envelope v1 -> strict top-level shape (exact kind, version 1, valid ISO
 *   savedAt, no extra top-level fields), then relaxed-validate `draft`;
 * - bare payload (legacy rows written before the envelope existed, no `kind`
 *   field) -> relaxed-validate directly, accepting it as a migration path;
 * - unknown version or failed relaxed validation -> `{ ok: false }`.
 */
export function decodeWizardFormState(
  payload: unknown,
): { ok: true; draft: WizardDraft } | { ok: false } {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false };
  }
  let candidate: { version?: unknown; draft?: unknown };
  if ("kind" in payload) {
    const envelope = payload as Record<string, unknown>;
    if (envelope["kind"] !== ENVELOPE_KIND) return { ok: false };
    if (envelope["version"] !== 1) return { ok: false };
    const savedAt = envelope["savedAt"];
    if (typeof savedAt !== "string" || Number.isNaN(Date.parse(savedAt))) {
      return { ok: false };
    }
    const keys = Object.keys(envelope);
    if (
      keys.length !== 4 ||
      !keys.every((key) => key === "kind" || key === "version" || key === "savedAt" || key === "draft")
    ) {
      return { ok: false };
    }
    candidate = envelope;
  } else {
    candidate = { version: 1, draft: payload };
  }
  if (!validateRelaxedWizardDraft(candidate.draft)) return { ok: false };
  return { ok: true, draft: candidate.draft as WizardDraft };
}

/**
 * Frozen STRICT WizardDraft validation (completion gate): a half-filled
 * draft that passes the relaxed local check is still rejected here, so no
 * incomplete content can become a Resume.
 */
export function validateWizardDraftStrict(draft: WizardDraft): ReturnType<typeof validateSchema> {
  return validateSchema("WizardDraft", draft);
}
