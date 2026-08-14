import { existsSync, readFileSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTRACT_VERSION } from "./contract-source.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const baseArg = process.argv.indexOf("--base");
const basePath = baseArg >= 0 ? resolve(process.cwd(), process.argv[baseArg + 1]) : join(root, "baselines", `jdlens-api.${CONTRACT_VERSION}.json`);
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const failures = [];

if (!existsSync(basePath)) {
  if (baseArg >= 0) throw new Error(`baseline does not exist: ${basePath}`);
  console.log("breaking-change check skipped: no approved frozen baseline; run npm run freeze:baseline -- --approve only after integration approval.");
  process.exit(0);
}

const base = readJson(basePath);
if (base.format !== "jdlens-contract-baseline/v1") {
  if (baseArg >= 0) throw new Error(`baseline ${basePath} is legacy or incomplete; create an explicit v1 baseline after approval.`);
  console.log("breaking-change check skipped: checked-in baseline is legacy/incomplete and is not used for candidate approval.");
  process.exit(0);
}

const current = {
  openapi: readJson(join(root, "openapi", "jdlens-api.v2.yaml")),
  schemas: Object.fromEntries(Object.keys(base.schemas).map((file) => [file, readJson(join(root, "schemas", "v2", file))])),
  errors: readJson(join(root, "errors", "error-codes.v2.json")),
  warnings: readJson(join(root, "warnings", "warning-codes.v2.json")),
  fixtureManifest: readJson(join(root, "fixtures", "v2", "manifest.json")),
};
const fail = (message) => failures.push(message);

for (const [path, pathItem] of Object.entries(base.openapi.paths ?? {})) {
  if (!current.openapi.paths?.[path]) { fail(`removed path ${path}`); continue; }
  for (const method of ["get", "post", "put", "patch", "delete"]) {
    const oldOperation = pathItem[method];
    if (!oldOperation) continue;
    const nextOperation = current.openapi.paths[path][method];
    if (!nextOperation) { fail(`removed operation ${method.toUpperCase()} ${path}`); continue; }
    for (const status of Object.keys(oldOperation.responses ?? {})) if (!nextOperation.responses?.[status]) fail(`removed response ${status} from ${method.toUpperCase()} ${path}`);
  }
}

const typeSet = (schema) => new Set(Array.isArray(schema?.type) ? schema.type : schema?.type ? [schema.type] : []);
const compareSchema = (oldSchema, nextSchema, path) => {
  if (oldSchema?.$ref && nextSchema?.$ref && oldSchema.$ref !== nextSchema.$ref) fail(`$ref target changed at ${path}: ${oldSchema.$ref} -> ${nextSchema.$ref}`);
  const oldTypes = typeSet(oldSchema);
  const nextTypes = typeSet(nextSchema);
  if (oldTypes.size && nextTypes.size && [...oldTypes].some((type) => !nextTypes.has(type))) fail(`type narrowed at ${path}`);
  if (Array.isArray(oldSchema?.enum) && Array.isArray(nextSchema?.enum) && oldSchema.enum.some((value) => !nextSchema.enum.some((next) => JSON.stringify(next) === JSON.stringify(value)))) fail(`enum value removed at ${path}`);
  for (const [name, oldProperty] of Object.entries(oldSchema?.properties ?? {})) {
    if (!(name in (nextSchema?.properties ?? {}))) { fail(`field removed or renamed at ${path}/properties/${name}`); continue; }
    compareSchema(oldProperty, nextSchema.properties[name], `${path}/properties/${name}`);
  }
  const oldRequired = new Set(oldSchema?.required ?? []);
  const nextRequired = new Set(nextSchema?.required ?? []);
  for (const name of nextRequired) if (!oldRequired.has(name)) fail(`optional field became required at ${path}/properties/${name}`);
  for (const key of ["items", "additionalProperties"]) if (oldSchema?.[key] && nextSchema?.[key]) compareSchema(oldSchema[key], nextSchema[key], `${path}/${key}`);
  for (const key of ["allOf", "anyOf", "oneOf"]) for (let index = 0; index < Math.min(oldSchema?.[key]?.length ?? 0, nextSchema?.[key]?.length ?? 0); index += 1) compareSchema(oldSchema[key][index], nextSchema[key][index], `${path}/${key}/${index}`);
};

for (const [file, oldSchema] of Object.entries(base.schemas)) {
  if (!(file in current.schemas)) { fail(`schema removed ${file}`); continue; }
  compareSchema(oldSchema, current.schemas[file], `schemas/${file}`);
}
for (const catalog of [["error", base.errors.errors, current.errors.errors], ["warning", base.warnings.warnings, current.warnings.warnings]]) {
  const [kind, oldEntries, nextEntries] = catalog;
  const currentByCode = new Map(nextEntries.map((entry) => [entry.code, entry]));
  for (const oldEntry of oldEntries) {
    const nextEntry = currentByCode.get(oldEntry.code);
    if (!nextEntry) fail(`${kind} code removed: ${oldEntry.code}`);
    else if (JSON.stringify(oldEntry) !== JSON.stringify(nextEntry)) fail(`${kind} code semantics changed: ${oldEntry.code}`);
  }
}
const currentFixtureIds = new Set(current.fixtureManifest.fixtures.map((fixture) => fixture.id));
for (const fixture of base.fixtureManifest.fixtures) if (!currentFixtureIds.has(fixture.id)) fail(`fixture removed: ${fixture.id}`);

if (failures.length) { console.error(`breaking changes detected:\n${failures.join("\n")}`); process.exit(1); }
console.log(`breaking-change check passed against ${basePath}`);
