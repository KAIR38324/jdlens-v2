/**
 * Drift check: recomputes sha256 of the frozen contract sources in
 * ../../contracts and compares them against src/generated/META.json.
 * Exits non-zero when any source changed, was added, or was removed —
 * run `pnpm --filter @jdlens/contract-client run generate` to regenerate.
 * Intended for CI.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTRACTS_ROOT = path.resolve(PACKAGE_ROOT, "..", "contracts");
const META_FILE = path.join(PACKAGE_ROOT, "src", "generated", "META.json");

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function currentSources() {
  const sources = {};
  const openApi = path.join(CONTRACTS_ROOT, "openapi", "jdlens-api.v2.yaml");
  sources["openapi/jdlens-api.v2.yaml"] = sha256(openApi);
  const schemasDir = path.join(CONTRACTS_ROOT, "schemas", "v2");
  for (const f of fs.readdirSync(schemasDir).filter((f) => f.endsWith(".schema.json")).sort()) {
    sources[`schemas/v2/${f}`] = sha256(path.join(schemasDir, f));
  }
  return sources;
}

function main() {
  if (!fs.existsSync(META_FILE)) {
    console.error("[check:drift] META.json missing — run `pnpm run generate` first.");
    process.exit(1);
  }
  const meta = JSON.parse(fs.readFileSync(META_FILE, "utf8"));
  const recorded = meta.sources ?? {};
  const actual = currentSources();

  const problems = [];
  for (const [name, hash] of Object.entries(actual)) {
    if (!(name in recorded)) {
      problems.push(`ADDED   ${name} (not in META.json)`);
    } else if (recorded[name] !== hash) {
      problems.push(`CHANGED ${name}`);
    }
  }
  for (const name of Object.keys(recorded)) {
    if (!(name in actual)) {
      problems.push(`REMOVED ${name}`);
    }
  }

  if (meta.contractVersion !== "2.0.0") {
    problems.push(`contractVersion mismatch: META.json has ${meta.contractVersion}`);
  }

  if (problems.length > 0) {
    console.error("[check:drift] contract drift detected:");
    for (const p of problems) console.error(`  ${p}`);
    console.error("[check:drift] regenerate with `pnpm run generate` (or revert the contract change).");
    process.exit(1);
  }
  console.log(
    `[check:drift] OK — ${Object.keys(actual).length} sources match META.json (contract ${meta.contractVersion}, generated ${meta.generatedAt})`,
  );
}

main();
