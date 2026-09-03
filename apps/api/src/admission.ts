import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "./errors.js";

export class RateLimitedError extends ApiError {
  constructor(public readonly retryAfterSeconds: number) { super("RATE_LIMITED"); }
}

type Bucket = { startedAt: number; count: number };

/** Bounded, process-local admission. Client addresses are salted before use as
 * keys, so neither observability nor the in-memory table retains plaintext IPs. */
export class RequestAdmission {
  private readonly buckets = new Map<string, Bucket>();
  private readonly salt = randomBytes(32);
  private activeAi = 0;

  constructor(private readonly options: Readonly<{ windowMs: number; maxRequests: number; aiConcurrency: number }>, private readonly now: () => number = Date.now) {}

  admit(ip: string, ai: boolean): (() => void) | undefined {
    const now = this.now();
    const key = createHash("sha256").update(this.salt).update(ip).digest("base64url");
    const bucket = this.buckets.get(key);
    const current = !bucket || now - bucket.startedAt >= this.options.windowMs ? { startedAt: now, count: 0 } : bucket;
    if (current.count >= this.options.maxRequests) throw new RateLimitedError(Math.max(1, Math.ceil((this.options.windowMs - (now - current.startedAt)) / 1_000)));
    current.count += 1;
    this.buckets.set(key, current);
    // Keep the table bounded even under an address flood; expiration is enough
    // because every surviving bucket belongs to the current window.
    if (this.buckets.size > 20_000) for (const [candidate, value] of this.buckets) if (now - value.startedAt >= this.options.windowMs) this.buckets.delete(candidate);
    if (!ai) return undefined;
    if (this.activeAi >= this.options.aiConcurrency) throw new RateLimitedError(1);
    this.activeAi += 1;
    let released = false;
    return () => { if (!released) { released = true; this.activeAi = Math.max(0, this.activeAi - 1); } };
  }

  snapshot(): Readonly<{ activeAi: number; trackedClients: number }> { return { activeAi: this.activeAi, trackedClients: this.buckets.size }; }
}
