import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

// Load the actual WXT production artifact in an isolated Chromium profile.
// No permissions/API mocks, user profile, external website or paid provider.
const extensionPath = resolve(import.meta.dirname, "../../extension/.output/chrome-mv3");
const manifest = JSON.parse(await readFile(resolve(extensionPath, "manifest.json"), "utf8")) as { permissions: string[] };
const context = await chromium.launchPersistentContext("", {
  channel: "chromium", headless: true,
  args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
});
try {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  const actual = await worker.evaluate(async () => {
    const api = (globalThis as unknown as {
      chrome: {
        runtime: { id: string; getManifest(): { permissions: string[] } };
        alarms?: { getAll(): Promise<Array<{ name: string }>> };
      };
    }).chrome;
    return {
      id: api.runtime.id, permissions: api.runtime.getManifest().permissions,
      alarmsAvailable: Boolean(api.alarms), alarms: api.alarms ? await api.alarms.getAll() : [],
    };
  });
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${actual.id}/popup.html`);
  assert.ok((await popup.locator("body").innerText()).includes("抓取"), "real installed popup should render");
  console.log(JSON.stringify({ runtime: "installed Chromium MV3", artifactPermissions: manifest.permissions, ...actual }));
  assert.deepEqual(actual.permissions, manifest.permissions);
  assert.ok(actual.alarmsAvailable, "startup maintenance requires the real alarms API");
  assert.ok(actual.alarms.some((alarm) => alarm.name === "jdlens-handoff-sweep"), "real startup must register the pending-body expiry sweep");
} finally { await context.close(); }
