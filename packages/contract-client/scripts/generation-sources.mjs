import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const CONTRACTS_ROOT = path.resolve(PACKAGE_ROOT, "..", "contracts");
export const OUT_DIR = path.join(PACKAGE_ROOT, "src", "generated");
export const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const same = (actual, expected, description) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${description} differs`);
};

/** Only the two explicitly reviewed releases are supported. Paths and operations come from their registry. */
export function loadGenerationSources() {
  const registry = readJson(path.join(CONTRACTS_ROOT, "manifest.json"));
  same(Object.keys(registry.versions).sort(), ["2.0.0", "2.1.0"], "supported versions");
  same(registry.legacy, ["2.0.0"], "legacy version");
  if (registry.current !== "2.1.0") throw new Error("unsupported current version");
  const current = registry.versions[registry.current];
  const approval = readJson(path.join(CONTRACTS_ROOT, current.approval));
  const baseline = readJson(path.join(CONTRACTS_ROOT, current.baseline));
  if (sha256(path.join(CONTRACTS_ROOT, current.baseline)) !== current.baselineSha256) throw new Error("formal baseline hash differs");
  if (approval.approvedFiles["manifest.json"] !== sha256(path.join(CONTRACTS_ROOT, "manifest.json"))) throw new Error("approved registry hash differs");
  if (approval.baselineSha256 !== current.baselineSha256) throw new Error("approval baseline identity differs");
  same(registry.operationVersions, baseline.candidateRegistry.operationVersions, "approved operation registry");
  const sources = { "manifest.json": sha256(path.join(CONTRACTS_ROOT, "manifest.json")) };
  const versions = [];
  for (const version of [...registry.legacy, registry.current]) {
    const entry = registry.versions[version];
    if (entry.status !== "frozen") throw new Error(`release ${version} is not frozen`);
    const artifacts = readJson(path.join(CONTRACTS_ROOT, entry.artifactManifest));
    if (artifacts.contractVersion !== version) throw new Error(`artifact version differs: ${version}`);
    const schemaFiles = Object.keys(artifacts.files).filter((name) => name.startsWith(`${entry.schemaDirectory}/`)).sort();
    const actualFiles = fs.readdirSync(path.join(CONTRACTS_ROOT, entry.schemaDirectory)).map((name) => `${entry.schemaDirectory}/${name}`).sort();
    same(actualFiles, schemaFiles, `schema source file set for ${version}`);
    const schemas = schemaFiles.map((name) => {
      if (sha256(path.join(CONTRACTS_ROOT, name)) !== artifacts.files[name]) throw new Error(`frozen source changed: ${name}`);
      sources[name] = sha256(path.join(CONTRACTS_ROOT, name));
      const schema = readJson(path.join(CONTRACTS_ROOT, name));
      if (schema["x-jdlens-contract-version"] !== version || schema.title !== path.basename(name, ".schema.json")) throw new Error(`schema identity differs: ${name}`);
      return { name, schema };
    });
    for (const name of [entry.openapi, entry.artifactManifest, entry.baseline, ...(entry.approval ? [entry.approval] : [])]) sources[name] = sha256(path.join(CONTRACTS_ROOT, name));
    if (sources[entry.openapi] !== artifacts.files[entry.openapi]) throw new Error(`frozen OpenAPI changed: ${entry.openapi}`);
    versions.push({ version, entry, schemas, prefix: version === registry.current ? "current/" : "" });
  }
  const producerFiles = ["check-drift.mjs", "copy-validator-runtime.mjs", "generate.mjs", "generation-sources.mjs", "standalone-validators.mjs", "verify-determinism.mjs"];
  same(fs.readdirSync(path.join(PACKAGE_ROOT, "scripts")).sort(), producerFiles, "generation script file set");
  const producers = Object.fromEntries(["package.json", ...producerFiles.map((name) => `scripts/${name}`)].map((name) => [name, sha256(path.join(PACKAGE_ROOT, name))]));
  const extensionRoot = 'extensions/markdown-import/';
  const manifestName = extensionRoot + 'manifest.json';
  const extension = readJson(path.join(CONTRACTS_ROOT, manifestName));
  if (extension.version !== 'markdown-import/1') throw new Error('unsupported local import version');
  same(Object.keys(extension.files).sort(), ['MarkdownParseResult.schema.json', 'ResumeImportTask.schema.json', 'generate.mjs', 'source.mjs'], 'local import source set');
  sources[manifestName] = sha256(path.join(CONTRACTS_ROOT, manifestName));
  for (const [name, hash] of Object.entries(extension.files)) {
    const source = extensionRoot + name;
    if (sha256(path.join(CONTRACTS_ROOT, source)) !== hash) throw new Error('local import source drift: ' + name);
    sources[source] = hash;
  }
  const markdown = ['MarkdownParseResult', 'ResumeImportTask'].map(title => ({ name: extensionRoot + title + '.schema.json', schema: readJson(path.join(CONTRACTS_ROOT, extensionRoot + title + '.schema.json')) }));
  const historyRoot = 'extensions/resume-history/';
  const historyManifest = historyRoot + 'manifest.json';
  const history = readJson(path.join(CONTRACTS_ROOT, historyManifest));
  const names = ['ResumeHistoryBackupPackage', 'ResumeVersion'];
  if (history.version !== '2.2.0' || history.decision !== 'CCR-15') throw new Error('unsupported local history version');
  same(Object.keys(history.files).sort(), names.map((title) => title + '.schema.json'), 'local history source set');
  sources[historyManifest] = sha256(path.join(CONTRACTS_ROOT, historyManifest));
  const resumeHistory = names.map((title) => {
    const file = title + '.schema.json';
    const name = historyRoot + file;
    const hash = sha256(path.join(CONTRACTS_ROOT, name));
    if (hash !== history.files[file]) throw new Error('local history source drift: ' + name);
    sources[name] = hash;
    return { name, schema: readJson(path.join(CONTRACTS_ROOT, name)) };
  });
  return { registry, versions, markdown, resumeHistory, producers, sources: Object.fromEntries(Object.entries(sources).sort(([a], [b]) => a.localeCompare(b))) };
}

export function expectedOutputs(versions) {
  return ["GENERATION-META.json", "version-registry.json", 'markdown/schemas/MarkdownParseResult.ts', 'markdown/schemas/ResumeImportTask.ts', 'markdown/schemas/index.ts', 'markdown/validators.js', 'markdown/validators.d.ts', 'markdown/relaxed-ResumeImportTask.js', 'markdown/relaxed-ResumeImportTask.d.ts', ...versions.flatMap(({ prefix, schemas }) => [
    `${prefix}META.json`, `${prefix}openapi.d.ts`, `${prefix}schemas-bundle.json`, `${prefix}schemas/index.ts`,
    `${prefix}validators.js`, `${prefix}validators.d.ts`,
    ...(prefix === "" ? ["relaxed-WizardDraft.js", "relaxed-WizardDraft.d.ts", "relaxed-ImportTask.js", "relaxed-ImportTask.d.ts"] : []),
    ...schemas.map(({ schema }) => `${prefix}schemas/${schema.title}.ts`),
  ]), 'resume-history/schemas/ResumeHistoryBackupPackage.ts', 'resume-history/schemas/ResumeVersion.ts', 'resume-history/schemas/index.ts', 'resume-history/validators.js', 'resume-history/validators.d.ts'].sort();
}

export function snapshot(dir = OUT_DIR) {
  const files = new Map();
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) files.set(path.relative(dir, full).split(path.sep).join("/"), fs.readFileSync(full));
      else throw new Error(`unsupported generated entry: ${full}`);
    }
  }
  walk(dir);
  return new Map([...files].sort(([a], [b]) => a.localeCompare(b)));
}
