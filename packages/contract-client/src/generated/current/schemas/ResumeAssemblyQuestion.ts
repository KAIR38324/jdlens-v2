/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type ResumeAssemblyLocator =
  | {
      kind: "summary";
    }
  | {
      kind: "item";
      category: "work";
      itemId: string;
    }
  | {
      kind: "item";
      category: "projects";
      itemId: string;
    }
  | {
      kind: "item";
      category: "education";
      itemId: string;
    }
  | {
      kind: "item";
      category: "skills";
      itemId: string;
    }
  | {
      kind: "item";
      category: "certifications";
      itemId: string;
    }
  | {
      kind: "item";
      category: "awards";
      itemId: string;
    }
  | {
      kind: "item";
      category: "languages";
      itemId: string;
    }
  | {
      kind: "item";
      category: "customSections";
      sectionId: string;
      itemId: string;
    };

/**
 * Missing fact question only; never a text proposal or saved resume statement.
 */
export interface ResumeAssemblyQuestion {
  questionId: string;
  evidenceLevel: "E3";
  question: string;
  locator?: ResumeAssemblyLocator;
}
