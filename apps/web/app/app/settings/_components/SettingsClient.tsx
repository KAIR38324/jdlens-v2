"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProviderConfigMasked } from "@jdlens/local-data";
import {
  emitAiConfigChanged,
  getActiveAiConfigId,
  getSecretsGateway,
  setActiveAiConfigId,
} from "../../_lib/runtime";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { Dialog } from "../../_components/Dialog";
import { useToast } from "../../_components/Toast";
import {
  buildProviderInvocation,
  runConnectionTest,
  type ConnectionTestOutcome,
} from "../_lib/connection-test";
import { CAPABILITY_LABELS, localDiagnosis } from "../_lib/connection-diagnostics";
import { PROVIDER_PRESETS, getPreset, type ProviderPreset } from "../_lib/provider-presets";
import { ApiServiceSection } from "./ApiServiceSection";
import { isDesktopMode, desktopBridgeIsReady } from "../../_lib/desktop-bridge";
import { ProviderConfigDialog, TestOutcomeView } from "./ProviderConfigDialog";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("zh-CN");
}

/**
 * F12 AI 设置：五类 Provider 配置的列表 / 新建 / 编辑 / 删除 / 设为默认 /
 * 连接测试。所有读写都经过 secrets gateway 的掩码视图 —— 完整 Key 永远不
 * 出现在本组件的状态、DOM、日志或错误详情里（PRD F12 / TRD §6.12）。
 *
 * 未配置 AI 是本页面的一等状态：它不影响任何非 AI 功能，AI 入口只解释所
 * 需条件（F12-AC06）。
 */
