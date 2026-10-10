import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import * as validators from "../validator.js";
import { CONTRACT_VERSION, createContractClient } from "../client.js";
import { ContractValidationError } from "../errors.js";
import type { API13SuccessResponse, CustomResume, ResumeAssemblyTask, ResumeComposeRequest } from "../generated/current/schemas/index.js";

function fixture(name: string) {
  return JSON.parse(readFileSync(new URL(`../../../contracts/fixtures/v2.1/${name}.json`, import.meta.url), "utf8"));
}

describe("explicit current contract", () => {
  it("retains the legacy registry and isolates identical ids", () => {
    expect(CONTRACT_VERSION).toBe("2.0.0");
    expect(validators.SCHEMA_TITLES).toHaveLength(107);
    expect(validators.CURRENT_SCHEMA_TITLES).toHaveLength(127);
    const value = fixture("application-custom");
    expect(validators.validateSchema("Application", value).valid).toBe(false);
    expect(validators.validateCurrentSchema("Application", value).valid).toBe(true);
    expect(validators.validateSchema("Application", value).valid).toBe(false);
    expect(() => validators.validateSchema("CustomResume", fixture("custom-facts"))).toThrow(ContractValidationError);
  });

  it("validates current entity, task, backup and both compose modes", () => {
    const asset = fixture("custom-facts") as CustomResume;
    const task = fixture("task-draft") as ResumeAssemblyTask;
    expect(validators.validateCurrentSchema("CustomResume", asset).valid).toBe(true);
    expect(validators.validateCurrentSchema("ResumeAssemblyTask", task).valid).toBe(true);
    for (const [title, name] of [["CustomResume", "custom-facts"], ["ResumeAssemblyTask", "task-draft"], ["ResumeAssemblyTask", "task-completed"], ["BackupPackage", "backup-mixed"], ["ResumeComposeRequest", "rewrite.request"], ["ResumeComposeRequest", "suggestions.request"]]) {
      expect(validators.validateCurrentSchema(title!, fixture(name!)).valid).toBe(true);
    }
    const copy = validators.getCurrentFrozenSchema("Application")!;
    copy.title = "mutated";
    expect(validators.getCurrentFrozenSchema("Application")?.title).toBe("Application");
    expect(() => validators.validateVersionedSchema("2.2.0", "Application", {})).toThrow(ContractValidationError);
    expect(() => validators.validateCurrentSchema("Unknown", {})).toThrow(ContractValidationError);
  });

  it("rejects mode, extra fields, E4 and forbidden rewrite paths without deleting fields", () => {
    const request = fixture("rewrite.request");
    request.input.allowedTargets[0].mapping.targetFieldPath = "/work/0/company";
    expect(validators.validateCurrentSchema("ResumeComposeRequest", request).valid).toBe(false);
    const result = fixture("rewrite.response");
    result.data.proposals[0].evidenceLevel = "E4";
    expect(validators.validateCurrentSchema("API13SuccessResponse", result).valid).toBe(false);
    const extra = { ...fixture("suggestions.request"), apiKey: "forbidden" };
    expect(validators.validateCurrentSchema("ResumeComposeRequest", extra).valid).toBe(false);
    expect(extra.apiKey).toBe("forbidden");
    extra.mode = "unknown";
    expect(validators.validateCurrentSchema("ResumeComposeRequest", extra).valid).toBe(false);
    const completed = fixture("task-completed");
    delete completed.commit;
    expect(validators.validateCurrentSchema("ResumeAssemblyTask", completed).valid).toBe(false);
    expect(validators.getValidator("constructor")).toBeUndefined();
    expect(validators.getCurrentValidator("constructor")).toBeUndefined();
  });
});

