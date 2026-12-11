import type { ApplicationQuery, CustomFieldDef } from "@jdlens/domain";

interface ApplicationPreviewOrigin {
  applicationId: string;
  variantId: string;
  query: ApplicationQuery;
  defs: CustomFieldDef[];
  config: { id: string; revision: number } | null;
  scrollY: number;
}

let departure: ApplicationPreviewOrigin | undefined;
let returning: ApplicationPreviewOrigin | undefined;

export function rememberApplicationPreview(origin: ApplicationPreviewOrigin): void {
  departure = origin;
}

export function returnFromApplicationPreview(applicationId: string, variantId: string): void {
  returning = departure?.applicationId === applicationId && departure.variantId === variantId ? departure : undefined;
  departure = undefined;
}

export function takeApplicationPreviewReturn(applicationId: string | null): ApplicationPreviewOrigin | undefined {
  const result = returning?.applicationId === applicationId ? returning : undefined;
  returning = undefined;
  return result;
}
