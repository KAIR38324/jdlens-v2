import { afterEach, describe, expect, it } from "vitest";
import { strToU8, unzipSync, zipSync } from "fflate";
import type { Resume } from "@jdlens/domain";
import { canonicalStringify } from "@jdlens/domain";
import { BusinessGateway, RestorePlanExpiredError } from "../gateways/business.js";
import type { LocalDataBroadcastMessage, RevisionBroadcaster } from "../broadcast.js";
import type { ApprovedConflict, MergeResolution } from "../types.js";
import {
  BackupInspectionError,
  backupEntityPath,
  backupFileHashKey,
  exportBackupZip,
  inspectBackupZip,
  restoreBackupZip,
  sha256Hex,
} from "../backup.js";
import { FIXED_NOW, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({ name: uniqueDbName("backup"), now: () => FIXED_NOW });
  gateways.push(gateway);
  return gateway;
}

function spyBroadcaster(messages: LocalDataBroadcastMessage[]): RevisionBroadcaster {
  return {
    publish: (message) => {
      messages.push(message);
    },
    subscribe: () => () => {},
    close: () => {},
  };
}

/** Approves every conflict the CURRENT inspection reports, verbatim. */
async function approveAllConflicts(
  gateway: BusinessGateway,
  bytes: Uint8Array,
  resolution: MergeResolution,
): Promise<ApprovedConflict[]> {
  const inspection = await inspectBackupZip(bytes, { gateway });
  return inspection.conflicts.map((c) => ({ ...c, resolution }));
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

async function exportFrom(gateway: BusinessGateway) {
  return exportBackupZip(gateway, { appVersion: "2.0.0-m1", now: FIXED_NOW });
}

describe("exportBackupZip", () => {
  it("restores a long, repetitive 2.1 export without changing any resume fields", async () => {
    const source = makeGateway();
    const text = "负责质量核对，并按批次归档重复记录。".repeat(110);
    const master = makeResume({
      content: {
        basics: { fullName: "合成样例", summary: "批量记录" },
        work: Array.from({ length: 18 }, (_, index) => ({
          itemId: crypto.randomUUID(), title: `合成岗位 ${index + 1}`,
          bullets: Array.from({ length: 24 }, (_, line) => `${text} 记录 ${index}-${line}`),
        })),
        projects: [], education: [], skills: [],
      },
    });
    await source.create("resumes", master);
    const { bytes, manifest } = await exportFrom(source);

    const destination = makeGateway();
    const review = await inspectBackupZip(bytes, { gateway: destination });
    expect(review.issues).toEqual([]);
    expect(review.valid).toBe(true);
    expect(review.manifest?.schemaVersion).toBe("2.1.0");
    expect(await destination.count("resumes")).toBe(0);
    await restoreBackupZip(destination, bytes, { mode: "replace" });
    expect(await destination.get("resumes", master.meta.id)).toEqual(manifest.entities.resumes[0]);
  });

  it("exports a ZIP with manifest, per-file SHA-256 and frozen exclusions", async () => {
    const gateway = makeGateway();
    await gateway.create("resumes", makeResume());
    const { bytes, manifest } = await exportFrom(gateway);

    const files = unzipSync(bytes);
    expect(Object.keys(files)).toContain("manifest.json");
    expect(Object.keys(files)).toContain(backupEntityPath("resumes"));

    expect(manifest.exclusions).toEqual([
      "apiKeys",
      "originalFiles",
      "caches",
      "temporaryAiResponses",
      "runtimeLogs",
    ]);
    expect(manifest.counts["resumes"]).toBe(1);
    expect(manifest.dependencyCheck.valid).toBe(true);
    expect(manifest.checksum).toMatch(/^[a-f0-9]{64}$/);
    // per-file digest actually matches the file content
    const digest = await sha256Hex(new Uint8Array(files[backupEntityPath("resumes")] ?? []));
    expect(manifest.counts[backupFileHashKey("resumes")]).toBe(digest);

    // export records lastBackupAt
    expect(await gateway.getMeta("lastBackupAt")).toBe(FIXED_NOW);
  });
});

describe("inspectBackupZip (zero writes)", () => {
  it("round-trips a valid package and leaves the database untouched", async () => {
    const source = makeGateway();
    await source.create("resumes", makeResume());
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    const before = await target.count("resumes");
    const inspection = await inspectBackupZip(bytes, { gateway: target });
    expect(inspection.valid).toBe(true);
    expect(inspection.issues).toEqual([]);
    expect(inspection.additions).toBe(1);
    expect(inspection.conflicts).toEqual([]);
    expect(await target.count("resumes")).toBe(before); // zero writes
  });

  it("rejects a corrupted entity file (hash mismatch)", async () => {
    const source = makeGateway();
    await source.create("resumes", makeResume());
    const { bytes } = await exportFrom(source);

    const files = unzipSync(bytes);
    files[backupEntityPath("resumes")] = strToU8("[{}]"); // tamper
    const tampered = zipSync(files);

    const inspection = await inspectBackupZip(tampered);
    expect(inspection.valid).toBe(false);
    expect(inspection.issues.some((i) => i.includes("哈希不匹配"))).toBe(true);
  });

  it("rejects a manifest that fails the frozen BackupPackage schema", async () => {
    const source = makeGateway();
    const { bytes } = await exportFrom(source);
    const files = unzipSync(bytes);
    const manifest = JSON.parse(new TextDecoder().decode(files["manifest.json"] ?? new Uint8Array()));
    delete manifest.checksum; // required by the frozen schema
    files["manifest.json"] = strToU8(JSON.stringify(manifest));

    const inspection = await inspectBackupZip(zipSync(files));
    expect(inspection.valid).toBe(false);
    expect(inspection.issues.some((i) => i.includes("manifest schema"))).toBe(true);
  });

  it("returns bounded schema issues for JSON null / {} manifests, never throwing or planning conflicts (WR-02)", async () => {
    for (const payload of ["null", "{}"]) {
      const zip = zipSync({ "manifest.json": strToU8(payload) });
      const gateway = makeGateway();
      // Any conflict planning would read the database through gateway.get.
      let getCalls = 0;
      const originalGet = gateway.get.bind(gateway);
      gateway.get = ((...args: Parameters<BusinessGateway["get"]>) => {
        getCalls += 1;
        return originalGet(...args);
      }) as BusinessGateway["get"];

      const inspection = await inspectBackupZip(zip, { gateway });
      expect(inspection.valid).toBe(false);
      expect(inspection.manifest).toBeNull();
      expect(inspection.issues.length).toBeGreaterThan(0);
      expect(inspection.issues.every((i) => i.startsWith("manifest schema"))).toBe(true);
      expect(inspection.conflicts).toEqual([]);
      expect(getCalls).toBe(0);

      // The restore wrapper turns this into a structured refusal, not a throw
      // from typed dereferences.
      await expect(restoreBackupZip(gateway, zip, { mode: "replace" })).rejects.toThrow(
        BackupInspectionError,
      );
      expect(await gateway.count("resumes")).toBe(0);
    }
  });

  it("rejects packages with dangling dependencies", async () => {
    const source = makeGateway();
    const { manifest } = await exportFrom(source);
    // Hand-build a package whose application references a missing JD.
    // The entity is fully schema-valid so inspection reaches the dependency
    // graph (schema-invalid manifests now stop at bounded schema issues).
    manifest.entities.applications = [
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
        jdId: crypto.randomUUID(), // dangling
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
      } as never,
    ];
    const files: Record<string, Uint8Array> = {
      "manifest.json": strToU8(canonicalStringify(manifest)),
      ...Object.fromEntries(
        Object.entries(manifest.entities).map(([key, value]) => [
          `entities/${key}.json`,
          strToU8(canonicalStringify(value)),
        ]),
      ),
    };
    const inspection = await inspectBackupZip(zipSync(files));
    expect(inspection.valid).toBe(false);
    expect(inspection.issues.some((i) => i.includes("dependency"))).toBe(true);
  });

  it("rejects non-ZIP input", async () => {
    const inspection = await inspectBackupZip(strToU8("not a zip"));
    expect(inspection.valid).toBe(false);
  });

  it("rejects undeclared bytes between the central directory and the EOCD", async () => {
    const source = makeGateway();
    const { bytes } = await exportFrom(source);
    // Splice 4 undeclared bytes in front of the EOCD record (the EOCD itself
    // still ends exactly at EOF, so only the adjacency check can catch this).
    const poisoned = new Uint8Array(bytes.length + 4);
    poisoned.set(bytes.subarray(0, bytes.length - 22), 0);
    poisoned.set([0xde, 0xad, 0xbe, 0xef], bytes.length - 22);
    poisoned.set(bytes.subarray(bytes.length - 22), bytes.length - 18);

    const inspection = await inspectBackupZip(poisoned);
    expect(inspection.valid).toBe(false);
    expect(inspection.manifest).toBeNull();
    expect(inspection.issues.some((i) => i.includes("未声明的字节"))).toBe(true);
  });

  it("rejects packages carrying undeclared files (closed-set, e.g. apiKeys.txt)", async () => {
    const source = makeGateway();
    const { bytes } = await exportFrom(source);
    const files = unzipSync(bytes);
    files["apiKeys.txt"] = strToU8("sk-secret");

    const inspection = await inspectBackupZip(zipSync(files));
    expect(inspection.valid).toBe(false);
    expect(inspection.manifest).toBeNull();
    expect(inspection.ignoredEntries).toEqual([]);
    expect(
      inspection.issues.some((i) => i.includes("未声明的文件") && i.includes("apiKeys.txt")),
    ).toBe(true);
  });

  it("ignores benign OS entries (__MACOSX/, .DS_Store, Thumbs.db) and discloses them", async () => {
    const source = makeGateway();
    const { bytes } = await exportFrom(source);
    const files = unzipSync(bytes);
    files["__MACOSX/._manifest.json"] = strToU8("resource fork");
    files[".DS_Store"] = strToU8("finder");
    files["entities/.DS_Store"] = strToU8("finder");
    files["Thumbs.db"] = strToU8("thumbs");

    const inspection = await inspectBackupZip(zipSync(files));
    expect(inspection.valid).toBe(true);
    expect([...inspection.ignoredEntries].sort()).toEqual([
      ".DS_Store",
      "Thumbs.db",
      "__MACOSX/._manifest.json",
      "entities/.DS_Store",
    ]);
  });

  it("still rejects undeclared entries outside the benign whitelist (fail closed)", async () => {
    const source = makeGateway();
    const { bytes } = await exportFrom(source);
    const files = unzipSync(bytes);
    files[".DS_Store"] = strToU8("finder");
    files["notes.txt"] = strToU8("not benign");

    const inspection = await inspectBackupZip(zipSync(files));
    expect(inspection.valid).toBe(false);
    expect(inspection.manifest).toBeNull();
    // 白名单命中项仍如实披露，非白名单条目导致整包 invalid
    expect(inspection.ignoredEntries).toEqual([".DS_Store"]);
    expect(
      inspection.issues.some((i) => i.includes("未声明的文件") && i.includes("notes.txt")),
    ).toBe(true);
  });
});

