/**
 * Generates TypeScript artifacts from the frozen contracts in ../../contracts.
 *
 * Steps:
 *  1. Stage a temp copy of the OpenAPI document + 107 JSON Schemas with the
 *     fictional absolute base URL (https://schemas.jdlens.local/v2/) rewritten
 *     to relative paths so openapi-typescript / json-schema-to-typescript can
 *     resolve $refs without network access.
 *  2. Generate src/generated/openapi.d.ts (openapi-typescript).
 *  3. Generate src/generated/schemas/{Title}.ts per schema + index.ts barrel
 *     (json-schema-to-typescript).
 *  4. Emit src/generated/schemas-bundle.json — the original (unmodified)
 *     schemas keyed by title, used by the runtime Ajv validator.
 *  5. Write src/generated/META.json with contractVersion + sha256 of every
 *     source file (used by check-drift.mjs). META.json is fully deterministic:
 *     it carries no timestamps, so rerunning generate on unchanged contracts
 *     produces byte-identical output and leaves the git worktree clean.
 *
 * The contracts directory is NEVER written to.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";
import { compile } from "json-schema-to-typescript";

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTRACTS_ROOT = path.resolve(PACKAGE_ROOT, "..", "contracts");
const OPENAPI_FILE = path.join(CONTRACTS_ROOT, "openapi", "jdlens-api.v2.yaml");
const SCHEMAS_DIR = path.join(CONTRACTS_ROOT, "schemas", "v2");
const OUT_DIR = path.join(PACKAGE_ROOT, "src", "generated");
const OUT_SCHEMAS_DIR = path.join(OUT_DIR, "schemas");

const ABSOLUTE_BASE = "https://schemas.jdlens.local/v2/";
const BANNER =
  "/**\n" +
  " * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).\n" +
  " * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.\n" +
  " */\n\n";

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function listSchemaFiles() {
  return fs
    .readdirSync(SCHEMAS_DIR)
    .filter((f) => f.endsWith(".schema.json"))
    .sort();
}

/** Stage rewritten copies in a temp dir; returns { tmpDir, openApiTmp, schemasTmpDir }. */
function stageTempCopies(schemaFiles) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "jdlens-contract-gen-"));
  const schemasTmpDir = path.join(tmpDir, "schemas");
  fs.mkdirSync(schemasTmpDir, { recursive: true });

  let openApi = fs.readFileSync(OPENAPI_FILE, "utf8");
  openApi = openApi.split("../schemas/v2/").join("./schemas/");
  const openApiTmp = path.join(tmpDir, "openapi.json");
  fs.writeFileSync(openApiTmp, openApi);

  for (const file of schemaFiles) {
    const rewritten = fs
      .readFileSync(path.join(SCHEMAS_DIR, file), "utf8")
      .split(ABSOLUTE_BASE)
      .join("./");
    fs.writeFileSync(path.join(schemasTmpDir, file), rewritten);
  }
  return { tmpDir, openApiTmp, schemasTmpDir };
}

async function main() {
  const schemaFiles = listSchemaFiles();
  if (schemaFiles.length !== 107) {
    console.warn(`[generate] expected 107 schemas, found ${schemaFiles.length}`);
  }

  const { tmpDir, openApiTmp, schemasTmpDir } = stageTempCopies(schemaFiles);
  try {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
    fs.mkdirSync(OUT_SCHEMAS_DIR, { recursive: true });

    // 1. OpenAPI -> paths/operations types
    const ast = await openapiTS(pathToFileURL(openApiTmp), { silent: true });
    fs.writeFileSync(path.join(OUT_DIR, "openapi.d.ts"), BANNER + astToString(ast));

    // 2. Per-schema TS types + runtime bundle
    const titles = [];
    const bundle = {};
    for (const file of schemaFiles) {
      const original = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, file), "utf8"));
      const staged = JSON.parse(fs.readFileSync(path.join(schemasTmpDir, file), "utf8"));
      const title = staged.title ?? file.replace(/\.schema\.json$/, "");
      titles.push(title);
      bundle[title] = original;
      const ts = await compile(staged, title, {
        bannerComment: "",
        cwd: schemasTmpDir,
      });
      fs.writeFileSync(path.join(OUT_SCHEMAS_DIR, `${title}.ts`), BANNER + ts);
    }

    const barrel =
      BANNER +
      titles
        .map((t) => `export type { ${t} } from "./${t}.js";`)
        .join("\n") +
      "\n";
    fs.writeFileSync(path.join(OUT_SCHEMAS_DIR, "index.ts"), barrel);

    fs.writeFileSync(
      path.join(OUT_DIR, "schemas-bundle.json"),
      JSON.stringify(bundle),
    );

    // 3. META.json with source hashes for drift detection. Deterministic by
    // contract: no wall-clock fields — drift is detected from content hashes
    // alone, and `pnpm run check` must never dirty the worktree.
    const meta = {
      contractVersion: "2.0.0",
      sources: {
        "openapi/jdlens-api.v2.yaml": sha256(OPENAPI_FILE),
        ...Object.fromEntries(
          schemaFiles.map((f) => [`schemas/v2/${f}`, sha256(path.join(SCHEMAS_DIR, f))]),
        ),
      },
    };
    fs.writeFileSync(path.join(OUT_DIR, "META.json"), JSON.stringify(meta, null, 2) + "\n");

    console.log(
      `[generate] openapi.d.ts + ${titles.length} schema types + bundle + META.json written (contract ${meta.contractVersion})`,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("[generate] failed:", err);
  process.exit(1);
});
