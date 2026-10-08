import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { assertValid } from "@jdlens/contract-client";
import type { Application, ApplicationEvent, JD, MockInterviewSession, Question, Resume, ResumeVariant, SelfIntroDraft } from "@jdlens/contract-client/generated";

// These are schema-checked synthetic seeds, not API-generated assets. A09's
// separate real API chain must pass independently before it can claim coverage.
export const KEY = "SYNTH_GRAPH_KEY_3f719a";
export const MARKERS = {
  master: "SYNTH_GRAPH_MASTER_BODY", variant: "SYNTH_GRAPH_VARIANT_BODY",
  jd: "SYNTH_GRAPH_JD_BODY", note: "SYNTH_GRAPH_APPLICATION_NOTE",
  custom: "SYNTH_GRAPH_CUSTOM_VALUE", question: "SYNTH_GRAPH_QUESTION",
  answer: "SYNTH_GRAPH_TURN_ANSWER", intro: "SYNTH_GRAPH_INTRO_BODY",
  task: "SYNTH_GRAPH_TEMP_REQUEST_NOT_FOR_EXPORT",
};
export const STORES = ["resumes", "resumeVariants", "jds", "applications", "applicationEvents", "questions", "selfIntroDrafts", "mockInterviewSessions", "activities", "viewConfigs"] as const;
export type Store = typeof STORES[number];
type Entity = { meta: { id: string; revision: number; createdAt: string; updatedAt: string } } & Record<string, unknown>;
export type Snapshot = Record<Store, Entity[]>;
const schema: Record<Store, string> = {
  resumes: "Resume", resumeVariants: "ResumeVariant", jds: "JD", applications: "Application",
  applicationEvents: "ApplicationEvent", questions: "Question", selfIntroDrafts: "SelfIntroDraft",
  mockInterviewSessions: "MockInterviewSession", activities: "Activity", viewConfigs: "ViewConfig",
};
const now = "2026-10-08T02:00:00.000Z";
const meta = () => ({ id: randomUUID(), schemaVersion: "2.0.0" as const, revision: 1, createdAt: now, updatedAt: now, archivedAt: null });

export function makeBaseGraph() {
  const master = JSON.parse(readFileSync(new URL("../../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", import.meta.url), "utf8")) as Resume;
  master.meta = meta(); master.name = "图谱合成母版";
  master.content.basics.summary = MARKERS.master;
  master.presentation.templateId = "inkline-ats";
  for (const items of [master.content.work, master.content.education, master.content.skills]) for (const item of items) item.itemId = randomUUID();
  const jd = JSON.parse(readFileSync(new URL("../../../packages/contracts/fixtures/v2/common/jd-complete.json", import.meta.url), "utf8")) as JD;
  jd.meta = meta(); jd.rawText = MARKERS.jd; jd.company = "图谱合成公司"; jd.title = "图谱合成岗位";
  jd.evidence = []; jd.parseStatus = "raw";
  const variant: ResumeVariant = {
    meta: meta(), parentResumeId: master.meta.id, targetJdId: jd.meta.id, name: "图谱合成定向版本",
    content: structuredClone(master.content), presentation: structuredClone(master.presentation),
    generationMeta: { generatedAt: now, providerId: "synthetic-seed", model: "synthetic-seed", promptVersion: "graph-seed-v1", strategySummary: "Schema 合法合成 seed，非 API 生成", sourceResumeVersion: "1" },
    acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "seed-v7", exportHistory: [{ exportedAt: now, format: "text" }],
  };
  variant.content.basics.summary = MARKERS.variant;
  assertValid("Resume", master); assertValid("JD", jd); assertValid("ResumeVariant", variant);
  return { master, jd, variant };
}
export type BaseGraph = ReturnType<typeof makeBaseGraph>;

export function makeInterviewGraph(base: BaseGraph, applicationId: string) {
  const session: MockInterviewSession = {
    meta: meta(), jdId: base.jd.meta.id, resumeId: base.master.meta.id, applicationId,
    interviewType: "behavioral", difficulty: "medium", plannedQuestionCount: 3, status: "active",
    turns: [{ turnId: randomUUID(), question: MARKERS.question, answer: MARKERS.answer, feedback: "合成反馈", askedAt: now, answeredAt: now }],
    report: null, providerId: null, model: null, promptVersion: "graph-seed-v1",
  };
  const question: Question = {
    meta: meta(), question: MARKERS.question, answerOutline: "合成答题提纲", fullAnswer: MARKERS.answer,
    category: "behavioral", tags: ["synthetic"], difficulty: "medium", mastery: "learning", lastReviewedAt: now,
    source: "mock_interview", jdId: base.jd.meta.id, mockInterviewSessionId: session.meta.id,
  };
  const intro: SelfIntroDraft = {
    meta: meta(), resumeId: base.master.meta.id, jdId: base.jd.meta.id, language: "zh-CN", targetDurationSec: 90,
    tone: "简洁专业", focus: ["TypeScript"], content: MARKERS.intro, evidenceRefs: [],
  };
  assertValid("MockInterviewSession", session); assertValid("Question", question); assertValid("SelfIntroDraft", intro);
  return { session, question, intro };
}

