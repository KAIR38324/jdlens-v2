"use client";

import { useState } from "react";
import { retryNetworkProbe } from "../_lib/network-status";
import { useNetworkStatus } from "../_lib/use-network-status";

/**
 * 侧栏网络状态指示（F14，AiStatusBadge 旁）：
 * - online：不渲染文案（安静的编辑台只在异常时说话）；
 * - offline：本地功能可用，AI/抓取已暂停；
 * - unreachable：无法连接 API + 用户主动重试（pending 防连点）。
 *
 * 容器常驻并带 aria-live="polite"，状态翻转对屏幕阅读器
 * 可感知；无自定义动画，reduced-motion 下 loading 旋转由全局规则压平。
 */
export function NetworkIndicator() {
  const status = useNetworkStatus();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      await retryNetworkProbe();
    } finally {
      setRetrying(false);
    }
  };

  return (
    // 常驻 aria-live 容器（状态翻转对屏幕阅读器可感知），但不用 role="status"
    // —— 空 role=status 地标会与页面上真实的 status 消息产生选择器冲突
    // （m3-export 门禁回归实证）。aria-live="polite" 与 role="status" 的
    // 播报行为等价。
    <div aria-live="polite" className="mb-1 text-xs leading-normal">
      {status === "offline" ? (
        <p className="text-ink-soft">
          <span
            aria-hidden="true"
            className="mr-1 inline-block h-2 w-2 rounded-full bg-ink-soft align-middle"
          />
          离线：本地功能可用，AI/抓取已暂停
        </p>
      ) : null}
      {status === "unreachable" ? (
        <p className="text-ink-soft">
          <span
            aria-hidden="true"
            className="mr-1 inline-block h-2 w-2 rounded-full bg-accent align-middle"
          />
          无法连接 API{" "}
          <button
            type="button"
            className="jd-btn jd-btn--secondary ml-1 px-2 py-0.5 text-xs"
            disabled={retrying}
            data-loading={retrying || undefined}
            onClick={() => void retry()}
          >
            重试
          </button>
        </p>
      ) : null}
    </div>
  );
}
