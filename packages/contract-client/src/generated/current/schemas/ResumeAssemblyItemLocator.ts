/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Identity is scoped by category and custom sectionId plus itemId. Duplicate IDs in unrelated legacy scopes remain legal; ambiguous selected scopes fail domain validation.
 */
export type ResumeAssemblyItemLocator =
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
