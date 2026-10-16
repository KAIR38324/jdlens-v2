import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createContractClient, validateSchema } from "@jdlens/contract-client";
import type { API08StreamEvent, JD, MatchReport, Resume, ResumeVariant } from "@jdlens/contract-client/generated";
import { createMatchTask } from "@jdlens/domain";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { applyMatchDecision, commitMatchVariant, runMatchRewrite, taskFromRow, type MatchRunProgress } from "../_lib/match-run";

vi.mock("../../_lib/network-status", () => ({ isNetworkFeatureAllowed: () => true }));

const base = new URL("../../../../../../packages/contracts/fixtures/v2/", import.meta.url);
const json = <T,>(path: string): T => JSON.parse(readFileSync(new URL(path, base), "utf8")) as T;
const NOW = "2026-10-08T08:00:00.000Z";
const provider = { providerId: "kimi" as const, model: "synthetic-model" };
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

/** Each CAS check executes inside a queued transaction, like BusinessGateway.
 * The first partial transaction is held explicitly; the Provider stream is not delayed. */
function harness(script: "completed" | "incomplete" | "failed" = "completed") {
  const resume = json<Resume>("common/zh-tech-resume.json");
  const jd = json<JD>("common/jd-complete.json");
  const task = { ...createMatchTask(NOW, {
    resumeId: resume.meta.id, jdId: jd.meta.id,
    inputRevisions: { resumeRevision: resume.meta.revision, jdRevision: jd.meta.revision },
  }), report: json<{ data: MatchReport }>("api-07/success.response.json").data };
  let stored: TaskStateRow = { id: task.taskId, kind: "matchTask", status: "report", updatedAt: NOW,
    expiresAt: task.expiresAt, payload: structuredClone(task) as unknown as Record<string, unknown> };
  const initial = structuredClone(stored);
  const held = deferred(); const release = deferred(); const returned = deferred();
  let chain: Promise<unknown> = Promise.resolve(); let tick = 0; let calls = 0;
  const writes: TaskStateRow[] = []; const updates: Array<{ row: TaskStateRow; progress: MatchRunProgress }> = [];
  const variants: ResumeVariant[] = [];
  const stamp = () => new Date(Date.parse(NOW) + ++tick).toISOString();
  const saveTaskStateCAS = vi.fn((input: Omit<TaskStateRow, "updatedAt">, expected: string | null): Promise<TaskStateRow> => {
    const snapshot = structuredClone(input); const call = ++calls;
    const operation = chain.then(async () => {
      if (call === 2) { held.resolve(); await release.promise; }
      if (stored.updatedAt !== expected) throw new Error("synthetic external CAS conflict");
      stored = { ...snapshot, updatedAt: stamp() }; writes.push(structuredClone(stored));
      return structuredClone(stored);
    });
    chain = operation.catch(() => undefined);
    return operation;
  });
  const createEntityAndCommitTask = vi.fn(async (
    collection: string, variant: ResumeVariant, input: Pick<TaskStateRow, "id" | "kind" | "payload" | "expiresAt">,
    expected: string | null, status: string,
  ) => {
    expect(collection).toBe("resumeVariants");
    if (stored.updatedAt !== expected) throw new Error("synthetic external CAS conflict");
    variants.push(structuredClone(variant)); stored = { ...input, status, updatedAt: stamp() };
    return { status: "created" as const, entityId: variant.meta.id };
  });
  const gateway = { saveTaskStateCAS, createEntityAndCommitTask } as unknown as BusinessGateway;
  const events = readFileSync(new URL(script === "failed" ? "api-08/stream-partial-failed.ndjson" : "api-08/stream-complete.ndjson", base), "utf8")
    .trim().split(/\r?\n/).map((line) => JSON.parse(line) as API08StreamEvent)
    .filter((event) => script !== "incomplete" || event.type !== "completed");
  for (const event of events) expect(validateSchema("API08StreamEvent", event).valid).toBe(true);
  const actual = createContractClient({ baseUrl: "http://synthetic.example.invalid", fetchImpl: async (_url, init) => {
    const requestId = new Headers(init?.headers).get("X-Request-Id")!;
    return new Response(
      events.map((event) => `data: ${JSON.stringify({ ...event, requestId })}\n\n`).join(""),
      { headers: { "Content-Type": "text/event-stream", "X-Contract-Version": "2.0.0", "X-Request-Id": requestId } },
    );
  } });
  const client = { ...actual, rewriteResume: async (...args: Parameters<typeof actual.rewriteResume>) => {
    try { return await actual.rewriteResume(...args); } finally { returned.resolve(); }
  } };
  const controller = new AbortController();
  const run = () => runMatchRewrite({ client, gateway, provider, resume, jd, row: initial, signal: controller.signal,
    onUpdate: (row, progress) => updates.push({ row: structuredClone(row), progress: structuredClone(progress) }) });
  return { resume, jd, gateway, controller, run, held, release, returned, writes, updates, variants,
    current: () => structuredClone(stored), externalWrite: () => { stored = { ...stored, updatedAt: stamp(), payload: { ...stored.payload, decisions: [] } }; } };
}

