import { readFileSync } from "node:fs";
import type { EntityCollection } from "@jdlens/domain";
import { emptyEntityCollection } from "@jdlens/domain";
import { FIXED_NOW, makeMeta } from "./helpers.js";

export const original20 = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2.1/backup-original-2.0.json", import.meta.url), "utf8"));
/** Synthetic, strict-schema-valid old business graph, one row of every type. */
export function legacyGraph(): EntityCollection {
  const graph = emptyEntityCollection();
  const meta = () => makeMeta({ revision: 7 });
  const resume = structuredClone(original20.entities.resumes[0]); resume.meta.revision = 7;
  const jd = { meta: meta(), title: "旧岗位", company: "旧公司", location: null, sourceUrl: "https://example.invalid/legacy", sourceType: "paste", employmentType: null, seniority: null, department: null, salaryRange: null, rawText: "完整旧岗位正文", responsibilities: [], requirements: [], preferredQualifications: [], hardSkills: [], softSkills: [], education: [], experienceYears: null, languageRequirements: [], keywords: [], evidence: [], parseStatus: "raw", confidence: 0, warnings: [] };
  const variant = { meta: meta(), parentResumeId: resume.meta.id, targetJdId: jd.meta.id, name: "旧定向版本", content: structuredClone(resume.content), presentation: structuredClone(resume.presentation), generationMeta: { generatedAt: FIXED_NOW, providerId: "kimi", model: "synthetic", promptVersion: "2.0.0-prompt.1", strategySummary: "原始策略", sourceResumeVersion: "v7" }, acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "v7", exportHistory: [] };
  const application = structuredClone(original20.entities.applications[0]); application.meta.revision = 7; application.jdId = jd.meta.id; application.resumeVariantId = variant.meta.id;
  const event = { meta: meta(), applicationId: application.meta.id, type: "note", occurredAt: FIXED_NOW, title: "旧事件", note: "保留旧正文", fromStatus: null, toStatus: null, source: "manual" };
  const session = { meta: meta(), jdId: jd.meta.id, resumeId: resume.meta.id, applicationId: application.meta.id, interviewType: "technical", difficulty: "medium", plannedQuestionCount: 3, status: "draft", turns: [], report: null, providerId: null, model: null, promptVersion: null };
  const question = { meta: meta(), question: "旧题目", answerOutline: "旧要点", fullAnswer: "旧答案", category: "technical", tags: ["legacy"], difficulty: "medium", mastery: "not-started", lastReviewedAt: null, source: "manual", jdId: jd.meta.id, mockInterviewSessionId: session.meta.id };
  const intro = { meta: meta(), resumeId: resume.meta.id, jdId: jd.meta.id, language: "zh-CN", targetDurationSec: 60, tone: "formal", focus: [], content: "旧自我介绍全文", evidenceRefs: [] };
  const activity = { meta: meta(), type: "entity.created", message: "旧活动", entityType: "resumes", entityId: resume.meta.id };
  const view = { meta: meta(), scope: "applications", viewType: "table", name: "旧视图", filters: {}, grouping: null, columns: [], density: "comfortable", boardCardFields: [], calendarRange: null, sort: [] };
  return { ...graph, resumes: [resume], resumeVariants: [variant], jds: [jd], applications: [application], applicationEvents: [event], mockInterviewSessions: [session], questions: [question], selfIntroDrafts: [intro], activities: [activity], viewConfigs: [view] } as EntityCollection;
}
