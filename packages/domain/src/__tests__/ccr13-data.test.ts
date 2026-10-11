import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Application, CustomResume } from "@jdlens/contract-client/generated/current";
import { validateCurrentSchema, validateSchema } from "@jdlens/contract-client";
import { buildDependencyGraph, findDanglingReferences, planDeletion } from "../dependencies.js";
import { buildBackupPackage, canonicalStringify, verifyBackupPackage } from "../backup.js";
import { buildSearchTokens } from "../search.js";
import { linkApplicationCustomResume } from "../application-custom-resume.js";
import { ENTITY_COLLECTION_KEYS, LEGACY_ENTITY_COLLECTION_KEYS } from "../types.js";

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../../../contracts/fixtures/v2.1/${name}.json`, import.meta.url), "utf8"));
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const old = fixture("backup-original-2.0");
const custom = (): CustomResume => fixture("custom-facts");

describe("CCR13 domain collection, references and package versions", () => {
  it("retains the exact old ten collections and adds only Custom", () => {
    expect(LEGACY_ENTITY_COLLECTION_KEYS).toEqual(["resumes", "resumeVariants", "jds", "applications", "applicationEvents", "questions", "selfIntroDrafts", "mockInterviewSessions", "activities", "viewConfigs"]);
    expect(ENTITY_COLLECTION_KEYS).toEqual([...LEGACY_ENTITY_COLLECTION_KEYS, "customResumes"]);
  });
  it("reports Custom parent and delivery dependencies, requires explicit deletion, never adds interview or old Match edges", () => {
    const resume = custom(); const app = linkApplicationCustomResume(old.entities.applications[0], resume, old.exportedAt);
    const entities = { resumes: old.entities.resumes, customResumes: [resume], applications: [app] };
    const graph = buildDependencyGraph(entities); expect(findDanglingReferences(entities)).toEqual([]);
    expect(graph.edges.filter(edge => edge.referencedType === "customResumes").map(edge => edge.dependentType)).toEqual(["applications"]);
    const parent = planDeletion("resumes", resume.parentResumeId, graph); expect(parent.requiresChoice).toBe(true); expect(parent.dependents).toEqual([expect.objectContaining({ entityType: "customResumes", detachable: false })]); expect(parent.options).toEqual(["cancel", "delete-with-children"]);
    const child = planDeletion("customResumes", resume.meta.id, graph); expect(child.dependents).toEqual([expect.objectContaining({ entityType: "applications", detachable: true, snapshotSupported: true })]); expect(child.options).toContain("snapshot");
  });
  it("upgrades only a deliberately linked Application and captures an independent full formal snapshot", () => {
    const resume = custom(); const prior: Application = structuredClone(old.entities.applications[0]); const linked = linkApplicationCustomResume(prior, resume, old.exportedAt);
    expect(linked.meta.schemaVersion).toBe("2.1.0"); expect(prior.meta.schemaVersion).toBe("2.0.0"); expect(prior.customResumeId).toBeUndefined(); expect(validateCurrentSchema("Application", linked).valid).toBe(true);
    resume.content.basics.summary = "human edited"; expect(linked.customResumeSnapshot?.resume.content.basics.summary).not.toBe("human edited");
    expect(() => linkApplicationCustomResume({ ...prior, resumeVariantId: crypto.randomUUID() }, resume, old.exportedAt)).toThrow("variant");
    linked.customResumeId = null; linked.customResumeSnapshot!.deleted = true; expect(findDanglingReferences({ applications: [linked] })).toEqual([]);
  });
  it("indexes custom name, direction and content, with normal human edits still schema valid", () => {
    const resume = custom(); resume.direction = { functionCategory: "销售", role: "客户经理", industry: "新能源" }; resume.content.basics.summary = "人工编辑业务正文";
    expect(validateCurrentSchema("CustomResume", resume).valid).toBe(true);
    const tokens = buildSearchTokens("customResumes", resume); expect(tokens).toContain("销售"); expect(tokens).toContain("新能"); expect(tokens).toContain("能源"); expect(tokens.join(" ")).toContain("正文");
  });
  it("builds/validates new 2.1 packages with genuine 2.0 entities and all Custom content", async () => {
    const resume = custom(); const application = linkApplicationCustomResume(old.entities.applications[0], resume, old.exportedAt);
    const pkg = await buildBackupPackage({ entities: { ...old.entities, customResumes: [resume], applications: [application] }, schemaVersion: "2.1.0", appVersion: "test", exportedAt: old.exportedAt, hashFn: hash });
    const result = await verifyBackupPackage(pkg, { hashFn: hash, validator: (title, value, version) => version === "2.0.0" ? validateSchema(title, value) : validateCurrentSchema(title, value) });
    expect(result).toEqual({ valid: true, issues: [] }); expect(pkg.entities.resumes[0]!.meta.schemaVersion).toBe("2.0.0"); expect(pkg.entities.customResumes?.[0]).toEqual(resume);
  });
  it("verifies exact old 2.0 content before normalization and keeps the original checksum", async () => {
    expect(await verifyBackupPackage(old, { hashFn: hash, validator: (title, value) => validateSchema(title, value) })).toEqual({ valid: true, issues: [] });
    const augmented = structuredClone(old); augmented.entities.customResumes = []; expect((await verifyBackupPackage(augmented, { hashFn: hash })).valid).toBe(false);
  });
  it("verifies a signed raw 2.1 package with its optional Custom collection absent without mutating its signature", async () => {
    const pkg = structuredClone(old); pkg.schemaVersion = "2.1.0";
    const { checksum: _checksum, ...rest } = pkg; pkg.checksum = hash(canonicalStringify(rest));
    const before = canonicalStringify(pkg);
    expect(validateCurrentSchema("BackupPackage", pkg).valid).toBe(true);
    expect(await verifyBackupPackage(pkg, { hashFn: hash, validator: (title, value, version) => version === "2.0.0" ? validateSchema(title, value) : validateCurrentSchema(title, value) })).toEqual({ valid: true, issues: [] });
    expect(canonicalStringify(pkg)).toBe(before); expect(pkg.entities.customResumes).toBeUndefined();
  });
  it.each(["customResumes", "fileSha256.customResumes"])("rejects phantom %s declarations when the raw optional collection is absent", async field => {
    const pkg = structuredClone(old); pkg.schemaVersion = "2.1.0"; pkg.counts[field] = field === "customResumes" ? 0 : hash("[]");
    const { checksum: _checksum, ...rest } = pkg; pkg.checksum = hash(canonicalStringify(rest));
    expect((await verifyBackupPackage(pkg, { hashFn: hash })).valid).toBe(false);
    expect(pkg.entities.customResumes).toBeUndefined();
  });
  it.each(["package", "entity", "duplicate"] as const)("rejects unsupported %s identity/version even without schema-validator injection", async invalid => {
    const pkg = fixture("backup-mixed");
    if (invalid === "package") pkg.schemaVersion = "2.3.0";
    if (invalid === "entity") pkg.entities.resumes[0].meta.schemaVersion = "2.3.0";
    if (invalid === "duplicate") { pkg.entities.customResumes.push(structuredClone(pkg.entities.customResumes[0])); pkg.counts.customResumes += 1; }
    const { checksum: _checksum, ...rest } = pkg; pkg.checksum = hash(canonicalStringify(rest));
    expect((await verifyBackupPackage(pkg, { hashFn: hash })).valid).toBe(false);
  });
});