describe("composeResume JSON transport", () => {
  it("preserves fixed requestId through all header case variants and logs no key/body", async () => {
    const expected = fixture("rewrite.response");
    const request = fixture("rewrite.request") as ResumeComposeRequest;
    const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    try {
      const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(expected), { headers: { "X-Contract-Version": "2.1.0" } }));
      const client = createContractClient({ baseUrl: "http://localhost", fetchImpl, extraHeaders: () => ({ "x-request-id": "invalid", "X-REQUEST-ID": "also-invalid", authorization: "unselected-key", accept: "text/event-stream" }), getAuthToken: () => "temporary-compose-key" });
      const result: API13SuccessResponse = await client.composeResume(request, { requestId: expected.requestId });
      expect(result.requestId).toBe(expected.requestId);
      const headers = new Headers(fetchImpl.mock.calls[0]![1]?.headers);
      expect(headers.get("x-request-id")).toBe(expected.requestId);
      expect(headers.get("authorization")).toBe("Bearer temporary-compose-key");
      expect(headers.get("accept")).toBe("application/json");
      for (const log of logs) expect(log).not.toHaveBeenCalled();
    } finally { for (const log of logs) log.mockRestore(); }
  });

  it("omits auth when no key exists and rejects invalid fixed id before auth/network", async () => {
    const response = fixture("suggestions.response");
    const getAuthToken = vi.fn(() => undefined);
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(response), { headers: { "X-Contract-Version": "2.1.0" } }));
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl, getAuthToken });
    await expect(client.composeResume(fixture("suggestions.request") as ResumeComposeRequest, { requestId: "invalid" })).rejects.toBeInstanceOf(ContractValidationError);
    expect(getAuthToken).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
    await client.composeResume(fixture("suggestions.request") as ResumeComposeRequest, { requestId: response.requestId });
    expect(new Headers(fetchImpl.mock.calls[0]![1]?.headers).has("authorization")).toBe(false);
  });

  it("rejects invalid requests before auth/network", async () => {
    const fetchImpl = vi.fn();
    const getAuthToken = vi.fn();
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl, getAuthToken });
    await expect(client.composeResume({} as ResumeComposeRequest)).rejects.toBeInstanceOf(ContractValidationError);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(getAuthToken).not.toHaveBeenCalled();
  });

  it.each(["before", "token", "body"])("honors cancellation during %s", async (stage) => {
    const controller = new AbortController();
    if (stage === "before") controller.abort();
    const fetchImpl = vi.fn(async () => {
      const response = new Response(JSON.stringify(fixture("rewrite.response")), { headers: { "X-Contract-Version": "2.1.0" } });
      response.json = async () => { controller.abort(); return fixture("rewrite.response"); };
      return response;
    });
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl, getAuthToken: async () => { if (stage === "token") controller.abort(); return "temporary"; } });
    await expect(client.composeResume(fixture("rewrite.request") as ResumeComposeRequest, { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchImpl).toHaveBeenCalledTimes(stage === "body" ? 1 : 0);
  });

  it.each(["truncated", "extra", "wrong-id", "sse"])("rejects %s response", async (kind) => {
    const expected = fixture("rewrite.response");
    if (kind === "extra") expected.data.extra = true;
    if (kind === "wrong-id") expected.requestId = "13000000-0000-4000-8000-000000000099";
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl: async () => new Response(kind === "truncated" ? '{"private-content":' : JSON.stringify(expected), { headers: { "X-Contract-Version": "2.1.0", "content-type": kind === "sse" ? "text/event-stream" : "application/json" } }) });
    await expect(client.composeResume(fixture("rewrite.request") as ResumeComposeRequest, { requestId: "13000000-0000-4000-8000-000000000008" })).rejects.toBeInstanceOf(ContractValidationError);
  });

  it("maps the formal provider error through the existing error catalog semantics", async () => {
    const expected = fixture("compose-provider-error");
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl: async () => new Response(JSON.stringify(expected), { status: 502, headers: { "X-Contract-Version": "2.1.0" } }) });
    await expect(client.composeResume(fixture("rewrite.request") as ResumeComposeRequest)).rejects.toMatchObject({ code: expected.error.code, retryable: expected.error.retryable, requestId: expected.requestId });
  });
  it.each(["rewrite", "suggestions"])("sends %s with a preassigned identity and request-scoped key", async (mode) => {
    const request = fixture(`${mode}.request`);
    const response = fixture(`${mode}.response`);
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(response), { headers: { "X-Contract-Version": "2.1.0" } }));
    const getAuthToken = vi.fn(() => "synthetic-secret");
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl, getAuthToken });
    const actual = await client.composeResume(request as ResumeComposeRequest, { requestId: response.requestId });
    expect(actual).toEqual(response);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe("http://localhost/api/v2/ai/resumes:compose");
    expect(new Headers(init?.headers).get("X-Request-Id")).toBe(response.requestId);
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer synthetic-secret");
    expect(new Headers(init?.headers).get("Accept")).toBe("application/json");
    expect(String(init?.body)).not.toContain("synthetic-secret");
    expect(getAuthToken).toHaveBeenCalledTimes(1);
  });

  it.each(["2.0.0", "2.2.0", undefined])("rejects API13 header %s", async (version) => {
    const response = fixture("rewrite.response");
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl: async () => new Response(JSON.stringify(response), { headers: version ? { "X-Contract-Version": version } : {} }) });
    await expect(client.composeResume(fixture("rewrite.request"))).rejects.toMatchObject({ code: "CONTRACT_VERSION_MISMATCH", retryable: false });
  });

  it("rejects a valid response for a different mode", async () => {
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl: async () => new Response(JSON.stringify(fixture("suggestions.response")), { headers: { "X-Contract-Version": "2.1.0" } }) });
    await expect(client.composeResume(fixture("rewrite.request"))).rejects.toBeInstanceOf(ContractValidationError);
  });

  it("does not return success after cancellation even if fetch ignores the signal", async () => {
    const controller = new AbortController();
    const client = createContractClient({ baseUrl: "http://localhost", fetchImpl: async () => { controller.abort(); return new Response(JSON.stringify(fixture("rewrite.response")), { headers: { "X-Contract-Version": "2.1.0" } }); } });
    await expect(client.composeResume(fixture("rewrite.request"), { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
  });
});
