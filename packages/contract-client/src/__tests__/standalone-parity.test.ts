import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020, { type ErrorObject } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { beforeAll, expect, it } from "vitest";
import { getCurrentFrozenSchema, getCurrentValidator, getFrozenSchema, getValidator, validateCurrentSchema, validateSchema } from "../validator.js";
import type { SchemaValidationIssue } from "../errors.js";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const releases = ["2.0.0", "2.1.0"] as const;
const references = new Map<string, Ajv2020>();
const bundles = new Map<string, Record<string, Record<string, unknown>>>();
const issues = (errors: ErrorObject[] | null | undefined): SchemaValidationIssue[] => (errors ?? []).map((e) => ({ path: e.instancePath, keyword: e.keyword, message: e.message ?? "validation failed", params: e.params }));

beforeAll(() => {
  for (const version of releases) {
    const prefix = version === "2.0.0" ? "" : "current/";
    const bundle = JSON.parse(fs.readFileSync(path.join(repo, "packages/contract-client/src/generated", prefix + "schemas-bundle.json"), "utf8"));
    const reference = new Ajv2020({ strict: true, allErrors: true });
    addFormats(reference);
    for (const keyword of ["x-jdlens-contract-version", "x-jdlens-source-hashes", "x-jdlens-map"]) reference.addKeyword({ keyword, schemaType: ["boolean", "object", "string", "number", "array", "null"] });
    for (const schema of Object.values(bundle)) reference.addSchema(schema as Record<string, unknown>);
    for (const schema of Object.values(bundle)) reference.getSchema((schema as Record<string, unknown>).$id as string);
    references.set(version, reference);
    bundles.set(version, bundle);
  }
});

it.each(releases)("preserves %s validity and public error issues across every schema and frozen JSON fixture", (version) => {
  const directory = path.join(repo, "packages/contracts/fixtures", version === "2.0.0" ? "v2" : "v2.1");
  const values: unknown[] = [null, {}, [], "", 0, true, { year: 2024, day: 2 }, { year: 2024, month: 2, day: 2 }];
  const walk = (folder: string) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name.endsWith(".json") && !["manifest.json", "SHA256SUMS.json"].includes(entry.name)) values.push(JSON.parse(fs.readFileSync(file, "utf8")));
      else if (entry.name.endsWith(".ndjson")) values.push(...fs.readFileSync(file, "utf8").trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)));
    }
  };
  walk(directory);
  const validate = version === "2.0.0" ? validateSchema : validateCurrentSchema;
  for (const [title, schema] of Object.entries(bundles.get(version)!)) {
    const reference = references.get(version)!.getSchema(schema.$id as string)!;
    for (const value of values) {
      const valid = reference(value) === true;
      expect(validate(title, value), `${version}/${title}`).toEqual({ valid, errors: valid ? [] : issues(reference.errors) });
    }
  }
});

it("keeps formats, Unicode lengths and validator metadata while raw-schema access remains isolated", () => {
  for (const [get, frozen, validate] of [[getValidator, getFrozenSchema, validateSchema], [getCurrentValidator, getCurrentFrozenSchema, validateCurrentSchema]] as const) {
    expect(get("WizardDraft")?.schema).toEqual(frozen("WizardDraft"));
    const source = frozen("PartialDate")!;
    source.properties = {};
    expect(validate("PartialDate", { year: 2024, day: 2 }).valid).toBe(false);
    const content = JSON.parse(fs.readFileSync(path.join(repo, "packages/contracts/fixtures/v2/common/zh-tech-resume.json"), "utf8")).content;
    content.basics.fullName = "😀".repeat(200);
    expect(validate("ResumeContent", content).valid).toBe(true);
    content.basics.fullName += "😀";
    expect(validate("ResumeContent", content).valid).toBe(false);
    content.basics.fullName = "合成姓名";
    content.basics.email = "unfinished@";
    expect(validate("ResumeContent", content).valid).toBe(false);
    content.basics.email = "synthetic@example.test";
    content.basics.links = [{ label: "site", url: "https://example.test/path" }];
    expect(validate("ResumeContent", content).valid).toBe(true);
    content.basics.links[0].url = "invalid url";
    expect(validate("ResumeContent", content).valid).toBe(false);
  }
});
