/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
