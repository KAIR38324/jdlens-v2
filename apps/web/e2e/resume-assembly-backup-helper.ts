import { createHash } from "node:crypto";
import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate";
import { buildBackupPackage, canonicalStringify, LEGACY_ENTITY_COLLECTION_KEYS, type BackupPackage } from "@jdlens/domain";
import type { Page, TestInfo } from "@playwright/test";
import { expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { BUSINESS_SCHEMA_V1 } from "@jdlens/local-data";
import { makeBaseGraph } from "./full-qa-graph-roundtrip-seed";
import { initialized, rows } from "./resume-assembly-helper";

export function hash(text: string | Uint8Array) { return createHash("sha256").update(text).digest("hex"); }
export function zipManifest(manifest: BackupPackage) { return zipSync({ "manifest.json": strToU8(canonicalStringify(manifest)), ...Object.fromEntries(Object.entries(manifest.entities).map(([key, entities]) => [`entities/${key}.json`, strToU8(canonicalStringify(entities))])) }); }
export async function legacyBackup() {
  const graph = makeBaseGraph(); const manifest = await buildBackupPackage({ entities: { resumes: [graph.master], resumeVariants: [graph.variant], jds: [graph.jd] }, appVersion: "2.0.0", schemaVersion: "2.0.0", source: "AS synthetic legacy graph", hashFn: hash });
  for (const key of LEGACY_ENTITY_COLLECTION_KEYS) manifest.counts[`fileSha256.${key}`] = hash(canonicalStringify(manifest.entities[key]));
  const { checksum: _checksum, ...body } = manifest; manifest.checksum = hash(canonicalStringify(body)); return { manifest, bytes: zipManifest(manifest), graph };
}
export async function nativeV1(page: Page) {
  const backup = await legacyBackup(); await page.goto("/privacy");
  expect(await page.evaluate(async () => (await indexedDB.databases()).some(db => db.name === "jdlens-business-v2"))).toBe(false);
  await page.evaluate(async ({ schema, entities }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("jdlens-business-v2", 10); // Native IndexedDB version 10 is Dexie version 1.
      req.onupgradeneeded = () => { for (const [name, specification] of Object.entries(schema)) {
        const [primary, ...indexes] = specification.split(",").map(s => s.trim()); const store = req.result.createObjectStore(name, { keyPath: primary! });
        for (const expression of indexes) { const multiEntry = expression.startsWith("*"); const index = expression.replace(/^\*/, ""); const path = index.startsWith("[") ? index.slice(1, -1).split("+") : index; store.createIndex(index, path, { multiEntry }); }
      } }; req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
    try { await new Promise<void>((resolve, reject) => { const tx = db.transaction([...Object.keys(entities), "meta"], "readwrite");
      for (const [name, list] of Object.entries(entities)) for (const entity of list) tx.objectStore(name).put({ ...entity, ...entity.meta, ...(name === "jds" ? { sourceUrlHash: "" } : {}) });
      tx.objectStore("meta").put({ key: "schemaVersion", value: 1 }); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error);
    }); } finally { db.close(); }
  }, { schema: BUSINESS_SCHEMA_V1, entities: backup.manifest.entities });
  await page.goto("/app/resumes"); await initialized(page);
  return backup;
}
export async function exportBackup(page: Page, info: TestInfo) {
  await page.goto("/app/data"); const pending = page.waitForEvent("download"); await page.getByRole("button", { name: "导出备份 ZIP", exact: true }).click(); const download = await pending; const path = info.outputPath("backup.zip"); await download.saveAs(path); await info.attach("backup", { path, contentType: "application/zip" });
  const bytes = await readFile(path); const files = unzipSync(bytes); const manifest = JSON.parse(strFromU8(files["manifest.json"]!)) as BackupPackage;
  for (const [key, entities] of Object.entries(manifest.entities)) { expect(manifest.counts[key]).toBe(entities.length); expect(hash(files[`entities/${key}.json`]!)).toBe(manifest.counts[`fileSha256.${key}`]); expect(JSON.parse(strFromU8(files[`entities/${key}.json`]!))).toEqual(entities); }
  const { checksum, ...body } = manifest; expect(hash(canonicalStringify(body))).toBe(checksum); expect(Object.keys(files).sort()).toEqual(["manifest.json", ...Object.keys(manifest.entities).map(key => `entities/${key}.json`)].sort());
  return { bytes, manifest, files };
}
export async function inspect(page: Page, bytes: Uint8Array, valid: boolean, name = "restore.zip") {
  await page.goto("/app/data"); await page.getByLabel("选择备份 ZIP 文件", { exact: true }).setInputFiles({ name, mimeType: "application/zip", buffer: Buffer.from(bytes) });
  await expect(page.getByText(valid ? "检查通过" : "检查未通过", { exact: true })).toBeVisible();
}
export async function restore(page: Page, mode: "merge" | "replace") {
  await page.getByRole("radio", { name: mode === "merge" ? /^合并/ : /^替换/ }).check();
  if (mode === "merge") for (const radio of await page.getByRole("radio", { name: "使用备份版本", exact: true }).all()) await radio.check();
  await page.getByRole("button", { name: "确认恢复", exact: true }).click(); await page.getByRole("dialog", { name: "确认恢复备份" }).getByRole("button", { name: "开始恢复", exact: true }).click();
}
export async function businessSnapshot(page: Page) {
  const keys = [...LEGACY_ENTITY_COLLECTION_KEYS, "customResumes"];
  return Object.fromEntries(await Promise.all(keys.map(async key => [key, await rows(page, key)])));
}
export function patchManifest(manifest: BackupPackage, mutate: (manifest: BackupPackage) => void) {
  const altered = structuredClone(manifest); mutate(altered);
  for (const [key, entities] of Object.entries(altered.entities)) altered.counts[`fileSha256.${key}`] = hash(canonicalStringify(entities));
  const { checksum: _checksum, ...body } = altered; altered.checksum = hash(canonicalStringify(body)); return zipManifest(altered);
}
