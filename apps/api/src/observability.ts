export type AuditEvent = Readonly<{
  requestId: string;
  capability: "API-01" | "API-02" | "API-03" | "API-04" | "API-05" | "API-06" | "API-07" | "API-08";
  status: number;
  durationMs: number;
  errorCode?: string;
  providerId?: string;
  model?: string;
  promptVersion?: string;
  streamEventCount?: number;
  requestBytes?: number;
  responseBytes?: number;
  tempBytesReleased?: number;
}>;

export interface AuditSink {
  write(event: AuditEvent): void;
}

export const noOpAuditSink: AuditSink = { write: () => undefined };