export async function putSeeds(page: Page, payload: Record<string, unknown[]>) {
  await waitForStores(page);
  await page.evaluate(async (payload) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(Object.keys(payload), "readwrite");
        for (const [store, entities] of Object.entries(payload)) for (const raw of entities) {
          const entity = raw as { meta?: object };
          tx.objectStore(store).put({ ...entity, ...entity.meta, ...(store === "jds" ? { sourceUrlHash: "" } : {}) });
        }
        tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, payload);
}

export async function readGraph(page: Page): Promise<Snapshot> {
  await waitForStores(page);
  const snapshot = await page.evaluate(async (stores) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<Record<string, unknown[]>>((resolve, reject) => {
        const tx = db.transaction(stores, "readonly");
        const reads = stores.map((store) => [store, tx.objectStore(store).getAll()] as const);
        tx.oncomplete = () => resolve(Object.fromEntries(reads.map(([store, request]) => [store, request.result.map((row) => {
          const entity = { ...row };
          for (const key of ["id", "schemaVersion", "revision", "createdAt", "updatedAt", "archivedAt", "sourceUrlHash"]) delete entity[key];
          return entity;
        }).sort((a, b) => a.meta.id.localeCompare(b.meta.id))])));
        tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, [...STORES]) as Snapshot;
  for (const store of STORES) for (const entity of snapshot[store]) assertValid(schema[store]!, entity);
  return snapshot;
}

async function waitForStores(page: Page) {
  await expect.poll(() => page.evaluate(async (stores) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try { return stores.every((store) => db.objectStoreNames.contains(store)); } finally { db.close(); }
  }, [...STORES]), { timeout: 15000 }).toBe(true);
}

export function graphCounts(snapshot: Snapshot) {
  return Object.fromEntries(STORES.map((store) => [store, snapshot[store].length]));
}

// Undo creates fresh revision/timestamps; retain original IDs/schema/content,
// including stable item IDs, embedded timeline IDs and all relationship fields.
export function semanticGraph(snapshot: Snapshot) {
  return JSON.parse(JSON.stringify(snapshot, (key, value) => ["revision", "createdAt", "updatedAt"].includes(key) ? undefined : value));
}

export function assertRelations(snapshot: Snapshot) {
  const has = (store: Store, id: unknown) => snapshot[store].some((row) => row.meta.id === id);
  for (const row of snapshot.resumeVariants) { expect(has("resumes", row.parentResumeId)).toBe(true); expect(has("jds", row.targetJdId)).toBe(true); }
  for (const row of snapshot.applications) {
    if (row.jdId) expect(has("jds", row.jdId)).toBe(true);
    if (row.resumeVariantId) expect(has("resumeVariants", row.resumeVariantId)).toBe(true);
  }
  for (const row of snapshot.applicationEvents) expect(has("applications", row.applicationId)).toBe(true);
  for (const row of snapshot.mockInterviewSessions) {
    expect(has("resumes", row.resumeId)).toBe(true); expect(has("jds", row.jdId)).toBe(true);
    if (row.applicationId) expect(has("applications", row.applicationId)).toBe(true);
  }
  for (const row of snapshot.selfIntroDrafts) { expect(has("resumes", row.resumeId)).toBe(true); if (row.jdId) expect(has("jds", row.jdId)).toBe(true); }
  for (const row of snapshot.questions) { if (row.jdId) expect(has("jds", row.jdId)).toBe(true); if (row.mockInterviewSessionId) expect(has("mockInterviewSessions", row.mockInterviewSessionId)).toBe(true); }
}

export function applicationAndEvent(snapshot: Snapshot) {
  const application = snapshot.applications[0] as unknown as Application;
  const event = snapshot.applicationEvents[0] as unknown as ApplicationEvent;
  expect(application).toBeTruthy(); expect(event).toBeTruthy();
  return { application, event };
}
