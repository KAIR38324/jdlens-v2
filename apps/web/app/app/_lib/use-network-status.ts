"use client";

import { useSyncExternalStore } from "react";
import {
  getNetworkStatus,
  subscribeNetworkStatus,
  type NetworkStatus,
} from "./network-status";

/** SSR 期间无法得知网络状态；乐观地按在线渲染，客户端挂载后立即校正。 */
const getServerSnapshot = (): NetworkStatus => "online";

/** 订阅三态网络监控（online / offline / unreachable），供组件离线门禁使用。 */
export function useNetworkStatus(): NetworkStatus {
  return useSyncExternalStore(
    subscribeNetworkStatus,
    getNetworkStatus,
    getServerSnapshot,
  );
}
