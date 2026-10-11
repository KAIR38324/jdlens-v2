import { afterEach, describe, expect, it } from "vitest";
import type {
  Application,
  ApplicationEvent,
  JD,
  MockInterviewSession,
  Question,
  ResumeVariant,
  SelfIntroDraft,
} from "@jdlens/domain";
import { ENTITY_COLLECTION_KEYS } from "@jdlens/domain";
import { unzipSync } from "fflate";
import { BusinessGateway } from "../gateways/business.js";
import { SecretsGateway } from "../gateways/secrets.js";
import { exportBackupZip, inspectBackupZip, restoreBackupZip } from "../backup.js";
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
      customFields: { interviewRound: "SYNTH_CUSTOM_FIELD_T26", referral: true },
      events: [],
    } as unknown as Application;
    const createdApplication = await source.create("applications", application);
    if (createdApplication.status !== "created") throw new Error("expected synthetic application to be created");

    const event = {
      meta: makeMeta(),
      applicationId: createdApplication.entity.meta.id,
      type: "interview",
      occurredAt: FIXED_NOW,
      title: "合成一面",
      note: "SYNTH_APP_EVENT_T26_note",
      fromStatus: null,
      toStatus: null,
      source: "manual",
    } as unknown as ApplicationEvent;
    const createdEvent = await source.create("applicationEvents", event);
    if (createdEvent.status !== "created") throw new Error("expected synthetic application event to be created");

    const session = {
      meta: makeMeta(),
      jdId: createdJd.entity.meta.id,
      resumeId: createdMaster.entity.meta.id,
      applicationId: createdApplication.entity.meta.id,
      interviewType: "behavioral",
      difficulty: "medium",
      plannedQuestionCount: 3,
      status: "active",
      turns: [{
        turnId: crypto.randomUUID(),
        question: "SYNTH_SESSION_T26_question",
        answer: "SYNTH_SESSION_T26_answer",
        feedback: "SYNTH_SESSION_T26_feedback",
        askedAt: FIXED_NOW,
        answeredAt: FIXED_NOW,
      }],
      report: null,
      providerId: "synthetic-provider",
      model: "synthetic-model",
      promptVersion: "pre-uat-t26",
    } as unknown as MockInterviewSession;
    const createdSession = await source.create("mockInterviewSessions", session);
    if (createdSession.status !== "created") throw new Error("expected synthetic session to be created");

    const question = {
      meta: makeMeta(),
      question: "SYNTH_QUESTION_T26_prompt",
      answerOutline: "SYNTH_QUESTION_T26_outline",
      fullAnswer: "SYNTH_QUESTION_T26_answer",
      category: "technical",
      tags: ["synthetic"],
      difficulty: "medium",
      mastery: "learning",
      lastReviewedAt: FIXED_NOW,
      source: "mock_interview",
      jdId: createdJd.entity.meta.id,
      mockInterviewSessionId: createdSession.entity.meta.id,
    } as unknown as Question;
    const createdQuestion = await source.create("questions", question);
    if (createdQuestion.status !== "created") throw new Error("expected synthetic question to be created");

    const selfIntro = {
      meta: makeMeta(),
      resumeId: createdMaster.entity.meta.id,
      jdId: createdJd.entity.meta.id,
      language: "zh-CN",
      targetDurationSec: 90,
      tone: "concisely professional",
      focus: ["TypeScript"],
      content: "SYNTH_SELF_INTRO_T26_body",
      evidenceRefs: [],
    } as unknown as SelfIntroDraft;
    const createdSelfIntro = await source.create("selfIntroDrafts", selfIntro);
    if (createdSelfIntro.status !== "created") throw new Error("expected synthetic self-introduction to be created");

    const rawFileSentinel = "SYNTH_ORIGINAL_FILE_T26_bytes_b64";
    const temporaryAiSentinel = "SYNTH_TEMP_AI_RESPONSE_T26";
    const cacheSentinel = "SYNTH_CACHE_T26_payload";
    const runtimeLogSentinel = "SYNTH_RUNTIME_LOG_T26_entry";
    await source.saveTaskState({
      id: crypto.randomUUID(),
      kind: "importTask",
      status: "reviewing",
      expiresAt: null,
      payload: { originalFileBytesBase64: rawFileSentinel, cachedParseResult: cacheSentinel },
    });
    await source.saveTaskState({
      id: crypto.randomUUID(),
      kind: "aiTask",
      status: "completed",
      expiresAt: null,
      payload: { temporaryAiResponse: temporaryAiSentinel, runtimeLog: runtimeLogSentinel },
    });
    expect(await source.listTaskStates()).toHaveLength(2);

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
    expect(manifest.schemaVersion).toBe("2.1.0");
    expect(manifest.entities.customResumes).toEqual([]);
    expect(Object.keys(unzipSync(bytes)).sort()).toEqual(["manifest.json", ...ENTITY_COLLECTION_KEYS.map(key => `entities/${key}.json`)].sort());
    for (const key of ENTITY_COLLECTION_KEYS) for (const entity of manifest.entities[key] ?? []) expect(entity.meta.schemaVersion).toBe("2.0.0");
    expect(manifest.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(Object.keys(manifest.entities).sort()).toEqual([...ENTITY_COLLECTION_KEYS].sort());
    expect(manifest.counts.resumes).toBe(1);
    expect(manifest.counts.jds).toBe(1);
    expect(manifest.counts.resumeVariants).toBe(1);
    expect(manifest.counts.applications).toBe(1);
    expect(manifest.counts.applicationEvents).toBe(1);
    expect(manifest.counts.questions).toBe(1);
    expect(manifest.counts.mockInterviewSessions).toBe(1);
    expect(manifest.counts.selfIntroDrafts).toBe(1);
    const archiveEntriesText = decodeBackupEntries(bytes);
    expect(archiveEntriesText).toContain("SYNTH_MASTER_T26_summary");
    expect(archiveEntriesText).toContain("SYNTH_JD_T26_body");
    expect(archiveEntriesText).toContain("SYNTH_APPLICATION_T26_note");
    expect(archiveEntriesText).not.toContain(apiKeySentinel);
    expect(archiveEntriesText).not.toContain(rawFileSentinel);
    expect(archiveEntriesText).not.toContain(temporaryAiSentinel);
    expect(archiveEntriesText).not.toContain(cacheSentinel);
    expect(archiveEntriesText).not.toContain(runtimeLogSentinel);
    expect(manifest.exclusions).toEqual([
      "apiKeys", "originalFiles", "caches", "temporaryAiResponses", "runtimeLogs",
    ]);

    const inspection = await inspectBackupZip(bytes);
    expect(inspection.valid).toBe(true);
    expect(inspection.issues).toEqual([]);

    const restored = await restoreBackupZip(target, bytes, { mode: "replace" });
    expect(restored.integrity.valid).toBe(true);

    const restoredMaster = await target.get("resumes", createdMaster.entity.meta.id);
    const restoredJd = await target.get("jds", createdJd.entity.meta.id);
    const restoredVariant = await target.get("resumeVariants", createdVariant.entity.meta.id);
    const restoredApplication = await target.get("applications", createdApplication.entity.meta.id);
    const restoredEvent = await target.get("applicationEvents", createdEvent.entity.meta.id);
    const restoredSession = await target.get("mockInterviewSessions", createdSession.entity.meta.id);
    const restoredQuestion = await target.get("questions", createdQuestion.entity.meta.id);
    const restoredSelfIntro = await target.get("selfIntroDrafts", createdSelfIntro.entity.meta.id);
    const sessionDetails = restoredSession as (MockInterviewSession & {
      turns: { question: string; answer: string | null }[];
      promptVersion: string | null;
    }) | undefined;
    const questionDetails = restoredQuestion as (Question & { fullAnswer: string }) | undefined;
    const selfIntroDetails = restoredSelfIntro as (SelfIntroDraft & {
      content: string;
      targetDurationSec: number;
    }) | undefined;
    const eventDetails = restoredEvent as (ApplicationEvent & { note: string }) | undefined;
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
    expect(restoredApplication?.customFields).toEqual({ interviewRound: "SYNTH_CUSTOM_FIELD_T26", referral: true });
    expect(restoredEvent?.meta.id).toBe(createdEvent.entity.meta.id);
    expect(restoredEvent?.applicationId).toBe(restoredApplication?.meta.id);
    expect(eventDetails?.note).toBe("SYNTH_APP_EVENT_T26_note");
    expect(restoredSession?.meta.id).toBe(createdSession.entity.meta.id);
    expect(restoredSession?.jdId).toBe(restoredJd?.meta.id);
    expect(restoredSession?.resumeId).toBe(restoredMaster?.meta.id);
    expect(restoredSession?.applicationId).toBe(restoredApplication?.meta.id);
    expect(sessionDetails?.turns[0]?.question).toBe("SYNTH_SESSION_T26_question");
    expect(sessionDetails?.turns[0]?.answer).toBe("SYNTH_SESSION_T26_answer");
    expect(sessionDetails?.promptVersion).toBe("pre-uat-t26");
    expect(restoredQuestion?.meta.id).toBe(createdQuestion.entity.meta.id);
    expect(restoredQuestion?.jdId).toBe(restoredJd?.meta.id);
    expect(restoredQuestion?.mockInterviewSessionId).toBe(restoredSession?.meta.id);
    expect(questionDetails?.fullAnswer).toBe("SYNTH_QUESTION_T26_answer");
    expect(restoredSelfIntro?.meta.id).toBe(createdSelfIntro.entity.meta.id);
    expect(restoredSelfIntro?.resumeId).toBe(restoredMaster?.meta.id);
    expect(restoredSelfIntro?.jdId).toBe(restoredJd?.meta.id);
    expect(selfIntroDetails?.content).toBe("SYNTH_SELF_INTRO_T26_body");
    expect(selfIntroDetails?.targetDurationSec).toBe(90);
    expect(restoredSelfIntro?.meta.schemaVersion).toBe("2.0.0");
    expect(restoredSelfIntro?.meta.revision).toBe(createdSelfIntro.entity.meta.revision);
    expect(await target.count("resumes")).toBe(1);
    expect(await target.count("jds")).toBe(1);
    expect(await target.count("resumeVariants")).toBe(1);
    expect(await target.count("applications")).toBe(1);
    expect(await target.count("applicationEvents")).toBe(1);
    expect(await target.count("questions")).toBe(1);
    expect(await target.count("mockInterviewSessions")).toBe(1);
    expect(await target.count("selfIntroDrafts")).toBe(1);
    expect(await target.listTaskStates()).toEqual([]);
  });
});
