/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type ProviderInvocation = {
  [k: string]: unknown;
} & {
  providerId: "kimi" | "deepseek" | "qwen" | "glm" | "custom" | "unknown";
  baseUrl?: string;
  model: string;
  parameters?: {
    [k: string]: string | number | boolean | null;
  };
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

export interface InterviewReportRequest {
  provider: ProviderInvocation;
  outputLanguage: "zh-CN" | "en-US";
  promptVersion?: string;
  input: {
    sessionId: string;
    partial: boolean;
    jd: {
      id: string;
      title: string;
      company: string;
      rawText: string;
      /**
       * @minItems 0
       * @maxItems 100
       */
      responsibilities?: string[];
      /**
       * @minItems 0
       * @maxItems 100
       */
      requirements?: string[];
      /**
       * @minItems 0
       * @maxItems 100
       */
      preferredQualifications?: string[];
      /**
       * @minItems 0
       * @maxItems 200
       */
      hardSkills?: string[];
      /**
       * @minItems 0
       * @maxItems 200
       */
      softSkills?: string[];
      /**
       * @minItems 0
       * @maxItems 50
       */
      education?: string[];
      experienceYears?: ExperienceYearsRange | null;
      /**
       * @minItems 0
       * @maxItems 50
       */
      languageRequirements?: string[];
      /**
       * @minItems 0
       * @maxItems 200
       */
      keywords?: string[];
    };
    resumeFacts: string;
    /**
     * @minItems 1
     * @maxItems 100
     */
    turns: [MockInterviewTurn, ...MockInterviewTurn[]];
  };
}
export interface MockInterviewTurn {
  turnId: string;
  question: string;
  answer: string | null;
  feedback: string | null;
  askedAt: string;
  answeredAt: string | null;
}
