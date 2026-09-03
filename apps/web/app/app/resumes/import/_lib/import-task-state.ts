/**
 * ImportTask persistence envelope + relaxed local validation (F03).
 *
 * Mirrors the wizard form-state boundary (F-R3-B03): mid-import review drafts
 * are allowed to be half-filled, but the frozen ImportTask/ResumeContent
 * schemas enforce completion-time constraints (minLength 1, email/uri
 * formats). The frozen contract is untouched: the task is stored inside a
 * versioned envelope whose `task` is validated locally against a RELAXED
 * deep-copy of the reachable schemas. The completion gate re-validates the
 * final Resume against the frozen strict schema inside the gateway's commit
 * transaction, so nothing half-filled can become an entity.
 *
 * The File reference itself is NEVER persisted (it cannot be): only fileName
 * is kept for display, and a pre-generated resumeId is stored before the
 * commit transaction so an interrupted commit can detect an already-created
 * entity instead of double-creating.
 */
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { ImportTask } from "@jdlens/contract-client/generated";
import { getFrozenSchema } from "@jdlens/contract-client";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";

/** Versioned payload envelope stored in taskStates rows (kind "importTask"). */
export interface ImportTaskStateEnvelope {
  kind: "jdlens.import-task-state";
  version: 1;
  savedAt: string;
  task: ImportTask;
  /** Display-only; the File object itself is never persisted. */
  fileName: string | null;
  /** Pre-generated Resume id, set just before the commit transaction. */
  resumeId: string | null;
  /** User-edited master resume name (defaults from the file name). */
  resumeName: string | null;
}

const ENVELOPE_KIND = "jdlens.import-task-state";

const ANNOTATION_KEYWORDS = [
  "x-jdlens-contract-version",
  "x-jdlens-source-hashes",
  "x-jdlens-map",
] as const;

/**
 * Deep-copies a frozen schema while relaxing completion-time field
 * constraints (minLength 1 -> 0, format email/uri dropped). Everything else —
 * $ids included, so cross-$refs resolve to the relaxed copies — is preserved.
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
          // dropped — completion-time correctness stays enforced by the
          // frozen strict validation inside the commit transaction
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

/** Lazily builds (and caches) the relaxed ImportTask validator. */
function getRelaxedValidator(): (data: unknown) => boolean {
  if (relaxedValidator) return relaxedValidator;
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  for (const keyword of ANNOTATION_KEYWORDS) {
    ajv.addKeyword({
      keyword,
      schemaType: ["boolean", "object", "string", "number", "array", "null"],
    });
  }
  let taskId: string | undefined;
  for (const title of [
    "ImportTask",
    "FileParseResult",
    "TextBlock",
    "Warning",
    "ResumeStructureResult",
    "ResumeContent",
    "PartialDate",
    "EvidenceRef",
    "ErrorObject",
    "ErrorDetail",
  ] as const) {
    const frozen = getFrozenSchema(title);
    if (!frozen) throw new Error(`frozen schema "${title}" not found`);
    const relaxed = relaxSchema(frozen);
    if (title === "ImportTask") taskId = relaxed["$id"] as string;
    ajv.addSchema(relaxed);
  }
  const validate = ajv.getSchema(taskId!);
  if (!validate) throw new Error("relaxed ImportTask schema failed to compile");
  relaxedValidator = validate as (data: unknown) => boolean;
  return relaxedValidator;
}

export interface ImportTaskExtras {
  fileName: string | null;
  resumeId: string | null;
  resumeName: string | null;
}

/** Wraps the task into the versioned envelope persisted in the task row. */
export function encodeImportTaskState(task: ImportTask, extras: ImportTaskExtras): unknown {
  const envelope: ImportTaskStateEnvelope = {
    kind: ENVELOPE_KIND,
    version: 1,
    savedAt: new Date().toISOString(),
    task,
    fileName: extras.fileName,
    resumeId: extras.resumeId,
    resumeName: extras.resumeName,
  };
  return envelope;
}

/**
 * Decodes a stored payload back into an ImportTask: strict top-level envelope
 * shape, then relaxed-validate `task`. Unknown kinds/versions and failed
 * validation decode to `{ ok: false }` (corrupt row, surfaced to the user).
 */
