/**
 * Wizard form-state envelope + relaxed local validation (F-R3-B03).
 *
 * Half-filled drafts must persist (PRD §14.2), but the frozen WizardDraft
 * schema enforces completion-time constraints (minLength 1 on names/titles,
 * email/uri formats). The frozen contract is untouched: drafts are stored as
 * a versioned envelope whose draft is validated locally against a RELAXED
 * deep-copy of WizardDraft/ResumeContent/PartialDate (minLength 1 -> 0,
 * `format: "email"` / `format: "uri"` dropped; every other constraint —
 * types, maxLength, maxItems, additionalProperties, required, patterns,
 * date/date-time formats — is kept verbatim). The completion gate still runs
 * the frozen strict validation, so nothing half-filled can become a Resume.
 */
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { WizardDraft } from "@jdlens/contract-client/generated";
import { getFrozenSchema, validateSchema } from "@jdlens/contract-client";

/** Versioned payload envelope stored in taskStates rows (kind "wizardDraft"). */
export interface WizardFormStateEnvelope {
  kind: "jdlens.wizard-form-state";
  version: 1;
  savedAt: string;
  draft: WizardDraft;
}

const ENVELOPE_KIND = "jdlens.wizard-form-state";

/** Same annotation keywords the frozen contract uses; Ajv strict mode needs them registered. */
const ANNOTATION_KEYWORDS = [
  "x-jdlens-contract-version",
  "x-jdlens-source-hashes",
  "x-jdlens-map",
] as const;

/**
 * Deep-copies a frozen schema while relaxing the completion-time field
 * constraints that must not block mid-wizard persistence: every
 * `minLength: 1` becomes 0 and `format: "email"` / `format: "uri"` are
 * dropped. Everything else — including $id (so cross-$refs still resolve to
 * the relaxed copies) — is preserved.
 */
function relaxSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (node !== null && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(node)) {
        if (key === "minLength" && value === 1) {
          out[key] = 0;
        } else if (key === "format" && (value === "email" || value === "uri")) {
          // dropped entirely — completion-time correctness stays enforced by
          // the frozen strict validation at wizard finish
        } else {
          out[key] = walk(value);
        }
      }
      return out;
    }
    return node;
  };
  return walk(schema) as Record<string, unknown>;
}

let relaxedValidator: ((data: unknown) => boolean) | undefined;

/**
 * Lazily builds (and caches) the relaxed WizardDraft validator. Only the
 * three schemas reachable from the draft shape are registered; cross-refs
 * land on the relaxed copies because the $ids are kept.
 */
function getRelaxedValidator(): (data: unknown) => boolean {
  if (relaxedValidator) return relaxedValidator;
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  for (const keyword of ANNOTATION_KEYWORDS) {
    ajv.addKeyword({ keyword, schemaType: ["boolean", "object", "string", "number", "array", "null"] });
  }
  let draftId: string | undefined;
  for (const title of ["WizardDraft", "ResumeContent", "PartialDate"] as const) {
    const frozen = getFrozenSchema(title);
    if (!frozen) throw new Error(`frozen schema "${title}" not found`);
    const relaxed = relaxSchema(frozen);
    if (title === "WizardDraft") draftId = relaxed["$id"] as string;
    ajv.addSchema(relaxed);
  }
  const validate = ajv.getSchema(draftId!);
  if (!validate) throw new Error("relaxed WizardDraft schema failed to compile");
  relaxedValidator = validate as (data: unknown) => boolean;
  return relaxedValidator;
}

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
  const validate = getRelaxedValidator();
  if (validate(candidate.draft) !== true) return { ok: false };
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
