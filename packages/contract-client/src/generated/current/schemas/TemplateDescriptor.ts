/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface TemplateDescriptor {
  id: string;
  version: string;
  name: string;
  /**
   * @minItems 1
   * @maxItems 4
   */
  supportedLanguages:
    | ["zh-CN" | "en-US" | "mixed" | "unknown"]
    | ["zh-CN" | "en-US" | "mixed" | "unknown", "zh-CN" | "en-US" | "mixed" | "unknown"]
    | [
        "zh-CN" | "en-US" | "mixed" | "unknown",
        "zh-CN" | "en-US" | "mixed" | "unknown",
        "zh-CN" | "en-US" | "mixed" | "unknown"
      ]
    | [
        "zh-CN" | "en-US" | "mixed" | "unknown",
        "zh-CN" | "en-US" | "mixed" | "unknown",
        "zh-CN" | "en-US" | "mixed" | "unknown",
        "zh-CN" | "en-US" | "mixed" | "unknown"
      ];
  /**
   * @minItems 1
   * @maxItems 20
   */
  scenarios:
    | [
        | "ats"
        | "engineering"
        | "consulting"
        | "campus-academic"
        | "creative-product"
        | "international-bilingual"
        | "unknown"
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ]
    | [
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        ),
        (
          | "ats"
          | "engineering"
          | "consulting"
          | "campus-academic"
          | "creative-product"
          | "international-bilingual"
          | "unknown"
        )
      ];
  /**
   * @minItems 1
   * @maxItems 2
   */
  supportedPaper: ["A4" | "Letter"] | ["A4" | "Letter", "A4" | "Letter"];
  rendererVersion: string;
  designRationale: string;
  columns: 1 | 2;
  density: "low" | "medium" | "high" | "unknown";
  atsRisk: "low" | "medium" | "high" | "unknown";
}