describe("restoreBackupZip", () => {
  it("merge restore inserts new entities and rebuilds search", async () => {
    const source = makeGateway();
    await source.create("resumes", makeResume({ name: "来自备份的母版" }));
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    const result = await restoreBackupZip(target, bytes, { mode: "merge" });
    expect(result.report.inserted).toBe(1);
    expect(result.integrity.valid).toBe(true);
    expect(await target.count("resumes")).toBe(1);
    // search index rebuilt: entity findable by its name
    expect((await target.search("备份")).length).toBe(1);
  });

  it("merge with an unapproved conflict refuses to write (conflict cancel)", async () => {
    const source = makeGateway();
    const created = await source.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    // Same id, different content -> conflict.
    const diverged = { ...created.entity, name: "本地已修改" } as Resume;
    await target.create("resumes", diverged);

    await expect(restoreBackupZip(target, bytes, { mode: "merge" })).rejects.toThrow(
      RestorePlanExpiredError,
    );
    // zero writes: local diverged entity is untouched
    const still = await target.get("resumes", created.entity.meta.id);
    expect(still?.name).toBe("本地已修改");
  });

  it("merge honors per-entity approved decisions (keep-existing / use-incoming)", async () => {
    const source = makeGateway();
    const created = await source.create("resumes", makeResume({ name: "备份版本" }));
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    await target.create("resumes", { ...created.entity, name: "本地版本" } as Resume);

    const keep = await restoreBackupZip(target, bytes, {
      mode: "merge",
      approvedConflicts: await approveAllConflicts(target, bytes, "keep-existing"),
    });
    expect(keep.report.skipped).toBe(1);
    expect((await target.get("resumes", created.entity.meta.id))?.name).toBe("本地版本");

    const overwrite = await restoreBackupZip(target, bytes, {
      mode: "merge",
      approvedConflicts: await approveAllConflicts(target, bytes, "use-incoming"),
    });
    expect(overwrite.report.overwritten).toBe(1);
    expect((await target.get("resumes", created.entity.meta.id))?.name).toBe("备份版本");
  });

  it("identical content merges without requiring a decision", async () => {
    const source = makeGateway();
    const created = await source.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    await target.create("resumes", created.entity); // identical row
    const result = await restoreBackupZip(target, bytes, { mode: "merge" });
    expect(result.report.skipped).toBe(1);
  });

  it("replace restore swaps the whole dataset and passes integrity recheck", async () => {
    const target = makeGateway();
    await target.create("resumes", makeResume({ name: "旧数据" }));
    await target.saveTaskState({ id: crypto.randomUUID(), kind: "wizardDraft", status: "draft", expiresAt: null, payload: {} });

    const source = makeGateway();
    await source.create("resumes", makeResume({ name: "新世界的母版" }));
    const { bytes } = await exportFrom(source);

    const result = await restoreBackupZip(target, bytes, { mode: "replace" });
    expect(result.report.cleared).toBe(true);
    expect(result.integrity.valid).toBe(true);
    expect(await target.count("resumes")).toBe(1);
    expect((await target.list("resumes"))[0]?.name).toBe("新世界的母版");
    // stale task states are dropped with the old world
    expect(await target.listTaskStates("wizardDraft")).toEqual([]);
    expect((await target.search("新世界")).length).toBe(1);
  });

  it("replace failure rolls back and keeps old data (F13-AC05)", async () => {
    const source = makeGateway();
    const bad = makeResume({ name: "会在写入时失败" });
    await source.create("resumes", bad);
    const { bytes } = await exportFrom(source);

    // Gateway whose validator rejects exactly this entity on write.
    const failing = new BusinessGateway({
      name: uniqueDbName("backup-rollback"),
      now: () => FIXED_NOW,
      validator: (collection, entity) => {
        const id = (entity as { meta?: { id?: string } }).meta?.id;
        if (collection === "resumes" && id === bad.meta.id) {
          return [{ path: "/name", keyword: "injected", message: "injected write failure" }];
        }
        return [];
      },
    });
    gateways.push(failing);
    await failing.create("resumes", makeResume({ name: "受保护的旧数据" }));

    await expect(restoreBackupZip(failing, bytes, { mode: "replace" })).rejects.toThrow();
    const survivors = await failing.list("resumes");
    expect(survivors).toHaveLength(1);
    expect(survivors[0]?.name).toBe("受保护的旧数据");
  });

  it("a package failing inspection is never written", async () => {
    const target = makeGateway();
    await expect(restoreBackupZip(target, strToU8("garbage"), { mode: "replace" })).rejects.toThrow(
      BackupInspectionError,
    );
    expect(await target.count("resumes")).toBe(0);
  });
});

