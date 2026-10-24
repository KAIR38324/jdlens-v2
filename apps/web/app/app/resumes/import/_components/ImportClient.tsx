"use client";

import { PageSkeleton } from "../../../_components/PageSkeleton";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  API04StreamProgress,
  ProviderInvocation,
  ResumeContent,
  ResumeStructureResult,
} from "@jdlens/contract-client/generated";
import type { ImportSourceResult as FileParseResult, ResumeImportTask as ImportTask } from '@jdlens/contract-client/markdown';
import { isMarkdownFileName, readMarkdownFile } from '../_lib/markdown-import';
import {
  buildReviewModel,
  canTransitionImportStage,
  createImportTask,
  finalizeImportReview,
  IMPORT_PIPELINE_STAGES,
  importReviewToResume,
  recordFragmentDecision,
  transitionImportTask,
  validateImportCommit,
  type FragmentDecision,
  type ImportStage,
  type ReviewFragment,
} from "@jdlens/domain";
import { TaskStateConflictError } from "@jdlens/local-data";
import {
  getBusinessGateway,
  getContractClient,
  getSecretsGateway,
  setActiveAiConfigId,
} from "../../../_lib/runtime";
import { DEFAULT_TEMPLATE_ID } from "../../../_lib/templates";
import { Dialog } from "../../../_components/Dialog";
import { ConfirmDialog } from "../../../_components/ConfirmDialog";
import { useToast } from "../../../_components/Toast";
import { OfflineNotice } from "../../../_components/OfflineNotice";
import { useNetworkStatus } from "../../../_lib/use-network-status";
import { isNetworkFeatureAllowed } from "../../../_lib/network-status";
import { desktopBridgeIsReady } from "../../../_lib/desktop-bridge";
import { FilePicker } from "./FilePicker";
import { ReviewScreen } from "./ReviewScreen";
import { importErrorViewFromCode, toImportErrorView, type ImportErrorView } from "../_lib/import-errors";
import {
  discardImportTask,
  importTaskCommitRow,
  loadResumableImportTasks,
  saveImportTaskCAS,
  type CorruptImportRow,
  type ImportTaskExtras,
  type ResumableImportTask,
} from "../_lib/import-task-state";

const STAGE_LABEL: Record<ImportStage, string> = {
  selected: "选择文件",
  uploading: "上传",
  extracting: "解析文本",
  structuring: "AI 结构化",
  reviewing: "人工校对",
  committing: "提交建档",
  completed: "完成",
  failed: "失败",
  cancelled: "已取消",
  unknown: "未知",
};

const API04_PROGRESS_LABEL: Record<API04StreamProgress["stage"], string> = {
  map: "字段映射",
  evidence: "证据对齐",
  validate: "结果校验",
};

type SaveState = "idle" | "saving" | "saved" | "failed";

const SAVE_STATE_LABEL: Record<SaveState, string> = {
  idle: "尚未修改",
  saving: "保存中",
  saved: "已保存",
  failed: "保存失败",
};

interface AiProviderInfo {
  configId: string;
  invocation: ProviderInvocation;
}

function now(): string {
  return new Date().toISOString();
}

function canParseFile(file?: File | null): boolean {
  return (file != null && isMarkdownFileName(file.name)) || desktopBridgeIsReady() || isNetworkFeatureAllowed();
}

function browserHasNetworkHint(): boolean {
  return typeof navigator === "undefined" || navigator.onLine;
}

