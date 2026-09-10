"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AI_CONFIG_CHANGED_EVENT, getSecretsGateway } from "../_lib/runtime";
import { useNetworkStatus } from "../_lib/use-network-status";

type AiStatus =
  | { kind: "loading" }
  | { kind: "unconfigured" }
  | { kind: "configured"; name: string };

/**
 * Sidebar AI status indicator (F12): one glance tells which config AI tasks
 * will actually use — the same effective-provider rule as the request-time
 * key channel and the wizard (default with a key, else any config with a
 * key) — or that AI is unconfigured. Always links to /app/settings. Reads
 * only the MASKED view; the key never appears here.
 */
export function AiStatusBadge() {
  const [status, setStatus] = useState<AiStatus>({ kind: "loading" });
  // F14：离线/不可达时在 AI 状态后追加提示，配置读取逻辑不受影响。
  const networkStatus = useNetworkStatus();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const configs = await getSecretsGateway().listMasked();
      if (cancelled) return;
      const usable = configs.filter((config) => config.hasApiKey);
      const effective = usable.find((config) => config.isDefault) ?? usable[0];
      if (effective) {
        setStatus({ kind: "configured", name: effective.displayName });
      } else {
        setStatus({ kind: "unconfigured" });
      }
    };
    void load();
    const onChanged = () => void load();
    window.addEventListener(AI_CONFIG_CHANGED_EVENT, onChanged);
    return () => {
      cancelled = true;
      window.removeEventListener(AI_CONFIG_CHANGED_EVENT, onChanged);
    };
  }, []);

  const text =
    status.kind === "configured"
      ? `AI：${status.name}`
      : status.kind === "unconfigured"
        ? "AI：未配置"
        : "AI：读取中…";
  const networkSuffix =
    networkStatus === "offline"
      ? "（离线）"
      : networkStatus === "unreachable"
        ? "（API 不可达）"
        : "";

  return (
    <p className="mb-1 text-xs leading-normal">
      <Link href="/app/settings" className="text-ink-soft underline-offset-2 hover:underline">
        {text}
        {networkSuffix}
      </Link>
    </p>
  );
}
