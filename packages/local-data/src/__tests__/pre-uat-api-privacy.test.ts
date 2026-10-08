import { afterEach, describe, expect, it } from "vitest";
import type { Application, JD, ResumeVariant } from "@jdlens/domain";
import { unzipSync } from "fflate";
import { BusinessGateway } from "../gateways/business.js";
import { SecretsGateway } from "../gateways/secrets.js";
import { exportBackupZip, restoreBackupZip } from "../backup.js";
import { FIXED_NOW, makeMeta, makeResume, uniqueDbName } from "./helpers.js";

const businesses: BusinessGateway[] = [];
const secrets: SecretsGateway[] = [];

function decodeBackupEntries(bytes: Uint8Array): string {
  return Object.values(unzipSync(bytes))
    .map((entry) => new TextDecoder().decode(entry))
    .join("\n");
}

afterEach(() => {
  while (businesses.length > 0) businesses.pop()?.close();
  while (secrets.length > 0) secrets.pop()?.close();
});

describe("T25 backup privacy sentinel", () => {
  it("exports business data while excluding a key stored in the separate secrets database", async () => {
    const apiKeySentinel = "SYNTH_KEY_T25_4e7b9c2a";
    const resumeSentinel = "SYNTH_RESUME_T25_1a8d5f3c";
    const business = new BusinessGateway({ name: uniqueDbName("pre-uat-privacy-business") });
    const secretStore = new SecretsGateway({ name: uniqueDbName("pre-uat-privacy-secrets") });
    businesses.push(business);
    secrets.push(secretStore);

    const resume = makeResume({
      content: {
        basics: { fullName: "合成用户", summary: resumeSentinel },
        work: [], projects: [], education: [], skills: [],
      },
    });
    await business.create("resumes", resume);
    const masked = await secretStore.putProviderConfig({
      id: "synthetic-provider-config",
      providerId: "custom",
      displayName: "Synthetic provider",
      baseUrl: "https://provider.example.test/v1",
      model: "synthetic-model",
      apiKey: apiKeySentinel,
      isDefault: true,
    });
    expect(masked).not.toHaveProperty("apiKey");
    expect(await secretStore.getApiKey("synthetic-provider-config")).toBe(apiKeySentinel);

    const { bytes, manifest } = await exportBackupZip(business, {
      appVersion: "2.0.0-pre-uat",
      now: "2026-10-08T00:00:00.000Z",
    });
    const archiveText = decodeBackupEntries(bytes);
    const resumeText = JSON.stringify(manifest.entities.resumes);

    expect(manifest.exclusions).toContain("apiKeys");
    expect(resumeText).toContain(resumeSentinel);
    expect(archiveText).not.toContain(apiKeySentinel);
    expect(JSON.stringify(manifest)).not.toContain(apiKeySentinel);
  });
});

