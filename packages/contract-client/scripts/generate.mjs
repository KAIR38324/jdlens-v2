/** Generates both frozen releases without writing to the contracts package. */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";
import { compile } from "json-schema-to-typescript";
import { CONTRACTS_ROOT, OUT_DIR, PACKAGE_ROOT, loadGenerationSources, sha256, snapshot } from "./generation-sources.mjs";
import { generateStandaloneValidators, generateLocalHistoryValidators, generateLocalImportValidators } from "./standalone-validators.mjs";

const ABSOLUTE_BASE = "https://schemas.jdlens.local/v2/";
const banner = (version) => "/**\n * AUTO-GENERATED from @jdlens/contracts v" + version + " (frozen).\n * Do not edit by hand; run " + String.fromCharCode(96) + "pnpm --filter @jdlens/contract-client run generate" + String.fromCharCode(96) + ".\n */\n\n";

async function generateVersion({ version, entry, schemas, prefix }, schemaDirectories) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "jdlens-contract-gen-"));
  const stagedSchemas = path.join(temporary, "schemas");
  const output = path.join(OUT_DIR, prefix);
  fs.mkdirSync(stagedSchemas);
  fs.mkdirSync(path.join(output, "schemas"), { recursive: true });
  try {
    let openapi = fs.readFileSync(path.join(CONTRACTS_ROOT, entry.openapi), "utf8");
    // Current OpenAPI deliberately retains legacy refs for API01–12/health.
    // Its current bundle contains those definitions alongside the increment.
    for (const directory of schemaDirectories) openapi = openapi.split("../" + directory + "/").join("./schemas/");
    const openapiFile = path.join(temporary, "openapi.json");
    fs.writeFileSync(openapiFile, openapi);
    for (const { name } of schemas) fs.writeFileSync(path.join(stagedSchemas, path.basename(name)), fs.readFileSync(path.join(CONTRACTS_ROOT, name), "utf8").split(ABSOLUTE_BASE).join("./"));
    const ast = await openapiTS(pathToFileURL(openapiFile), { silent: true });
    fs.writeFileSync(path.join(output, "openapi.d.ts"), banner(version) + astToString(ast));
    const bundle = {};
    for (const { name, schema } of schemas) {
      const staged = JSON.parse(fs.readFileSync(path.join(stagedSchemas, path.basename(name)), "utf8"));
      const ts = await compile(staged, schema.title, { bannerComment: "", cwd: stagedSchemas });
      fs.writeFileSync(path.join(output, "schemas", schema.title + ".ts"), banner(version) + ts);
      bundle[schema.title] = schema;
    }
    fs.writeFileSync(path.join(output, "schemas/index.ts"), banner(version) + schemas.map(({ schema }) => 'export type { ' + schema.title + ' } from "./' + schema.title + '.js";').join("\n") + "\n");
    fs.writeFileSync(path.join(output, "schemas-bundle.json"), JSON.stringify(bundle));
    generateStandaloneValidators(output, schemas, version, banner(version));
    // Keep the historical legacy META format and bytes exactly intact.
    const meta = { contractVersion: version, sources: {
      [entry.openapi]: sha256(path.join(CONTRACTS_ROOT, entry.openapi)),
      ...Object.fromEntries(schemas.map(({ name }) => [name, sha256(path.join(CONTRACTS_ROOT, name))])),
    } };
    fs.writeFileSync(path.join(output, "META.json"), JSON.stringify(meta, null, 2) + "\n");
    console.log("[generate] " + version + ": " + schemas.length + " schema types + OpenAPI + bundle + META");
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
}

async function generateLocalExtension({ directory, base, extension, schemaBase, decision, generateValidators }) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'jdlens-local-contract-gen-'));
  const localOutput = path.join(OUT_DIR, directory);
  fs.mkdirSync(path.join(localOutput, 'schemas'), { recursive: true });
  const localBanner = `/** AUTO-GENERATED from approved ${decision}. Do not edit. */\n\n`;
  try {
    for (const { schema } of [...base, ...extension]) fs.writeFileSync(path.join(temporary, schema.title + '.schema.json'), JSON.stringify(schema).split(ABSOLUTE_BASE).join('./').split(schemaBase).join('./'));
    for (const { schema } of extension) {
      const staged = JSON.parse(fs.readFileSync(path.join(temporary, schema.title + '.schema.json'), 'utf8'));
      fs.writeFileSync(path.join(localOutput, 'schemas', schema.title + '.ts'), localBanner + await compile(staged, schema.title, { bannerComment: '', cwd: temporary }));
    }
    fs.writeFileSync(path.join(localOutput, 'schemas/index.ts'), localBanner + extension.map(({ schema }) => `export type { ${schema.title} } from './${schema.title}.js';`).join('\n') + '\n');
    generateValidators(localOutput, base, extension, localBanner);
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
}

async function main() {
  const { registry, versions, markdown, resumeHistory, sources, producers } = loadGenerationSources();
  // The recursive replacement is restricted to this package's generated directory.
  if (path.basename(OUT_DIR) !== "generated" || fs.realpathSync(path.dirname(OUT_DIR)) !== fs.realpathSync(path.join(PACKAGE_ROOT, "src")) || (fs.existsSync(OUT_DIR) && fs.lstatSync(OUT_DIR).isSymbolicLink())) throw new Error("unsafe generated output directory");
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  for (const version of versions) await generateVersion(version, versions.map(({ entry }) => entry.schemaDirectory));
  await generateLocalExtension({
    directory: 'markdown', base: versions.find(({ version }) => version === '2.0.0').schemas, extension: markdown,
    schemaBase: 'https://schemas.jdlens.local/extensions/markdown-import/v1/', decision: 'CCR-14 local Markdown contract', generateValidators: generateLocalImportValidators,
  });
  await generateLocalExtension({
    directory: 'resume-history', base: versions.find(({ version }) => version === '2.1.0').schemas, extension: resumeHistory,
    schemaBase: 'https://schemas.jdlens.local/local/resume-history/2.2/', decision: 'CCR-15 local resume history contract', generateValidators: generateLocalHistoryValidators,
  });
  fs.writeFileSync(path.join(OUT_DIR, "version-registry.json"), JSON.stringify({ current: registry.current, legacy: registry.legacy, operationVersions: registry.operationVersions }, null, 2) + "\n");
  const outputs = Object.fromEntries([...snapshot()].map(([name, bytes]) => [name, crypto.createHash("sha256").update(bytes).digest("hex")]));
  fs.writeFileSync(path.join(OUT_DIR, "GENERATION-META.json"), JSON.stringify({ format: "jdlens-client-generation/v1", versions: versions.map(({ version }) => version), sources, producers, outputs }, null, 2) + "\n");
}
main().catch((error) => { console.error("[generate] failed:", error.message); process.exitCode = 1; });
