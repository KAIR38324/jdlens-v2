"use client";

import { useRef, useState } from "react";
import type { ProviderConfigMasked } from "@jdlens/local-data";
import { getSecretsGateway } from "../../_lib/runtime";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import {
  CAPABILITY_LABELS,
  localDiagnosis,
  diagnoseConnectionError,
  type ConnectionDiagnosis,
} from "../_lib/connection-diagnostics";
import {
  buildProviderInvocation,
  runConnectionTest,
  type ConnectionTestOutcome,
} from "../_lib/connection-test";
import {
  validateProviderBaseUrl,
  type ProviderPreset,
} from "../_lib/provider-presets";

type Busy = "save" | "test" | null;

/**
 * Create/edit dialog for one provider config (F12).
 *
 * Key safety rules implemented here (PRD F12 / TRD §6.12):
 * - the Key input NEVER echoes the stored value — it starts empty and is
 *   cleared after every save; the stored key shows only as a masked preview
 *   in the placeholder/description;
 * - leaving the Key field blank while editing keeps the stored key
 *   (secrets gateway key-preserving update);
 * - the Key field is UNCONTROLLED: the typed key lives only inside the DOM
 *   input's runtime value — never in React state, serialized HTML, URLs,
 *   toasts, error details, or persistence snapshots.
 */
export function ProviderConfigDialog({
  preset,
  config,
  onSaved,
  onClose,
}: {
  preset: ProviderPreset;
  /** Present = edit mode; absent = create. */
  config?: ProviderConfigMasked;
  onSaved: () => void;
  onClose: () => void;
}) {
  // After the first successful save in create mode the dialog switches to
  // editing the persisted config, so further saves are key-preserving updates.
  const [current, setCurrent] = useState<ProviderConfigMasked | null>(config ?? null);
  const [displayName, setDisplayName] = useState(config?.displayName ?? preset.label);
  const [baseUrl, setBaseUrl] = useState(config?.baseUrl ?? preset.defaultBaseUrl ?? "");
  const [model, setModel] = useState(config?.model ?? preset.defaultModel ?? "");
  // Uncontrolled on purpose: React reflects controlled input values into the
  // serialized DOM (page HTML), which would leak the key into any DOM dump.
  const apiKeyRef = useRef<HTMLInputElement>(null);
  const [isDefault, setIsDefault] = useState(config?.isDefault ?? false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Busy>(null);
  const [outcome, setOutcome] = useState<ConnectionTestOutcome | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isCustom = preset.providerId === "custom";

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!displayName.trim()) errors.displayName = "请填写配置名称";
    if (!model.trim()) errors.model = "请填写模型 ID（可手输，以厂商文档为准）";
    const effectiveBaseUrl = baseUrl.trim() || preset.defaultBaseUrl || "";
    if (!effectiveBaseUrl) {
      errors.baseUrl = "自定义端点必须填写 Base URL";
    } else {
      const check = validateProviderBaseUrl(effectiveBaseUrl);
      if (!check.ok) errors.baseUrl = check.message;
    }
    return errors;
  }

  /** Validates and persists; returns the saved masked config or null. */
  async function persist(): Promise<ProviderConfigMasked | null> {
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return null;
    const apiKey = apiKeyRef.current?.value ?? "";
    const secrets = getSecretsGateway();
    const effectiveBaseUrl = baseUrl.trim() || preset.defaultBaseUrl || null;
    if (current) {
      const saved = await secrets.updateProviderConfig(current.id, {
        displayName: displayName.trim(),
        baseUrl: effectiveBaseUrl,
        model: model.trim(),
        isDefault,
        // Blank Key field = keep the stored key (never resubmitted).
        ...(apiKey ? { apiKey } : {}),
      });
      if (saved) {
        setCurrent(saved);
        if (apiKeyRef.current) apiKeyRef.current.value = "";
      }
      return saved ?? null;
    }
    const saved = await secrets.putProviderConfig({
      id: crypto.randomUUID(),
      providerId: preset.providerId,
      displayName: displayName.trim(),
      baseUrl: effectiveBaseUrl,
      model: model.trim(),
      apiKey,
      isDefault,
    });
    setCurrent(saved);
    // The key now lives only in the secrets vault; drop the in-DOM copy.
    if (apiKeyRef.current) apiKeyRef.current.value = "";
    return saved;
  }

  async function handleSave() {
    if (busy) return;
    setBusy("save");
    setOutcome(null);
    try {
      const saved = await persist();
      if (saved) {
        onSaved();
        onClose();
      }
    } catch (error) {
      setOutcome({ status: "failed", diagnosis: diagnoseConnectionError(error) });
    } finally {
      setBusy(null);
    }
  }

  async function handleTest() {
    if (busy) return;
    setBusy("test");
    setOutcome(null);
    try {
      const saved = await persist();
      if (!saved) return;
      onSaved();
      if (!saved.hasApiKey) {
        // No server round-trip without a key: the diagnosis is computed
        // locally with the frozen AI_KEY_MISSING semantics.
        setOutcome({ status: "failed", diagnosis: localDiagnosis("AI_KEY_MISSING") });
        return;
      }
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        setOutcome(await runConnectionTest(saved.id, buildProviderInvocation(saved), controller.signal));
      } finally {
        abortRef.current = null;
      }
      onSaved(); // capabilities/lastTestedAt write-back landed; refresh the list
    } catch (error) {
      setOutcome({ status: "failed", diagnosis: diagnoseConnectionError(error) });
    } finally {
      setBusy(null);
    }
  }

  const keyDescription = current?.hasApiKey
    ? `已保存 Key：${current.apiKeyPreview}（更新于 ${new Date(current.updatedAt).toLocaleString("zh-CN")}）。留空表示保留原 Key；输入新值则替换。`
    : "Key 只保存在本机密钥库，不会进入备份、日志或错误详情；保存后仅以掩码显示。";

  return (
    <Dialog
      open
      title={current ? "编辑配置" : "新建配置"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose} disabled={busy !== null}>取消</button>
          {busy === "test" ? (
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => abortRef.current?.abort()}
            >
              取消测试
            </button>
          ) : null}
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={() => void handleTest()}
            disabled={busy !== null}
            data-loading={busy === "test" || undefined}
          >
            保存并测试连接
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            onClick={() => void handleSave()}
            disabled={busy !== null}
            data-loading={busy === "save" || undefined}
          >
            保存
          </button>
        </>
      }
    >
      <div className="jd-provider-dialog space-y-4">
        <p className="text-xs text-ink-soft">厂商：{preset.label}</p>
        {preset.keyHelpUrl ? (
          <p className="text-xs text-ink-soft">
            在{" "}
            <a
              href={preset.keyHelpUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="underline"
            >
              {preset.label}官方控制台
            </a>{" "}
            获取 API Key。
          </p>
        ) : null}

        <Field label="配置名称" required={isCustom} error={fieldErrors.displayName}>
          {(props) => (
            <input
              {...props}
              type="text"
              className={inputClassName}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          )}
        </Field>

        <Field
          label="Base URL"
          required={isCustom}
          error={fieldErrors.baseUrl}
          description={
            isCustom
              ? "仅允许 HTTPS；本地开发可用 http://127.0.0.1 / localhost。"
              : "预设默认值，可覆盖。"
          }
        >
          {(props) => (
            <input
              {...props}
              type="text"
              inputMode="url"
              className={inputClassName}
              value={baseUrl}
              placeholder={preset.defaultBaseUrl ?? "https://…"}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
          )}
        </Field>

        <Field
          label="模型 ID"
          required
          error={fieldErrors.model}
          description={`模型 ID 可手输。${preset.modelHint}`}
        >
          {(props) => (
            <input
              {...props}
              type="text"
              className={inputClassName}
              value={model}
              onChange={(event) => setModel(event.target.value)}
            />
          )}
        </Field>

        <Field label="API Key" required={!current?.hasApiKey} description={keyDescription}>
          {(props) => (
            <input
              {...props}
              ref={apiKeyRef}
              type="password"
              autoComplete="new-password"
              className={inputClassName}
              defaultValue=""
              placeholder={current?.hasApiKey ? "留空保留原 Key" : "输入 API Key"}
            />
          )}
        </Field>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(event) => setIsDefault(event.target.checked)}
          />
          设为默认配置（全局唯一，AI 任务默认使用它）
        </label>

        {outcome ? <TestOutcomeView outcome={outcome} /> : null}
      </div>
    </Dialog>
  );
}