export function SettingsClient() {
  const toast = useToast();
  const [configs, setConfigs] = useState<ProviderConfigMasked[] | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [bridgeReady, setBridgeReady] = useState(false);
  const [editor, setEditor] = useState<{
    preset: ProviderPreset;
    config?: ProviderConfigMasked;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProviderConfigMasked | null>(null);
  /** Card-level connection-test outcomes keyed by config id. */
  const [outcomes, setOutcomes] = useState<Record<string, ConnectionTestOutcome>>({});
  const [testingId, setTestingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    setConfigs(await getSecretsGateway().listMasked());
    // Sidebar AiStatusBadge lives in the persistent layout — tell it to re-read.
    emitAiConfigChanged();
  }, []);

  useEffect(() => {
    setDesktop(isDesktopMode());
    setBridgeReady(desktopBridgeIsReady());
    void reload();
  }, [reload]);

  const setDefault = useCallback(
    async (config: ProviderConfigMasked) => {
      // Global uniqueness is enforced transactionally by the gateway.
      await getSecretsGateway().updateProviderConfig(config.id, { isDefault: true });
      toast({ message: `已将「${config.displayName}」设为默认配置`, tone: "success" });
      await reload();
    },
    [reload, toast],
  );

  const testConfig = useCallback(
    async (config: ProviderConfigMasked) => {
      if (testingId) return;
      setTestingId(config.id);
      try {
        if (!config.hasApiKey) {
          setOutcomes((prev) => ({
            ...prev,
            [config.id]: { status: "failed", diagnosis: localDiagnosis("AI_KEY_MISSING") },
          }));
          return;
        }
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const outcome = await runConnectionTest(
            config.id,
            buildProviderInvocation(config),
            controller.signal,
          );
          setOutcomes((prev) => ({ ...prev, [config.id]: outcome }));
        } finally {
          abortRef.current = null;
        }
        await reload(); // capabilities/lastTestedAt write-back
      } finally {
        setTestingId(null);
      }
    },
    [reload, testingId],
  );

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className="jd-eyebrow">AI Settings</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">AI 状态与设置</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
        配置你自己的 API Key（BYO Key）。Key 只保存在本机密钥库，以掩码显示，不会进入
        备份、日志、错误详情或剪贴板；后端每次请求临时取用，用完即释放。未配置 AI 时，
        简历、JD、投递等全部非 AI 功能不受影响。
      </p>

      {desktop ? (
        <section aria-label="API 服务" className="mt-8 rounded-[var(--radius)] border border-hairline bg-surface p-4">
          <h2 className="text-lg font-medium">内置 API 服务</h2>
          <p className="mt-2 text-sm text-ink-soft">
            桌面版使用随应用启动的本机服务，API 地址固定为当前应用来源。原有网页覆盖地址不会生效。
            {bridgeReady
              ? " 新保存的 Key 经 Windows 系统保护后存入独立秘密库；业务简历数据未加密。"
              : " 本机 Key 保护未就绪，无法保存新 Key；请重启应用。本地手工功能仍可使用。"}
          </p>
        </section>
      ) : <ApiServiceSection />}

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          className="jd-btn jd-btn--primary"
          onClick={() => setPickerOpen(true)}
        >
          新增配置
        </button>
      </div>

      {configs === null ? (
        <p className="mt-8 text-sm text-ink-soft" role="status">
          正在读取本机配置…
        </p>
      ) : configs.length === 0 ? (
        <div className="jd-alert mt-8" data-tone="info" role="status">
          <span className="jd-alert__label">未配置 AI</span>
          <p className="mt-1 text-sm">
            本设备还没有任何 AI 配置。点击「新增配置」选择厂商并输入 Key 即可启用 AI
            辅助；不配置也不影响任何手工流程。
          </p>
        </div>
      ) : (
        <ul aria-label="AI 配置列表" className="mt-8 space-y-4">
          {configs.map((config) => (
            <li key={config.id} className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  {config.displayName}
                  <span className="ml-2 text-xs text-ink-soft">
                    {getPreset(config.providerId)?.label ?? config.providerId}
                  </span>
                  {config.isDefault ? (
                    <span className="jd-m1-badge ml-2" data-tone="success">
                      默认
                    </span>
                  ) : null}
                </p>
                <div className="flex gap-2">
                  {!config.isDefault ? (
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary"
                      onClick={() => void setDefault(config)}
                    >
                      设为默认
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    onClick={() => void testConfig(config)}
                    disabled={testingId !== null}
                    data-loading={testingId === config.id || undefined}
                  >
                    连接测试
                  </button>
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    onClick={() =>
                      setEditor({ preset: getPreset(config.providerId) ?? PROVIDER_PRESETS[4]!, config })
                    }
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    onClick={() => setDeleteTarget(config)}
                  >
                    删除
                  </button>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div>
                  <dt className="inline text-ink-soft">模型：</dt>
                  <dd className="inline">{config.model}</dd>
                </div>
                <div>
                  <dt className="inline text-ink-soft">Base URL：</dt>
                  <dd className="inline">{config.baseUrl ?? getPreset(config.providerId)?.defaultBaseUrl ?? "—"}</dd>
                </div>
                <div>
                  <dt className="inline text-ink-soft">Key：</dt>
                  <dd className="inline font-mono text-xs">
                    {config.hasApiKey ? config.apiKeyPreview : "未保存"}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-ink-soft">能力：</dt>
                  <dd className="inline">
                    {config.capabilities.length > 0
                      ? config.capabilities
                          .map((capability) => CAPABILITY_LABELS[capability] ?? capability)
                          .join("、")
                      : "未测试"}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-ink-soft">上次测试：</dt>
                  <dd className="inline">
                    {config.lastTestedAt ? formatTime(config.lastTestedAt) : "从未测试"}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-ink-soft">更新于：</dt>
                  <dd className="inline">{formatTime(config.updatedAt)}</dd>
                </div>
              </dl>
              {outcomes[config.id] ? (
                <div className="mt-3">
                  <TestOutcomeView outcome={outcomes[config.id]!} />
                </div>
              ) : null}
              {config.keyProtectionError ? (
                <div className="mt-3">
                  <TestOutcomeView outcome={{ status: "failed", diagnosis: localDiagnosis(config.keyProtectionError) }} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {pickerOpen ? (
        <Dialog open title="选择厂商" onClose={() => setPickerOpen(false)}>
          <p className="text-sm text-ink-soft">
            预设只提供默认 Base URL、获取 Key 的官方入口和推荐模型提示；模型 ID 始终可手输。
          </p>
          <ul className="mt-4 space-y-2" aria-label="厂商预设">
            {PROVIDER_PRESETS.map((preset) => (
              <li key={preset.providerId}>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary w-full justify-start"
                  onClick={() => {
                    setPickerOpen(false);
                    setEditor({ preset });
                  }}
                >
                  {preset.label}
                </button>
              </li>
            ))}
          </ul>
        </Dialog>
      ) : null}

      {editor ? (
        <ProviderConfigDialog
          preset={editor.preset}
          {...(editor.config ? { config: editor.config } : {})}
          onSaved={() => void reload()}
          onClose={() => setEditor(null)}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteConfigDialog
          target={deleteTarget}
          others={configs?.filter((config) => config.id !== deleteTarget.id) ?? []}
          onDone={async (deleted) => {
            setDeleteTarget(null);
            if (deleted) {
              toast({ message: "配置已删除", tone: "success" });
              await reload();
            }
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * 删除配置确认流程（F12-AC05）：删除默认配置时，必须显式选择一个替代默认，
 * 或明确选择进入「未配置」状态；二者都没有默认勾选，不选不能确认。
 */
function DeleteConfigDialog({
  target,
  others,
  onDone,
}: {
  target: ProviderConfigMasked;
  others: ProviderConfigMasked[];
  onDone: (deleted: boolean) => void;
}) {
  const [replacement, setReplacement] = useState<string | "none" | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const needsChoice = target.isDefault && others.length > 0;

  async function confirm() {
    if (needsChoice && replacement === null) {
      setSelectionError("请选择替代默认配置，或明确选择进入未配置状态");
      return;
    }
    setBusy(true);
    try {
      const secrets = getSecretsGateway();
      await secrets.deleteProviderConfig(target.id);
      if (needsChoice && replacement !== "none" && replacement !== null) {
        await secrets.updateProviderConfig(replacement, { isDefault: true });
      }
      // Keep the request-time key channel pointing at a config that exists.
      if (getActiveAiConfigId() === target.id) {
        setActiveAiConfigId(
          needsChoice && replacement !== "none" && replacement !== null ? replacement : null,
        );
      }
      onDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (!needsChoice) {
    return (
      <ConfirmDialog
        open
        title="删除配置"
        destructive
        busy={busy}
        confirmLabel="确认删除"
        body={
          <p>
            将删除「{target.displayName}」及其保存在本机密钥库中的 Key，此操作不可恢复。
            {target.isDefault ? "删除后 AI 将进入未配置状态。" : ""}
          </p>
        }
        onConfirm={() => void confirm()}
        onCancel={() => onDone(false)}
      />
    );
  }

  return (
    <Dialog
      open
      title="删除默认配置"
      onClose={() => onDone(false)}
      footer={
        <>
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={() => onDone(false)}
            disabled={busy}
          >
            取消
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            style={{ backgroundColor: "var(--danger)" }}
            onClick={() => void confirm()}
            disabled={busy}
            data-loading={busy || undefined}
          >
            确认删除
          </button>
        </>
      }
    >
      <p className="text-sm">
        「{target.displayName}」是当前默认配置。删除前请选择替代默认，或明确进入未配置状态：
      </p>
      <fieldset className="mt-3 space-y-2" aria-label="替代默认配置">
        {others.map((config) => (
          <label key={config.id} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="default-replacement"
              checked={replacement === config.id}
              onChange={() => {
                setReplacement(config.id);
                setSelectionError(null);
              }}
            />
            {config.displayName}
            <span className="text-xs text-ink-soft">
              {getPreset(config.providerId)?.label ?? config.providerId} · {config.model}
            </span>
          </label>
        ))}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="default-replacement"
            checked={replacement === "none"}
            onChange={() => {
              setReplacement("none");
              setSelectionError(null);
            }}
          />
          不设置默认（AI 进入未配置状态）
        </label>
      </fieldset>
      {selectionError ? (
        <p role="alert" className="mt-2 text-xs text-[var(--danger)]">
          {selectionError}
        </p>
      ) : null}
    </Dialog>
  );
}
