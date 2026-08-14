export type AuditEvent = Readonly<{
  requestId: string;
  capability: "API-02";
  status: number;
  durationMs: number;
  errorCode?: string;
  providerId?: string;
  model?: string;
  promptVersion?: string;
  streamEventCount?: number;
}>;

export interface AuditSink {
  write(event: AuditEvent): void;
}

export const noOpAuditSink: AuditSink = { write: () => undefined };
