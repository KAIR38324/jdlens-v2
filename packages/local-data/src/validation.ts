/**
 * Contract validation hook for entity writes.
 *
 * Every business-entity write passes through an {@link EntityValidator} before
 * touching IndexedDB. The default validator runs the frozen v2 JSON Schemas
 * through `@jdlens/contract-client`'s Ajv runtime, mapping each collection to
 * its schema title via the domain's COLLECTION_SCHEMA_TITLES registry
 * (M0-Frontend-Contract-Review §5.2: "实体写入时的 Ajv 校验在契约冻结后接入").
 *
 * The hook is injectable (pass a custom validator) and can be switched off
 * (pass `null`) via gateway options; it is ON by default.
 */

import { COLLECTION_SCHEMA_TITLES } from "@jdlens/domain";
import type { Application, EntityCollectionKey } from "@jdlens/domain";
import { validateSchema, validateCurrentSchema } from "@jdlens/contract-client";

export interface EntityValidationIssue {
  /** JSON pointer into the entity ("" for the root). */
  path: string;
  keyword: string;
  message: string;
}

/**
 * Returns an empty array when the entity satisfies its collection's frozen
 * schema, otherwise the list of issues. Must never write anything.
 */
export type EntityValidator = (
  collection: EntityCollectionKey,
  entity: unknown,
) => EntityValidationIssue[];

/** Shared by archive inspection and gateway writes; no live source is required. */
export function applicationSnapshotIdentityValid(app: Application): boolean {
  const snapshot = app.customResumeSnapshot;
  return !snapshot || (snapshot.assetId === snapshot.resume.meta.id && snapshot.assetId === snapshot.resume.resultId);
}

/** Default validator backed by the frozen contract's Ajv runtime. */
export const contractValidator: EntityValidator = (collection, entity) => {
  const title = COLLECTION_SCHEMA_TITLES[collection];
  const version = (entity as { meta?: { schemaVersion?: unknown } } | null)?.meta?.schemaVersion;
  if (version !== "2.0.0" && version !== "2.1.0" || collection === "customResumes" && version !== "2.1.0") {
    return [{ path: "/meta/schemaVersion", keyword: "supportedVersion", message: "Unsupported entity schema version" }];
  }
  const result = version === "2.0.0" ? validateSchema(title, entity) : validateCurrentSchema(title, entity);
  return result.errors.map((e) => ({ path: e.path, keyword: e.keyword, message: e.message }));
};

/** Thrown when a write is rejected by the validation hook. */
export class EntityValidationError extends Error {
  readonly collection: EntityCollectionKey;
  readonly entityId: string;
  readonly issues: readonly EntityValidationIssue[];

  constructor(
    collection: EntityCollectionKey,
    entityId: string,
    issues: readonly EntityValidationIssue[],
  ) {
    const detail = issues
      .slice(0, 5)
      .map((i) => `${i.path || "/"}: ${i.message}`)
      .join("; ");
    super(
      `Entity ${collection}/${entityId} rejected by contract validation ` +
        `(${issues.length} issue(s): ${detail})`,
    );
    this.name = "EntityValidationError";
    this.collection = collection;
    this.entityId = entityId;
    this.issues = issues;
  }
}

/** Resolves the effective validator from gateway options (default: on). */
export function resolveValidator(
  option: EntityValidator | null | undefined,
): EntityValidator | null {
  if (option === null) return null;
  return option ?? contractValidator;
}
