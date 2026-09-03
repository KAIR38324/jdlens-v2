export type AuditEvent = Readonly<{
  requestId: string;
  capability: "API-01" | "API-02" | "API-03" | "API-04" | "API-05" | "API-06" | "API-07" | "API-08" | "API-09" | "API-10" | "API-11" | "API-12";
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

/** The only deployment-visible logging adapter. It receives an explicitly typed
 * allowlist rather than request/response objects, making accidental body, key,
 * URL, IP, and provider-error logging impossible at this boundary. */
export class JsonAuditSink implements AuditSink {
  constructor(private readonly emit: (line: string) => void = (line) => process.stdout.write(`${line}\n`)) {}

  write(event: AuditEvent): void {
    const line = JSON.stringify({
      requestId: event.requestId,
      capability: event.capability,
      status: event.status,
      durationMs: event.durationMs,
      ...(event.errorCode ? { errorCode: event.errorCode } : {}),
      ...(event.providerId ? { providerId: event.providerId } : {}),
      ...(event.model ? { model: event.model } : {}),
      ...(event.promptVersion ? { promptVersion: event.promptVersion } : {}),
      ...(event.streamEventCount !== undefined ? { streamEventCount: event.streamEventCount } : {}),
      ...(event.requestBytes !== undefined ? { requestBytes: event.requestBytes } : {}),
      ...(event.responseBytes !== undefined ? { responseBytes: event.responseBytes } : {}),
      ...(event.tempBytesReleased !== undefined ? { tempBytesReleased: event.tempBytesReleased } : {}),
    });
    this.emit(line);
  }
}

export type MetricObservation = Readonly<{ capability: AuditEvent["capability"]; status: number; durationMs: number; errorCode?: string }>;
export interface MetricsSink { observe(observation: MetricObservation): void; }
export const noOpMetricsSink: MetricsSink = { observe: () => undefined };

/** Small in-process, low-cardinality metric registry. Deployments can scrape or
 * adapt these values without attaching request data to an external telemetry SDK. */
export class InMemoryMetrics implements MetricsSink {
  private readonly requests = new Map<string, number>();
  private readonly durations = new Map<string, number[]>();

  observe(observation: MetricObservation): void {
    const key = `${observation.capability}|${observation.status}|${observation.errorCode ?? "none"}`;
    this.requests.set(key, (this.requests.get(key) ?? 0) + 1);
    const durationKey = `${observation.capability}|${observation.status}`;
    const bucket = this.durations.get(durationKey) ?? [];
    if (bucket.length < 10_000) bucket.push(observation.durationMs);
    this.durations.set(durationKey, bucket);
  }

  snapshot(): Readonly<{ requests: Readonly<Record<string, number>>; durations: Readonly<Record<string, readonly number[]>> }> {
    return { requests: Object.fromEntries(this.requests), durations: Object.fromEntries([...this.durations].map(([key, values]) => [key, [...values]])) };
  }
}