function subscribeBrowserNetworkHint(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function canStructureWithAi(): boolean {
  return isNetworkFeatureAllowed() && browserHasNetworkHint();
}

function toErrorObject(view: ImportErrorView): ImportTask["error"] {
  // message 只存 detail；title 由 failed 视图按 code 重建，避免重复展示。
  return { code: view.code, message: view.detail, retryable: view.retryable, details: [] };
}

/**
 * F03 PDF/DOCX and CCR14 local Markdown import (/app/resumes/import).
 *
 * The ImportTask (taskStates, kind "importTask") is the single source of
 * truth; every stage transition and every review edit is CAS-persisted
 * (saveTaskStateCAS) through a serialized flush queue with
 * pagehide/visibility/unmount flush, so refresh/reopen restores honestly:
 * pre-parse stages lose the (unpersistable) File reference and are cancelled
 * with an explanation; reviewing and later stages resume from the persisted
 * parseResult/structureResult/reviewDraft. Cancellation is possible at any
 * stage, creates no entity and clears the in-memory File reference
 * (F03-AC05). Completion creates exactly one master Resume in the atomic
 * createEntityAndCommitTask transaction (重复提交防护 via a pre-generated,
 * persisted resumeId).
 */
export function ImportClient() {
  const router = useRouter();
  const toast = useToast();
  const gatewayRef = useRef(getBusinessGateway());
  const gateway = gatewayRef.current;
  const networkStatus = useNetworkStatus();
  const browserNetworkHint = useSyncExternalStore(subscribeBrowserNetworkHint, browserHasNetworkHint, () => true);
  const desktopParseAvailable = desktopBridgeIsReady();
  const networkAllowed = networkStatus === "online" && browserNetworkHint;
  const documentParseAllowed = desktopParseAvailable || networkStatus === "online";
  const offline = networkStatus === "offline" || (desktopParseAvailable && !browserNetworkHint);
  const networkNotice = !networkAllowed ? (
    <OfflineNotice
      title={desktopParseAvailable
        ? offline ? "AI 结构化已暂停：当前离线" : "AI 结构化已暂停：服务不可达"
        : offline ? "文件导入已暂停：当前离线" : "文件导入已暂停：服务不可达"}
      description={desktopParseAvailable
        ? "桌面 PDF/DOCX 在本机解析；Markdown 也在本机读取，可离线使用。AI 结构化仍需联网。文件、已解析原文与校对草稿保留，不会排队上传或自动调用 AI；联网后请主动操作。人工归类和本地建档仍可使用。"
        : "Markdown 可在本机读取；PDF/DOCX 解析和 AI 结构化需要联网。本页已选择的文件、已解析原文与校对草稿保留，不会排队上传；联网后请主动点击解析或重试。人工归类和本地建档仍可使用。"}
    />
  ) : null;

  const [phase, setPhase] = useState<"loading" | "choosing" | "idle" | "active">("loading");
  const [resumable, setResumable] = useState<ResumableImportTask[]>([]);
  const [corrupt, setCorrupt] = useState<CorruptImportRow[]>([]);
  const [task, setTask] = useState<ImportTask | null>(null);
  const [extras, setExtras] = useState<ImportTaskExtras>({
    fileName: null,
    resumeId: null,
    resumeName: null,
  });
  const markdownSelected = isMarkdownFileName(extras.fileName ?? '');
  const parseAllowed = documentParseAllowed || markdownSelected;
  const [aiProvider, setAiProvider] = useState<AiProviderInfo | null | undefined>(undefined);
  const [preflightError, setPreflightError] = useState<ImportErrorView | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [conflicted, setConflicted] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [cancelArmed, setCancelArmed] = useState(false);
  const [structureProgress, setStructureProgress] = useState<string | null>(null);
  const [partialEvidenceCount, setPartialEvidenceCount] = useState<number | null>(null);
  /** A structuring stage restored after refresh has no live stream — the user
   *  explicitly retries or falls back to manual classification. */
  const [structureInterrupted, setStructureInterrupted] = useState(false);

  const taskRef = useRef<ImportTask | null>(null);
  const extrasRef = useRef<ImportTaskExtras>(extras);
  const fileRef = useRef<File | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dirtyRef = useRef(false);
  const flushPromiseRef = useRef<Promise<void> | null>(null);
  const stampRef = useRef<string | null>(null);
  const conflictedRef = useRef(false);
  const committingRef = useRef(false);
  const externalOfflineEpochRef = useRef(0);

  useEffect(() => {
    // Keep every offline event, including an offline/online pair React batches
    // into one render. A pending desktop parse cannot regain automatic AI.
    const onOffline = () => { externalOfflineEpochRef.current += 1; };
    window.addEventListener("offline", onOffline);
    return () => window.removeEventListener("offline", onOffline);
  }, []);

  const markConflicted = useCallback(() => {
    conflictedRef.current = true;
    abortRef.current?.abort();
    setConflicted(true);
  }, []);

  // ---------------------------------------------------------------------
  // Serialized CAS persistence (same discipline as the wizard autosave).
  // ---------------------------------------------------------------------
  const flushTask = useCallback((): Promise<void> => {
    if (flushPromiseRef.current) return flushPromiseRef.current;
    const promise = (async () => {
      if (conflictedRef.current) return;
      while (dirtyRef.current && taskRef.current) {
        if (conflictedRef.current) break;
        const snapshot = taskRef.current;
        const snapshotExtras = extrasRef.current;
        dirtyRef.current = false;
        try {
          const stamp = await saveImportTaskCAS(gateway, snapshot, snapshotExtras, stampRef.current);
          stampRef.current = stamp;
          if (!dirtyRef.current) setSaveState("saved");
        } catch (error) {
          dirtyRef.current = true;
          if (error instanceof TaskStateConflictError) {
            // 其他标签页已修改同一任务：转为只读，绝不覆盖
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

  useEffect(() => {
    const flush = () => {
      void flushTask();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      // A route change must release this attempt before another mount resumes it.
      abortRef.current?.abort();
      abortRef.current = null;
      flush();
    };
  }, [flushTask]);

  const editingTaskId = phase === "active" && task ? task.taskId : null;
  useEffect(() => {
    if (!editingTaskId) return;
    return gateway.subscribeBroadcast((message) => {
      if (
        message.kind === "taskstate-revision" &&
        message.taskKind === "importTask" &&
        message.taskId === editingTaskId
      ) {
        markConflicted();
      }
    });
  }, [gateway, editingTaskId, markConflicted]);

  /** Review-edit write path (no stage transition). */
  const patchTask = useCallback(
    (fn: (task: ImportTask) => ImportTask) => {
      if (conflictedRef.current || committingRef.current) return;
      setTask((prev) => {
        if (!prev) return prev;
        const next = { ...fn(prev), updatedAt: now() };
        taskRef.current = next;
        dirtyRef.current = true;
        queueMicrotask(() => void flushTask());
        return next;
      });
      setSaveState("saving");
    },
    [flushTask],
  );

  /** Stage transition write path: applies the domain machine and awaits the
   *  persisted snapshot before the flow continues. */
  const transitionTo = useCallback(
    async (to: ImportStage, patch: Omit<Parameters<typeof transitionImportTask>[2], "now">) => {
      const current = taskRef.current;
      if (!current) return;
      const next = transitionImportTask(current, to, { ...patch, now: now() });
      taskRef.current = next;
      setTask(next);
      dirtyRef.current = true;
      await flushTask();
    },
    [flushTask],
  );

  // ---------------------------------------------------------------------
  // Entry: purge expired rows, look for resumable import tasks, detect AI.
  // ---------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await gateway.purgeExpiredTaskStates();
      const { items, corrupt: corruptRows } = await loadResumableImportTasks(gateway);
      if (cancelled) return;
      if (items.length > 0) {
        setResumable(items);
        setCorrupt(corruptRows);
        setPhase("choosing");
      } else {
        setPhase("idle");
      }
      const providers = await getSecretsGateway().listMasked();
      const defaultProvider =
        providers.find((p) => p.isDefault && p.hasApiKey) ?? providers.find((p) => p.hasApiKey);
      if (!cancelled) {
        setAiProvider(
          defaultProvider
            ? {
                configId: defaultProvider.id,
                invocation: {
                  providerId: defaultProvider.providerId,
                  model: defaultProvider.model,
                  ...(defaultProvider.baseUrl ? { baseUrl: defaultProvider.baseUrl } : {}),
                } as ProviderInvocation,
              }
            : null,
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gateway]);

  // ---------------------------------------------------------------------
  // Pipeline: parse (API-03) → optional structuring (API-04) → review
  // ---------------------------------------------------------------------

  const runStructure = useCallback(
    async (parseResult: FileParseResult, automaticRequestAllowed?: () => boolean) => {
      const requestAllowed = () => canStructureWithAi() && (automaticRequestAllowed?.() ?? true);
      if (!aiProvider || !requestAllowed()) return;
      // Request-time AI key channel (F12): activate the provider config whose
      // key authenticates this run before any AI request is made.
      setActiveAiConfigId(aiProvider.configId);
      const controller = new AbortController();
      abortRef.current = controller;
      setStructureInterrupted(false);
      setStructureProgress("等待 AI 响应…");
      setPartialEvidenceCount(null);
      // 恢复的 structuring 任务仍在同一阶段；显式重试无需非法自转换。
      if (taskRef.current?.stage === "structuring") await flushTask();
      else await transitionTo("structuring", { progress: 0.6 });
      if (controller.signal.aborted) return;
      // 保存阶段期间可能断网；不发送请求，也不在联网事件后自动恢复。
      if (!requestAllowed()) {
        setStructureInterrupted(true);
        setStructureProgress(null);
        return;
      }
      let completedData: ResumeStructureResult | null = null;
      try {
        const result = await getContractClient().structureResume(
          {
            provider: aiProvider.invocation,
            outputLanguage: "zh-CN",
            input: { blocks: parseResult.blocks },
          },
          {
            signal: controller.signal,
            callbacks: {
              onProgress: (progress) => {
                const p = progress as API04StreamProgress;
                setStructureProgress(
                  `${API04_PROGRESS_LABEL[p.stage]}：已完成 ${p.completed}${p.total != null ? ` / ${p.total}` : ""}`,
                );
              },
              // Prefix snapshots land in the in-memory task draft ONLY — they
              // are never committed to the review draft (契约: partial 只进草稿).
              onPartial: (data) => setPartialEvidenceCount(data.fieldEvidence.length),
              onCompleted: (data) => {
                completedData = data;
              },
            },
          },
        );
        if (controller.signal.aborted) return;
        const final = result ?? completedData;
        // completed.data passed the frozen ResumeStructureResult validation
        // inside the contract client — only then may the task enter review.
        const model = buildReviewModel(parseResult, final);
        await transitionTo("reviewing", {
          progress: 0.85,
          structureResult: final,
          reviewDraft: model.draft,
          unclassifiedFragmentDecisions: [],
        });
      } catch (error) {
        if (controller.signal.aborted) return; // cancel path owns the stage
        const view = toImportErrorView(error);
        // API-04 失败：API-03 原文完整保留（parseResult 不动），可重试或人工归类
        await transitionTo("failed", { error: toErrorObject(view) });
      } finally {
        setStructureProgress(null);
      }
    },
    [aiProvider, flushTask, transitionTo],
  );

  const runParse = useCallback(
    async (file: File) => {
      if (!canParseFile(file)) return;
      // A loopback parse can report API success while the external network is
      // unavailable. It must not authorize an automatic AI request in this run.
      const aiAllowedAtStart = canStructureWithAi();
      const desktopRun = desktopBridgeIsReady() || isMarkdownFileName(file.name);
      const offlineEpochAtStart = externalOfflineEpochRef.current;
      const automaticAiAllowed = () => aiAllowedAtStart &&
        (!desktopRun || externalOfflineEpochRef.current === offlineEpochAtStart);
      const controller = new AbortController();
      abortRef.current = controller;
      await transitionTo("uploading", { progress: 0.1 });
      try {
        if (controller.signal.aborted) return;
        if (!canParseFile(file)) {
          await transitionTo("failed", { error: toErrorObject(importErrorViewFromCode("NETWORK", "文件尚未上传：网络已断开，请联网后手动重试。", true)) });
          return;
        }
        const parseResult = isMarkdownFileName(file.name) ? await readMarkdownFile(file, controller.signal) : (await getContractClient().parseResumeFile(
          {
            file,
            fileName: file.name,
            options: { preserveCoordinates: false, includeStyleHints: false, languageHint: "unknown" },
          },
          { signal: controller.signal },
        )).data as FileParseResult;
        if (controller.signal.aborted) return;
        await transitionTo("extracting", { progress: 0.4, parseResult });
        if (controller.signal.aborted) return;
        // API-04 optional structuring: without an AI provider the task goes
        // straight to manual classification (empty draft + every block as a
        // pending fragment) — nothing depends on AI (F03 异常).
        if (aiProvider && automaticAiAllowed() && canStructureWithAi()) {
          await runStructure(parseResult, automaticAiAllowed);
        } else {
          const model = buildReviewModel(parseResult, null);
          await transitionTo("reviewing", {
            progress: 0.8,
            reviewDraft: model.draft,
            unclassifiedFragmentDecisions: [],
          });
        }
      } catch (error) {
        if (controller.signal.aborted) return; // cancel path owns the stage
        const view = toImportErrorView(error);
        await transitionTo("failed", { error: toErrorObject(view) });
      }
    },
    [aiProvider, runStructure, transitionTo],
  );

  // ---------------------------------------------------------------------
  // File selection (idle) and explicit parse start (stage selected)
  // ---------------------------------------------------------------------

  const onFileAccepted = useCallback(
    (file: File) => {
      setPreflightError(null);
      const fresh = createImportTask(now());
      fileRef.current = file;
      taskRef.current = fresh;
      const nextExtras: ImportTaskExtras = {
        fileName: file.name,
        resumeId: null,
        resumeName: file.name.replace(/\.(pdf|docx|md|markdown)$/i, ""),
      };
      extrasRef.current = nextExtras;
      stampRef.current = null;
      conflictedRef.current = false;
      setConflicted(false);
      setExtras(nextExtras);
      setTask(fresh);
      setPhase("active");
      dirtyRef.current = true;
      void flushTask();
    },
    [flushTask],
  );

  const startParse = useCallback(() => {
    const file = fileRef.current;
    if (!canParseFile(file)) return;
    if (!file || !taskRef.current || taskRef.current.stage !== "selected") return;
    void runParse(file);
  }, [runParse]);

  // ---------------------------------------------------------------------
  // Review edits / fragment decisions / commit / cancel
  // ---------------------------------------------------------------------

  const fragments: ReviewFragment[] = useMemo(() => {
    if (!task?.parseResult) return [];
    return buildReviewModel(task.parseResult, task.structureResult).fragments;
  }, [task?.parseResult, task?.structureResult]);

  const onPatchDraft = useCallback(
    (fn: (draft: ResumeContent) => ResumeContent) => {
      patchTask((t) => (t.reviewDraft ? { ...t, reviewDraft: fn(t.reviewDraft) } : t));
    },
    [patchTask],
  );

  const onNameChange = useCallback(
    (name: string) => {
      if (conflictedRef.current || committingRef.current) return;
      extrasRef.current = { ...extrasRef.current, resumeName: name };
      setExtras(extrasRef.current);
      dirtyRef.current = true;
      setSaveState("saving");
      queueMicrotask(() => void flushTask());
    },
    [flushTask],
  );

  const onDecide = useCallback(
    (fragment: ReviewFragment, disposition: FragmentDecision["disposition"], targetField: string | null) => {
      if (conflictedRef.current || committingRef.current) return;
      const current = taskRef.current;
      if (!current || current.stage !== "reviewing") return;
      // M2-FE-A01: deciding records INTENT only. The content merge happens
      // exactly once — inside finalizeImportReview at commit — so re-deciding
      // (include→exclude, remap A→B) can never duplicate or strand content.
      const decisions = recordFragmentDecision(current.unclassifiedFragmentDecisions, {
        fragmentId: fragment.fragmentId,
        disposition,
        targetField,
      });
      patchTask((t) => ({
        ...t,
        unclassifiedFragmentDecisions: decisions,
      }));
    },
    [patchTask],
  );

  const commit = useCallback(async () => {
    const current = taskRef.current;
    if (!current || current.stage !== "reviewing" || !current.reviewDraft) return;
    // Freeze every write entry point in the SAME event turn (F-R4-B02).
    if (committingRef.current) return;
    committingRef.current = true;
    setCommitting(true);
    try {
      await flushTask();
      await flushTask();
      if (conflictedRef.current) {
        toast({ message: "任务已在其他标签页被修改，本页已转为只读；请重新载入后再提交", tone: "danger" });
        return;
      }
      if (dirtyRef.current) {
        toast({ message: "校对内容尚未保存成功，请稍后重试", tone: "danger" });
        return;
      }
      const issues = validateImportCommit(current.reviewDraft);
      if (issues.length > 0) {
        toast({
          message: `无法创建：${issues.slice(0, 3).map((i) => `${i.fieldPath} ${i.message}`).join("；")}`,
          tone: "danger",
        });
        return;
      }
      // Materialize every fragment decision (pending → included into
      // 导入附加信息): no fragment is silently dropped at commit.
      const finalized = finalizeImportReview(
        current.reviewDraft,
        fragments,
        current.unclassifiedFragmentDecisions,
      );
      const resumeId = extrasRef.current.resumeId ?? crypto.randomUUID();
      extrasRef.current = { ...extrasRef.current, resumeId };
      setExtras(extrasRef.current);
      const committingTask = transitionImportTask(current, "committing", {
        now: now(),
        progress: 0.95,
        reviewDraft: finalized.draft,
        unclassifiedFragmentDecisions: finalized.decisions,
      });
      taskRef.current = committingTask;
      setTask(committingTask);
      dirtyRef.current = true;
      await flushTask();
      if (conflictedRef.current || dirtyRef.current) {
        toast({ message: "任务状态未能保存，提交已取消；请重试", tone: "danger" });
        return;
      }
      const resume = importReviewToResume({
        draft: finalized.draft,
        name: (extrasRef.current.resumeName ?? "").trim() || "导入的简历",
        now: now(),
        id: resumeId,
        templateId: DEFAULT_TEMPLATE_ID,
      });
      const result = await gateway.createEntityAndCommitTask(
        "resumes",
        resume,
        importTaskCommitRow(committingTask, extrasRef.current),
        stampRef.current,
      );
      if (result.status === "exists") {
        // Idempotent retry: the entity with OUR pre-generated id already
        // exists (an earlier commit succeeded before a refresh) — navigate,
        // never create a second master.
        toast({ message: "母版已存在（此前的提交已生效），直接进入编辑器", tone: "info" });
        router.push(`/app/resumes/${result.entityId}/edit`);
        return;
      }
      toast({ message: "母版已创建", tone: "success" });
      router.push(`/app/resumes/${result.entityId}/edit`);
    } catch (error) {
      if (error instanceof TaskStateConflictError) {
        markConflicted();
        toast({
          message: "任务已在其他标签页被修改，提交已取消；请重新载入最新状态",
          tone: "danger",
        });
      } else {
        toast({ message: error instanceof Error ? error.message : "创建失败，请重试", tone: "danger" });
      }
    } finally {
      committingRef.current = false;
      setCommitting(false);
    }
  }, [flushTask, fragments, gateway, markConflicted, router, toast]);

  /** Cancellation at ANY stage: abort the in-flight request, persist
   *  stage=cancelled, drop the File reference, create nothing (F03-AC05). */
  const cancel = useCallback(async () => {
    setCancelArmed(false);
    const current = taskRef.current;
    if (!current) return;
    if (current.stage === "committing") {
      toast({ message: "正在提交建档，请等待本次提交完成", tone: "info" });
      return;
    }
    abortRef.current?.abort();
    abortRef.current = null;
    try {
      if (canTransitionImportStage(current.stage, "cancelled")) {
        const next = transitionImportTask(current, "cancelled", { now: now(), progress: current.progress });
        taskRef.current = next;
        dirtyRef.current = true;
        await flushTask();
      }
    } finally {
      fileRef.current = null;
      taskRef.current = null;
      stampRef.current = null;
      dirtyRef.current = false;
      setTask(null);
      setStructureInterrupted(false);
      setPhase("idle");
      toast({
        message: "已取消导入：未创建任何简历，原始文件引用已清除",
        tone: "info",
      });
    }
  }, [flushTask, toast]);

  /** Failed-stage actions. */
  const retryParse = useCallback(() => {
    const file = fileRef.current;
    if (!canParseFile(file)) return;
    if (!file || !taskRef.current || taskRef.current.stage !== "failed") return;
    void runParse(file);
  }, [runParse]);

  const retryStructure = useCallback(() => {
    if (!canStructureWithAi()) return;
    const current = taskRef.current;
    if (!current?.parseResult || !aiProvider) return;
    if (current.stage !== "structuring" && !canTransitionImportStage(current.stage, "structuring")) return;
    void runStructure(current.parseResult);
  }, [aiProvider, runStructure]);

  const enterManualReview = useCallback(async () => {
    const current = taskRef.current;
    if (!current?.parseResult) return;
    if (!canTransitionImportStage(current.stage, "reviewing")) return;
    const model = buildReviewModel(current.parseResult, null);
    setStructureInterrupted(false);
    await transitionTo("reviewing", {
      progress: 0.8,
      structureResult: null,
      reviewDraft: current.reviewDraft ?? model.draft,
      unclassifiedFragmentDecisions: current.reviewDraft ? current.unclassifiedFragmentDecisions : [],
    });
  }, [transitionTo]);

  const copyOriginalText = useCallback(() => {
    const blocks = taskRef.current?.parseResult?.blocks;
    if (!blocks) return;
    const text = blocks.map((block) => block.text).join("\n\n");
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard
        .writeText(text)
        .then(() => toast({ message: "原文已复制，可在七步向导中粘贴", tone: "success" }))
        .catch(() => toast({ message: "复制失败，请手动选择原文复制", tone: "danger" }));
    } else {
      toast({ message: "当前环境不支持自动复制，请手动选择原文", tone: "info" });
    }
  }, [toast]);

  /** 重新选择文件：取消当前任务（诚实记录 cancelled），回到选择界面。 */
  const resetToPicker = useCallback(async () => {
    await cancel();
  }, [cancel]);

  // ---------------------------------------------------------------------
  // Resume / discard from the chooser
  // ---------------------------------------------------------------------

  const reloadResumable = useCallback(async () => {
    const { items, corrupt: corruptRows } = await loadResumableImportTasks(gateway);
    setResumable(items);
    setCorrupt(corruptRows);
    if (items.length === 0) setPhase("idle");
  }, [gateway]);

  const resumeLatest = useCallback(async () => {
    const latest = resumable[0];
    if (!latest) return;
    const { task: storedTask, extras: storedExtras, rowUpdatedAt } = latest;
    // Pre-parse stages cannot resume: the File reference is unpersistable.
    // The stale row is honestly cancelled and the user re-selects the file.
    if (
      storedTask.stage === "selected" ||
      storedTask.stage === "uploading" ||
      storedTask.stage === "extracting"
    ) {
      try {
        const cancelledTask = transitionImportTask(storedTask, "cancelled", { now: now() });
        await saveImportTaskCAS(gateway, cancelledTask, storedExtras, rowUpdatedAt);
      } catch (error) {
        if (error instanceof TaskStateConflictError) {
          toast({ message: "任务已在其他标签页变化，列表已刷新", tone: "danger" });
          await reloadResumable();
          return;
        }
      }
      setPreflightError(null);
      setPhase("idle");
      toast({
        message: "浏览器刷新后无法恢复原始文件，请重新选择文件开始导入",
        tone: "info",
      });
      return;
    }
    if (storedTask.stage === "committing") {
      // The commit transaction is atomic: either the entity exists (commit
      // happened before the interruption) or nothing was written.
      const resumeId = storedExtras.resumeId;
      if (resumeId) {
        const existing = await gateway.get("resumes", resumeId);
        if (existing) {
          toast({ message: "此前的提交已生效，直接进入编辑器", tone: "info" });
          router.push(`/app/resumes/${resumeId}/edit`);
          return;
        }
      }
      // Nothing committed: return to reviewing with the persisted draft.
      const backToReview = transitionImportTask(storedTask, "reviewing", {
        now: now(),
        progress: 0.8,
      });
      taskRef.current = backToReview;
      extrasRef.current = storedExtras;
      stampRef.current = rowUpdatedAt;
      conflictedRef.current = false;
      setConflicted(false);
      setExtras(storedExtras);
      setTask(backToReview);
      setPhase("active");
      dirtyRef.current = true;
      void flushTask();
      return;
    }
    // reviewing / structuring: resume from persisted parse/structure data.
    taskRef.current = storedTask;
    extrasRef.current = storedExtras;
    stampRef.current = rowUpdatedAt;
    conflictedRef.current = false;
    setConflicted(false);
    setExtras(storedExtras);
    setTask(storedTask);
    setStructureInterrupted(storedTask.stage === "structuring");
    setPhase("active");
  }, [resumable, gateway, flushTask, reloadResumable, router, toast]);

  const discardLatest = useCallback(async () => {
    const latest = resumable[0];
    if (!latest) return;
    try {
      await discardImportTask(gateway, latest.task.taskId, latest.rowUpdatedAt);
      setPhase("idle");
    } catch (error) {
      if (error instanceof TaskStateConflictError) {
        toast({ message: "任务已在其他标签页被修改，已为你刷新列表", tone: "danger" });
        await reloadResumable();
      } else {
        toast({ message: "丢弃失败，请重试", tone: "danger" });
      }
    }
  }, [gateway, resumable, reloadResumable, toast]);

  const purgeCorrupt = useCallback(async () => {
    for (const row of corrupt) {
      try {
        await discardImportTask(gateway, row.id, row.rowUpdatedAt);
      } catch (error) {
        if (error instanceof TaskStateConflictError) {
          toast({ message: "任务已在其他标签页变化，列表已刷新", tone: "danger" });
          await reloadResumable();
          return;
        }
      }
    }
    setCorrupt([]);
  }, [gateway, corrupt, reloadResumable, toast]);

  // ---------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------

  if (phase === "loading") {
    return <PageSkeleton kind="import" />;
  }

  if (phase === "choosing") {
    const latest = resumable[0];
    const needsNewFile =
      latest?.task.stage === "selected" ||
      latest?.task.stage === "uploading" ||
      latest?.task.stage === "extracting";
    return (
      <Dialog
        open
        title="发现未完成的导入任务"
        dismissible={false}
        onClose={() => {}}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => void discardLatest()}
            >
              丢弃任务
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              onClick={() => void resumeLatest()}
            >
              {needsNewFile ? "重新选择文件" : "继续上次导入"}
            </button>
          </>
        }
      >
        <p>
          检测到一份未完成的导入（{latest?.extras.fileName ?? "未知文件"}，更新于{" "}
          {latest ? new Date(latest.task.updatedAt).toLocaleString("zh-CN") : "—"}，停在「
          {latest ? STAGE_LABEL[latest.task.stage] : "—"}」阶段）。
        </p>
        <p className="mt-2 text-ink-soft">
          {needsNewFile
            ? "该任务尚未完成文本解析；浏览器不保存原始文件，需要重新选择文件（旧任务会标记为已取消）。"
            : latest?.task.stage === "structuring"
              ? "AI 结构化被中断；已解析的原文完整保留，可以继续重试结构化或转入人工归类。"
              : "校对进度已从本地恢复，原文与全部编辑都在。"}
        </p>
        {corrupt.length > 0 ? (
          <div className="jd-alert mt-4" data-tone="warning" role="status">
            <span className="jd-alert__label">发现 {corrupt.length} 份无法恢复的损坏任务</span>
            <p className="mt-1 text-sm">这些任务的内容已损坏，无法载入；可以清除它们。</p>
            <button
              type="button"
              className="jd-btn jd-btn--secondary mt-3"
              onClick={() => void purgeCorrupt()}
            >
              清除无法恢复的损坏任务
            </button>
          </div>
        ) : null}
      </Dialog>
    );
  }

  if (phase === "idle") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <p className="jd-eyebrow">导入简历</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          从 PDF / DOCX / Markdown 导入母版
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          上传已有简历文件，解析为文本后逐项校对，确认后生成唯一的简历母版。
        </p>
        {networkNotice}
        {preflightError ? (
          <div className="jd-alert mt-6" data-tone="danger" role="alert">
            <span className="jd-alert__label">
              {preflightError.title}（{preflightError.code}）
            </span>
            <p className="mt-1 text-sm">{preflightError.detail}</p>
            <p className="mt-1 text-sm text-ink-soft">{preflightError.nextStep}</p>
          </div>
        ) : null}
        <div className="mt-6">
          <FilePicker onFileAccepted={onFileAccepted} onPreflightError={setPreflightError} />
        </div>
        <p className="mt-6 text-sm">
          <Link href="/app/resumes" className="text-accent-ink underline">
            返回简历资产库
          </Link>
          <span className="mx-2 text-ink-soft">·</span>
          <Link href="/app/resumes/new" className="text-accent-ink underline">
            改用七步向导手工创建
          </Link>
        </p>
      </div>
    );
  }

  if (!task) return null;
  const stage = task.stage;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <p className="jd-eyebrow">导入简历</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {extras.fileName ?? "文件导入"}
        </h1>
        <p className="text-xs text-ink-soft" role="status" aria-live="polite">
          进度{SAVE_STATE_LABEL[saveState]}
          {saveState === "failed" ? "（内容仍在内存中，请勿关闭页面）" : ""}
        </p>
      </div>

      {networkNotice}

      {conflicted ? (
        <div className="jd-alert mt-4" data-tone="danger" role="alert">
          <span className="jd-alert__label">任务已在其他标签页被修改</span>
          <p className="mt-1 text-sm">
            为避免两个标签页互相覆盖，本页已转为只读；你在本页的未保存修改仍保留在内存中。
          </p>
          <button
            type="button"
            className="jd-btn jd-btn--secondary mt-3"
            onClick={() => window.location.reload()}
          >
            重新载入最新状态
          </button>
        </div>
      ) : null}

      <nav aria-label="导入阶段" className="mt-6">
        <ol className="flex flex-wrap gap-1">
          {IMPORT_PIPELINE_STAGES.map((pipelineStage, index) => (
            <li key={pipelineStage}>
              <span
                aria-current={pipelineStage === stage ? "step" : undefined}
                className={`inline-block rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs ${
                  pipelineStage === stage
                    ? "border-accent bg-surface font-semibold"
                    : "border-hairline bg-surface text-ink-soft"
                }`}
              >
                {index + 1}. {pipelineStage === 'uploading' && markdownSelected ? '读取文件' : STAGE_LABEL[pipelineStage]}
              </span>
            </li>
          ))}
          {stage === "failed" ? (
            <li>
              <span className="inline-block rounded-[var(--radius-sm)] border border-[var(--danger)] px-2.5 py-1.5 text-xs text-[var(--danger)]">
                失败
              </span>
            </li>
          ) : null}
        </ol>
      </nav>

      <div className="mt-8">
        {stage === "selected" ? (
          <section aria-label="确认文件" className="max-w-2xl">
            <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
              <p className="text-sm">
                已选择：<strong>{extras.fileName}</strong>
                {fileRef.current
                  ? `（${(fileRef.current.size / 1024 / 1024).toFixed(2)}MB，${
                      fileRef.current.type || "类型未知"
                    }）`
                  : ""}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                {markdownSelected ? 'Markdown 在本机整篇读取，不上传到文件解析接口；如使用 AI，原文会发给你配置的 AI 提供方。最多 20000 字符，不按段落拆分。' : <>{desktopParseAvailable ? "文件仅发送至内置本机解析接口用于提取文本；" : "文件仅发送至解析接口用于提取文本；"}服务端还会独立校验文件魔数。</>}
                JDLens 不保存原始文件，导入任务不进入本地备份。
              </p>
            </div>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                className="jd-btn jd-btn--primary"
                onClick={startParse}
                // aiProvider undefined = AI 可用性仍在检测中；等检测完成再开始，
                // 否则会在有 AI 配置的情况下误入人工归类路径（竞态）。
                disabled={!parseAllowed || !fileRef.current || conflicted || aiProvider === undefined}
              >
                开始解析
              </button>
              <button
                type="button"
                className="jd-btn jd-btn--secondary"
                onClick={() => setCancelArmed(true)}
              >
                取消导入
              </button>
            </div>
          </section>
        ) : null}

        {stage === "uploading" || stage === "extracting" ? (
          <section aria-label="解析中" className="max-w-2xl" aria-busy="true">
            <div className="rounded-[var(--radius)] border border-hairline bg-surface p-6">
              <p className="text-sm font-medium">
                {stage === "uploading" ? markdownSelected ? '正在本机读取 Markdown…' : "正在上传文件…" : "正在解析文本…"}
              </p>
              <progress
                className="mt-3 w-full"
                value={task.progress}
                max={1}
                aria-label="解析进度"
              />
              <button
                type="button"
                className="jd-btn jd-btn--secondary mt-4"
                onClick={() => setCancelArmed(true)}
              >
                取消导入
              </button>
            </div>
          </section>
        ) : null}

        {stage === "structuring" ? (
          <section aria-label="AI 结构化" className="max-w-2xl">
            <div className="rounded-[var(--radius)] border border-hairline bg-surface p-6">
              {structureInterrupted ? (
                <>
                  <p className="text-sm font-medium">AI 结构化被中断</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    已解析的原文（{task.parseResult?.blocks.length ?? 0} 个文本块）完整保留。
                    可以重试结构化，或不依赖 AI 直接进入人工归类。
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      className="jd-btn jd-btn--primary"
                      onClick={retryStructure}
                      disabled={!networkAllowed || !aiProvider || conflicted}
                    >
                      重试 AI 结构化
                    </button>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary"
                      onClick={() => void enterManualReview()}
                    >
                      进入人工归类
                    </button>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary"
                      onClick={() => setCancelArmed(true)}
                    >
                      取消导入
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium" role="status" aria-live="polite">
                    正在用 AI 结构化…{structureProgress ? `（${structureProgress}）` : ""}
                  </p>
                  {partialEvidenceCount !== null ? (
                    <p className="mt-2 text-xs text-ink-soft">
                      已收到 {partialEvidenceCount} 条字段证据（部分结果仅用于进度展示，未经完成校验不会进入校对稿）。
                    </p>
                  ) : null}
                  <progress className="mt-3 w-full" value={task.progress} max={1} aria-label="结构化进度" />
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary mt-4"
                    onClick={() => setCancelArmed(true)}
                  >
                    取消导入
                  </button>
                </>
              )}
            </div>
          </section>
        ) : null}

        {stage === "failed" && task.error ? (
          <section aria-label="导入失败" className="max-w-2xl">
            {(() => {
              const view = importErrorViewFromCode(
                task.error.code,
                task.error.message,
                task.error.retryable,
              );
              return (
                <div className="jd-alert" data-tone="danger" role="alert">
                  <span className="jd-alert__label">
                    {view.title}（{view.code}）
                  </span>
                  <p className="mt-1 text-sm">{task.error.message}</p>
                  <p className="mt-1 text-sm">
                    {view.dataSafe
                      ? "已解析的内容与本地数据均安全，未创建任何简历。"
                      : "本地状态保存异常，建议不要刷新页面。"}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">{view.nextStep}</p>
                </div>
              );
            })()}
            <div className="mt-4 flex flex-wrap gap-3">
              {task.parseResult ? (
                <>
                  {aiProvider ? (
                    <button
                      type="button"
                      className="jd-btn jd-btn--primary"
                      onClick={retryStructure}
                      disabled={!networkAllowed || conflicted}
                    >
                      重试 AI 结构化
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    onClick={() => void enterManualReview()}
                  >
                    进入人工归类（保留原文）
                  </button>
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    onClick={copyOriginalText}
                  >
                    复制原文到向导
                  </button>
                </>
              ) : (
                <>
                  {fileRef.current && task.error.retryable ? (
                    <button
                      type="button"
                      className="jd-btn jd-btn--primary"
                      onClick={retryParse}
                      disabled={!parseAllowed || conflicted}
                    >
                      重试解析
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    onClick={() => void resetToPicker()}
                  >
                    重新选择文件
                  </button>
                </>
              )}
              <Link href="/app/resumes/new" className="jd-btn jd-btn--secondary">
                改用七步向导
              </Link>
            </div>
          </section>
        ) : null}

        {stage === "reviewing" || stage === "committing" ? (
          task.parseResult && task.reviewDraft ? (
            <ReviewScreen
              draft={task.reviewDraft}
              parseResult={task.parseResult}
              structureEvidence={task.structureResult?.fieldEvidence ?? []}
              fragments={fragments}
              decisions={task.unclassifiedFragmentDecisions}
              resumeName={extras.resumeName ?? ""}
              aiAvailable={aiProvider != null}
              structureDisabled={!networkAllowed}
              hasStructureResult={task.structureResult !== null}
              disabled={committing || conflicted || stage === "committing"}
              onNameChange={onNameChange}
              onPatchDraft={onPatchDraft}
              onDecide={onDecide}
              onCommit={() => void commit()}
              onCancel={() => setCancelArmed(true)}
              onStructure={retryStructure}
            />
          ) : (
            <div className="jd-alert" data-tone="danger" role="alert">
              <span className="jd-alert__label">任务数据不完整</span>
              <p className="mt-1 text-sm">
                该任务缺少解析结果，无法进入校对；请取消后重新导入。
              </p>
              <button
                type="button"
                className="jd-btn jd-btn--secondary mt-3"
                onClick={() => setCancelArmed(true)}
              >
                取消导入
              </button>
            </div>
          )
        ) : null}

        {stage === "committing" ? (
          <p className="mt-4 text-sm text-ink-soft" role="status">
            正在提交建档，全部编辑已锁定…
          </p>
        ) : null}
      </div>

      <ConfirmDialog
        open={cancelArmed}
        title="取消导入"
        body="取消后不会创建任何简历，浏览器内的原始文件引用会被清除；已保存到本地的解析/校对进度将标记为已取消且不可恢复。"
        confirmLabel="确认取消导入"
        cancelLabel="继续导入"
        destructive
        onConfirm={() => void cancel()}
        onCancel={() => setCancelArmed(false)}
      />
    </div>
  );
}