/** Connection-test result/diagnosis block shared by the dialog and the list. */
export function TestOutcomeView({ outcome }: { outcome: ConnectionTestOutcome }) {
  if (outcome.status === "ok") {
    const { result, warnings } = outcome;
    return (
      <div className="jd-alert" data-tone="success" role="status">
        <span className="jd-alert__label">连接成功</span>
        <p className="mt-1 text-sm">
          模型 {result.model} · 延迟 {result.latencyMs}ms
        </p>
        <p className="mt-1 text-xs text-ink-soft">
          能力：
          {result.capabilities.length > 0
            ? result.capabilities
                .map((capability) => CAPABILITY_LABELS[capability] ?? capability)
                .join("、")
            : "未报告"}
        </p>
        {warnings.length > 0 ? (
          <ul className="mt-1 list-disc pl-5 text-xs text-ink-soft">
            {warnings.map((warning, index) => (
              <li key={index}>
                [{warning.code}] {warning.message}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  const { diagnosis } = outcome;
  return <DiagnosisView diagnosis={diagnosis} />;
}

export function DiagnosisView({ diagnosis }: { diagnosis: ConnectionDiagnosis }) {
  return (
    <div className="jd-alert" data-tone="danger" role="alert">
      <span className="jd-alert__label">{diagnosis.title}</span>
      <p className="mt-1 text-sm">{diagnosis.detail}</p>
      <p className="mt-1 text-sm">下一步：{diagnosis.nextStep}</p>
      <p className="mt-1 font-mono text-[10px] tracking-wider text-ink-soft">
        {diagnosis.code}
        {diagnosis.retryable ? " · 可重试" : " · 不可直接重试"}
        {diagnosis.requestId ? ` · requestId ${diagnosis.requestId}` : ""}
      </p>
    </div>
  );
}
