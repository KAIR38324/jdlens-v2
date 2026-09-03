import { describe, expect, it, vi } from "vitest";
import {
  StorageFallbackBroadcaster,
  type StorageEventLike,
  type StorageLike,
} from "../broadcast.js";
import type { LocalDataBroadcastMessage } from "../broadcast.js";

/** Minimal localStorage stand-in. */
function makeStorage(): StorageLike & { dump(): Record<string, string> } {
  const map: Record<string, string> = {};
  return {
    setItem(key, value) {
      map[key] = value;
    },
    dump: () => map,
  };
}

type Listener = (event: StorageEventLike) => void;

/** Minimal window-like event target; lets tests dispatch storage events. */
function makeTarget() {
  const listeners = new Set<Listener>();
  return {
    addEventListener(_type: "storage", listener: Listener) {
      listeners.add(listener);
    },
    removeEventListener(_type: "storage", listener: Listener) {
      listeners.delete(listener);
    },
    dispatch(event: StorageEventLike) {
      for (const listener of [...listeners]) listener(event);
    },
    listenerCount: () => listeners.size,
  };
}

const MESSAGE: LocalDataBroadcastMessage = {
  kind: "entity-revision",
  collection: "resumes",
  entityId: "r1",
  revision: 2,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("StorageFallbackBroadcaster", () => {
  it("delivers a published message to subscribers of another tab", () => {
    const storage = makeStorage();
    const tabA = makeTarget();
    const tabB = makeTarget();
    const a = new StorageFallbackBroadcaster(storage, tabA, "chan");
    const b = new StorageFallbackBroadcaster(storage, tabB, "chan");

    const received: LocalDataBroadcastMessage[] = [];
    b.subscribe((message) => received.push(message));

    a.publish(MESSAGE);
    // Simulate the browser delivering the storage event to the other tab.
    const key = "chan:storage-fallback";
    tabB.dispatch({ key, newValue: storage.dump()[key] ?? null });

    expect(received).toEqual([MESSAGE]);
  });

  it("deduplicates repeated deliveries of the same nonce", () => {
    const storage = makeStorage();
    const tabA = makeTarget();
    const tabB = makeTarget();
    const a = new StorageFallbackBroadcaster(storage, tabA, "chan");
    const b = new StorageFallbackBroadcaster(storage, tabB, "chan");
    const handler = vi.fn();
    b.subscribe(handler);

    a.publish(MESSAGE);
    const key = "chan:storage-fallback";
    const value = storage.dump()[key] ?? null;
    tabB.dispatch({ key, newValue: value });
    tabB.dispatch({ key, newValue: value }); // replayed event
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("ignores events for other keys and malformed payloads", () => {
    const storage = makeStorage();
    const target = makeTarget();
    const b = new StorageFallbackBroadcaster(storage, target, "chan");
    const handler = vi.fn();
    b.subscribe(handler);

    target.dispatch({ key: "other", newValue: "{}" });
    target.dispatch({ key: "chan:storage-fallback", newValue: "not-json{" });
    target.dispatch({ key: "chan:storage-fallback", newValue: null });
    expect(handler).not.toHaveBeenCalled();
  });

  it("unsubscribe and close detach listeners", () => {
    const storage = makeStorage();
    const target = makeTarget();
    const b = new StorageFallbackBroadcaster(storage, target, "chan");
    const unsubscribe = b.subscribe(() => undefined);
    expect(target.listenerCount()).toBe(1);
    unsubscribe();
    expect(target.listenerCount()).toBe(0);
    b.subscribe(() => undefined);
    b.close();
    expect(target.listenerCount()).toBe(0);
  });
});