describe("T26 backup relationship round-trip", () => {
  it("restores a linked master/JD/variant/application graph into a fresh business database without exporting the API key", async () => {
    const apiKeySentinel = "SYNTH_KEY_T26_b73a12e9";
    const source = new BusinessGateway({ name: uniqueDbName("pre-uat-graph-source") });
    const target = new BusinessGateway({ name: uniqueDbName("pre-uat-graph-target") });
    const secretStore = new SecretsGateway({ name: uniqueDbName("pre-uat-graph-secrets") });
    businesses.push(source, target);
    secrets.push(secretStore);

    const master = makeResume({
      content: {
        basics: { fullName: "合成候选人", summary: "SYNTH_MASTER_T26_summary" },
        work: [], projects: [], education: [],
        skills: [{ itemId: crypto.randomUUID(), title: "TypeScript", bullets: ["合成技能"] }],
      },
    });
    const jd = {
      meta: makeMeta(),
      title: "合成后端工程师",
      company: "合成招聘公司",
      location: null,
      sourceUrl: null,
      sourceType: "paste",
      employmentType: null,
      seniority: null,
      department: null,
      salaryRange: null,
      rawText: "SYNTH_JD_T26_body",
      responsibilities: [],
      requirements: ["TypeScript"],
      preferredQualifications: [],
      hardSkills: ["TypeScript"],
      softSkills: [],
      education: [],
      experienceYears: null,
      languageRequirements: [],
      keywords: ["TypeScript"],
      evidence: [],
      parseStatus: "raw",
      confidence: 0,
      warnings: [],
    } as JD;
    const createdMaster = await source.create("resumes", master);
    const createdJd = await source.create("jds", jd);
    if (createdMaster.status !== "created" || createdJd.status !== "created") {
      throw new Error("expected synthetic master and JD to be created");
    }

    const variant = {
      meta: makeMeta(),
      parentResumeId: createdMaster.entity.meta.id,
      targetJdId: createdJd.entity.meta.id,
      name: "定向简历 T26",
      content: master.content,
      presentation: master.presentation,
      generationMeta: {
        generatedAt: FIXED_NOW,
        providerId: "synthetic-provider",
        model: "synthetic-model",
        promptVersion: "pre-uat-t26",
        strategySummary: "仅用于备份关系恢复验证",
        sourceResumeVersion: "1",
      },
      acceptedChangeIds: [],
      rejectedChangeIds: [],
      versionLabel: "v1",
      exportHistory: [],
    } as unknown as ResumeVariant;
    const createdVariant = await source.create("resumeVariants", variant);
    if (createdVariant.status !== "created") throw new Error("expected synthetic variant to be created");

    const application = {
      meta: makeMeta(),
      company: "合成招聘公司",
      position: "合成后端工程师",
      location: null,
      salary: null,
      source: null,
      url: null,
      jdId: createdJd.entity.meta.id,
      resumeVariantId: createdVariant.entity.meta.id,
      linkedAssetSnapshots: [],
      status: "saved",
      appliedAt: null,
      nextStepAt: null,
      nextStepType: null,
      priority: "unknown",
      contactName: null,
      contactRole: null,
      contactInfo: null,
      notes: "SYNTH_APPLICATION_T26_note",
      tags: [],
      customFields: {},
      events: [],
    } as unknown as Application;
    const createdApplication = await source.create("applications", application);
    if (createdApplication.status !== "created") throw new Error("expected synthetic application to be created");

    await secretStore.putProviderConfig({
      id: "synthetic-provider-config-t26",
      providerId: "custom",
      displayName: "Synthetic provider",
      baseUrl: "https://provider.example.test/v1",
      model: "synthetic-model",
      apiKey: apiKeySentinel,
      isDefault: true,
    });

    const { bytes, manifest } = await exportBackupZip(source, {
      appVersion: "2.0.0-pre-uat",
      now: FIXED_NOW,
    });
    expect(manifest.dependencyCheck.valid).toBe(true);
    expect(manifest.counts.resumes).toBe(1);
    expect(manifest.counts.jds).toBe(1);
    expect(manifest.counts.resumeVariants).toBe(1);
    expect(manifest.counts.applications).toBe(1);
    const archiveEntriesText = decodeBackupEntries(bytes);
    expect(archiveEntriesText).toContain("SYNTH_MASTER_T26_summary");
    expect(archiveEntriesText).toContain("SYNTH_JD_T26_body");
    expect(archiveEntriesText).toContain("SYNTH_APPLICATION_T26_note");
    expect(archiveEntriesText).not.toContain(apiKeySentinel);

    const restored = await restoreBackupZip(target, bytes, { mode: "replace" });
    expect(restored.integrity.valid).toBe(true);

    const restoredMaster = await target.get("resumes", createdMaster.entity.meta.id);
    const restoredJd = await target.get("jds", createdJd.entity.meta.id);
    const restoredVariant = await target.get("resumeVariants", createdVariant.entity.meta.id);
    const restoredApplication = await target.get("applications", createdApplication.entity.meta.id);
    expect(restoredMaster?.content.basics.summary).toBe("SYNTH_MASTER_T26_summary");
    expect(restoredMaster?.content.skills[0]?.title).toBe("TypeScript");
    expect(restoredJd?.rawText).toBe("SYNTH_JD_T26_body");
    expect(restoredJd?.requirements).toEqual(["TypeScript"]);
    expect(restoredVariant?.meta.id).toBe(createdVariant.entity.meta.id);
    expect(restoredVariant?.parentResumeId).toBe(restoredMaster?.meta.id);
    expect(restoredVariant?.targetJdId).toBe(restoredJd?.meta.id);
    expect(restoredVariant?.name).toBe("定向简历 T26");
    expect(restoredApplication?.meta.id).toBe(createdApplication.entity.meta.id);
    expect(restoredApplication?.jdId).toBe(restoredJd?.meta.id);
    expect(restoredApplication?.resumeVariantId).toBe(restoredVariant?.meta.id);
    expect(restoredApplication?.notes).toBe("SYNTH_APPLICATION_T26_note");
    expect(await target.count("resumes")).toBe(1);
    expect(await target.count("jds")).toBe(1);
    expect(await target.count("resumeVariants")).toBe(1);
    expect(await target.count("applications")).toBe(1);
  });
});
