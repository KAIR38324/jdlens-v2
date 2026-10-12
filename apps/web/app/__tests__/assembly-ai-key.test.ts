import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSecretsGateway, type SecretsGateway } from "@jdlens/local-data";
import type { API13SuccessResponse, ResumeComposeRequest } from "@jdlens/contract-client/generated/current";
import { assemblyAiAccess } from "../app/resumes/assemble/_lib/assembly-ai";
import { setActiveAiConfigId } from "../app/_lib/runtime";

const opened: SecretsGateway[] = [];
afterEach(() => { opened.splice(0).forEach(db => db.close()); vi.restoreAllMocks(); setActiveAiConfigId(null); });
async function setup() {
  const secrets = createSecretsGateway({ name: `assembly-ai-secrets-${crypto.randomUUID()}` }); opened.push(secrets);
  const config = await secrets.putProviderConfig({ id: crypto.randomUUID(), providerId: "custom", displayName: "A", model: "model-a", baseUrl: "https://a.example.com/v1", apiKey: "synthetic-key-a", isDefault: true });
  const other = await secrets.putProviderConfig({ id: crypto.randomUUID(), providerId: "custom", displayName: "B", model: "model-b", baseUrl: "https://b.example.com/v1", apiKey: "synthetic-key-b", isDefault: false });
  const request = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/suggestions.request.json", "utf8")) as ResumeComposeRequest;
  const payload = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/suggestions.response.json", "utf8")) as API13SuccessResponse;
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => new Response(JSON.stringify({ ...payload, requestId: new Headers(init!.headers).get("X-Request-Id") }), { headers: { "x-contract-version": "2.1.0", "content-type": "application/json" } }));
  return { secrets, config, other, request, fetch };
}
function barrier() { let release!: () => void; let enter!: () => void; const entered = new Promise<void>(r => { enter = r; }); const held = new Promise<void>(r => { release = r; }); return { entered, release, hold: async () => { enter(); await held; } }; }
describe("request-time secret channel bound to one captured configuration", () => {
  it("uses captured config A even when global active selection changes to B; Key is header-only", async () => {
    const { secrets, config, other, request, fetch } = await setup(); const session = assemblyAiAccess(secrets).capture(config); setActiveAiConfigId(other.id);
    await session.client.composeResume({ ...request, provider: session.provider }); expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!; expect(url).not.toContain("synthetic-key"); expect(init!.body).not.toContain("synthetic-key"); expect(new Headers(init!.headers).get("Authorization")).toBe("Bearer synthetic-key-a"); expect(JSON.stringify(session.provider)).not.toContain("synthetic-key");
  });
  it("rejects a config/model/Key change while the secret read is held, with no outgoing HTTP", async () => {
    const { secrets, config, request, fetch } = await setup(); const hold = barrier();
    const access = assemblyAiAccess({ listMasked: secrets.listMasked.bind(secrets), getMasked: secrets.getMasked.bind(secrets), getApiKey: async id => { const key = await secrets.getApiKey(id); await hold.hold(); return key; } });
    const session = access.capture(config); const pending = session.client.composeResume({ ...request, provider: session.provider }); const rejected = expect(pending).rejects.toThrow("configuration changed"); await hold.entered;
    await secrets.updateProviderConfig(config.id, { model: "new-model", apiKey: "new-synthetic-key" }); hold.release(); await rejected; expect(fetch).not.toHaveBeenCalled();
  });
  it("does not fallback to another configured Key when the selected configuration has no Key", async () => {
    const { secrets, config, request, fetch } = await setup(); await secrets.updateProviderConfig(config.id, { apiKey: "" }); const fresh = (await secrets.getMasked(config.id))!; const session = assemblyAiAccess(secrets).capture(fresh);
    await expect(session.client.composeResume({ ...request, provider: session.provider })).rejects.toThrow("key missing"); expect(fetch).not.toHaveBeenCalled();
  });
  it("aborts while awaiting Key and sends no request after the read finishes", async () => {
    const { secrets, config, request, fetch } = await setup(); const hold = barrier(); const access = assemblyAiAccess({ listMasked: secrets.listMasked.bind(secrets), getMasked: secrets.getMasked.bind(secrets), getApiKey: async id => { await hold.hold(); return secrets.getApiKey(id); } });
    const session = access.capture(config); const controller = new AbortController(); const pending = session.client.composeResume({ ...request, provider: session.provider }, { signal: controller.signal }); const rejected = expect(pending).rejects.toMatchObject({ name: "AbortError" }); await hold.entered; controller.abort(); hold.release(); await rejected; expect(fetch).not.toHaveBeenCalled();
  });
});
