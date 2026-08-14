/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