export function decodeImportTaskState(
  payload: unknown,
): { ok: true; task: ImportTask; extras: ImportTaskExtras } | { ok: false } {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false };
  }
  const envelope = payload as Record<string, unknown>;
  if (envelope["kind"] !== ENVELOPE_KIND) return { ok: false };
  if (envelope["version"] !== 1) return { ok: false };
  const savedAt = envelope["savedAt"];
  if (typeof savedAt !== "string" || Number.isNaN(Date.parse(savedAt))) return { ok: false };
  const fileName = envelope["fileName"];
  const resumeId = envelope["resumeId"];
  const resumeName = envelope["resumeName"];
  if (fileName !== null && typeof fileName !== "string") return { ok: false };
  if (resumeId !== null && typeof resumeId !== "string") return { ok: false };
  if (resumeName !== null && typeof resumeName !== "string") return { ok: false };
  const keys = Object.keys(envelope);
  if (
    keys.length !== 7 ||
    !keys.every((key) =>
      key === "kind" || key === "version" || key === "savedAt" || key === "task" ||
      key === "fileName" || key === "resumeId" || key === "resumeName",
    )
  ) {
    return { ok: false };
  }
  const validate = getRelaxedValidator();
  if (validate(envelope["task"]) !== true) return { ok: false };
  return {
    ok: true,
    task: envelope["task"] as ImportTask,
    extras: {
      fileName: fileName as string | null,
      resumeId: resumeId as string | null,
      resumeName: resumeName as string | null,
    },
  };
}

export interface ResumableImportTask {
  task: ImportTask;
  extras: ImportTaskExtras;
  /** CAS stamp paired atomically with this read (F-R3-B02). */
  rowUpdatedAt: string;
}

export interface CorruptImportRow {
  id: string;
  rowUpdatedAt: string;
}

/** Resumable import tasks (non-terminal, not expired), newest first. */
export async function loadResumableImportTasks(
  gateway: BusinessGateway,
): Promise<{ items: ResumableImportTask[]; corrupt: CorruptImportRow[] }> {
  const rows = await gateway.getResumableTaskStates("importTask");
  const items: ResumableImportTask[] = [];
  const corrupt: CorruptImportRow[] = [];
  for (const row of rows) {
    const decoded = decodeImportTaskState(row.payload);
    if (decoded.ok) {
      items.push({ task: decoded.task, extras: decoded.extras, rowUpdatedAt: row.updatedAt });
    } else {
      corrupt.push({ id: row.id, rowUpdatedAt: row.updatedAt });
    }
  }
  return { items, corrupt };
}

/**
 * CAS-persists the task as an importTask row; the row `status` mirrors the
 * task stage so the shared terminal-status filter (completed/cancelled/
 * failed) applies unchanged. Returns the new stamp for the next CAS.
 */
export async function saveImportTaskCAS(
  gateway: BusinessGateway,
  task: ImportTask,
  extras: ImportTaskExtras,
  expectedUpdatedAt: string | null,
): Promise<string> {
  const row = await gateway.saveTaskStateCAS(
    {
      id: task.taskId,
      kind: "importTask",
      status: task.stage,
      expiresAt: task.expiresAt,
      payload: encodeImportTaskState(task, extras) as Record<string, unknown>,
    },
    expectedUpdatedAt,
  );
  return row.updatedAt;
}

/** CAS delete (丢弃/清除损坏行); throws TaskStateConflictError on a race. */
export async function discardImportTask(
  gateway: BusinessGateway,
  taskId: string,
  expectedUpdatedAt: string,
): Promise<void> {
  await gateway.deleteTaskStateCAS(taskId, expectedUpdatedAt);
}

/** Row shape used by the completion transaction (payload stays the envelope). */
export function importTaskCommitRow(
  task: ImportTask,
  extras: ImportTaskExtras,
): Pick<TaskStateRow, "id" | "kind" | "payload" | "expiresAt"> {
  return {
    id: task.taskId,
    kind: "importTask",
    payload: encodeImportTaskState(task, extras) as Record<string, unknown>,
    expiresAt: task.expiresAt,
  };
}
