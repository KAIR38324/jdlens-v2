import { describe, expect, it, vi } from "vitest";
import { createNetworkMonitor, type NetworkStatus } from "../_lib/network-status";

function createHarness(options?: {
  hint?: boolean;
  probe?: () => Promise<boolean>;
}) {
  const hint = { value: options?.hint ?? true };
  const probe = options?.probe ?? (() => Promise.resolve(true));
  const monitor = createNetworkMonitor({
    isOnlineHint: () => hint.value,
    probe,
  });
  const seen: NetworkStatus[] = [];
  monitor.subscribe((s) => seen.push(s));
  return { hint, probe, monitor, seen };
}

describe("createNetworkMonitor", () => {
  it("starts online when the browser hint is online", () => {
    const { monitor } = createHarness({ hint: true });
    expect(monitor.getStatus()).toBe("online");
  });

  it("starts offline when the browser hint is offline", () => {
    const { monitor } = createHarness({ hint: false });
    expect(monitor.getStatus()).toBe("offline");
  });

  it("offline hint forces offline state and notifies once", () => {
    const { monitor, seen } = createHarness();
    monitor.handleOfflineHint();
    monitor.handleOfflineHint();
    expect(monitor.getStatus()).toBe("offline");
    expect(seen).toEqual(["offline"]);
  });

  it("transport failure while online switches to unreachable", () => {
    const { monitor, seen } = createHarness();
    monitor.reportTransportFailure();
    expect(monitor.getStatus()).toBe("unreachable");
    expect(seen).toEqual(["unreachable"]);
  });

  it("transport failure while offline stays offline (hint wins)", () => {
    const { monitor } = createHarness({ hint: false });
    monitor.reportTransportFailure();
    expect(monitor.getStatus()).toBe("offline");
  });

  it("api success recovers to online from unreachable", () => {
    const { monitor, seen } = createHarness();
    monitor.reportTransportFailure();
    monitor.reportApiSuccess();
    expect(monitor.getStatus()).toBe("online");
    expect(seen).toEqual(["unreachable", "online"]);
  });

  it("online hint probes before recovering; failed probe stays unreachable", async () => {
    const probe = vi.fn().mockResolvedValue(false);
    const { hint, monitor, seen } = createHarness({ hint: false, probe });
    monitor.handleOfflineHint();
    expect(monitor.getStatus()).toBe("offline");
    hint.value = true;
    monitor.handleOnlineHint();
    await vi.waitFor(() => expect(probe).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(monitor.getStatus()).toBe("unreachable"));
    expect(seen).toEqual(["unreachable"]);
  });

  it("successful manual retry returns online", async () => {
    const probe = vi.fn().mockResolvedValue(true);
    const { monitor } = createHarness({ probe });
    monitor.reportTransportFailure();
    expect(monitor.getStatus()).toBe("unreachable");
    await expect(monitor.retryProbe()).resolves.toBe("online");
    expect(monitor.getStatus()).toBe("online");
  });

  it("deduplicates concurrent probes", async () => {
    let release!: (ok: boolean) => void;
    const probe = vi.fn().mockImplementation(
      () => new Promise<boolean>((resolve) => (release = resolve)),
    );
    const { monitor } = createHarness({ probe });
    const a = monitor.retryProbe();
    const b = monitor.retryProbe();
    release(true);
    await Promise.all([a, b]);
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it("unsubscribe stops notifications", () => {
    const { monitor } = createHarness();
    const seen: NetworkStatus[] = [];
    const unsub = monitor.subscribe((s) => seen.push(s));
    unsub();
    monitor.reportTransportFailure();
    expect(seen).toEqual([]);
  });
});
