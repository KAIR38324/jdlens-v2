/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Generated taskStates.kind=assemblyTask payload. The first draft fixes taskId/resultId and can persist blank name, no mother and empty selection. Active stages require complete inputs. Failed/cancelled preserve even incomplete forms; no private draft DTO or second store. Commit is CAS atomic with entity/index and source check. Key/raw responses/tasks excluded from backup.
 */
export type ResumeAssemblyTask =
  | {
      taskId: string;
      resultId: string;
      stage: "draft";
      inputRevision: number;
      source?: ResumeAssemblySource;
      sourceContentSnapshot?: ResumeContent;
      sourcePresentationSnapshot?: ResumePresentation;
      snapshotId: string;
      selectedContentSnapshot?: ResumeContent;
      selection?: ResumeAssemblySelection;
      name?: string;
      language?: "zh-CN" | "en-US" | "mixed" | "unknown";
      presentation?: ResumePresentation;
      direction?: ResumeAssemblyDirection;
      method?: "facts" | "direction-ai";
      sourceRevisionDecision?: "unchanged" | "use-captured" | "reload-required";
      request?: ResumeAssemblyRequestIdentity;
      validatedResult?: CustomResume;
      commit?: ResumeAssemblyCommit;
      error?: ErrorObject;
      cancelledAt?: string;
      updatedAt: string;
      expiresAt: string;
    }
  | {
      [k: string]: unknown;
    }
  | {
      taskId: string;
      resultId: string;
      stage: "failed";
      inputRevision: number;
      source?: ResumeAssemblySource;
      sourceContentSnapshot?: ResumeContent;
      sourcePresentationSnapshot?: ResumePresentation;
      snapshotId: string;
      selectedContentSnapshot?: ResumeContent;
      selection?: ResumeAssemblySelection;
      name?: string;
      language?: "zh-CN" | "en-US" | "mixed" | "unknown";
      presentation?: ResumePresentation;
      direction?: ResumeAssemblyDirection;
      method?: "facts" | "direction-ai";
      sourceRevisionDecision?: "unchanged" | "use-captured" | "reload-required";
      request?: ResumeAssemblyRequestIdentity;
      validatedResult?: CustomResume;
      commit?: ResumeAssemblyCommit;
      error: ErrorObject;
      cancelledAt?: string;
      updatedAt: string;
      expiresAt: string;
    }
  | {
      taskId: string;
      resultId: string;
      stage: "cancelled";
      inputRevision: number;
      source?: ResumeAssemblySource;
      sourceContentSnapshot?: ResumeContent;
      sourcePresentationSnapshot?: ResumePresentation;
      snapshotId: string;
      selectedContentSnapshot?: ResumeContent;
      selection?: ResumeAssemblySelection;
      name?: string;
      language?: "zh-CN" | "en-US" | "mixed" | "unknown";
      presentation?: ResumePresentation;
      direction?: ResumeAssemblyDirection;
      method?: "facts" | "direction-ai";
      sourceRevisionDecision?: "unchanged" | "use-captured" | "reload-required";
      request?: ResumeAssemblyRequestIdentity;
      validatedResult?: CustomResume;
      commit?: ResumeAssemblyCommit;
      error?: ErrorObject;
      cancelledAt: string;
      updatedAt: string;
      expiresAt: string;
    };
export type PartialDate = {
  [k: string]: unknown;
} & {
  year: number;
  month?: number;
  day?: number;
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
/**
 * JSON-only API-13. Suggestions may send necessary mother facts. Rewrite sends only selected original content and necessary facts; no full business library, JD, credentials or unselected cards. requestId is the existing X-Request-Id header.
 */
export type ResumeComposeRequest =
  | {
      mode: "selection-suggestions";
      provider: ProviderInvocation;
      outputLanguage: "zh-CN" | "en-US";
      promptVersion?: string;
      input: {
        assemblyTaskId: string;
        resultId: string;
        inputRevision: number;
        source: ResumeAssemblySource;
        snapshotId: string;
        snapshot: ResumeContent;
        direction: ResumeAssemblyDirection;
        /**
         * @minItems 1
         * @maxItems 630
         */
        availableItems: [ResumeAssemblyItemBinding, ...ResumeAssemblyItemBinding[]];
      };
    }
  | {
      mode: "rewrite";
      provider: ProviderInvocation;
      outputLanguage: "zh-CN" | "en-US";
      promptVersion?: string;
      input: {
        assemblyTaskId: string;
        resultId: string;
        inputRevision: number;
        source: ResumeAssemblySource;
        snapshotId: string;
        snapshot: ResumeContent;
        direction: ResumeAssemblyDirection;
        selection: ResumeAssemblySelection & {
          /**
           * @minItems 1
           */
          items?: [unknown, ...unknown[]];
          [k: string]: unknown;
        };
        /**
         * @minItems 1
         * @maxItems 1000
         */
        allowedTargets: [ResumeAssemblyAllowedTarget, ...ResumeAssemblyAllowedTarget[]];
      };
    };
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
/**
 * Only summary and existing bullet string leaves may be rewritten. Names, roles/titles, institutions, dates, details, keywords and numeric relationships are protected facts, never targets.
 */
export type ResumeAssemblyFieldMapping =
  | {
      locator: {
        kind: "summary";
      };
      sourceFieldPath: "/basics/summary";
      snapshotFieldPath: "/basics/summary";
      targetFieldPath: "/basics/summary";
    }
  | {
      locator: {
        kind: "item";
        category: "work";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "projects";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "education";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "skills";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "certifications";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "awards";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "languages";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "customSections";
        sectionId: string;
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    };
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

/**
 * Identity of the factual mother at capture. sourceResumeVersion is its integer CAS revision, not a contract version.
 */
export interface ResumeAssemblySource {
  resumeId: string;
  sourceResumeVersion: number;
  sourceSchemaVersion: "2.0.0" | "2.1.0";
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
/**
 * User-supplied expression context, never evidence of a fact or a JD requirement.
 */
export interface ResumeAssemblyDirection {
  functionCategory: string;
  role: string;
  industry?: string;
}
export interface ResumeAssemblyRequestIdentity {
  requestId: string;
  retryOfRequestId: string | null;
  inputRevision: number;
  snapshotId: string;
  startedAt: string;
  status: "active" | "completed" | "cancelled" | "invalidated";
  requestSnapshot: ResumeComposeRequest & {
    mode?: "rewrite";
    [k: string]: unknown;
  };
}
/**
 * Unique targetId binds exactly one allowed mapping and its immutable snapshot originalText. Unknown, duplicate, overlapping or unselected targets fail before provider invocation.
 */
export interface ResumeAssemblyAllowedTarget {
  targetId: string;
  mapping: ResumeAssemblyFieldMapping;
  originalText: string;
}
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
export interface ResumeAssemblyCommit {
  commitId: string;
  resultId: string;
  inputRevision: number;
  committedAt: string;
}
export interface ErrorObject {
  code: string;
  message: string;
  retryable: boolean;
  /**
   * @minItems 0
   * @maxItems 50
   */
  details: ErrorDetail[];
}
export interface ErrorDetail {
  path?: string | null;
  reason: string;
  limit?: number | string | null;
  stage?: string | null;
  upstreamCategory?: string | null;
  upstreamStatusClass?:
    ("4xx" | "5xx" | "timeout" | "tls" | "dns" | "connection" | "content-type" | "too-large" | "unknown") | null;
  retryAfterSeconds?: number | null;
}
