"use client";

import { PageSkeleton } from "../../../_components/PageSkeleton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ResumeContent, WizardDraft } from "@jdlens/contract-client/generated";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import {
  blockingWizardIssues,
  createWizardDraft,
  validateWizardContent,
  wizardDraftToResume,
  WIZARD_STEPS,
} from "@jdlens/domain";
import {
  getBusinessGateway,
  getContractClient,
  getSecretsGateway,
  setActiveAiConfigId,
} from "../../../_lib/runtime";
import { TaskStateConflictError } from "@jdlens/local-data";
import { DEFAULT_TEMPLATE_ID } from "../../../_lib/templates";
import { Dialog } from "../../../_components/Dialog";
import { useToast } from "../../../_components/Toast";
import {
  discardDraft,
  loadResumableDrafts,
  saveDraftCAS,
  type CorruptDraftRow,
  type ResumableDraft,
} from "../_lib/draft-storage";
import { encodeWizardFormState, validateWizardDraftStrict } from "../_lib/wizard-form-state";
import { AiAssistPanel } from "./AiAssistPanel";
import { WorkIcon } from "../../../_components/WorkIcon";
import { CollectionHeader } from "../../../_components/CollectionChrome";
import { SelectionMark } from "../../../_components/SelectionMark";
import { StatusTag } from "../../../../_ui/Elements";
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
  const [resumable, setResumable] = useState<ResumableDraft[]>([]);
  const [corrupt, setCorrupt] = useState<CorruptDraftRow[]>([]);
  const [draft, setDraft] = useState<WizardDraft | null>(null);
  const [stepDirection, setStepDirection] = useState<"forward" | "back" | undefined>();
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
      const { items, corrupt: corruptRows } = await loadResumableDrafts(gateway);
      if (cancelled) return;
      if (items.length > 0) {
        setResumable(items);
        setCorrupt(corruptRows);
        setPhase("choosing");
      } else {
        startNew();
      }
      // AI availability: a default provider with a key in the secrets vault.
      const providers = await getSecretsGateway().listMasked();
      const defaultProvider = providers.find((p) => p.isDefault && p.hasApiKey) ?? providers.find((p) => p.hasApiKey);
      // F12 request-time key channel: activate the chosen config so the
      // contract client's getAuthToken resolves ITS key for assist requests.
      // Guarded: pre-F12 test doubles mock the runtime module without the
      // setActiveAiConfigId export (the real setter is infallible).
      try {
        setActiveAiConfigId(defaultProvider?.id ?? null);
      } catch {
        /* test double without the export */
      }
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
    const next = createWizardDraft(now, { templateId: DEFAULT_TEMPLATE_ID });
    latestDraftRef.current = next;
    setDraft(next);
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
  /**
   * Shared promise for the in-flight flush loop. Replaces a boolean guard so
   * completion (create()) can AWAIT the real end of the current flush instead
   * of skipping over a still-running write (F-R3-B02).
   */
  const flushPromiseRef = useRef<Promise<void> | null>(null);
  /** updatedAt stamp this tab last persisted/read; null = no row yet. */
  const lastPersistedStampRef = useRef<string | null>(null);
  const conflictedRef = useRef(false);
  const [conflicted, setConflicted] = useState(false);
  /**
   * Re-entrancy + write freeze while the creation transaction is in flight
   * (F-R4-B02). Set SYNCHRONOUSLY on the create click (before any await) and
   * checked by every write entry point (patchDraft, step navigation, AI
   * assist), so no edit can land between the final flush and the commit.
   * `creating` state remains the render-layer signal.
   */
  const creatingRef = useRef(false);

  const markConflicted = useCallback(() => {
    conflictedRef.current = true;
    setConflicted(true);
  }, []);

  const flushDraft = useCallback((): Promise<void> => {
    if (flushPromiseRef.current) return flushPromiseRef.current;
    const promise = (async () => {
      if (conflictedRef.current) return;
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
    })().finally(() => {
      flushPromiseRef.current = null;
    });
    flushPromiseRef.current = promise;
    return promise;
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
      // user explicitly reloads the latest draft (F-R2-B04). Also frozen
      // while the creation transaction is in flight (F-R4-B02).
      if (conflictedRef.current || creatingRef.current) return;
      const previous = latestDraftRef.current;
      if (!previous) return;
      const next = { ...fn(previous), updatedAt: new Date().toISOString() };
      latestDraftRef.current = next;
      dirtyRef.current = true;
      // Start the same CAS write in the input event, before React renders
      // the preview. An updater may be deferred, interrupted or replayed.
      void flushDraft();
      setSaveState("saving");
      setDraft(next);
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
    if (draft && index !== draft.currentStep) {
      setStepDirection(index > draft.currentStep ? "forward" : "back");
    }
    patchDraft((d) => ({ ...d, currentStep: index }));
  };

  const create = async () => {
    if (!draft || creatingRef.current) return;
    // First statement, before ANY await: freeze every write entry point in
    // the same event turn so a double-click or a pending edit handler cannot
    // interleave with the flush → commit sequence (F-R4-B02).
    creatingRef.current = true;
    setCreating(true);
    try {
      // 1. Flush the pending auto-save first so the committed draft row is
      //    fresh; await the SHARED flush promise, then flush once more to
      //    catch snapshots queued while we were awaiting (F-R3-B02).
      await flushDraft();
      await flushDraft();
      // 2. A cross-tab conflict during the flush switched us to read-only.
      if (conflictedRef.current) {
        toast({
          message: "草稿已在其他标签页被修改，本页已转为只读；请重新载入最新草稿后再创建",
          tone: "danger",
        });
        return;
      }
      // 3. Draft failed to persist — do not commit a stale row as the draft.
      if (dirtyRef.current) {
        toast({ message: "草稿尚未保存成功，请稍后重试", tone: "danger" });
        return;
      }
      // 4. Frozen STRICT validation at the completion gate: a half-filled
      //    draft passes relaxed local persistence but can never become a
      //    Resume (F-R3-B03).
      const strict = validateWizardDraftStrict(draft);
      if (!strict.valid) {
        const missing = strict.errors
          .slice(0, 5)
          .map((issue) => `${issue.path || "/"} ${issue.message}`)
          .join("；");
        toast({ message: `草稿内容不完整，无法创建：${missing}`, tone: "danger" });
        return;
      }
      // 5. Atomic "create entity + commit draft task" in ONE transaction,
      //    guarded by CAS on the draft row's stamp (F-R3-B02).
      const resume = wizardDraftToResume({ draft, now: new Date().toISOString() });
      const result = await gateway.createEntityAndCommitTask(
        "resumes",
        resume,
        {
          id: draft.taskId,
          kind: "wizardDraft",
          payload: encodeWizardFormState(draft) as Record<string, unknown>,
          expiresAt: draft.expiresAt,
        },
        lastPersistedStampRef.current,
      );
      if (result.status === "exists") {
        toast({ message: "母版创建被拒绝（id 冲突），请重试", tone: "danger" });
        return;
      }
      toast({ message: "母版已创建", tone: "success" });
      router.push(`/app/resumes/${result.entityId}/edit`);
    } catch (error) {
      if (error instanceof TaskStateConflictError) {
        // Another tab touched the draft row between the last save and the
        // completion transaction — go read-only, write nothing.
        markConflicted();
        toast({
          message: "草稿已在其他标签页被修改，创建已取消；请重新载入最新草稿",
          tone: "danger",
        });
      } else {
        toast({
          message: error instanceof Error ? error.message : "创建失败，请重试",
          tone: "danger",
        });
      }
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  // Re-read the resumable list (chooser TOCTOU: a CAS failure on discard
  // means another tab changed the rows we were about to touch).
  const reloadResumable = useCallback(async () => {
    const { items, corrupt: corruptRows } = await loadResumableDrafts(gateway);
    setResumable(items);
    setCorrupt(corruptRows);
    if (items.length === 0) startNew();
  }, [gateway, startNew]);

  const discardLatest = useCallback(async () => {
    const latest = resumable[0];
    if (!latest) return;
    try {
      // CAS delete paired with the stamp the draft was loaded with: another
      // tab writing in between aborts the delete instead of losing its work.
      await discardDraft(gateway, latest.draft.taskId, latest.rowUpdatedAt);
      startNew();
    } catch (error) {
      if (error instanceof TaskStateConflictError) {
        toast({ message: "草稿已被其他标签页修改，已为你刷新草稿列表", tone: "danger" });
        await reloadResumable();
      } else {
        toast({ message: "丢弃草稿失败，请重试", tone: "danger" });
      }
    }
  }, [gateway, resumable, reloadResumable, startNew, toast]);

  const purgeCorrupt = useCallback(async () => {
    // CAS delete paired with the stamp from the SAME row read that flagged the
    // payload as corrupt: if another tab rewrote the row in between (e.g.
    // repaired it into a valid draft), the delete is refused and the list is
    // reloaded instead of destroying that tab's work (F-R4-B01).
    for (const row of corrupt) {
      try {
        await discardDraft(gateway, row.id, row.rowUpdatedAt);
      } catch (error) {
        if (error instanceof TaskStateConflictError) {
          toast({ message: "草稿已在其他标签页变化，列表已刷新", tone: "danger" });
          await reloadResumable();
          return;
        }
        // keep going — a row that vanished or is locked must not block others
      }
    }
    setCorrupt([]);
  }, [gateway, corrupt, reloadResumable, toast]);

  if (phase === "loading") {
    return <PageSkeleton kind="wizard" />;
  }

  if (phase === "choosing") {
    const latest = resumable[0];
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
              onClick={() => void discardLatest()}
            >
              丢弃草稿，重新开始
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              onClick={() => {
                if (!latest) return;
                // Seed the CAS stamp from the SAME row read the draft was
                // decoded from (atomic pair): this tab's first save conflicts
                // if another tab writes in between (F-R2-B04 / F-R3-B02).
                lastPersistedStampRef.current = latest.rowUpdatedAt;
                conflictedRef.current = false;
                setConflicted(false);
                latestDraftRef.current = latest.draft;
                setDraft(latest.draft);
                setPhase("editing");
              }}
            >
              继续上次草稿
            </button>
          </>
        }
      >
        <p>
          检测到一份未完成的母版向导草稿（
          {latest?.draft.masterResumeName || "未命名"}，更新于{" "}
          {latest ? new Date(latest.draft.updatedAt).toLocaleString("zh-CN") : "—"}
          ，停在第 {latest ? latest.draft.currentStep + 1 : 1} 步）。
        </p>
        <p className="mt-2 text-ink-soft">
          只有在你主动选择后才会继续；丢弃会删除草稿且不可恢复。
        </p>
        {corrupt.length > 0 ? (
          <div className="jd-alert mt-4" data-tone="warning" role="status">
            <span className="jd-alert__label">发现 {corrupt.length} 份无法恢复的损坏草稿</span>
            <p className="mt-1 text-sm">
              这些草稿的内容已损坏，无法载入编辑；可以清除它们。
            </p>
            <button
              type="button"
              className="jd-btn jd-btn--secondary mt-3"
              onClick={() => void purgeCorrupt()}
            >
              清除无法恢复的损坏草稿
            </button>
          </div>
        ) : null}
      </Dialog>
    );
  }

  if (!draft) return null;

  const stepIndex = draft.currentStep;
  const stepProps = {
    draft,
    issues,
    patchContent,
    patchDraft,
    // AI assist open path is a write entry too: frozen while creating (the
    // adoption handler lands on patchDraft, which is guarded the same way).
    requestAssist: (request: AssistRequest) => {
      if (creatingRef.current) return;
      setAssistRequest(request);
    },
  };

  return (
    <div className="jd-collection jd-workflow jd-resume-entry">
      <CollectionHeader
        title="七步简历母版向导"
        back={<Link href="/app/resumes" className="jd-collection-back"><WorkIcon name="back" />返回简历资产库</Link>}
      >
        <p role="status" aria-live="polite">
          <StatusTag tone={saveState === "failed" ? "danger" : saveState === "saved" ? "success" : "quiet"}
            icon={saveState === "failed" ? "warning" : saveState === "saved" ? "success" : "device"}>
            草稿{SAVE_STATE_LABEL[saveState]}
            {saveState === "failed" ? "（内容仍在内存中，请勿关闭页面）" : ""}
          </StatusTag>
        </p>
      </CollectionHeader>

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

      <div inert={creating || conflicted || undefined}>

      <nav aria-label="向导步骤" className="jd-material-steps">
        <ol>
          {WIZARD_STEPS.map((step, index) => (
            <li key={step.id}>
              <button
                type="button"
                aria-current={index === stepIndex ? "step" : undefined}
                aria-label={`${index + 1}. ${STEP_LABELS[index]}`}
                onClick={() => goToStep(index)}
              >
                <SelectionMark active={index === stepIndex} />
                <span className="jd-material-step-index">{index + 1}</span>
                <span className="jd-material-step-label">{STEP_LABELS[index]}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="jd-resume-entry__navigation" data-finish={stepIndex === WIZARD_STEPS.length - 1 || undefined}>
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          disabled={creating || conflicted || stepIndex === 0}
          onClick={() => goToStep(stepIndex - 1)}
        >
          <WorkIcon name="left" />上一步
        </button>
        <span className="text-xs text-ink-soft">
          <strong>{STEP_LABELS[stepIndex]}</strong>
          第 {stepIndex + 1} / {WIZARD_STEPS.length} 步
        </span>
        {stepIndex === WIZARD_STEPS.length - 1 ? (
          <button type="button" className="jd-btn jd-btn--primary" disabled={creating || conflicted || !draft.masterResumeName.trim() || blockingWizardIssues(draft.content).length > 0} data-loading={creating || undefined} onClick={() => void create()}>
            {creating ? "正在创建…" : "创建母版并进入编辑器"}
          </button>
        ) : (
          <button type="button" className="jd-btn jd-btn--primary" disabled={creating || conflicted} onClick={() => goToStep(stepIndex + 1)}>下一步<WorkIcon name="right" /></button>
        )}
      </div>

      <div className="jd-resume-entry__content" data-direction={stepDirection}>
        {stepIndex === 0 ? <StepBasics {...stepProps} /> : null}
        {stepIndex === 1 ? <StepWork {...stepProps} /> : null}
        {stepIndex === 2 ? <StepProjects {...stepProps} /> : null}
        {stepIndex === 3 ? <StepEducation {...stepProps} /> : null}
        {stepIndex === 4 ? <StepSkills {...stepProps} /> : null}
        {stepIndex === 5 ? <StepExtra {...stepProps} /> : null}
        {stepIndex === 6 ? <StepFinish {...stepProps} /> : null}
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
                      entityType: "resume" as const,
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
              本设备还没有配置 AI 提供方，无法使用 AI 辅助。你可以前往{" "}
              <Link href="/app/settings" className="underline">
                AI 状态与设置
              </Link>{" "}
              添加配置（Key 只保存在本机）；这不影响任何手工流程——你可以直接填写全部字段并完成向导。
            </p>
          </div>
        ) : null
      ) : null}


      </div>
    </div>
  );
}
