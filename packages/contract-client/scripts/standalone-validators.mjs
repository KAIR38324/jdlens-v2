import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
import addFormats from "ajv-formats";
import { buildSync } from "esbuild";
import ts from "typescript";
import { PACKAGE_ROOT } from "./generation-sources.mjs";

const ANNOTATION_KEYWORDS = ["x-jdlens-contract-version", "x-jdlens-source-hashes", "x-jdlens-map"];
export const RELAXED_SCHEMA_TITLES = {
  WizardDraft: ["WizardDraft", "ResumeContent", "PartialDate"],
  ImportTask: ["ImportTask", "FileParseResult", "TextBlock", "Warning", "ResumeStructureResult", "ResumeContent", "PartialDate", "EvidenceRef", "ErrorObject", "ErrorDetail"],
};

/** Exact existing local-draft transformation; completion still uses frozen strict validators. */
export function relaxDraftSchema(schema) {
  const walk = (node) => {
    if (Array.isArray(node)) return node.map(walk);
    if (node !== null && typeof node === "object") {
      const out = {};
      for (const [key, value] of Object.entries(node)) {
        if (key === "minLength" && value === 1) out[key] = 0;
        else if (key !== "format" || (value !== "email" && value !== "uri")) out[key] = walk(value);
      }
      return out;
    }
    return node;
  };
  return walk(schema);
}

function compileModule(schemas, titles) {
  // Each release/draft family gets its own registry: identical $ids never mix.
  const ajv = new Ajv2020({ strict: true, allErrors: true, inlineRefs: false, code: { source: true, esm: true } });
  addFormats(ajv);
  for (const keyword of ANNOTATION_KEYWORDS) ajv.addKeyword({ keyword, schemaType: ["boolean", "object", "string", "number", "array", "null"] });
  for (const schema of schemas) ajv.addSchema(schema);
  const byTitle = Object.fromEntries(schemas.map((schema) => [schema.title, schema]));
  const code = standaloneCode(ajv, Object.fromEntries(titles.map((title) => [title, byTitle[title].$id])));
  // Ajv's emitted helper requires are bundled here, never evaluated in the renderer.
  const result = buildSync({ stdin: { contents: code, resolveDir: PACKAGE_ROOT }, bundle: true, platform: "browser", format: "esm", target: "es2022", write: false, legalComments: "eof", logLevel: "silent" });
  const javascript = result.outputFiles[0].text;
  const ast = ts.createSourceFile("validators.js", javascript, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const inspect = (node) => {
    if ((ts.isCallExpression(node) || ts.isNewExpression(node)) && ts.isIdentifier(node.expression) && ["require", "eval", "Function"].includes(node.expression.text)) throw new Error("standalone output contains runtime compilation/loading");
    ts.forEachChild(node, inspect);
  };
  inspect(ast);
  return javascript;
}

function writeModule(output, basename, schemas, titles, banner) {
  fs.writeFileSync(path.join(output, basename + ".js"), banner + compileModule(schemas, titles));
  fs.writeFileSync(path.join(output, basename + ".d.ts"), banner + 'import type { ValidateFunction } from "ajv";\n' + titles.map((title) => `export declare const ${title}: ValidateFunction;`).join("\n") + "\n");
}

export function generateStandaloneValidators(output, schemas, version, banner) {
  const values = schemas.map(({ schema }) => schema);
  writeModule(output, "validators", values, values.map((schema) => schema.title), banner);
  if (version === "2.0.0") {
    for (const [title, reachable] of Object.entries(RELAXED_SCHEMA_TITLES)) {
      writeModule(output, "relaxed-" + title, values.filter((schema) => reachable.includes(schema.title)).map(relaxDraftSchema), [title], banner);
    }
  }
}

export function generateLocalImportValidators(output, legacy, extension, banner) {
  const values = [...legacy, ...extension].map(({ schema }) => schema);
  writeModule(output, 'validators', values, ['MarkdownParseResult', 'ResumeImportTask'], banner);
  writeModule(output, 'relaxed-ResumeImportTask', values.map(relaxDraftSchema), ['ResumeImportTask'], banner);
}

export function generateLocalHistoryValidators(output, current, extension, banner) {
  const values = [...current, ...extension].map(({ schema }) => schema);
  writeModule(output, 'validators', values, extension.map(({ schema }) => schema.title), banner);
}
