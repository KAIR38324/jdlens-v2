/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
 * Unique targetId binds exactly one allowed mapping and its immutable snapshot originalText. Unknown, duplicate, overlapping or unselected targets fail before provider invocation.
 */
export interface ResumeAssemblyAllowedTarget {
  targetId: string;
  mapping: ResumeAssemblyFieldMapping;
  originalText: string;
}
