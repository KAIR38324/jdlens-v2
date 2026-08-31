"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ResumeContent, WizardDraft } from "@jdlens/contract-client/generated";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import {
  createWizardDraft,
  validateWizardContent,
  wizardDraftToResume,
  WIZARD_STEPS,
} from "@jdlens/domain";
import {
  getBusinessGateway,
  getContractClient,
  getSecretsGateway,
} from "../../../_lib/runtime";
import { TaskStateConflictError } from "@jdlens/local-data";
import { DEFAULT_TEMPLATE_ID } from "../../../_lib/templates";
import { Dialog } from "../../../_components/Dialog";
import { useToast } from "../../../_components/Toast";
import {
  discardDraft,
  loadResumableDrafts,
  markDraftCommitted,
  saveDraft,
  saveDraftCAS,
} from "../_lib/draft-storage";
import { AiAssistPanel } from "./AiAssistPanel";
import { StepBasics } from "./StepBasics";
import { StepEducation, StepProjects, StepSkills, StepWork } from "./StepSections";
import { StepExtra } from "./StepExtra";
import { StepFinish } from "./StepFinish";
import type { AssistRequest } from "./step-props";

const STEP_LABELS = [
  "目标与基本信息",
  "工作经历",
  "项目经历",
  "教育经历",
  "技能",
  "其他",
  "完成",
] as const;

type SaveState = "idle" | "saving" | "saved" | "failed";

const SAVE_STATE_LABEL: Record<SaveState, string> = {
  idle: "尚未修改",
  saving: "保存中",
  saved: "已保存",
  failed: "保存失败",
};

/**
 * Seven-step master-resume wizard (F02). Draft state is the single source of
 * truth; every change is enqueued for immediate serialized persistence to
 * taskStates (plus pagehide/visibility/unmount flush), so refresh or closing
 * the tab restores all fields and the last step (F02-AC02/AC03, PRD §14.2).
 */
