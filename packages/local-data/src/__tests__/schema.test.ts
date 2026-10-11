/**
 * Verifies both databases create cleanly and their stores/indexes match the
 * frozen v1 tables (M0-Frontend-Contract-Review §5.2 / §5.3).
 */
import { describe, expect, it } from "vitest";
import { BusinessDatabase, BUSINESS_SCHEMA_V1 } from "../db/business.js";
import { SecretsDatabase, SECRETS_SCHEMA_V1 } from "../db/secrets.js";
import { uniqueDbName } from "./helpers.js";

/** The frozen v1 business schema, transcribed verbatim from the review doc. */
const EXPECTED_BUSINESS_SCHEMA: Record<string, string> = {
  resumes: "id, updatedAt, archivedAt, language, *targetRoles",
  resumeVariants: "id, parentResumeId, targetJdId, updatedAt, archivedAt",
  jds: "id, updatedAt, company, title, parseStatus, sourceUrlHash",
  applications: "id, status, company, updatedAt, nextStepAt, archivedAt",
  applicationEvents: "id, [applicationId+occurredAt], type",
  questions: "id, jdId, category, mastery, updatedAt, *tags",
  selfIntroDrafts: "id, jdId, resumeId, updatedAt",
  mockInterviewSessions: "id, jdId, resumeId, applicationId, status, updatedAt",
  activities: "id, createdAt, type, entityId",
  viewConfigs: "id, scope, updatedAt",
  taskStates: "id, kind, status, updatedAt, expiresAt",
  searchDocuments: "entityKey, *tokens, updatedAt",
  meta: "key",
};

interface LiveIndex {
  key: string;
  multi: boolean;
}

function normalizeKeyPath(keyPath: unknown): string {
  return Array.isArray(keyPath) ? `[${keyPath.join("+")}]` : String(keyPath);
}

describe("jdlens-business-v2 schema", () => {
  it("keeps the frozen v1 store definition verbatim", () => {
    expect(BUSINESS_SCHEMA_V1).toEqual(EXPECTED_BUSINESS_SCHEMA);
  });

  it("creates all 13 frozen stores plus Custom with exact primary keys and indexes", async () => {
    const db = new BusinessDatabase({ name: uniqueDbName("biz-schema") });
    await db.open();
    try {
      expect(db.verno).toBe(2);
      const currentSchema = { ...EXPECTED_BUSINESS_SCHEMA, customResumes: "id, parentResumeId, updatedAt, archivedAt, language" };
      const tableNames = db.tables.map((t) => t.name).sort();
      expect(tableNames).toEqual(Object.keys(currentSchema).sort());

      for (const table of db.tables) {
        expect(normalizeKeyPath(table.schema.primKey.keyPath), `${table.name} primary key`).toBe(
          table.name === "searchDocuments" ? "entityKey" : table.name === "meta" ? "key" : "id",
        );
        const live: LiveIndex[] = table.schema.indexes.map((idx) => ({
          key: normalizeKeyPath(idx.keyPath),
          multi: idx.multi,
        }));
        const spec = currentSchema[table.name as keyof typeof currentSchema];
        expect(spec, `unexpected store ${table.name}`).toBeDefined();
        const expected: LiveIndex[] = (spec ?? "")
          .split(",")
          .map((part) => part.trim())
          .slice(1) // first token is the primary key
          .map((token) => ({
            key: token.startsWith("*") ? token.slice(1) : token,
            multi: token.startsWith("*"),
          }));
        const sortByKey = (a: LiveIndex, b: LiveIndex) => a.key.localeCompare(b.key);
        expect(live.sort(sortByKey), `${table.name} indexes`).toEqual(expected.sort(sortByKey));
      }
    } finally {
      db.close();
    }
  });
});

describe("jdlens-secrets-v2 schema", () => {
  it("matches the frozen providerConfigs definition", async () => {
    expect(SECRETS_SCHEMA_V1).toEqual({
      providerConfigs: "id, providerId, isDefault, updatedAt",
    });
    const db = new SecretsDatabase({ name: uniqueDbName("secrets-schema") });
    await db.open();
    try {
      expect(db.verno).toBe(1);
      expect(db.tables.map((t) => t.name)).toEqual(["providerConfigs"]);
      const table = db.providerConfigs;
      expect(table.schema.primKey.keyPath).toBe("id");
      const indexKeys = table.schema.indexes
        .map((idx) => normalizeKeyPath(idx.keyPath))
        .sort();
      expect(indexKeys).toEqual(["isDefault", "providerId", "updatedAt"]);
    } finally {
      db.close();
    }
  });
});
