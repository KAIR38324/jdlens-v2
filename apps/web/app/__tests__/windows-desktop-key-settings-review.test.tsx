// @vitest-environment jsdom
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createContractClient } from "@jdlens/contract-client";
import { SecretsGateway, SecretProtectionError } from "@jdlens/local-data";
import { SecretsDatabase } from "../../../../packages/local-data/src/db/secrets";
import { ToastProvider } from "../app/_components/Toast";

const KEY = "independent-settings-synthetic-MARKER-9876";
const state = vi.hoisted(() => ({ secrets: null as SecretsGateway | null, activeId: null as string | null, fetch: vi.fn() }));
vi.mock("../app/_lib/runtime", () => ({
  getSecretsGateway: () => state.secrets!,
  getContractClient: () => createContractClient({ baseUrl: "", getAuthToken: async () => (await state.secrets!.getApiKey(state.activeId!)) ?? undefined, fetchImpl: state.fetch }),
  setActiveAiConfigId: (id: string | null) => { state.activeId = id; },
  getActiveAiConfigId: () => state.activeId,
  emitAiConfigChanged: () => {},
  API_BASE_OVERRIDE_STORAGE_KEY: "jdlens.apiBaseOverride",
  resetContractClient: () => {},
  resolveApiBase: () => ({ baseUrl: "", source: "same-origin" }),
  validateApiBaseOverride: () => ({ ok: false }),
}));
import { SettingsClient } from "../app/settings/_components/SettingsClient";

let db: SecretsDatabase;
let unavailable = false;
beforeEach(() => {
  state.activeId = null; state.fetch.mockReset(); unavailable = false;
  const name = `independent-settings-${crypto.randomUUID()}`;
  state.secrets = new SecretsGateway({ name, protector: {
    protect: async () => { if (unavailable) throw new SecretProtectionError("SECRET_PROTECTION_UNAVAILABLE"); return "opaque-settings-ciphertext"; },
    unprotect: async () => KEY,
  } });
  db = new SecretsDatabase({ name });
  window.jdlensDesktop = { version: 1, protect: async () => ({ ok: true, value: "opaque-settings-ciphertext" }), unprotect: async () => ({ ok: true, value: KEY }) };
});
afterEach(() => { cleanup(); state.secrets?.close(); db.close(); delete window.jdlensDesktop; });

function page() { return render(<ToastProvider><SettingsClient /></ToastProvider>); }
async function createDialog() {
  fireEvent.click(await screen.findByRole("button", { name: "新增配置" }));
  fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Kimi（月之暗面）" }));
  return screen.findByRole("dialog");
}

describe("independent settings recovery using the real secrets gateway", () => {
  it("protection failure writes nothing, displays static recovery, and retry persists only ciphertext", async () => {
    unavailable = true; page();
    const dialog = await createDialog();
    fireEvent.change(within(dialog).getByLabelText(/模型 ID/), { target: { value: "synthetic-model" } });
    fireEvent.change(within(dialog).getByLabelText(/API Key/), { target: { value: KEY } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("SECRET_PROTECTION_UNAVAILABLE");
    expect(await db.providerConfigs.count()).toBe(0);
    expect(state.fetch).not.toHaveBeenCalled();
    expect(document.body.innerHTML).not.toContain(KEY);
    unavailable = false;
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await db.providerConfigs.count()).toBe(1);
    expect(JSON.stringify(await db.providerConfigs.toArray())).not.toContain(KEY);
    expect((await db.providerConfigs.toArray())[0]).toMatchObject({ apiKey: "opaque-settings-ciphertext", keyProtection: 1 });
  });

  it("unknown protected version stops HTTP and the visible editor can replace then delete it", async () => {
    await state.secrets!.putProviderConfig({ id: "broken", providerId: "kimi", displayName: "Recovery config", baseUrl: "https://api.moonshot.cn/v1", model: "synthetic", apiKey: KEY, isDefault: true });
    await db.providerConfigs.update("broken", { keyProtection: 777 });
    page();
    expect((await screen.findByRole("alert")).textContent).toContain("SECRET_DECRYPT_FAILED");
    fireEvent.click(screen.getByRole("button", { name: "配置操作：Recovery config" }));
    fireEvent.click(screen.getByRole("button", { name: "连接测试" }));
    await waitFor(() => expect(screen.getAllByRole("alert").length).toBe(2));
    expect(state.fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "编辑" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/API Key/), { target: { value: "replacement-synthetic-key" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect((await db.providerConfigs.get("broken"))?.keyProtection).toBe(1);
    expect(JSON.stringify(await db.providerConfigs.toArray())).not.toContain("replacement-synthetic-key");
    fireEvent.click(screen.getByRole("button", { name: "配置操作：Recovery config" }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "确认删除" }));
    await waitFor(async () => expect(await db.providerConfigs.count()).toBe(0));
  });
});
