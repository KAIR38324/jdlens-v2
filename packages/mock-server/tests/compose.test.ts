import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMockServer, type MockServer } from "../src/server.js";

let mock: MockServer;
let baseUrl: string;
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../../contracts/fixtures/v2.1/${name}.json`, import.meta.url), "utf8"));
beforeAll(async () => { mock = createMockServer({ port: 0 }); baseUrl = `http://127.0.0.1:${await mock.listen()}`; });
afterAll(async () => { await mock.close(); });

describe("API13 fixture JSON operation", () => {
  it("exposes the new route alongside all legacy routes", () => {
    expect(mock.routes).toHaveLength(13);
    expect(mock.routes.find((route) => route.capability === "API-13")).toMatchObject({ path: "/api/v2/ai/resumes:compose", streaming: false });
    expect(mock.contracts.responseVersion("API-08")).toBe("2.0.0");
    expect(() => mock.contracts.responseVersion("API-99")).toThrow();
  });

  it.each(["malformed", "mode", "scenario", "mode-scenario"])("rejects %s using 2.1 error headers", async (kind) => {
    const body = fixture("rewrite.request");
    if (kind === "mode") body.mode = "unknown";
    const res = await fetch(`${baseUrl}/api/v2/ai/resumes:compose`, { method: "POST", headers: { "content-type": "application/json", ...(kind === "scenario" ? { "X-Mock-Scenario": "not-formal" } : {}), ...(kind === "mode-scenario" ? { "X-Mock-Scenario": "suggestions.response" } : {}) }, body: kind === "malformed" ? '{"private":"' : JSON.stringify(body) });
    expect(res.status).toBe(400);
    expect(res.headers.get("x-contract-version")).toBe("2.1.0");
    const payload = await res.json();
    expect(mock.contracts.current.validator("ErrorEnvelope")(payload)).toBe(true);
    expect(payload.error.code).toBe("VALIDATION_SCHEMA");
    expect(JSON.stringify(payload)).not.toContain("private");
  });

  it.each(["compose-provider-error", "compose-validation-error"])("replays formal error %s", async (scenario) => {
    const expected = fixture(scenario);
    const res = await fetch(`${baseUrl}/api/v2/ai/resumes:compose`, { method: "POST", headers: { "X-Mock-Scenario": scenario, "X-Request-Id": expected.requestId }, body: JSON.stringify(fixture("rewrite.request")) });
    expect(res.headers.get("x-contract-version")).toBe("2.1.0");
    expect(res.status).toBe(mock.contracts.errorCodes.get(expected.error.code)!.httpStatus);
    expect(await res.json()).toEqual(expected);
  });
  it.each(["rewrite", "suggestions"])("replays formal %s response with 2.1 identity", async (mode) => {
    const expected = fixture(`${mode}.response`);
    const res = await fetch(`${baseUrl}/api/v2/ai/resumes:compose`, { method: "POST", headers: { "content-type": "application/json", "X-Request-Id": expected.requestId }, body: JSON.stringify(fixture(`${mode}.request`)) });
    expect(res.status).toBe(200);
    expect(res.headers.get("x-contract-version")).toBe("2.1.0");
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual(expected);
  });

  it("gives route errors the operation version and formal error schema", async () => {
    const res = await fetch(`${baseUrl}/api/v2/ai/resumes:compose`, { method: "POST", body: "{}" });
    expect(res.status).toBe(400);
    expect(res.headers.get("x-contract-version")).toBe("2.1.0");
    const payload = await res.json();
    expect(payload.error.code).toBe("VALIDATION_SCHEMA");
  });

  it.each([undefined, "invalid"])("uses one validated request identity when incoming id is %s", async (id) => {
    const res = await fetch(`${baseUrl}/api/v2/ai/resumes:compose`, { method: "POST", headers: id ? { "X-Request-Id": id } : {}, body: JSON.stringify(fixture("rewrite.request")) });
    const payload = await res.json();
    expect(payload.requestId).toBe(res.headers.get("x-request-id"));
    expect(payload.requestId).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("loads and validates all 19 formal current fixtures including hashes", () => {
    const current = mock.contracts.current;
    expect(current.manifest.fixtures).toHaveLength(19);
    for (const entry of current.manifest.fixtures) {
      const bytes = readFileSync(current.fixturePath(entry.file));
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(entry.sha256);
      const validate = current.validator(entry.schemaId);
      expect(validate(JSON.parse(bytes.toString("utf8"))), JSON.stringify(validate.errors)).toBe(true);
    }
  });
});
