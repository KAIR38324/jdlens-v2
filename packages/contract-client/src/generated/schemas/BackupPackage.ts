/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type PartialDate = {
  [k: string]: unknown;
} & {
  year: number;
  month?: number;
  day?: number;
};
export type ExperienceYearsRange = (
  | {
      minimumYears: number;
      [k: string]: unknown;
    }
  | {
      maximumYears: number;
      [k: string]: unknown;
    }
  | {
      rawText: string;
      [k: string]: unknown;
    }
) & {
  minimumYears: number | null;
  maximumYears: number | null;
  rawText: string | null;
};
export type EvidenceRef = (
  | {
      quote: unknown;
      [k: string]: unknown;
    }
  | {
      range: unknown;
      [k: string]: unknown;
    }
) & {
  entityType:
    | "resume"
    | "resumeVariant"
    | "jd"
    | "application"
    | "question"
    | "selfIntro"
    | "interviewTurn"
    | "sourceText"
    | "unknown";
  entityId: string;
  itemId?: string | null;
  fieldPath: string;
  quote?: string | null;
  range?: {
    start: number;
    end: number;
    unit: "unicodeCodePoint";
  } | null;
};

export interface BackupPackage {
  schemaVersion: string;
  appVersion: string;
  exportedAt: string;
  source: string;
  entities: {
    /**
     * @minItems 0
     * @maxItems 10000
     */
    resumes: Resume[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    resumeVariants: ResumeVariant[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    jds: JD[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    applications: Application[];
    /**
     * @minItems 0
     * @maxItems 100000
     */
    applicationEvents: ApplicationEvent[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    questions: Question[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    selfIntroDrafts: SelfIntroDraft[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    mockInterviewSessions: MockInterviewSession[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    activities: Activity[];
    /**
     * @minItems 0
     * @maxItems 10000
     */
    viewConfigs: ViewConfig[];
  };
  counts: {
    [k: string]: string | number | boolean | null;
  };
  dependencyCheck: {
    valid: boolean;
    /**
     * @minItems 0
     * @maxItems 10000
     */
    issues: string[];
  };
  checksum: string;
  /**
   * @minItems 5
   * @maxItems 5
   */
  exclusions: [
    "apiKeys" | "originalFiles" | "caches" | "temporaryAiResponses" | "runtimeLogs",
    "apiKeys" | "originalFiles" | "caches" | "temporaryAiResponses" | "runtimeLogs",
    "apiKeys" | "originalFiles" | "caches" | "temporaryAiResponses" | "runtimeLogs",
    "apiKeys" | "originalFiles" | "caches" | "temporaryAiResponses" | "runtimeLogs",
    "apiKeys" | "originalFiles" | "caches" | "temporaryAiResponses" | "runtimeLogs"
  ];
}
export interface Resume {
  meta: EntityMeta;
  name: string;
  language: "zh-CN" | "en-US" | "mixed" | "unknown";
  /**
   * @minItems 0
   * @maxItems 20
   */
  targetRoles:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];
  content: ResumeContent;
  presentation: ResumePresentation;
  completeness: number;
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
  lastCheckedAt: string | null;
  status: "active" | "archived" | "unknown";
}
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
export interface ResumeContent {
  basics: {
    fullName: string;
    headline?: string;
    email?: string | null;
    phone?: string | null;
    location?: string | null;
    summary: string;
    /**
     * @minItems 0
     * @maxItems 30
     */
    links?: {
      label: string;
      url: string;
    }[];
  };
  /**
   * @minItems 0
   * @maxItems 20
   */
  targetRoles?:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];
  /**
   * @minItems 0
   * @maxItems 100
   */
  work: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  projects: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  education: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  skills: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  certifications?: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  awards?: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 30
   */
  languages?: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 30
   */
  customSections?: {
    sectionId: string;
    title: string;
    /**
     * @minItems 0
     * @maxItems 100
     */
    items: {
      itemId: string;
      title: string;
      subtitle?: string;
      startDate?: PartialDate | null;
      endDate?: PartialDate | null;
      current?: boolean;
      /**
       * @minItems 0
       * @maxItems 100
       */
      bullets: string[];
      /**
       * @minItems 0
       * @maxItems 100
       */
      keywords?: string[];
      details?: {
        [k: string]: string | number | boolean | null;
      };
    }[];
  }[];
}
export interface ResumePresentation {
  templateId: string;
  paper: "A4" | "Letter" | "unknown";
  appearance: {
    [k: string]: string | number | boolean | null;
  };
  /**
   * @minItems 0
   * @maxItems 50
   */
  sectionOrder: string[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  hiddenSections: string[];
}
export interface Warning {
  code:
    | "PARSE_FILE_ORDER_UNCERTAIN"
    | "CONTEXT_TRUNCATED"
    | "CAPABILITY_DEGRADED"
    | "FETCH_CONTENT_LOW_CONFIDENCE"
    | "STRUCTURE_PARTIAL"
    | "FACT_ITEM_DROPPED"
    | "PROVIDER_CAPABILITY_LIMITED"
    | "USAGE_UNAVAILABLE"
    | "PARTIAL_RESULT"
    | "NORMALIZATION_APPLIED";
  message: string;
  severity: "info" | "warning" | "review_required";
  path?: string | null;
  action?: string | null;
}
export interface ResumeVariant {
  meta: EntityMeta;
  parentResumeId: string;
  targetJdId: string;
  name: string;
  content: ResumeContent;
  presentation: ResumePresentation;
  generationMeta: {
    generatedAt: string;
    providerId: string;
    model: string;
    promptVersion: string;
    strategySummary: string;
    sourceResumeVersion: string;
  };
  /**
   * @minItems 0
   * @maxItems 500
   */
  acceptedChangeIds: string[];
  /**
   * @minItems 0
   * @maxItems 500
   */
  rejectedChangeIds: string[];
  versionLabel: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  exportHistory: {
    exportedAt: string;
    format: "pdf" | "text" | "unknown";
  }[];
}
export interface JD {
  meta: EntityMeta;
  title: string;
  company: string;
  location: string | null;
  sourceUrl: string | null;
  sourceType: "paste" | "url" | "extension" | "manual" | "unknown";
  employmentType: string | null;
  seniority: string | null;
  department: string | null;
  salaryRange: SalaryRange | null;
  rawText: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  responsibilities: string[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  requirements: string[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  preferredQualifications: string[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  hardSkills: string[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  softSkills: string[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  education: string[];
  experienceYears: ExperienceYearsRange | null;
  /**
   * @minItems 0
   * @maxItems 50
   */
  languageRequirements: string[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  keywords: string[];
  /**
   * @minItems 0
   * @maxItems 500
   */
  evidence: JdFieldEvidence[];
  parseStatus: "raw" | "analyzed" | "partial" | "failed" | "unknown";
  confidence: number;
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
}
export interface SalaryRange {
  minimum?: number | null;
  maximum?: number | null;
  currency: string;
  period: "hour" | "day" | "month" | "year" | "unknown";
}
export interface JdFieldEvidence {
  fieldPath: string;
  value?: unknown;
  confidence: number;
  source: "extracted" | "inferred" | "user" | "unavailable" | "unknown";
  evidenceText?: string | null;
  evidenceRange?: {
    start: number;
    end: number;
    unit: "unicodeCodePoint";
  } | null;
  unavailable: boolean;
}
export interface Application {
  meta: EntityMeta;
  company: string;
  position: string;
  location: string | null;
  salary: SalaryRange | null;
  source: string | null;
  url: string | null;
  jdId: string | null;
  resumeVariantId: string | null;
  /**
   * @minItems 0
   * @maxItems 2
   */
  linkedAssetSnapshots:
    | []
    | [
        {
          assetType: "jd" | "resumeVariant" | "unknown";
          assetId: string;
          deleted: boolean;
          title: string;
          company: string | null;
          capturedAt: string;
        }
      ]
    | [
        {
          assetType: "jd" | "resumeVariant" | "unknown";
          assetId: string;
          deleted: boolean;
          title: string;
          company: string | null;
          capturedAt: string;
        },
        {
          assetType: "jd" | "resumeVariant" | "unknown";
          assetId: string;
          deleted: boolean;
          title: string;
          company: string | null;
          capturedAt: string;
        }
      ];
  status: "saved" | "applied" | "assessment" | "interview" | "offer" | "rejected" | "withdrawn" | "unknown";
  appliedAt: string | null;
  nextStepAt: string | null;
  nextStepType: string | null;
  priority: "low" | "medium" | "high" | "unknown";
  contactName: string | null;
  contactRole: string | null;
  contactInfo: string | null;
  notes: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  tags: string[];
  customFields: {
    [k: string]: string | number | boolean | null;
  };
  /**
   * @minItems 0
   * @maxItems 1000
   */
  events: ApplicationEvent[];
}
export interface ApplicationEvent {
  meta: EntityMeta;
  applicationId: string;
  type:
    "created" | "status_changed" | "assessment" | "interview" | "follow_up" | "offer" | "note" | "custom" | "unknown";
  occurredAt: string;
  title: string;
  note: string;
  fromStatus: string | null;
  toStatus: string | null;
  source: "manual" | "derived" | "unknown";
}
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
export interface SelfIntroDraft {
  meta: EntityMeta;
  resumeId: string;
  jdId: string | null;
  language: "zh-CN" | "en-US" | "mixed" | "unknown";
  targetDurationSec: 30 | 60 | 90 | 180;
  tone: string;
  /**
   * @minItems 0
   * @maxItems 20
   */
  focus:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];
  content: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  evidenceRefs: EvidenceRef[];
}
export interface MockInterviewSession {
  meta: EntityMeta;
  jdId: string;
  resumeId: string;
  applicationId: string | null;
  interviewType: string;
  difficulty: "easy" | "medium" | "hard" | "unknown";
  plannedQuestionCount: number;
  status: "draft" | "active" | "completed" | "abandoned" | "unknown";
  /**
   * @minItems 0
   * @maxItems 100
   */
  turns: MockInterviewTurn[];
  report: InterviewReportResult | null;
  providerId: string | null;
  model: string | null;
  promptVersion: string | null;
}
export interface MockInterviewTurn {
  turnId: string;
  question: string;
  answer: string | null;
  feedback: string | null;
  askedAt: string;
  answeredAt: string | null;
}
export interface InterviewReportResult {
  partial: boolean;
  insufficientInformation: boolean;
  /**
   * @minItems 6
   * @maxItems 6
   */
  overallScores: [
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    }
  ];
  /**
   * @minItems 1
   * @maxItems 100
   */
  perTurn: [
    {
      turnId: string;
      /**
       * @minItems 1
       * @maxItems 6
       */
      scores:
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ];
      quotedAnswerExcerpt: string | null;
      /**
       * @minItems 0
       * @maxItems 20
       */
      actions:
        | []
        | [string]
        | [string, string]
        | [string, string, string]
        | [string, string, string, string]
        | [string, string, string, string, string]
        | [string, string, string, string, string, string]
        | [string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string, string, string, string]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ];
    },
    ...{
      turnId: string;
      /**
       * @minItems 1
       * @maxItems 6
       */
      scores:
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ];
      quotedAnswerExcerpt: string | null;
      /**
       * @minItems 0
       * @maxItems 20
       */
      actions:
        | []
        | [string]
        | [string, string]
        | [string, string, string]
        | [string, string, string, string]
        | [string, string, string, string, string]
        | [string, string, string, string, string, string]
        | [string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string, string, string]
        | [string, string, string, string, string, string, string, string, string, string, string, string, string]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ]
        | [
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string,
            string
          ];
    }[]
  ];
  /**
   * @minItems 0
   * @maxItems 50
   */
  strengths: string[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  risks: string[];
  /**
   * @minItems 1
   * @maxItems 100
   */
  actions: [string, ...string[]];
  /**
   * @minItems 0
   * @maxItems 50
   */
  recommendedQuestions: string[];
  hiringProbabilityIncluded: false;
}
export interface Activity {
  meta: EntityMeta;
  type: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
}
export interface ViewConfig {
  meta: EntityMeta;
  scope: "applications" | "resumes" | "jds" | "questions" | "interview" | "unknown";
  viewType: "table" | "board" | "calendar" | "statistics" | "unknown";
  name: string;
  filters: {
    [k: string]: string | number | boolean | null;
  };
  grouping: string | null;
  /**
   * @minItems 0
   * @maxItems 100
   */
  columns: {
    id: string;
    visible: boolean;
    width: number | null;
    frozen: "none" | "left" | "right";
  }[];
  density: "compact" | "comfortable" | "spacious";
  /**
   * @minItems 0
   * @maxItems 100
   */
  boardCardFields: string[];
  calendarRange: {
    startDate: string;
    endDate: string;
  } | null;
  /**
   * @minItems 0
   * @maxItems 20
   */
  sort:
    | []
    | [
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ]
    | [
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        },
        {
          field: string;
          direction: "asc" | "desc";
        }
      ];
}
