import test from "node:test";
import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";
import { assertValid } from "@jdlens/contract-client";
import { canonicalStringify, findDanglingReferences } from "@jdlens/domain";
import { inspectBackupPackage, packBackupPackage, sha256Hex } from "@jdlens/local-data";
import { makeOfflineGraph, missingDependencyZip } from "./full-qa-offline-restore-helper";

test("complete synthetic graph inspects green; correctly rehashed missing-JD archive fails only dependency validation", async () => {
  const { entities } = makeOfflineGraph();
  assert.deepEqual(findDanglingReferences(entities), []);
  const valid = await packBackupPackage(entities, { appVersion: "2.0.0-alpha.0", now: "2026-10-09T00:00:00.000Z" });
  assertValid("BackupPackage", valid.manifest);
  assert.equal((await inspectBackupPackage(valid.bytes)).valid, true);
  const invalid = await missingDependencyZip(entities);
  assertValid("BackupPackage", invalid.manifest);
  const files = unzipSync(invalid.bytes);
  for (const [collection, rows] of Object.entries(invalid.manifest.entities)) {
    const text = strFromU8(files[`entities/${collection}.json`]!);
    assert.equal(text, canonicalStringify(rows));
    assert.equal(await sha256Hex(text), invalid.manifest.counts[`fileSha256.${collection}`]);
    assert.equal(rows.length, invalid.manifest.counts[collection]);
  }
  const { checksum, ...manifestBody } = invalid.manifest;
  assert.equal(await sha256Hex(canonicalStringify(manifestBody)), checksum);
  const inspection = await inspectBackupPackage(invalid.bytes);
  assert.equal(inspection.valid, false);
  assert.ok(inspection.issues.length > 0);
  assert.ok(inspection.issues.every((issue) => issue.startsWith("dependency:")), inspection.issues.join("\n"));
  assert.ok(inspection.issues.some((issue) => issue.includes("jds/")));
});
