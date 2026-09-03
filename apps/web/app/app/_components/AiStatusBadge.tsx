"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSecretsGateway } from "../_lib/runtime";

type AiStatus =
  | { kind: "loading" }
  | { kind: "unconfigured" }
  | { kind: "no-default" }
  | { kind: "configured"; name: string };

/**
 * Sidebar AI status indicator (F12): one glance tells whether AI is usable —
 * the default config's name, or that AI is unconfigured — and always links to
 * /app/settings. Reads only the MASKED view; the key never appears here.
 */
export function AiStatusBadge() {
  const [status, setStatus] = useState<AiStatus>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const configs = await getSecretsGateway().listMasked();
      if (cancelled) return;
      const usable = configs.filter((config) => config.hasApiKey);
      const defaultConfig = usable.find((config) => config.isDefault);
      if (defaultConfig) {
        setStatus({ kind: "configured", name: defaultConfig.displayName });
      } else if (usable.length > 0) {
        setStatus({ kind: "no-default" });
      } else {
        setStatus({ kind: "unconfigured" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const text =
    status.kind === "configured"
      ? `AI：${status.name}`
      : status.kind === "no-default"
        ? "AI：未设默认配置"
        : status.kind === "unconfigured"
          ? "AI：未配置"
          : "AI：读取中…";

  return (
    <p className="mb-1 text-xs leading-normal">
      <Link href="/app/settings" className="text-ink-soft underline-offset-2 hover:underline">
        {text}
      </Link>
    </p>
  );
}
