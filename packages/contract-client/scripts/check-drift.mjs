import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { OUT_DIR, expectedOutputs, loadGenerationSources, snapshot } from "./generation-sources.mjs";

export function checkDrift() {
  const { versions, sources, producers } = loadGenerationSources();
  const meta = JSON.parse(fs.readFileSync(path.join(OUT_DIR, "GENERATION-META.json"), "utf8"));
  if (meta.format !== "jdlens-client-generation/v1" || JSON.stringify(meta.versions) !== JSON.stringify(versions.map(({ version }) => version))) throw new Error("generation META version differs");
  if (JSON.stringify(meta.sources) !== JSON.stringify(sources)) throw new Error("source set/content differs from generation META");
  if (JSON.stringify(meta.producers) !== JSON.stringify(producers)) throw new Error("generation script/package sources differ from META");
  const files = snapshot();
  const names = [...files.keys()].sort();
  if (JSON.stringify(names) !== JSON.stringify(expectedOutputs(versions))) throw new Error("generated output file set differs");
  const outputs = Object.fromEntries([...files].filter(([name]) => name !== "GENERATION-META.json").map(([name, bytes]) => [name, crypto.createHash("sha256").update(bytes).digest("hex")]));
  if (JSON.stringify(meta.outputs) !== JSON.stringify(outputs)) throw new Error("generated output bytes differ from generation META");
  for (const { version, prefix, schemas, entry } of versions) {
    const versionMeta = JSON.parse(files.get(prefix + "META.json").toString());
    const expectedSources = { [entry.openapi]: sources[entry.openapi], ...Object.fromEntries(schemas.map(({ name }) => [name, sources[name]])) };
    if (versionMeta.contractVersion !== version || JSON.stringify(versionMeta.sources) !== JSON.stringify(expectedSources)) throw new Error(version + " META differs");
  }
  console.log("[check:drift] OK — " + Object.keys(sources).length + " sources, " + files.size + " outputs, explicit 2.0.0 + 2.1.0");
}
try { checkDrift(); } catch (error) { console.error("[check:drift] failed:", error.message); process.exitCode = 1; }
