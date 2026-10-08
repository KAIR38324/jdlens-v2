import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";
import { assertValid } from "@jdlens/contract-client";

// Reuse Web's declared Playwright dev dependency, without changing extension
// runtime dependencies or its lockfile. This is a Node-only artifact probe.
const { chromium, expect } = createRequire(resolve(import.meta.dirname, "../../web/package.json"))("@playwright/test");
const extensionPath = resolve(import.meta.dirname, "../.output/chrome-mv3");
const profile = await mkdtemp(join(tmpdir(), "jdlens-a08-runtime-"));
const options = { channel: "chromium", headless: true,
  args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`] };
let context = await chromium.launchPersistentContext(profile, options);
try {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  await expect.poll(() => worker.evaluate(async () => (await globalThis.chrome.alarms.getAll()).map((alarm) => alarm.name))).toContain("jdlens-handoff-sweep");
  const expired = JSON.parse(await readFile(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/extensions/handoff-expired.json"), "utf8"));
  expired.payload.rawText = "QA1-A08 expired synthetic body";
  const live = structuredClone(expired);
  live.handoffId = randomUUID(); live.payload.captureId = randomUUID(); live.nonce = "fedcba9876543210fedcba9876543210";
  live.createdAt = new Date().toISOString(); live.expiresAt = new Date(Date.now() + 600_000).toISOString(); live.payload.capturedAt = live.createdAt;
  live.payload.rawText = "QA1-A08 live synthetic body";
  assertValid("ExtensionHandoff", expired); assertValid("ExtensionHandoff", live);
  await worker.evaluate(async ({ old, current }) => {
    const api = globalThis.chrome;
    await api.storage.local.set({
      "jdlens.handoffs": { [old.handoffId]: old, [current.handoffId]: current },
      "jdlens.reservations": { [old.handoffId]: { ownerTabId: "tab:100", pageOrigin: old.targetOrigin, challenge: "a".repeat(32), at: new Date().toISOString() } },
    });
    if (!await api.alarms.clear("jdlens-handoff-sweep")) throw new Error("Existing alarm was not removed");
    if ((await api.alarms.getAll()).length !== 0) throw new Error("Alarm loss was not established before restart");
  }, { old: expired, current: live });
  await context.close();
  context = await chromium.launchPersistentContext(profile, options);
  const restarted = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
  const snapshot = () => restarted.evaluate(async () => {
    const api = globalThis.chrome;
    return { data: await api.storage.local.get(["jdlens.handoffs", "jdlens.reservations", "jdlens.tombstones"]),
      alarms: await api.alarms.getAll(), permissions: api.runtime.getManifest().permissions };
  });
  // Read-only polling does not trigger list/resolve/sweep messages.
  await expect.poll(async () => Boolean((await snapshot()).data["jdlens.handoffs"]?.[expired.handoffId]),
    { message: "Cold startup must clear the expired body without any handoff message" }).toBe(false);
  await expect.poll(async () => (await snapshot()).alarms.map((alarm) => alarm.name),
    { message: "Cold startup must rebuild the explicitly removed alarm" }).toContain("jdlens-handoff-sweep");
  const actual = await snapshot();
  assert.deepEqual(Object.keys(actual.data["jdlens.handoffs"] ?? {}), [live.handoffId]);
  assert.deepEqual(actual.data["jdlens.handoffs"][live.handoffId], live, "Live body and nonce must survive expiry cleanup unchanged");
  assert.deepEqual(actual.data["jdlens.reservations"], {}, "Expired reservation must also be physically removed");
  assert.equal(actual.data["jdlens.tombstones"][expired.handoffId].outcome, "expired");
  assert.ok(!JSON.stringify(actual.data).includes(expired.payload.rawText), "No expired captured body may remain in any storage key");
  assert.deepEqual([...actual.permissions].sort(), ["activeTab", "alarms", "scripting", "storage"]);
  assert.equal(actual.alarms.filter((alarm) => alarm.name === "jdlens-handoff-sweep").length, 1);
  assert.equal(actual.alarms.find((alarm) => alarm.name === "jdlens-handoff-sweep").periodInMinutes, 1);
  console.log(JSON.stringify({ runtime: "real Chromium MV3", lostAlarmRebuilt: true, expiredBodyRemoved: true,
    expiredReservationRemoved: true, expiredTombstoneContainsNoBody: true, liveRecordUnchanged: true,
    permissions: actual.permissions, sweepAlarmCount: 1, periodInMinutes: 1 }));
} finally {
  await context.close();
  assert.equal(dirname(resolve(profile)), resolve(tmpdir())); assert.ok(basename(profile).startsWith("jdlens-a08-runtime-"));
  await rm(profile, { recursive: true, force: true });
}
