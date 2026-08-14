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

export interface WizardDraft {
  taskId: string;
  masterResumeName: string;
  language: "zh-CN" | "en-US" | "mixed" | "unknown";
  templateId: string;
  paper: "A4" | "Letter";
  currentStep: number;
  content: ResumeContent;
  expiresAt: string;
  updatedAt: string;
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
