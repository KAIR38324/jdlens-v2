/**
 * Behavior tests for the pure BackupPackage builders/verifiers.
 * Hashing is a real SHA-256 (node:crypto); no I/O, no schema validator
 * unless injected.
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  BACKUP_EXCLUSIONS,
  buildBackupPackage,
  canonicalStringify,
  verifyBackupPackage,
} from "../backup.js";
import type {
  Application,
  EntityCollection,
  JD,
  Resume,
  ResumeVariant,
} from "../types.js";
import { emptyEntityCollection } from "../types.js";

const sha256 = (data: string): string => createHash("sha256").update(data, "utf8").digest("hex");

function meta(id: string) {
  return {
    id,
    schemaVersion: "2.0.0",
    revision: 1,
    createdAt: "2026-08-14T08:00:00Z",
    updatedAt: "2026-08-14T08:00:00Z",
    archivedAt: null,
  };
}

const RESUME: Resume = { meta: meta("11111111-1111-4111-8111-111111111111"), name: "母版简历" };
const JD_ENTITY: JD = {
  meta: meta("22222222-2222-4222-8222-222222222222"),
  title: "前端工程师",
  company: "示例科技",
};
const VARIANT: ResumeVariant = {
  meta: meta("33333333-3333-4333-8333-333333333333"),
  parentResumeId: RESUME.meta.id,
  targetJdId: JD_ENTITY.meta.id,
};
const APPLICATION: Application = {
  meta: meta("44444444-4444-4444-8444-444444444444"),
  company: "示例科技",
  position: "前端工程师",
  jdId: JD_ENTITY.meta.id,
  resumeVariantId: VARIANT.meta.id,
};

function consistentEntities(): EntityCollection {
  return {
    ...emptyEntityCollection(),
    resumes: [RESUME],
    resumeVariants: [VARIANT],
    jds: [JD_ENTITY],
    applications: [APPLICATION],
  };
}

async function buildValidPackage() {
  return buildBackupPackage({
    entities: consistentEntities(),
    appVersion: "2.0.0-alpha.0",
    hashFn: sha256,
    exportedAt: "2026-08-14T09:00:00Z",
  });
}

describe("canonicalStringify", () => {
  it("sorts object keys recursively and drops undefined", () => {
    const a = canonicalStringify({ b: 1, a: { d: 2, c: 3 }, skip: undefined });
    expect(a).toBe('{"a":{"c":3,"d":2},"b":1}');
  });

  it("is deterministic regardless of key insertion order", () => {
    const a = canonicalStringify({ x: [1, { b: 2, a: 1 }], y: null });
    const b = canonicalStringify({ y: null, x: [1, { a: 1, b: 2 }] });
    expect(a).toBe(b);
  });
});

describe("buildBackupPackage", () => {
  it("produces the frozen shape: counts, exclusions, dependency check, checksum", async () => {
    const pkg = await buildValidPackage();
    expect(pkg.schemaVersion).toBe("2.0.0");
    expect(pkg.appVersion).toBe("2.0.0-alpha.0");
    expect(pkg.exportedAt).toBe("2026-08-14T09:00:00Z");
    expect(pkg.source).toBe("local");
    expect(pkg.exclusions).toEqual([...BACKUP_EXCLUSIONS]);
    expect(pkg.counts["resumes"]).toBe(1);
    expect(pkg.counts["jds"]).toBe(1);
    expect(pkg.counts["questions"]).toBe(0);
    expect(pkg.dependencyCheck).toEqual({ valid: true, issues: [] });
    expect(pkg.checksum).toMatch(/^[0-9a-f]{64}$/);
  });

  it("defaults missing collections to empty arrays", async () => {
    const pkg = await buildBackupPackage({ entities: {}, appVersion: "x", hashFn: sha256 });
    for (const list of Object.values(pkg.entities)) {
      expect(list).toEqual([]);
    }
  });

  it("flags dangling references instead of hiding them", async () => {
    const pkg = await buildBackupPackage({
      entities: { ...emptyEntityCollection(), applications: [APPLICATION] },
      appVersion: "x",
      hashFn: sha256,
    });
    expect(pkg.dependencyCheck.valid).toBe(false);
    expect(pkg.dependencyCheck.issues.length).toBeGreaterThan(0);
  });
});

describe("verifyBackupPackage", () => {
  it("accepts a freshly built package (roundtrip)", async () => {
    const pkg = await buildValidPackage();
    const result = await verifyBackupPackage(pkg, { hashFn: sha256 });
    expect(result.issues).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("detects content tampering via checksum", async () => {
    const pkg = await buildValidPackage();
    pkg.entities.resumes[0]!.name = "被篡改";
    const result = await verifyBackupPackage(pkg, { hashFn: sha256 });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("checksum mismatch"))).toBe(true);
  });

  it("detects count declarations that disagree with the entity arrays", async () => {
    const pkg = await buildValidPackage();
    pkg.counts["resumes"] = 5;
    // Fix the checksum so ONLY the counts violation is detected.
    const { checksum: _dropped, ...rest } = pkg;
    pkg.checksum = sha256(canonicalStringify(rest));
    const result = await verifyBackupPackage(pkg, { hashFn: sha256 });
    expect(result.valid).toBe(false);
    expect(result.issues).toEqual([
      expect.stringContaining("counts.resumes declares 5 but entities contain 1"),
    ]);
  });

  it("detects exclusions that deviate from the mandated five", async () => {
    const pkg = await buildValidPackage();
    pkg.exclusions = ["apiKeys"];
    const { checksum: _dropped, ...rest } = pkg;
    pkg.checksum = sha256(canonicalStringify(rest));
    const result = await verifyBackupPackage(pkg, { hashFn: sha256 });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("exclusions mismatch"))).toBe(true);
  });

  it("rejects a stored dependencyCheck that disagrees with the recomputed graph", async () => {
    // Regression for the backup.ts comparison fix: a package whose stored
    // dependencyCheck.valid is false while the recomputed graph is clean must
    // be flagged (previously a boolean/number comparison made this branch
    // ill-typed).
    const pkg = await buildValidPackage();
    pkg.dependencyCheck = { valid: false, issues: [] };
    const { checksum: _dropped, ...rest } = pkg;
    pkg.checksum = sha256(canonicalStringify(rest));
    const result = await verifyBackupPackage(pkg, { hashFn: sha256 });
    expect(result.valid).toBe(false);
    expect(result.issues).toEqual([
      "dependencyCheck.valid does not match recomputed dependency graph",
    ]);
  });

  it("rejects a package with dangling references", async () => {
    const pkg = await buildBackupPackage({
      entities: { ...emptyEntityCollection(), applications: [APPLICATION] },
      appVersion: "x",
      hashFn: sha256,
    });
    const result = await verifyBackupPackage(pkg, { hashFn: sha256 });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.startsWith("dependency:"))).toBe(true);
  });

  it("runs the injected schema validator per entity when provided", async () => {
    const pkg = await buildValidPackage();
    const calls: string[] = [];
    const result = await verifyBackupPackage(pkg, {
      hashFn: sha256,
      validator: (title) => {
        calls.push(title);
        return { valid: title !== "JD" };
      },
    });
    expect(calls).toContain("Resume");
    expect(calls).toContain("JD");
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.includes("jds[0] failed JD validation"))).toBe(true);
  });
});