export function WizardClient() {
  const router = useRouter();
  const toast = useToast();
  const [phase, setPhase] = useState<"loading" | "choosing" | "editing">("loading");
  const [resumable, setResumable] = useState<WizardDraft[]>([]);
  const [draft, setDraft] = useState<WizardDraft | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [creating, setCreating] = useState(false);
  const [assistRequest, setAssistRequest] = useState<AssistRequest | null>(null);
  const [aiProvider, setAiProvider] = useState<ProviderInvocation | null | undefined>(undefined);
  const gatewayRef = useRef(getBusinessGateway());
  const gateway = gatewayRef.current;

  // Load resumable drafts on entry; purge expired rows first.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await gateway.purgeExpiredTaskStates();
      const drafts = await loadResumableDrafts(gateway);
      if (cancelled) return;
      if (drafts.length > 0) {
        setResumable(drafts);
        setPhase("choosing");
      } else {
        startNew();
      }
      // AI availability: a default provider with a key in the secrets vault.
      const providers = await getSecretsGateway().listMasked();
      const defaultProvider = providers.find((p) => p.isDefault && p.hasApiKey) ?? providers.find((p) => p.hasApiKey);
      if (!cancelled) {
        setAiProvider(
          defaultProvider
            ? ({
                providerId: defaultProvider.providerId,
                model: defaultProvider.model,
                ...(defaultProvider.baseUrl ? { baseUrl: defaultProvider.baseUrl } : {}),
              } as ProviderInvocation)
            : null,
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const startNew = useCallback(() => {
    const now = new Date().toISOString();
    lastPersistedStampRef.current = null;
    conflictedRef.current = false;
    setConflicted(false);
    setDraft(createWizardDraft(now, { templateId: DEFAULT_TEMPLATE_ID }));
    setPhase("editing");
  }, []);

  // ---------------------------------------------------------------------
  // Auto-save persistence queue (F02-AC02, PRD §14.2).
  //
  // Every change enters a serialized write queue IMMEDIATELY (no debounce
  // window to lose data in); while a write is in flight newer snapshots are
  // coalesced. pagehide / visibilitychange:hidden / component unmount flush
  // the pending snapshot so refresh, crash-adjacent navigation and SPA
  // transitions never strand the last edit. "已保存" is only shown after a
  // write actually completed.
  //
  // Cross-tab safety (F-R2-B04): saves are compare-and-swap on the stored
  // row's updatedAt. A conflict (another tab wrote first) or a
  // taskstate-revision broadcast for THIS draft switches the page to
  // read-only — the other tab's work is never silently overwritten.
  // ---------------------------------------------------------------------
  const latestDraftRef = useRef<WizardDraft | null>(null);
  const dirtyRef = useRef(false);
  const inFlightRef = useRef(false);
  /** updatedAt stamp this tab last persisted/read; null = no row yet. */
  const lastPersistedStampRef = useRef<string | null>(null);
  const conflictedRef = useRef(false);
  const [conflicted, setConflicted] = useState(false);

  const markConflicted = useCallback(() => {
    conflictedRef.current = true;
    setConflicted(true);
  }, []);

  const flushDraft = useCallback(async () => {
    if (inFlightRef.current || conflictedRef.current) return;
    inFlightRef.current = true;
    try {
      while (dirtyRef.current && latestDraftRef.current) {
        if (conflictedRef.current) break;
        const snapshot = latestDraftRef.current;
        dirtyRef.current = false;
        try {
          const stamp = await saveDraftCAS(gateway, snapshot, lastPersistedStampRef.current);
          lastPersistedStampRef.current = stamp;
          if (!dirtyRef.current) setSaveState("saved");
        } catch (error) {
          dirtyRef.current = true;
          if (error instanceof TaskStateConflictError) {
            // 其他标签页已修改同一草稿：转为只读，内容保留在内存，绝不覆盖
            markConflicted();
            setSaveState("idle");
          } else {
            setSaveState("failed");
          }
          break;
        }
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [gateway, markConflicted]);

  // Another tab writing THIS draft switches this page to read-only, even if
  // this tab has no pending save to hit the CAS conflict.
  const editingTaskId = phase === "editing" && draft ? draft.taskId : null;
  useEffect(() => {
    if (!editingTaskId) return;
    return gateway.subscribeBroadcast((message) => {
      if (
        message.kind === "taskstate-revision" &&
        message.taskKind === "wizardDraft" &&
        message.taskId === editingTaskId
      ) {
        markConflicted();
      }
    });
  }, [gateway, editingTaskId, markConflicted]);

  useEffect(() => {
    const flush = () => {
      void flushDraft();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      flush(); // SPA navigation / unmount: start the write before teardown
    };
  }, [flushDraft]);

  const patchDraft = useCallback(
    (fn: (d: WizardDraft) => WizardDraft) => {
      // Read-only after a cross-tab conflict: edits stay blocked until the
      // user explicitly reloads the latest draft (F-R2-B04).
      if (conflictedRef.current) return;
      setDraft((prev) => {
        if (!prev) return prev;
        const next = { ...fn(prev), updatedAt: new Date().toISOString() };
        // Persist synchronously in the event turn (not in a deferred effect):
        // a hard reload right after input must already find the write
        // queued, otherwise the last change is lost (B-01).
        latestDraftRef.current = next;
        dirtyRef.current = true;
        queueMicrotask(() => void flushDraft());
        return next;
      });
      setSaveState("saving");
    },
    [flushDraft],
  );

  const patchContent = useCallback(
    (fn: (content: ResumeContent) => ResumeContent) => {
      patchDraft((d) => ({ ...d, content: fn(d.content) }));
    },
    [patchDraft],
  );

  const issues = useMemo(
    () => (draft ? validateWizardContent(draft.content) : []),
    [draft],
  );

  const goToStep = (index: number) => {
    patchDraft((d) => ({ ...d, currentStep: index }));
  };

  const create = async () => {
    if (!draft || creating || conflictedRef.current) return;
    setCreating(true);
    try {
      // Flush the pending auto-save first so the committed draft row is fresh.
      await saveDraft(gateway, draft);
      const resume = wizardDraftToResume({ draft, now: new Date().toISOString() });
      const result = await gateway.create("resumes", resume);
      if (result.status !== "created") {
        throw new Error("母版创建被拒绝（id 冲突），请重试");
      }
      await markDraftCommitted(gateway, draft.taskId);
      toast({ message: "母版已创建", tone: "success" });
      router.push(`/app/resumes/${result.entity.meta.id}/edit`);
    } catch (error) {
      toast({
        message: error instanceof Error ? error.message : "创建失败，请重试",
        tone: "danger",
      });
      setCreating(false);
    }
  };

  if (phase === "loading") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16" aria-busy="true">
        <span className="jd-skeleton h-8 w-64" />
        <span className="jd-skeleton mt-6 h-40 w-full" />
        <p className="mt-6 text-sm text-ink-soft" role="status">
          正在检查可恢复的草稿…
        </p>
      </div>
    );
  }

  if (phase === "choosing") {
    return (
      <Dialog
        open
        title="发现未完成的向导草稿"
        dismissible={false}
        onClose={() => {}}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => {
                const latest = resumable[0];
                if (latest) void discardDraft(gateway, latest.taskId);
                startNew();
              }}
            >
              丢弃草稿，重新开始
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              onClick={() => {
                const latest = resumable[0];
                if (!latest) return;
                // Seed the CAS stamp from the stored row so this tab's first
                // save conflicts if another tab writes in between (F-R2-B04).
                void (async () => {
                  const row = await gateway.getTaskState(latest.taskId);
                  lastPersistedStampRef.current = row?.updatedAt ?? null;
                  conflictedRef.current = false;
                  setConflicted(false);
                  setDraft(latest);
                  setPhase("editing");
                })();
              }}
            >
              继续上次草稿
            </button>
          </>
        }
      >
        <p>
          检测到一份未完成的母版向导草稿（
          {resumable[0]?.masterResumeName || "未命名"}，更新于{" "}
          {resumable[0] ? new Date(resumable[0].updatedAt).toLocaleString("zh-CN") : "—"}
          ，停在第 {resumable[0] ? resumable[0].currentStep + 1 : 1} 步）。
        </p>
        <p className="mt-2 text-ink-soft">
          只有在你主动选择后才会继续；丢弃会删除草稿且不可恢复。
        </p>
      </Dialog>
    );
  }

  if (!draft) return null;

  const stepIndex = draft.currentStep;
  const stepProps = { draft, issues, patchContent, patchDraft, requestAssist: setAssistRequest };

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className="jd-eyebrow">新建母版</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">七步简历母版向导</h1>
        <p className="text-xs text-ink-soft" role="status" aria-live="polite">
          草稿{SAVE_STATE_LABEL[saveState]}
          {saveState === "failed" ? "（内容仍在内存中，请勿关闭页面）" : ""}
        </p>
      </div>

      {conflicted ? (
        <div className="jd-alert mt-4" data-tone="danger" role="alert">
          <span className="jd-alert__label">草稿已在其他标签页被修改</span>
          <p className="mt-1 text-sm">
            为避免两个标签页互相覆盖，本页已转为只读；你在本页的未保存修改仍保留在内存中。
            重新载入后将看到最新版本并恢复编辑。
          </p>
          <button
            type="button"
            className="jd-btn jd-btn--secondary mt-3"
            onClick={() => window.location.reload()}
          >
            重新载入最新草稿
          </button>
        </div>
      ) : null}

      <div inert={conflicted || undefined}>

      <nav aria-label="向导步骤" className="mt-6">
        <ol className="flex flex-wrap gap-1">
          {WIZARD_STEPS.map((step, index) => (
            <li key={step.id}>
              <button
                type="button"
                aria-current={index === stepIndex ? "step" : undefined}
                className={`rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs ${
                  index === stepIndex
                    ? "border-accent bg-surface font-semibold"
                    : "border-hairline bg-surface text-ink-soft"
                }`}
                onClick={() => goToStep(index)}
              >
                {index + 1}. {STEP_LABELS[index]}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-8">
        {stepIndex === 0 ? <StepBasics {...stepProps} /> : null}
        {stepIndex === 1 ? <StepWork {...stepProps} /> : null}
        {stepIndex === 2 ? <StepProjects {...stepProps} /> : null}
        {stepIndex === 3 ? <StepEducation {...stepProps} /> : null}
        {stepIndex === 4 ? <StepSkills {...stepProps} /> : null}
        {stepIndex === 5 ? <StepExtra {...stepProps} /> : null}
        {stepIndex === 6 ? <StepFinish {...stepProps} onCreate={() => void create()} creating={creating} /> : null}
      </div>

      {assistRequest ? (
        aiProvider ? (
          <AiAssistPanel
            request={assistRequest}
            provider={aiProvider}
            client={getContractClient()}
            gateway={gateway}
            outputLanguage={draft.language === "en-US" ? "en-US" : "zh-CN"}
            factualContext={
              // The frozen schema requires text minLength 1; an empty field
              // means "no existing draft", so the entry is omitted entirely.
              assistRequest.currentValue.trim()
                ? [
                    {
                      entityId: draft.taskId,
                      itemId: assistRequest.itemId,
                      fieldPath: assistRequest.fieldPath,
                      text: assistRequest.currentValue,
                    },
                  ]
                : []
            }
            onClose={() => setAssistRequest(null)}
          />
        ) : aiProvider === null ? (
          <div className="jd-alert mt-6" data-tone="info" role="status">
            <span className="jd-alert__label">未配置 AI</span>
            <p className="mt-1 text-sm">
              本设备还没有配置 AI 提供方（AI 设置界面随 M2 交付）。这不影响任何手工流程——
              你可以直接填写全部字段并完成向导。
            </p>
          </div>
        ) : null
      ) : null}

      <div className="mt-10 flex items-center justify-between border-t border-hairline pt-6">
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          disabled={stepIndex === 0}
          onClick={() => goToStep(stepIndex - 1)}
        >
          上一步
        </button>
        <span className="text-xs text-ink-soft">
          第 {stepIndex + 1} / {WIZARD_STEPS.length} 步
        </span>
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          disabled={stepIndex === WIZARD_STEPS.length - 1}
          onClick={() => goToStep(stepIndex + 1)}
        >
          下一步
        </button>
      </div>
      </div>
    </div>
  );
}
