/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
