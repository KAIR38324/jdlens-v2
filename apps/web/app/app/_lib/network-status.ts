/**
 * Network status monitor (F14, TRD §6.14 / §7.3).
 *
 * `navigator.onLine` and the window online/offline events are hints only —
 * they never prove API reachability. The monitor therefore keeps an explicit
 * three-state machine and lets the API layer report real transport outcomes:
 *
 * - "online":      browser hint is online and no recent transport failure.
 * - "offline":     browser hint says offline (navigator.onLine === false or
 *                  an `offline` event). Local workbench features keep working
 *                  from IndexedDB; network features must be gated.
 * - "unreachable": browser hint is online but an actual API transport call
 *                  failed (DNS/TCP/timeout). AI/URL-fetch/server-parse stay
 *                  disabled until a user-initiated or event-driven probe
 *                  succeeds again.
 *
 * There is deliberately no automatic background retry queue: probing happens
 * on browser `online` events and on explicit user retry only.
 */

export type NetworkStatus = "online" | "offline" | "unreachable";

export type NetworkStatusListener = (status: NetworkStatus) => void;

/** Reachability probe; resolves true when the API answered a health check. */
export type ReachabilityProbe = () => Promise<boolean>;

export interface NetworkMonitorOptions {
  /** Browser hint source, e.g. () => navigator.onLine. */
  isOnlineHint: () => boolean;
  /** Probe used on `online` events and manual retries. */
  probe?: ReachabilityProbe;
  /**
   * Dynamic probe source: evaluated at each probe run, so reconfiguration
   * never requires replacing the monitor (M5-FE-A04). Takes precedence over
   * `probe` when it returns a function.
   */
  getProbe?: () => ReachabilityProbe | undefined;
}

export interface NetworkMonitor {
  getStatus(): NetworkStatus;
  subscribe(listener: NetworkStatusListener): () => void;
  /** Browser `offline` event (or hint observed false). */
  handleOfflineHint(): void;
  /** Browser `online` event — triggers a probe before flipping to online. */
  handleOnlineHint(): void;
  /** API layer reports a transport-level failure (fetch threw / timed out). */
  reportTransportFailure(): void;
  /** API layer reports any successful API response. */
  reportApiSuccess(): void;
  /** User-initiated retry; resolves with the resulting status. */
  retryProbe(): Promise<NetworkStatus>;
}

export function createNetworkMonitor(options: NetworkMonitorOptions): NetworkMonitor {
  let status: NetworkStatus = options.isOnlineHint() ? "online" : "offline";
  const listeners = new Set<NetworkStatusListener>();
  let probeInFlight: Promise<NetworkStatus> | null = null;

  const emit = (next: NetworkStatus) => {
    if (next === status) return;
    status = next;
    for (const listener of listeners) listener(status);
  };

  const runProbe = (): Promise<NetworkStatus> => {
    if (probeInFlight) return probeInFlight;
    const probe = options.getProbe?.() ?? options.probe;
    if (!probe) {
      // No probe configured: trust the hint (development fallback).
      emit(options.isOnlineHint() ? "online" : "offline");
      return Promise.resolve(status);
    }
    probeInFlight = probe()
      .then((reachable) => {
        emit(reachable ? "online" : options.isOnlineHint() ? "unreachable" : "offline");
        return status;
      })
      .finally(() => {
        probeInFlight = null;
      });
    return probeInFlight;
  };

  return {
    getStatus: () => status,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    handleOfflineHint() {
      emit("offline");
    },
    handleOnlineHint() {
      // Hint alone is never proof; verify with a real probe when possible.
      void runProbe();
    },
    reportTransportFailure() {
      if (status !== "offline") emit("unreachable");
    },
    reportApiSuccess() {
      emit("online");
    },
    retryProbe: runProbe,
  };
}

// ---------------------------------------------------------------------------
// Browser singleton binding. The probe is injected by the workbench layout to
// avoid a module cycle with runtime.ts (which reports transport outcomes back
// into this module).
// ---------------------------------------------------------------------------

let browserMonitor: NetworkMonitor | null = null;
/**
 * 当前生效的 probe。配置保存在 monitor 之外，monitor 通过间接闭包读取——
 * 重新配置不会替换 monitor 身份，既有订阅者永不失联（M5-FE-A04）。
 */
let configuredProbe: ReachabilityProbe | null = null;

function browserOnlineHint(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

function ensureBrowserMonitor(): NetworkMonitor {
  if (!browserMonitor) {
    browserMonitor = createNetworkMonitor({
      isOnlineHint: browserOnlineHint,
      // 间接层：每次探测当下读取配置；未配置时返回 undefined，保持
      // createNetworkMonitor 的无 probe 同步行为（信任浏览器提示）。
      getProbe: () => configuredProbe ?? undefined,
    });
  }
  return browserMonitor;
}

/** Installs window online/offline listeners; safe to call once per mount. */
export function bindBrowserNetworkEvents(): () => void {
  const monitor = ensureBrowserMonitor();
  const onOnline = () => monitor.handleOnlineHint();
  const onOffline = () => monitor.handleOfflineHint();
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  if (!navigator.onLine) monitor.handleOfflineHint();
  return () => {
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
  };
}

/**
 * 更新可达性探测（由工作台 layout 挂载时调用）。只替换 probe 引用，
 * monitor 单例与其全部订阅者保持不变；已知的非 online 状态原样保留，
 * 由下一次事件/重试驱动的新 probe 探测恢复（M5-FE-A04）。
 */
export function configureNetworkProbe(probe: ReachabilityProbe): void {
  configuredProbe = probe;
  ensureBrowserMonitor();
}

export function getNetworkStatus(): NetworkStatus {
  return ensureBrowserMonitor().getStatus();
}

export function subscribeNetworkStatus(listener: NetworkStatusListener): () => void {
  return ensureBrowserMonitor().subscribe(listener);
}

/** True when network-dependent features (AI, URL fetch, server parse) may run. */
export function isNetworkFeatureAllowed(): boolean {
  return ensureBrowserMonitor().getStatus() === "online";
}

export function reportApiTransportFailure(): void {
  ensureBrowserMonitor().reportTransportFailure();
}

export function reportApiSuccess(): void {
  ensureBrowserMonitor().reportApiSuccess();
}

export function retryNetworkProbe(): Promise<NetworkStatus> {
  return ensureBrowserMonitor().retryProbe();
}
