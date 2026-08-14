/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface Question {
  meta: EntityMeta;
  question: string;
  answerOutline: string;
  fullAnswer: string;
  category: "behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown";
  /**
   * @minItems 0
   * @maxItems 100
   */
  tags: string[];
  difficulty: "easy" | "medium" | "hard" | "unknown";
  mastery: "not-started" | "learning" | "mastered" | "unknown";
  lastReviewedAt: string | null;
  source: "manual" | "ai" | "mock_interview" | "unknown";
  jdId: string | null;
  mockInterviewSessionId: string | null;
}
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