describe("QA1-A09 immediate rewrite completion waits for pending partial CAS", () => {
  it("valid completed persists review last; only explicit adoption and commit create a variant, source remains intact", async () => {
    const h = harness(); const source = structuredClone(h.resume); const running = h.run();
    await h.held.promise; await h.returned.promise;
    expect(taskFromRow(h.current()).proposals).toEqual([]);
    expect(h.variants).toEqual([]);
    h.release.resolve(); const result = await running;
    expect(result.progress.phase).toBe("done");
    expect(h.writes.map((row) => row.status)).toEqual(["rewrite", "rewrite", "review"]);
    expect(taskFromRow(h.writes[1]!).proposals).toEqual([]);
    expect(taskFromRow(h.writes[1]!).rewritePartial?.proposals).toHaveLength(1);
    expect(result.row).toEqual(h.current());
    const reviewed = taskFromRow(result.row);
    expect(reviewed.stage).toBe("review"); expect(reviewed.proposals).toHaveLength(1);
    expect(reviewed.rewritePartial).toBeNull(); expect(reviewed.decisions).toEqual([]);
    expect(h.updates.at(-1)?.progress.phase).toBe("done");
    expect(h.updates.at(-1)?.row).toEqual(result.row);
    expect(h.variants).toEqual([]);
    const decided = await applyMatchDecision(h.gateway, result.row, reviewed.proposals[0]!.proposalId, "accepted");
    expect(h.variants).toEqual([]);
    const committed = await commitMatchVariant({ gateway: h.gateway, row: decided, resume: h.resume, jd: h.jd,
      provider, promptVersion: "2.0.0-prompt.1", strategySummary: "合成策略" });
    expect(committed.status).toBe("created"); expect(h.variants).toHaveLength(1);
    expect(h.variants[0]!.parentResumeId).toBe(h.resume.meta.id);
    expect(h.variants[0]!.targetJdId).toBe(h.jd.meta.id);
    expect(h.variants[0]!.acceptedChangeIds).toEqual([reviewed.proposals[0]!.proposalId]);
    expect(h.resume).toEqual(source);
  });

  it.each(["incomplete", "failed"] as const)("%s stream retains partial as draft, persists failed last and never creates variants", async (script) => {
    const h = harness(script); const running = h.run(); await h.held.promise;
    h.release.resolve(); const result = await running;
    expect(result.progress.phase).toBe("error");
    expect(result.progress.error?.code).toBe(script === "incomplete" ? "STREAM_INCOMPLETE" : "PROVIDER_UNAVAILABLE");
    expect(h.writes.map((row) => row.status)).toEqual(["rewrite", "rewrite", "failed"]);
    expect(taskFromRow(result.row).proposals).toEqual([]);
    expect(taskFromRow(result.row).rewritePartial?.proposals).toHaveLength(1);
    expect(result.row).toEqual(h.current()); expect(h.variants).toEqual([]);
  });

  it("cancel while completed awaits partial storage persists cancelled, never auto-promotes completed or commits", async () => {
    const h = harness(); const running = h.run(); await h.held.promise; await h.returned.promise;
    h.controller.abort(); h.release.resolve(); const result = await running;
    expect(result.progress.phase).toBe("cancelled");
    expect(h.writes.map((row) => row.status)).toEqual(["rewrite", "rewrite", "cancelled"]);
    expect(taskFromRow(result.row).proposals).toEqual([]);
    expect(taskFromRow(result.row).rewritePartial?.proposals).toHaveLength(1);
    expect(result.completedMeta).toBeNull(); expect(h.variants).toEqual([]);
  });

  it("external CAS update is not overwritten or reported done after valid completed", async () => {
    const h = harness(); const running = h.run(); await h.held.promise; await h.returned.promise;
    h.externalWrite(); const external = h.current(); h.release.resolve(); const result = await running;
    expect(result.progress.phase).toBe("error"); expect(result.progress.error?.code).toBe("LOCAL_PERSIST");
    expect(h.current()).toEqual(external); expect(h.writes.map((row) => row.status)).toEqual(["rewrite"]);
    expect(taskFromRow(h.current()).proposals).toEqual([]); expect(h.variants).toEqual([]);
  });
});
