"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "../../_components/Toast";
import { Field, inputClassName } from "../../_components/Field";
import {
  API_BASE_OVERRIDE_STORAGE_KEY,
  resetContractClient,
  resolveApiBase,
  validateApiBaseOverride,
  type ApiBaseSource,
} from "../../_lib/runtime";

const SOURCE_LABEL: Record<ApiBaseSource, string> = {
  override: "本机覆盖（下方保存的地址）",
  env: "构建配置（NEXT_PUBLIC_JDLENS_API_BASE）",
  "same-origin": "同源反代（与页面同一来源）",
};

type HealthState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "ok"; live: boolean; ready: boolean }
  | { kind: "failed"; detail: string };

/**
 * M5-C2「API 服务」区：展示当前生效的 API 地址与来源，允许保存/清除本机
 * 覆盖地址（校验：https 或本机回环 http；HTTPS 页面拒绝 http），并对生效
 * 地址做 health live+ready 可达性检查。生产默认是同源反代，不是任何 mock
 * 端口；保存覆盖后重建 contract client 立即生效。
 */
export function ApiServiceSection() {
  const toast = useToast();
  const [current, setCurrent] = useState<{ baseUrl: string; source: ApiBaseSource } | null>(null);
  const [draft, setDraft] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthState>({ kind: "idle" });

  const refresh = useCallback(() => {
    const resolved = resolveApiBase();
    setCurrent(resolved);
    try {
      setDraft(globalThis.localStorage?.getItem(API_BASE_OVERRIDE_STORAGE_KEY) ?? "");
    } catch {
      setDraft("");
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = () => {
    const input = draft.trim();
    if (!input) {
      setValidationError("地址不能为空；要回到默认请使用「清除覆盖」");
      return;
    }
    const validated = validateApiBaseOverride(input);
    if (!validated.ok || !validated.url) {
      setValidationError(validated.error ?? "地址不合法");
      return;
    }
    try {
      globalThis.localStorage?.setItem(API_BASE_OVERRIDE_STORAGE_KEY, validated.url);
    } catch {
      setValidationError("本机存储不可用，无法保存覆盖地址");
      return;
    }
    resetContractClient();
    setValidationError(null);
    setHealth({ kind: "idle" });
    refresh();
    toast({ message: "已保存 API 地址，后续请求立即使用新地址", tone: "success" });
  };

  const clear = () => {
    try {
      globalThis.localStorage?.removeItem(API_BASE_OVERRIDE_STORAGE_KEY);
    } catch {
      // 存储不可用时同样视为已清除（读路径本来也拿不到）。
    }
    resetContractClient();
    setDraft("");
    setValidationError(null);
    setHealth({ kind: "idle" });
    refresh();
    toast({ message: "已清除覆盖，回到默认同源反代", tone: "success" });
  };

  const checkHealth = async () => {
    if (!current) return;
    setHealth({ kind: "checking" });
    const base = current.baseUrl;
    const probe = async (path: string): Promise<boolean> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5_000);
      try {
        const response = await fetch(`${base}${path}`, { signal: controller.signal });
        return response.ok;
      } catch {
        return false;
      } finally {
        clearTimeout(timer);
      }
    };
    const [live, ready] = await Promise.all([probe("/health/live"), probe("/health/ready")]);
    if (live && ready) {
      setHealth({ kind: "ok", live, ready });
    } else {
      setHealth({
        kind: "failed",
        detail: `live ${live ? "通过" : "失败"} / ready ${ready ? "通过" : "失败"}`,
      });
    }
  };

  const effectiveDisplay =
    current === null
      ? "…"
      : current.source === "same-origin"
        ? `${window.location.origin}（页面同源）`
        : current.baseUrl;

  return (
    <section aria-label="API 服务" className="mt-8 rounded-[var(--radius)] border border-hairline bg-surface p-4">
      <h2 className="text-lg font-medium">API 服务</h2>
      <dl className="mt-3 space-y-1 text-sm">
        <div>
          <dt className="inline text-ink-soft">当前地址：</dt>
          <dd className="inline break-all">{effectiveDisplay}</dd>
        </div>
        <div>
          <dt className="inline text-ink-soft">来源：</dt>
          <dd className="inline">{current ? SOURCE_LABEL[current.source] : "…"}</dd>
        </div>
      </dl>

      <div className="mt-4">
        <Field
          label="覆盖 API 地址"
          description="留空即默认同源反代。仅允许 https，或 http + 本机回环（127.0.0.1 / localhost）；HTTPS 页面不接受 http 地址。"
          {...(validationError ? { error: validationError } : {})}
        >
          {(props) => (
            <input
              {...props}
              className={inputClassName}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setValidationError(null);
              }}
              placeholder="https://api.example.com"
              inputMode="url"
              spellCheck={false}
            />
          )}
        </Field>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="jd-btn jd-btn--primary" onClick={save}>
          保存覆盖
        </button>
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          onClick={clear}
          disabled={current?.source !== "override"}
        >
          清除覆盖
        </button>
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          onClick={() => void checkHealth()}
          disabled={health.kind === "checking" || current === null}
          data-loading={health.kind === "checking" || undefined}
        >
          检查服务健康
        </button>
      </div>

      {health.kind === "ok" ? (
        <p role="status" className="mt-3 text-sm text-[var(--success)]">
          服务可达：live 与 ready 均正常。
        </p>
      ) : null}
      {health.kind === "failed" ? (
        <div className="jd-alert mt-3" data-tone="danger" role="alert">
          <span className="jd-alert__label">服务不可达</span>
          <p className="mt-1 text-sm">
            健康检查未通过（{health.detail}）。请确认 API 服务已启动、地址正确；本地功能不受影响。
          </p>
        </div>
      ) : null}
    </section>
  );
}
