/**
 * Pre-compiles the frozen contract schemas (CapturePayload, ExtensionHandoff)
 * and the local handshake envelope schemas into Ajv standalone validators.
 *
 * MV3 CSP forbids eval/new Function, so the extension must never compile Ajv
 * at runtime; this script bakes the validators into src/generated/validators.ts
 * at build time. All $refs are resolved from local files only — no network.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const extRoot = resolve(here, "..");
const schemasDir = resolve(extRoot, "../../packages/contracts/schemas/v2");
const outFile = resolve(extRoot, "src/generated/validators.ts");

const captureSchema = JSON.parse(readFileSync(resolve(schemasDir, "CapturePayload.schema.json"), "utf8"));
const handoffSchema = JSON.parse(readFileSync(resolve(schemasDir, "ExtensionHandoff.schema.json"), "utf8"));
const envelopeDoc = JSON.parse(readFileSync(resolve(extRoot, "src/protocol/envelopes.json"), "utf8"));

const ajv = new Ajv2020({
  strict: true,
  allErrors: true,
  code: { source: true, esm: true },
});
// Only the formats actually referenced by the frozen schemas are registered,
// and only as regexes so Ajv standalone inlines them as literals. Formats
// registered as functions would force a runtime require("ajv-formats") in the
// generated module, which MV3 CSP forbids. Deviations from ajv-formats:
// - date-time drops the leap-year calendar comparison (regex shape only);
// - uri uses the full URI grammar regex; the NOT_URI_FRAGMENT pre-check in
//   ajv-formats is redundant because the grammar mandates a scheme colon.
ajv.addFormat("uuid", /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i);
ajv.addFormat(
  "date-time",
  /^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i,
);
ajv.addFormat(
  "uri",
  /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
);
// Annotation keywords used by the frozen contract; registered so Ajv strict mode accepts them.
for (const keyword of ["x-jdlens-contract-version", "x-jdlens-source-hashes", "x-jdlens-map"]) {
  ajv.addKeyword({ keyword });
}

ajv.addSchema(captureSchema);
ajv.addSchema(handoffSchema);

const envelopeSchemas = envelopeDoc.schemas;
const envelopeExportNames = {
  "handoff-ready": "validateHandoffReady",
  "handoff-deliver": "validateHandoffDeliver",
  "handoff-accept": "validateHandoffAccept",
  "handoff-cancel": "validateHandoffCancel",
  "handoff-unavailable": "validateHandoffUnavailable",
};

for (const schema of Object.values(envelopeSchemas)) {
  ajv.addSchema(schema);
}

const anyEnvelopeId = "https://jdlens.local/extension/envelopes/any.schema.json";
ajv.addSchema({
  $id: anyEnvelopeId,
  title: "AnyHandoffEnvelope",
  oneOf: Object.values(envelopeSchemas).map((s) => ({ $ref: s.$id })),
});

const exportsMap = {
  validateCapturePayload: captureSchema.$id,
  validateExtensionHandoff: handoffSchema.$id,
  ...Object.fromEntries(
    Object.entries(envelopeExportNames).map(([kind, name]) => [name, envelopeSchemas[kind].$id]),
  ),
  validateEnvelope: anyEnvelopeId,
};

const moduleCodeRaw = standaloneCode(ajv, exportsMap);

// Ajv 8 standalone emits `require("ajv/dist/runtime/ucs2length").default` for
// the ucs2length runtime helper even with esm:true. Bare require breaks MV3
// bundles, so the helper is inlined here (verbatim port of the Ajv algorithm)
// and the require call sites are rewritten to the local function name.
const UCS2_FN = `function __jdlensUcs2length(str) {
  const len = str.length;
  let length = 0;
  let pos = 0;
  let value;
  while (pos < len) {
    length++;
    value = str.charCodeAt(pos++);
    if (value >= 0xd800 && value <= 0xdbff && pos < len) {
      // high surrogate; consume the matching low surrogate when present
      value = str.charCodeAt(pos);
      if ((value & 0xfc00) === 0xdc00) pos++;
    }
  }
  return length;
}
`;
let moduleCode = moduleCodeRaw
  .split('require("ajv/dist/runtime/ucs2length").default')
  .join("__jdlensUcs2length");

if (/require\(/.test(moduleCode)) {
  const leftover = [...moduleCode.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]);
  throw new Error(
    `[build-validators] unexpected runtime require(s) left in standalone output: ${leftover.join(", ")}`,
  );
}

const header = `/**
 * AUTO-GENERATED by scripts/build-validators.mjs — do not edit by hand.
 *
 * Ajv standalone (pre-compiled) validators for:
 * - frozen contract schemas CapturePayload / ExtensionHandoff (contract 2.0.0)
 * - local handoff envelopes (src/protocol/envelopes.json)
 *
 * Regenerate with: node scripts/build-validators.mjs
 */
/* eslint-disable */
// @ts-nocheck
`;

const footer = `
/**
 * Builds human-readable descriptions from a validator's .errors array.
 * Returns an empty array when validation passed.
 */
export function describeErrors(validator) {
  const errors = (validator && validator.errors) || [];
  return errors.map((e) => {
    const path = e.instancePath || "(root)";
    return path + ": " + (e.message || e.keyword);
  });
}

/** Validates any handoff envelope and returns its kind, or null when invalid. */
export function matchEnvelope(value) {
  if (!validateEnvelope(value)) return null;
  return value.kind;
}
`;

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, header + UCS2_FN + moduleCode + footer, "utf8");

const names = Object.keys(exportsMap).join(", ");
console.log(`[build-validators] wrote ${outFile}`);
console.log(`[build-validators] exports: ${names}, describeErrors, matchEnvelope`);
