import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTRACT_VERSION } from "./contract-source.mjs";

if (!process.argv.includes("--approve")) {
  throw new Error("Refusing to write a release baseline without --approve. Run this only after the integration owner approves the contract.");
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const schemaDir = join(root, "schemas", "v2");
const schemas = Object.fromEntries(readdirSync(schemaDir)
  .filter((file) => file.endsWith(".schema.json"))
  .sort()
  .map((file) => [file, readJson(join(schemaDir, file))]));
const baseline = {
  format: "jdlens-contract-baseline/v1",
  contractVersion: CONTRACT_VERSION,
  openapi: readJson(join(root, "openapi", "jdlens-api.v2.yaml")),
  schemas,
  errors: readJson(join(root, "errors", "error-codes.v2.json")),
  warnings: readJson(join(root, "warnings", "warning-codes.v2.json")),
  fixtureManifest: readJson(join(root, "fixtures", "v2", "manifest.json")),
};
const output = join(root, "baselines", `jdlens-api.${CONTRACT_VERSION}.json`);
if (existsSync(output)) throw new Error(`Refusing to overwrite original approved baseline: ${output}. CCR-13 uses a separate candidate baseline; only the integration owner may approve its exact release.`);
writeFileSync(output, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
console.log(`baseline frozen: ${output}`);
