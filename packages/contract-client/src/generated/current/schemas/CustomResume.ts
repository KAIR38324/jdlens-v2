/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Independent full content/presentation asset. meta.id equals stable resultId; parentResumeId always resolves to Resume. sourceContentSnapshot contains selected original facts, including unchanged basics. Saved provenance is historical and never reapplied by array index after editing.
 */
export type CustomResume = {
  [k: string]: unknown;
} & {
  meta: EntityMeta & {
    schemaVersion?: "2.1.0";
    [k: string]: unknown;
  };
  name: string;
  language: "zh-CN" | "en-US" | "mixed" | "unknown";
  parentResumeId: string;
  sourceResumeVersion: number;
  selection: ResumeAssemblySelection & {
    /**
     * @minItems 1
     */
    items?: [unknown, ...unknown[]];
    [k: string]: unknown;
  };
  sourceContentSnapshot: ResumeContent;
  content: ResumeContent;
  presentation: ResumePresentation;
  direction?: ResumeAssemblyDirection;
  creationMeta: ResumeAssemblyCreationMeta;
  assemblyTaskId: string;
  resultId: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  exportHistory: {
    exportedAt: string;
    format: "pdf" | "text" | "unknown";
  }[];
};
/**
 * RFC6901 paths relative to ResumeContent. sourcePath resolves in captured mother, snapshotPath in immutable selected original request snapshot, targetPath in the initial result content.
 */
export type ResumeAssemblyItemBinding =
  | {
      locator: {
        kind: "item";
        category: "work";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "projects";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "education";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "skills";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "certifications";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "awards";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "languages";
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "customSections";
        sectionId: string;
        itemId: string;
      };
      sourcePath: string;
      snapshotPath: string;
      targetPath: string;
    };
export type PartialDate = {
  [k: string]: unknown;
} & {
  year: number;
  month?: number;
  day?: number;
};
/**
 * Facts creation has no fabricated provider/model. snapshotHash is SHA-256 of canonical UTF-8 sourceContentSnapshot (sorted object keys, preserved arrays, no whitespace). User clicks authorize the exact selection/direction; only validated E1/E2 expression may auto-save. Key is never part of metadata.
 */
export type ResumeAssemblyCreationMeta =
  | {
      method: "facts";
      generatedAt: string;
      authorizedAt: string;
      snapshotHash: string;
    }
  | {
      method: "direction-ai";
      generatedAt: string;
      authorizedAt: string;
      snapshotHash: string;
      requestId: string;
      providerId: string;
      model: string;
      promptVersion: string;
    };

export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
/**
 * Drafts may clear selection. Generation and saved assets require at least one non-basics card. Preserve original order. Selection changes allocate a fresh snapshotId and increment inputRevision; mappings are fixed before dispatch.
 */
export interface ResumeAssemblySelection {
  includeSummary: boolean;
  /**
   * @minItems 0
   * @maxItems 630
   */
  items: ResumeAssemblyItemBinding[];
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
/**
 * User-supplied expression context, never evidence of a fact or a JD requirement.
 */
export interface ResumeAssemblyDirection {
  functionCategory: string;
  role: string;
  industry?: string;
}
