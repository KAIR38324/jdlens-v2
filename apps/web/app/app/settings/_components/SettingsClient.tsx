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
import { ObjectMark, StatusTag } from "../../../_ui/Elements";
import { ApiServiceSection } from "./ApiServiceSection";
import { isDesktopMode, desktopBridgeIsReady } from "../../_lib/desktop-bridge";
import { ProviderConfigDialog, TestOutcomeView } from "./ProviderConfigDialog";
import { pageReads, useInitialRead, type InitialRead } from "../../_components/NavigationReads";
import { CollectionHeader } from "../../_components/CollectionChrome";
import { WorkIcon } from "../../_components/WorkIcon";
import { WorkMenu } from "../../_components/WorkMenu";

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
  const listHeading = useRef<HTMLHeadingElement>(null);

  const [readFailed, setReadFailed] = useState(false);
  const reload = useCallback(async (initial?: InitialRead<"/app/settings">) => {
    setReadFailed(false);
    try {
      if (initial && "error" in initial) throw initial.error;
      setConfigs(initial && "value" in initial ? initial.value : await pageReads["/app/settings"]());
    } catch {
      setReadFailed(true);
      return;
    }
    // Sidebar AiStatusBadge lives in the persistent layout — tell it to re-read.
    emitAiConfigChanged();
  }, []);

  useEffect(() => {
    setDesktop(isDesktopMode());
    setBridgeReady(desktopBridgeIsReady());
  }, []);
  useInitialRead("/app/settings", reload);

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
    <div className="jd-collection jd-entry jd-settings">
      <CollectionHeader title="AI 状态与设置" detail="管理本机 AI 配置。未配置时，手工功能仍可使用。">
        <button
          type="button"
          className="jd-btn jd-btn--primary jd-collection-action"
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            setPickerOpen(true);
          }}
        >
          <WorkIcon name="plus" />新增配置
        </button>
      </CollectionHeader>
      <div className="desk-settings-columns">
      <section className="jd-entry-panel" aria-labelledby="jd-settings-config-heading">
      <h2 id="jd-settings-config-heading" ref={listHeading} tabIndex={-1}><ObjectMark icon="ai" tone="ai" />AI 配置</h2>

      {readFailed ? (
        <div className="jd-alert mt-4" role="alert" data-tone="danger">
          本机配置读取失败。已保存的配置仍在本机。
          <button type="button" className="jd-work-button" onClick={() => void reload()}>重试</button>
        </div>
      ) : configs === null ? (
        <p className="mt-4 text-sm text-ink-soft" role="status">
          正在读取本机配置…
        </p>
      ) : configs.length === 0 ? (
        <div className="desk-settings-empty" role="status">
          <StatusTag icon="device">未配置 AI</StatusTag>
          <p className="mt-1 text-sm">
            本设备还没有任何 AI 配置。点击「新增配置」选择厂商并输入 Key 即可启用 AI
            辅助；不配置也不影响任何手工流程。
          </p>
        </div>
      ) : (
        <ul aria-label="AI 配置列表" className="jd-settings-list">
          {configs.map((config) => (
            <li key={config.id} className="jd-settings-card">
              <div className="jd-settings-card__header">
                <div className="jd-settings-card__title">
                  <p>{config.displayName}{config.isDefault ? <StatusTag className="ml-2" tone="success" data-tone="success">默认</StatusTag> : null}</p>
                  <p className="jd-settings-card__kind">{getPreset(config.providerId)?.label ?? config.providerId}</p>
                </div>
                <div className="jd-entry-actions">
                  <button
                    type="button"
                    className="jd-work-button"
                    onClick={() =>
                      setEditor({ preset: getPreset(config.providerId) ?? PROVIDER_PRESETS[4]!, config })
                    }
                  >
                    <WorkIcon name="edit" />编辑
                  </button>
                  <WorkMenu label={`配置操作：${config.displayName}`}>
                    <button type="button" onClick={() => void testConfig(config)} disabled={testingId !== null}
                      data-loading={testingId === config.id || undefined}><WorkIcon name="settings" />连接测试</button>
                    {!config.isDefault ? <button type="button" onClick={() => void setDefault(config)}><WorkIcon name="proof" />设为默认</button> : null}
                    <button type="button" className="jd-collection-menu-danger" onClick={() => setDeleteTarget(config)}><WorkIcon name="trash" />删除</button>
                  </WorkMenu>
                </div>
              </div>
              <dl className="jd-settings-facts">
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
      </section>

      <div className="jd-settings-service">
        {desktop ? (
          <section aria-label="API 服务" className="jd-entry-panel">
            <h2><ObjectMark icon="device" tone="info" />内置 API 服务</h2>
            <p>桌面版使用随应用启动的本机服务，API 地址固定为当前应用来源。原有网页覆盖地址不会生效。
              {bridgeReady ? " 新保存的 Key 经 Windows 系统保护后存入独立秘密库；业务简历数据未加密。" : " 本机 Key 保护未就绪，无法保存新 Key；请重启应用。本地手工功能仍可使用。"}
            </p>
          </section>
        ) : <ApiServiceSection />}
        <p className="jd-settings-privacy"><WorkIcon name="lock" />Key 只保存在本机密钥库，以掩码显示，不进入备份、日志、错误详情或剪贴板；后端每次请求临时取用，用完即释放。</p>
      </div>
      </div>

      {pickerOpen ? (
        <Dialog open title="选择厂商" scrollBodyLabel="支持的厂商" onClose={() => setPickerOpen(false)}>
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
              requestAnimationFrame(() => listHeading.current?.focus({ preventScroll: true }));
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
