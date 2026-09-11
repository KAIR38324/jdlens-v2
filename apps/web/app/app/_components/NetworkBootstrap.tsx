"use client";

import { useEffect } from "react";
import {
  bindBrowserNetworkEvents,
  configureNetworkProbe,
} from "../_lib/network-status";
import { getContractClient } from "../_lib/runtime";
import { registerServiceWorker } from "../_lib/sw-register";

/**
 * 工作台网络引导（F14）：挂载一次，负责
 * 1. 注册 /sw.js（仅生产，失败静默降级）；
 * 2. 配置 API 可达性探测（healthLive）；
 * 3. 绑定浏览器 online/offline 事件。
 *
 * 顺序不敏感（M5-FE-A04）：configureNetworkProbe 只替换 probe 引用，
 * monitor 单例不被替换，先订阅的组件在配置后仍会收到状态变化。
 */
export function NetworkBootstrap() {
  useEffect(() => {
    registerServiceWorker();
    configureNetworkProbe(async () => {
      try {
        await getContractClient().healthLive();
        return true;
      } catch {
        return false;
      }
    });
    return bindBrowserNetworkEvents();
  }, []);
  return null;
}