describe("restoreBackupZip 逐实体逐 revision 审批（F-R3-B01）", () => {
  it("确认后新增冲突：恢复中止且零写入", async () => {
    const source = makeGateway();
    const createdA = await source.create("resumes", makeResume({ name: "备份A" }));
    const createdB = await source.create("resumes", makeResume({ name: "备份B" }));
    if (createdA.status !== "created" || createdB.status !== "created") {
      throw new Error("expected created");
    }
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    await target.create("resumes", { ...createdA.entity, name: "本地A" } as Resume);
    // Approve while only A conflicts.
    const inspection = await inspectBackupZip(bytes, { gateway: target });
    expect(inspection.conflicts).toHaveLength(1);
    const approvedConflicts: ApprovedConflict[] = inspection.conflicts.map((c) => ({
      ...c,
      resolution: "use-incoming",
    }));

    // After approval, B becomes a conflict too.
    await target.create("resumes", { ...createdB.entity, name: "本地B" } as Resume);
    const before = await target.exportEntities();

    await expect(
      restoreBackupZip(target, bytes, { mode: "merge", approvedConflicts }),
    ).rejects.toThrow(RestorePlanExpiredError);
    // Zero writes: every collection stays byte-identical.
    expect(await target.exportEntities()).toEqual(before);
    expect((await target.get("resumes", createdA.entity.meta.id))?.name).toBe("本地A");
    expect((await target.get("resumes", createdB.entity.meta.id))?.name).toBe("本地B");
  });

  it("确认后本地 revision 变化：恢复中止且零写入", async () => {
    const source = makeGateway();
    const created = await source.create("resumes", makeResume({ name: "备份版本" }));
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    await target.create("resumes", { ...created.entity, name: "本地版本" } as Resume);
    const approvedConflicts = await approveAllConflicts(target, bytes, "use-incoming");

    // The local row moves after approval (revision 1 -> 2).
    const current = await target.get("resumes", created.entity.meta.id);
    await target.update(
      "resumes",
      { ...current!, name: "确认后又改了" } as Resume,
      current!.meta.revision,
    );
    const before = await target.exportEntities();

    await expect(
      restoreBackupZip(target, bytes, { mode: "merge", approvedConflicts }),
    ).rejects.toThrow(RestorePlanExpiredError);
    expect(await target.exportEntities()).toEqual(before);
    expect((await target.get("resumes", created.entity.meta.id))?.name).toBe("确认后又改了");
  });

  it("确认后冲突实体从本地消失：恢复中止", async () => {
    const source = makeGateway();
    const created = await source.create("resumes", makeResume({ name: "备份版本" }));
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);

    const target = makeGateway();
    await target.create("resumes", { ...created.entity, name: "本地版本" } as Resume);
    const approvedConflicts = await approveAllConflicts(target, bytes, "keep-existing");

    // The conflicting entity disappears after approval.
    await target.remove("resumes", created.entity.meta.id);

    await expect(
      restoreBackupZip(target, bytes, { mode: "merge", approvedConflicts }),
    ).rejects.toThrow(RestorePlanExpiredError);
    expect(await target.count("resumes")).toBe(0);
  });

  it.each(["before-recheck", "before-transaction"] as const)("同修订号与时间的正文替换使决议过期 (%s)", async timing => {
    const source = makeGateway();
    await source.create("resumes", makeResume({ name: "备份里的另一份母版" }));
    const created = await source.create("resumes", makeResume({ name: "待合并的备份版" }));
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);
    const target = makeGateway();
    await target.create("resumes", { ...created.entity, name: "已检查的本地版" });
    const approvedConflicts = await approveAllConflicts(target, bytes, "use-incoming");
    expect(approvedConflicts).toHaveLength(1);
    const late = await target.exportEntities();
    late.resumes[0]!.content.basics.summary = "另一窗口刚从备份还原的正文";
    const replaceLocal = () => target.restoreEntities(late, { mode: "replace" });
    if (timing === "before-recheck") await replaceLocal();
    const inspector = timing === "before-transaction" ? async (file: Uint8Array, options: { gateway?: BusinessGateway }) => {
      const inspection = await inspectBackupZip(file, options);
      await replaceLocal();
      return inspection;
    } : undefined;

    await expect(restoreBackupZip(target, bytes, { mode: "merge", approvedConflicts, inspector })).rejects.toThrow(RestorePlanExpiredError);
    expect(await target.exportEntities()).toEqual(late);
    const fresh = await approveAllConflicts(target, bytes, "use-incoming");
    await restoreBackupZip(target, bytes, { mode: "merge", approvedConflicts: fresh });
    expect(await target.exportEntities()).toEqual(await source.exportEntities());
  });

  it("重检与写入事务之间的竞态：事务内复核 abort，零写入、零成功广播", async () => {
    const source = makeGateway();
    const created = await source.create("resumes", makeResume({ name: "备份版本" }));
    if (created.status !== "created") throw new Error("expected created");
    const { bytes } = await exportFrom(source);

    const messages: LocalDataBroadcastMessage[] = [];
    const target = new BusinessGateway({
      name: uniqueDbName("backup"),
      now: () => FIXED_NOW,
      broadcaster: spyBroadcaster(messages),
    });
    gateways.push(target);
    await target.create("resumes", { ...created.entity, name: "本地版本" } as Resume);
    const approvedConflicts = await approveAllConflicts(target, bytes, "use-incoming");

    // Inspector delegate: returns a VALID recheck, then moves the local row
    // before restoreEntities opens its transaction (recheck-to-write race).
    const inspector = async (b: Uint8Array, opts: { gateway?: BusinessGateway }) => {
      const result = await inspectBackupZip(b, opts);
      const current = await target.get("resumes", created.entity.meta.id);
      await target.update(
        "resumes",
        { ...current!, name: "竞态修改" } as Resume,
        current!.meta.revision,
      );
      return result;
    };
    messages.length = 0;

    await expect(
      restoreBackupZip(target, bytes, { mode: "merge", approvedConflicts, inspector }),
    ).rejects.toThrow(RestorePlanExpiredError);

    // Zero writes: the row is exactly what the racing mutation left behind.
    const stored = await target.get("resumes", created.entity.meta.id);
    expect(stored?.name).toBe("竞态修改");
    expect(stored?.meta.revision).toBe(2);
    // No success-style broadcast from the aborted restore (the single
    // entity-revision message is the test's own racing mutation).
    expect(messages.filter((m) => m.kind === "data-cleared")).toEqual([]);
    expect(messages.filter((m) => m.kind === "entity-revision")).toHaveLength(1);
  });
});
