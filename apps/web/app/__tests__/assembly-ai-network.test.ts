// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSecretsGateway, type SecretsGateway } from "@jdlens/local-data";
import type { API13SuccessResponse, ResumeComposeRequest } from "@jdlens/contract-client/generated/current";
import { assemblyAiAccess } from "../app/resumes/assemble/_lib/assembly-ai";
import { getNetworkStatus, reportApiSuccess, reportApiTransportFailure } from "../app/_lib/network-status";

const opened: SecretsGateway[] = [];
beforeEach(() => reportApiSuccess());
afterEach(() => { opened.splice(0).forEach(db => db.close()); vi.restoreAllMocks(); reportApiSuccess(); });
async function setup() {
  const secrets = createSecretsGateway({ name: `assembly-network-${crypto.randomUUID()}` }); opened.push(secrets);
  const config = await secrets.putProviderConfig({ id: crypto.randomUUID(), providerId: "custom", displayName: "synthetic", model: "synthetic-model", baseUrl: "https://synthetic.example.invalid/v1", apiKey: "synthetic-network-key", isDefault: true });
  const request = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/suggestions.request.json", "utf8")) as ResumeComposeRequest;
  const response = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/suggestions.response.json", "utf8")) as API13SuccessResponse;
  const session = assemblyAiAccess(secrets).capture(config);
  return { secrets, config, request: { ...request, provider: session.provider }, response, session };
}

describe("API-13 joins the existing global transport status", () => {
  it("transport failure marks unreachable and an explicit successful retry restores online", async () => {
    const { request, response, session } = await setup();
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("synthetic transport failure"));
    await expect(session.client.composeResume(request)).rejects.toThrow("transport failure");
    expect(getNetworkStatus()).toBe("unreachable");
    fetch.mockImplementationOnce(async (_url, init) => new Response(JSON.stringify({ ...response, requestId: new Headers(init!.headers).get("X-Request-Id") }), { headers: { "x-contract-version": "2.1.0", "content-type": "application/json" } }));
    await session.client.composeResume(request);
    expect(getNetworkStatus()).toBe("online");
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [url, init] of fetch.mock.calls) {
      expect(url).not.toContain("synthetic-network-key");
      expect(init!.body).not.toContain("synthetic-network-key");
      expect(new Headers(init!.headers).get("Authorization")).toBe("Bearer synthetic-network-key");
    }
  });

  it.each([401, 500])("an HTTP %s response is reachable, while the client still rejects the error", async status => {
    const { request, session } = await setup(); reportApiTransportFailure();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("{}", { status, headers: { "x-contract-version": "2.1.0", "content-type": "application/json" } }));
    await expect(session.client.composeResume(request)).rejects.toBeDefined();
    expect(getNetworkStatus()).toBe("online");
  });

  it("configuration invalidation and pre-request cancellation do not alter global reachability", async () => {
    const { secrets, config, request, session } = await setup(); reportApiTransportFailure();
    const fetch = vi.spyOn(globalThis, "fetch");
    await secrets.updateProviderConfig(config.id, { model: "changed" });
    await expect(session.client.composeResume(request)).rejects.toThrow("configuration changed");
    const controller = new AbortController(); controller.abort();
    await expect(session.client.composeResume(request, { signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(fetch).not.toHaveBeenCalled();
    expect(getNetworkStatus()).toBe("unreachable");
  });
});
