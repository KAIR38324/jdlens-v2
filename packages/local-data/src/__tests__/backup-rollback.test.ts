/**
 * Regression tests for integration review B-05: a replace/merge restore that
 * fails AFTER the writes started — index sync failure, integrity verification
 * failure, count mismatch or quota-style abort — must roll back EVERYTHING:
 * entities, search index, taskStates and meta, with no success broadcast.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { Application } from "@jdlens/domain";
import { emptyEntityCollection } from "@jdlens/domain";
import {
  BusinessGateway,
  RestoreIntegrityError,
  type RevisionBroadcaster,
} from "../index.js";
import type { LocalDataBroadcastMessage } from "../index.js";
import { exportBackupZip, restoreBackupZip } from "../backup.js";
import { FIXED_NOW, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(broadcaster?: RevisionBroadcaster): BusinessGateway {
  const gateway = new BusinessGateway({
    name: uniqueDbName("rollback"),
    now: () => FIXED_NOW,
    ...(broadcaster ? { broadcaster } : {}),
  });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

function spyBroadcaster(messages: LocalDataBroadcastMessage[]): RevisionBroadcaster {
  return {
    publish: (message) => {
      messages.push(message);
    },
    subscribe: () => () => {},
    close: () => {},
  };
}

/** Seeds an "old world": entity + search index + taskState + meta marker. */
async function seedOldWorld(gateway: BusinessGateway) {
  await gateway.create("resumes", makeResume({ name: "旧世界的母版" }));
  await gateway.saveTaskState({
    id: crypto.randomUUID(),
    kind: "wizardDraft",
    status: "in-progress",
    expiresAt: null,
    payload: { note: "旧任务状态" },
  });
  await gateway.setMeta("lastBackupAt", "2026-01-02T00:00:00.000Z");
  // Materialize the index version marker so a rollback can be checked
  // against it (search() would otherwise lazily rebuild and set it itself).
  await gateway.rebuildSearchIndex();
}

async function expectOldWorldIntact(gateway: BusinessGateway) {
  const resumes = await gateway.list("resumes");
  expect(resumes.map((r) => r.name)).toEqual(["旧世界的母版"]);
  // search index intact
  expect((await gateway.search("旧世界")).length).toBe(1);
  // taskStates intact
  const tasks = await gateway.listTaskStates("wizardDraft");
  expect(tasks).toHaveLength(1);
  expect((tasks[0]!.payload as { note?: string }).note).toBe("旧任务状态");
  // meta intact
  expect(await gateway.getMeta("lastBackupAt")).toBe("2026-01-02T00:00:00.000Z");
}

