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
 * 顺序敏感：configureNetworkProbe 会替换 monitor 单例，而
 * bindBrowserNetworkEvents 在闭包中捕获绑定时的实例，因此必须先配置
 * 探测再绑定事件，否则浏览器事件会落到被替换掉的旧实例上。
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
