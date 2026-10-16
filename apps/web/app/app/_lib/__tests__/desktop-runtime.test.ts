// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_OVERRIDE_STORAGE_KEY, resolveApiBase } from "../runtime";

afterEach(() => {
  delete window.jdlensDesktop;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function configureOverride() {
  vi.stubEnv("NEXT_PUBLIC_JDLENS_API_BASE", "https://old-env.example.com");
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => name === API_BASE_OVERRIDE_STORAGE_KEY ? "https://old-override.example.com" : null,
  });
}

describe("desktop API isolation", () => {
  it("ignores Web API overrides and build-time addresses in the desktop renderer", () => {
    configureOverride();
    window.jdlensDesktop = {
      version: 1,
      protect: async () => ({ ok: true, value: "cipher" }),
      unprotect: async () => ({ ok: true, value: "key" }),
    };
    expect(resolveApiBase()).toEqual({ baseUrl: "", source: "same-origin" });
  });

  it.each([undefined, null, {}, { version: 2 }, { version: 1, protect: "invalid" }])(
    "a malformed but present desktop bridge fails closed instead of becoming Web mode: %j", (value) => {
      configureOverride();
      Object.defineProperty(window, "jdlensDesktop", { configurable: true, value, writable: true });
      expect(resolveApiBase()).toEqual({ baseUrl: "", source: "same-origin" });
    },
  );

  it("preserves the original Web override behavior when no desktop bridge is present", () => {
    configureOverride();
    expect(resolveApiBase()).toEqual({ baseUrl: "https://old-override.example.com", source: "override" });
  });
});
