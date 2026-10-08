import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { assertValid } from "@jdlens/contract-client";

// Load the actual WXT production artifact in an isolated Chromium profile.
// No permissions/API mocks, user profile, external website or paid provider.
const extensionPath = resolve(import.meta.dirname, "../../extension/.output/chrome-mv3");
const manifest = JSON.parse(await readFile(resolve(extensionPath, "manifest.json"), "utf8")) as { permissions: string[] };
const profile = await mkdtemp(join(tmpdir(), "jdlens-qa-extension-"));
const options = {
  channel: "chromium", headless: true,
  args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
};
let context = await chromium.launchPersistentContext(profile, options);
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
  const expired = JSON.parse(await readFile(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/extensions/handoff-expired.json"), "utf8")) as { handoffId: string };
  assertValid("ExtensionHandoff", expired);
  await worker.evaluate(async (record) => {
    const api = (globalThis as unknown as { chrome: { storage: { local: { set(value: Record<string, unknown>): Promise<void> } } } }).chrome;
    await api.storage.local.set({ "jdlens.handoffs": { [record.handoffId]: record } });
  }, expired);
  // Restart the real browser with the same task-created profile/storage.
  await context.close();
  context = await chromium.launchPersistentContext(profile, options);
  const restartedWorker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  const readPending = () => restartedWorker.evaluate(async () => {
    const api = (globalThis as unknown as { chrome: { storage: { local: { get(key: string): Promise<Record<string, Record<string, unknown>>> } } } }).chrome;
    return (await api.storage.local.get("jdlens.handoffs"))["jdlens.handoffs"] ?? {};
  });
  console.log(JSON.stringify({ afterRealReload: await readPending() }));
  await expect.poll(readPending, { message: "real extension restart must physically remove expired captured body" }).toEqual({});
  assert.ok(actual.alarmsAvailable, "startup maintenance requires the real alarms API");
  await expect.poll(() => restartedWorker.evaluate(async () => {
    const api = (globalThis as unknown as { chrome: { alarms: { getAll(): Promise<Array<{ name: string }>> } } }).chrome;
    return (await api.alarms.getAll()).map((alarm) => alarm.name);
  }), { message: "real startup must register the pending-body expiry sweep" }).toContain("jdlens-handoff-sweep");
} finally {
  await context.close();
  // Only delete the exact fresh profile created above, after checking its root.
  assert.equal(dirname(resolve(profile)), resolve(tmpdir()));
  assert.ok(basename(profile).startsWith("jdlens-qa-extension-"));
  await rm(profile, { recursive: true, force: true });
}
