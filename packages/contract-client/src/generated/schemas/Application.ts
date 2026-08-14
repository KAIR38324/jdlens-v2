/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface Application {
  meta: EntityMeta;
  company: string;
  position: string;
  location: string | null;
  salary: SalaryRange | null;
  source: string | null;
  url: string | null;
  jdId: string | null;
  resumeVariantId: string | null;
  /**
   * @minItems 0
   * @maxItems 2
   */
  linkedAssetSnapshots:
    | []
    | [
        {
          assetType: "jd" | "resumeVariant" | "unknown";
          assetId: string;
          deleted: boolean;
          title: string;
          company: string | null;
          capturedAt: string;
        }
      ]
    | [
        {
          assetType: "jd" | "resumeVariant" | "unknown";
          assetId: string;
          deleted: boolean;
          title: string;
          company: string | null;
          capturedAt: string;
        },
        {
          assetType: "jd" | "resumeVariant" | "unknown";
          assetId: string;
          deleted: boolean;
          title: string;
          company: string | null;
          capturedAt: string;
        }
      ];
  status: "saved" | "applied" | "assessment" | "interview" | "offer" | "rejected" | "withdrawn" | "unknown";
  appliedAt: string | null;
  nextStepAt: string | null;
  nextStepType: string | null;
  priority: "low" | "medium" | "high" | "unknown";
  contactName: string | null;
  contactRole: string | null;
  contactInfo: string | null;
  notes: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  tags: string[];
  customFields: {
    [k: string]: string | number | boolean | null;
  };
  /**
   * @minItems 0
   * @maxItems 1000
   */
  events: ApplicationEvent[];
}
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
export interface SalaryRange {
  minimum?: number | null;
  maximum?: number | null;
  currency: string;
  period: "hour" | "day" | "month" | "year" | "unknown";
}
export interface ApplicationEvent {
  meta: EntityMeta;
  applicationId: string;
  type:
    "created" | "status_changed" | "assessment" | "interview" | "follow_up" | "offer" | "note" | "custom" | "unknown";
  occurredAt: string;
  title: string;
  note: string;
  fromStatus: string | null;
  toStatus: string | null;
  source: "manual" | "derived" | "unknown";
}
