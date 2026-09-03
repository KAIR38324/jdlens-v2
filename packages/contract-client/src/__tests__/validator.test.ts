/**
 * Runtime validator tests against the generated frozen-contract bundle.
 * Fixture instances come from packages/contracts/fixtures/v2 (read-only).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ContractValidationError } from "../errors.js";
import { SCHEMA_TITLES, assertValid, getFrozenSchema, getValidator, validateSchema } from "../validator.js";

const FIXTURES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../packages/contracts/fixtures/v2",
);

function readFixture(rel: string): unknown {
  return JSON.parse(readFileSync(path.join(FIXTURES_DIR, rel), "utf8")) as unknown;
}

describe("schema registry", () => {
  it("loads all 107 frozen schemas", () => {
    expect(SCHEMA_TITLES).toHaveLength(107);
  });

  it("resolves validators for known titles and rejects unknown ones", () => {
    expect(getValidator("Resume")).toBeTypeOf("function");
    expect(getValidator("API02StreamEvent")).toBeTypeOf("function");
    expect(getValidator("NoSuchSchema")).toBeUndefined();
    expect(() => validateSchema("NoSuchSchema", {})).toThrow(ContractValidationError);
  });

  it("getFrozenSchema returns a deep copy: mutating it never touches the registry", () => {
    const first = getFrozenSchema("PartialDate");
    expect(first).toBeDefined();
    first!["minLength"] = 999;
    (first!["properties"] as Record<string, unknown>)["hacked"] = true;
    const second = getFrozenSchema("PartialDate")!;
    expect(second).not.toBe(first);
    expect(second["minLength"]).toBeUndefined();
    expect((second["properties"] as Record<string, unknown>)["hacked"]).toBeUndefined();
  });
});

describe("validateSchema", () => {
  it("accepts a valid PartialDate and rejects a missing year", () => {
    expect(validateSchema("PartialDate", { year: 2024, month: 5 }).valid).toBe(true);
    const invalid = validateSchema("PartialDate", { month: 5 });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(0);
  });

  it("enforces the PartialDate day-requires-month conditional at runtime", () => {
    // The generated TS types drop if/then constraints; Ajv must still reject
    // { year, day } without month.
    expect(validateSchema("PartialDate", { year: 2024, day: 15 }).valid).toBe(false);
  });

  it("accepts the frozen API-01 success fixture and rejects a tampered copy", () => {
    const envelope = readFixture("api-01/success.response.json");
    expect(validateSchema("API01SuccessResponse", envelope).valid).toBe(true);

    const tampered = { ...(envelope as Record<string, unknown>) };
    delete tampered["requestId"];
    const result = validateSchema("API01SuccessResponse", tampered);
    expect(result.valid).toBe(false);
  });

  it("narrows stream events with their conditional payload constraints", () => {
    const lines = readFileSync(path.join(FIXTURES_DIR, "api-02/stream-complete.ndjson"), "utf8")
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line) as unknown);
    for (const event of lines) {
      expect(validateSchema("API02StreamEvent", event).valid).toBe(true);
    }
    // A completed event whose data does not satisfy ResumeFieldAssistResult
    // must be rejected even though the envelope fields are well-formed.
    const completed = structuredClone(lines.at(-1)) as { data: unknown };
    completed.data = { wrong: true };
    expect(validateSchema("API02StreamEvent", completed).valid).toBe(false);
  });

  it("assertValid throws ContractValidationError with issue details", () => {
    expect(() => assertValid("PartialDate", {})).toThrow(ContractValidationError);
    try {
      assertValid("PartialDate", {});
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ContractValidationError);
      const issues = (err as ContractValidationError).issues;
      expect(issues.length).toBeGreaterThan(0);
      expect(issues[0]?.keyword).toBeTypeOf("string");
    }
  });
});