describe("restoreEntities rollback boundary (B-05)", () => {
  it("post-write failure (index/commit layer) rolls back entities, index, taskStates and meta", async () => {
    const messages: LocalDataBroadcastMessage[] = [];
    const gateway = makeGateway(spyBroadcaster(messages));
    await seedOldWorld(gateway);
    const metaBefore = await gateway.getMeta("searchIndexVersion");
    messages.length = 0; // ignore seed-phase broadcasts; only the restore matters

    const incoming = emptyEntityCollection();
    incoming.resumes = [makeResume({ name: "不应出现的新母版" })];

    await expect(
      gateway.restoreEntities(incoming, {
        mode: "replace",
        hooks: {
          beforeCommit: () => {
            throw new Error("injected index-layer failure");
          },
        },
      }),
    ).rejects.toThrow("injected index-layer failure");

    await expectOldWorldIntact(gateway);
    expect(await gateway.getMeta("searchIndexVersion")).toBe(metaBefore);
    // No success-style broadcast on rollback.
    expect(messages).toEqual([]);
  });

  it("quota-style failure (QuotaExceededError) after writes keeps the old world", async () => {
    const gateway = makeGateway();
    await seedOldWorld(gateway);

    const incoming = emptyEntityCollection();
    incoming.resumes = [makeResume({ name: "配额故障也不应写入" })];

    await expect(
      gateway.restoreEntities(incoming, {
        mode: "replace",
        hooks: {
          beforeCommit: () => {
            throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
          },
        },
      }),
    ).rejects.toMatchObject({ name: "QuotaExceededError" });

    await expectOldWorldIntact(gateway);
  });

  it("integrity verification failure (dangling dependency) aborts with RestoreIntegrityError", async () => {
    const messages: LocalDataBroadcastMessage[] = [];
    const gateway = makeGateway(spyBroadcaster(messages));
    await seedOldWorld(gateway);
    messages.length = 0; // ignore seed-phase broadcasts; only the restore matters

    const incoming = emptyEntityCollection();
    // Schema-valid application whose jdId points nowhere: passes contract
    // validation but fails the in-transaction dependency-graph check.
    incoming.applications = [
      {
        meta: {
          id: crypto.randomUUID(),
          schemaVersion: "2.0.0",
          revision: 1,
          createdAt: FIXED_NOW,
          updatedAt: FIXED_NOW,
          archivedAt: null,
        },
        company: "公司",
        position: "岗位",
        location: null,
        salary: null,
        source: null,
        url: null,
        jdId: crypto.randomUUID(), // dangling reference
        resumeVariantId: null,
        linkedAssetSnapshots: [],
        status: "saved",
        appliedAt: null,
        nextStepAt: null,
        nextStepType: null,
        priority: "unknown",
        contactName: null,
        contactRole: null,
        contactInfo: null,
        notes: "",
        tags: [],
        customFields: {},
        events: [],
      } as unknown as Application,
    ];

    await expect(gateway.restoreEntities(incoming, { mode: "replace" })).rejects.toThrow(
      RestoreIntegrityError,
    );
    await expectOldWorldIntact(gateway);
    expect(messages).toEqual([]);
  });

  it("merge-mode failure mid-restore also rolls back partial writes", async () => {
    const gateway = makeGateway();
    await seedOldWorld(gateway);

    const incoming = emptyEntityCollection();
    incoming.resumes = [makeResume({ name: "合并新增但应回滚" })];

    await expect(
      gateway.restoreEntities(incoming, {
        mode: "merge",
        hooks: {
          beforeCommit: () => {
            throw new Error("injected commit failure");
          },
        },
      }),
    ).rejects.toThrow("injected commit failure");

    // merge failure must not leave the inserted row behind
    expect((await gateway.list("resumes")).map((r) => r.name)).toEqual(["旧世界的母版"]);
    await expectOldWorldIntact(gateway);
  });

  it("a full restoreBackupZip replace followed by a forced failure keeps the pre-restore database byte-identical", async () => {
    const gateway = makeGateway();
    await seedOldWorld(gateway);
    const entitiesBefore = await gateway.exportEntities();

    // Build a valid backup in another database.
    const source = makeGateway();
    await source.create("resumes", makeResume({ name: "备份里的母版" }));
    const { bytes } = await exportBackupZip(source, { appVersion: "2.0.0-m1", now: FIXED_NOW });

    // Inspect passes; then the write transaction is aborted via the hook.
    const { inspectBackupZip } = await import("../backup.js");
    const inspection = await inspectBackupZip(bytes, { gateway });
    expect(inspection.valid).toBe(true);

    await expect(
      gateway.restoreEntities(inspection.manifest!.entities, {
        mode: "replace",
        hooks: {
          beforeCommit: () => {
            throw new Error("injected post-inspection failure");
          },
        },
      }),
    ).rejects.toThrow();

    const entitiesAfter = await gateway.exportEntities();
    expect(entitiesAfter).toEqual(entitiesBefore);
    await expectOldWorldIntact(gateway);
  });

  it("restoreBackupZip public wrapper: gateway failure after inspection propagates and writes nothing (IN-01)", async () => {
    // A real, valid backup built in a source database.
    const source = makeGateway();
    await source.create("resumes", makeResume({ name: "包装层母版" }));
    const { bytes } = await exportBackupZip(source, { appVersion: "2.0.0-m1", now: FIXED_NOW });

    // Target keeps its own old world and a broadcast spy.
    const messages: LocalDataBroadcastMessage[] = [];
    const target = makeGateway(spyBroadcaster(messages));
    await seedOldWorld(target);
    const entitiesBefore = await target.exportEntities();
    messages.length = 0;

    // Gateway double: real reads (the wrapper's inspection/conflict plan go
    // through it) but a restoreEntities that rejects as if the commit failed.
    const double = {
      get: target.get.bind(target),
      restoreEntities: async () => {
        throw new Error("injected gateway failure after inspection");
      },
      listAllResumeVersions: () => target.listAllResumeVersions(),
    } as unknown as BusinessGateway;

    await expect(restoreBackupZip(double, bytes, { mode: "replace" })).rejects.toThrow(
      /injected gateway failure after inspection/,
    );

    // Observable state is completely unchanged: entities, index, taskStates,
    // meta, and no success broadcast.
    expect(await target.exportEntities()).toEqual(entitiesBefore);
    await expectOldWorldIntact(target);
    expect(messages).toEqual([]);
  });
});
