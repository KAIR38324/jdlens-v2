/**
 * Multi-tab broadcast basics: real BroadcastChannel delivery when available,
 * graceful no-op degradation when it is not.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createRevisionBroadcaster,
  type LocalDataBroadcastMessage,
  type RevisionBroadcaster,
} from "../broadcast.js";

const open: RevisionBroadcaster[] = [];

afterEach(() => {
  vi.unstubAllGlobals();
  while (open.length > 0) open.pop()?.close();
});

describe("revision broadcaster", () => {
  it("delivers messages between channels with the same name", async () => {
    const sender = createRevisionBroadcaster("test-channel");
    const receiver = createRevisionBroadcaster("test-channel");
    open.push(sender, receiver);

    const received = new Promise<LocalDataBroadcastMessage>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("broadcast timed out")), 2000);
      receiver.subscribe((message) => {
        clearTimeout(timer);
        resolve(message);
      });
    });

    const message: LocalDataBroadcastMessage = {
      kind: "entity-revision",
      collection: "resumes",
      entityId: crypto.randomUUID(),
      revision: 3,
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    sender.publish(message);
    await expect(received).resolves.toEqual(message);
  });

  it("degrades to a no-op when BroadcastChannel is unavailable", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const broadcaster = createRevisionBroadcaster("no-bc-channel");
    open.push(broadcaster);

    expect(() => {
      broadcaster.publish({ kind: "data-cleared", scope: "business" });
      const unsubscribe = broadcaster.subscribe(() => undefined);
      unsubscribe();
      broadcaster.close();
    }).not.toThrow();
  });
});
