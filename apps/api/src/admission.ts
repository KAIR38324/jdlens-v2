import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "./errors.js";

export class RateLimitedError extends ApiError {
  constructor(public readonly retryAfterSeconds: number) { super("RATE_LIMITED"); }
}

type Bucket = { startedAt: number; count: number };
export const DEFAULT_MAX_TRACKED_CLIENTS = 20_000;

/** Bounded, process-local admission. Client addresses are salted before use as
 * keys, so neither observability nor the in-memory table retains plaintext IPs. */
export class RequestAdmission {
  private readonly buckets = new Map<string, Bucket>();
  private readonly salt = randomBytes(32);
  private activeAi = 0;

  constructor(private readonly options: Readonly<{ windowMs: number; maxRequests: number; aiConcurrency: number; maxTrackedClients?: number }>, private readonly now: () => number = Date.now) {
    const cap = options.maxTrackedClients ?? DEFAULT_MAX_TRACKED_CLIENTS;
    if (!Number.isSafeInteger(cap) || cap < 1) throw new Error("maxTrackedClients must be a positive integer");
  }

  private reclaimExpired(now: number): void {
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.startedAt < this.options.windowMs) break;
      this.buckets.delete(key);
    }
  }

  private overflowRetryAfterSeconds(now: number): number {
    const oldest = this.buckets.values().next().value as Bucket | undefined;
    return oldest
      ? Math.max(1, Math.ceil((this.options.windowMs - (now - oldest.startedAt)) / 1_000))
      : Math.max(1, Math.ceil(this.options.windowMs / 1_000));
  }

  admit(ip: string, ai: boolean): (() => void) | undefined {
    const now = this.now();
    const key = createHash("sha256").update(this.salt).update(ip).digest("base64url");
    const bucket = this.buckets.get(key);
    const isCurrent = bucket !== undefined && now - bucket.startedAt < this.options.windowMs;
    if (!isCurrent) {
      if (bucket) this.buckets.delete(key);
      this.reclaimExpired(now);
      if (this.buckets.size >= (this.options.maxTrackedClients ?? DEFAULT_MAX_TRACKED_CLIENTS)) {
        throw new RateLimitedError(this.overflowRetryAfterSeconds(now));
      }
    }
    const current = isCurrent ? bucket : { startedAt: now, count: 0 };
    if (current.count >= this.options.maxRequests) throw new RateLimitedError(Math.max(1, Math.ceil((this.options.windowMs - (now - current.startedAt)) / 1_000)));
    current.count += 1;
    this.buckets.set(key, current);
    if (!ai) return undefined;
    if (this.activeAi >= this.options.aiConcurrency) throw new RateLimitedError(1);
    this.activeAi += 1;
    let released = false;
    return () => { if (!released) { released = true; this.activeAi = Math.max(0, this.activeAi - 1); } };
  }

  snapshot(): Readonly<{ activeAi: number; trackedClients: number }> { return { activeAi: this.activeAi, trackedClients: this.buckets.size }; }
}
