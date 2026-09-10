"use client";

/**
 * F11 自我介绍标签页（API-10）。参数表单（语言/目标时长/语气/重点）→
 * aiTask 生命周期 → 候选预览（可编辑 textarea，未编辑前带
 * jd-ai-candidate 标记）→ 保存为草稿（createEntityAndCommitTask 单事务）。
 * 待确认项（pendingConfirmations）如实列出；证据逐条解析，无法定位即
 * 「⚠ 无法定位」，绝不补写。草稿列表支持编辑（CAS）/复制/下载/删除，
 * 复制与下载一律使用编辑后的内容。
 */
import { useMemo, useRef, useState } from "react";
import type { SelfIntroDraft, SelfIntroGenerateResult } from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { evidenceRefResolvesInResume, SELF_INTRO_DURATIONS } from "@jdlens/domain";
import { setActiveAiConfigId } from "../../_lib/runtime";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { Field, inputClassName } from "../../_components/Field";
import { useToast } from "../../_components/Toast";
import {
  commitSelfIntroDraft,
  createInterviewAbort,
  InterviewRunSetupError,
  runSelfIntroGeneration,
  taskPayloadFromRow,
  type InterviewRunProgress,
  type SelfIntroParams,
} from "../_lib/interview-run";
import { ResumableTaskBanner, type InterviewPanelProps } from "./InterviewClient";

const TONE_SUGGESTIONS = ["专业稳重", "亲切自然", "简洁直接"];

function safeFileName(draft: SelfIntroDraft): string {
  const stamp = draft.meta.createdAt.slice(0, 10);
  return `self-intro-${draft.targetDurationSec}s-${stamp}.txt`.replace(/[\\/:*?"<>|]/g, "-");
}

export function SelfIntroPanel({
  gateway,
  client,
  ai,
  jd,
  resume,
  drafts,
  taskRows,
  reload,
}: InterviewPanelProps) {
  const toast = useToast();

  const [params, setParams] = useState<SelfIntroParams>({
    resumeId: "",
    jdId: null,
    language: "zh-CN",
    targetDurationSec: 60,
    tone: "专业稳重",
    focus: [],
  });
  const [focusInput, setFocusInput] = useState("");
  const [progress, setProgress] = useState<InterviewRunProgress | null>(null);
  const [preview, setPreview] = useState<{
    row: TaskStateRow;
    result: SelfIntroGenerateResult;
    edited: string;
    dirty: boolean;
    incomplete: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const abortRef = useRef<{ signal: AbortSignal; cancel: () => void } | null>(null);

  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<SelfIntroDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const contextDrafts = useMemo(
    () =>
      drafts.filter((draft) => {
        if (resume && draft.resumeId !== resume.meta.id) return false;
        if (jd && draft.jdId !== null && draft.jdId !== jd.meta.id) return false;
        return true;
      }),
    [drafts, resume, jd],
  );

  // ------------------------------------------------------------------
  // API-10 运行 / 保存
  // ------------------------------------------------------------------

  const startGeneration = async () => {
    if (!resume || !ai) return;
    setActiveAiConfigId(ai.configId);
    const abort = createInterviewAbort();
    abortRef.current = abort;
    const effectiveParams: SelfIntroParams = {
      ...params,
      resumeId: resume.meta.id,
      jdId: jd?.meta.id ?? null,
    };
    try {
      const outcome = await runSelfIntroGeneration({
        client,
        gateway,
        provider: ai.invocation,
        resume,
        jd,
        params: effectiveParams,
        signal: abort.signal,
        onUpdate: (_row, next) => setProgress(next),
      });
      abortRef.current = null;
      if (outcome.result) {
        setPreview({
          row: outcome.row,
          result: outcome.result,
          edited: outcome.result.draft,
          dirty: false,
          incomplete: false,
        });
      } else if (outcome.partialDraft) {
        // 中断保留草稿前缀：只读提示，不入库（未经校验）。
        toast({
          message: "生成中断，已收到的草稿前缀不会自动保存；请重新生成。",
          tone: "info",
        });
      }
      if (outcome.progress.phase === "error") {
        toast({ message: outcome.progress.error?.message ?? "自我介绍生成失败", tone: "danger" });
      }
      setProgress(null);
      await reload();
    } catch (error) {
      abortRef.current = null;
      setProgress(null);
      if (error instanceof InterviewRunSetupError) {
        toast({ message: error.message, tone: "danger" });
      }
    }
  };

  const saveDraft = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      const result = await commitSelfIntroDraft(gateway, preview.row, preview.edited);
      toast({
        message: result.status === "created" ? "已保存为草稿" : "该草稿已存在，未重复创建",
        tone: "success",
      });
      setPreview(null);
      await reload();
    } catch (error) {
      toast({
        message: `保存失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setSaving(false);
    }
  };

  const resumeTask = (row: TaskStateRow): boolean => {
    const payload = taskPayloadFromRow(row);
    const draft = payload.draft?.selfIntro;
    if (!draft || payload.task.status !== "reviewable") return false;
    setPreview({
      row,
      result: draft.result,
      edited: draft.result.draft,
      dirty: false,
      incomplete: false,
    });
    setParams((current) => ({ ...current, ...draft.params }));
    return true;
  };

  const discardTask = async (row: TaskStateRow) => {
    await gateway.deleteTaskStateCAS(row.id, row.updatedAt);
    await reload();
  };

  // ------------------------------------------------------------------
  // 草稿列表操作（编辑 CAS / 复制 / 下载 / 删除）
  // ------------------------------------------------------------------

  const saveDraftEdit = async (draft: SelfIntroDraft) => {
    const next: SelfIntroDraft = {
      ...draft,
      content: editingContent,
      meta: { ...draft.meta, updatedAt: new Date().toISOString() },
    };
    const result = await gateway.update("selfIntroDrafts", next, draft.meta.revision);
    if (result.status === "conflict") {
      toast({ message: "操作冲突：草稿已在别处被修改，请刷新后重试", tone: "danger" });
      return;
    }
    toast({ message: "草稿已更新", tone: "success" });
    setEditingDraftId(null);
    await reload();
  };

  const copyDraft = async (draft: SelfIntroDraft) => {
    const content = editingDraftId === draft.meta.id ? editingContent : draft.content;
    try {
      await navigator.clipboard.writeText(content);
      toast({ message: "已复制到剪贴板", tone: "success" });
    } catch {
      toast({ message: "复制失败：浏览器未授权剪贴板", tone: "danger" });
    }
  };

  const downloadDraft = (draft: SelfIntroDraft) => {
    const content = editingDraftId === draft.meta.id ? editingContent : draft.content;
    try {
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = safeFileName(draft);
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({ message: "下载失败", tone: "danger" });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await gateway.remove("selfIntroDrafts", deleteTarget.meta.id);
      toast({ message: "已删除草稿", tone: "success" });
      setDeleteTarget(null);
      await reload();
    } catch (error) {
      toast({
        message: `删除失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  const streaming =
    progress !== null && (progress.phase === "streaming" || progress.phase === "partial");

  return (
    <section aria-label="自我介绍">
      <ResumableTaskBanner
        rows={taskRows}
        onResume={resumeTask}
        onDiscard={discardTask}
        onRestart={() => undefined}
      />

      {!resume ? (
        <div className="jd-alert mb-4" data-tone="info" role="status">
          <p className="text-sm">自我介绍需要先在上方上下文栏选择一份简历。</p>
        </div>
      ) : null}

      {/* 参数表单 */}
      <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
        <h3 className="text-sm font-semibold">生成参数</h3>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <Field label="语言">
            {(props) => (
              <select
                {...props}
                className={`${inputClassName} w-32`}
                value={params.language}
                onChange={(event) =>
                  setParams((current) => ({
                    ...current,
                    language: event.target.value as "zh-CN" | "en-US",
                  }))
                }
              >
                <option value="zh-CN">中文</option>
                <option value="en-US">English</option>
              </select>
            )}
          </Field>
          <Field label="目标时长">
            {() => (
              <div className="flex gap-1" role="group" aria-label="目标时长">
                {SELF_INTRO_DURATIONS.map((seconds) => (
                  <button
                    key={seconds}
                    type="button"
                    aria-pressed={params.targetDurationSec === seconds}
                    className={`rounded-[var(--radius-sm)] border px-2 py-1 text-xs ${
                      params.targetDurationSec === seconds
                        ? "border-accent text-ink"
                        : "border-hairline text-ink-soft"
                    }`}
                    onClick={() =>
                      setParams((current) => ({ ...current, targetDurationSec: seconds }))
                    }
                  >
                    {seconds} 秒
                  </button>
                ))}
              </div>
            )}
          </Field>
          <Field label="语气">
            {(props) => (
              <div>
                <input
                  {...props}
                  className={`${inputClassName} w-40`}
                  value={params.tone}
                  onChange={(event) =>
                    setParams((current) => ({ ...current, tone: event.target.value }))
                  }
                />
                <span className="mt-1 flex gap-1">
                  {TONE_SUGGESTIONS.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      className="rounded-[var(--radius-sm)] border border-hairline px-1.5 py-0.5 text-[10px] text-ink-soft"
                      onClick={() => setParams((current) => ({ ...current, tone }))}
                    >
                      {tone}
                    </button>
                  ))}
                </span>
              </div>
            )}
          </Field>
          <Field label="重点（回车添加，最多 20 项）">
            {(props) => (
              <div>
                <input
                  {...props}
                  className={`${inputClassName} w-56`}
                  value={focusInput}
                  placeholder="如：性能优化经验"
                  onChange={(event) => setFocusInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    const value = focusInput.trim();
                    if (!value || params.focus.length >= 20) return;
                    setParams((current) => ({ ...current, focus: [...current.focus, value] }));
                    setFocusInput("");
                  }}
                />
                {params.focus.length > 0 ? (
                  <span className="mt-1 flex flex-wrap gap-1">
                    {params.focus.map((item, index) => (
                      <button
                        key={index}
                        type="button"
                        className="rounded-[var(--radius-sm)] border border-hairline px-1.5 py-0.5 text-[10px]"
                        title="点击移除"
                        onClick={() =>
                          setParams((current) => ({
                            ...current,
                            focus: current.focus.filter((_, i) => i !== index),
                          }))
                        }
                      >
                        {item} ×
                      </button>
                    ))}
                  </span>
                ) : null}
              </div>
            )}
          </Field>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            disabled={!resume || !ai || streaming || params.tone.trim() === ""}
            title={!ai ? "请先在设置页配置 AI" : !resume ? "请先选择简历" : undefined}
            onClick={() => void startGeneration()}
          >
            生成自我介绍
          </button>
        </div>
      </div>

      {/* 生成进行中 */}
      {streaming && progress ? (
        <div className="jd-alert mt-4" data-tone="info" role="status">
          <span className="jd-alert__label">正在生成自我介绍</span>
          <p className="mt-1 text-sm">
            已收到 {progress.eventCount} 个事件
            {progress.stage ? `，当前阶段：${progress.stage}` : ""}。
          </p>
          <button
            type="button"
            className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs"
            onClick={() => abortRef.current?.cancel()}
          >
            取消
          </button>
        </div>
      ) : null}

      {/* 候选预览（可编辑；保存的是编辑后内容） */}
      {preview ? (
        <section
          aria-label="自我介绍候选"
          className="mt-4 rounded-[var(--radius)] border border-hairline bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">候选稿（编辑后保存）</h3>
            <p className="text-xs text-ink-soft">
              预计 {preview.result.estimatedDurationSec} 秒 / 目标 {params.targetDurationSec} 秒
              {preview.result.estimatedDurationSec > params.targetDurationSec * 1.3
                ? "（明显超出目标时长，建议删减）"
                : ""}
            </p>
          </div>
          <div className={preview.dirty ? "mt-3" : "jd-ai-candidate mt-3"}>
            {!preview.dirty ? (
              <p className="jd-ai-candidate__hint text-xs">AI 候选稿 —— 保存前请审阅并按需修改</p>
            ) : null}
            <textarea
              aria-label="自我介绍候选稿"
              className={`${inputClassName} mt-1 min-h-40`}
              value={preview.edited}
              onChange={(event) =>
                setPreview((current) =>
                  current ? { ...current, edited: event.target.value, dirty: true } : current,
                )
              }
            />
          </div>

          {preview.result.pendingConfirmations.length > 0 ? (
            <div className="jd-alert mt-3" data-tone="warning" role="status">
              <span className="jd-alert__label">待确认（{preview.result.pendingConfirmations.length}）</span>
              <p className="mt-1 text-xs text-ink-soft">
                以下内容缺乏简历证据，保存前请逐条确认或改写删除：
              </p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {preview.result.pendingConfirmations.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-3">
            <p className="text-xs text-ink-soft">证据（{preview.result.evidenceRefs.length}）</p>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {preview.result.evidenceRefs.map((ref, index) => {
                const resolved = resume
                  ? evidenceRefResolvesInResume(ref, resume.content, resume.meta.id)
                  : false;
                return (
                  <li key={index} className="jd-evidence text-xs">
                    <span className="jd-evidence__path">{ref.fieldPath}</span>
                    {resolved ? " ✓" : " ⚠ 无法定位"}
                    {typeof ref.quote === "string" && ref.quote
                      ? `：「${ref.quote.length > 24 ? `${ref.quote.slice(0, 24)}…` : ref.quote}」`
                      : ""}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={saving || preview.edited.trim() === ""}
              data-loading={saving || undefined}
              onClick={() => void saveDraft()}
            >
              保存为草稿
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setPreview(null)}
            >
              放弃候选
            </button>
          </div>
        </section>
      ) : null}

      {/* 草稿列表 */}
      <section aria-label="自我介绍草稿" className="mt-6">
        <h3 className="text-sm font-semibold">草稿（{contextDrafts.length}）</h3>
        {contextDrafts.length === 0 ? (
          <div className="mt-3 rounded-[var(--radius)] border border-dashed border-hairline px-6 py-8 text-center">
            <p className="text-sm text-ink-soft">还没有草稿。生成或等待 AI 候选确认后保存。</p>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {contextDrafts.map((draft) => {
              const editing = editingDraftId === draft.meta.id;
              return (
                <li
                  key={draft.meta.id}
                  className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <span className="jd-m1-badge">{draft.targetDurationSec} 秒</span>
                    <span className="jd-m1-badge">{draft.language}</span>
                    <span className="jd-m1-badge">{draft.tone}</span>
                    <span className="ml-auto">
                      更新于 {new Date(draft.meta.updatedAt).toLocaleString("zh-CN")}
                    </span>
                  </div>
                  {editing ? (
                    <textarea
                      aria-label="编辑草稿内容"
                      className={`${inputClassName} mt-2 min-h-32`}
                      value={editingContent}
                      onChange={(event) => setEditingContent(event.target.value)}
                    />
                  ) : (
                    <p className="jd-user-original mt-2 whitespace-pre-wrap text-sm">
                      {draft.content}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {editing ? (
                      <>
                        <button
                          type="button"
                          className="jd-btn jd-btn--primary px-2 py-1 text-xs"
                          onClick={() => void saveDraftEdit(draft)}
                        >
                          保存修改
                        </button>
                        <button
                          type="button"
                          className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                          onClick={() => setEditingDraftId(null)}
                        >
                          取消编辑
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                        onClick={() => {
                          setEditingDraftId(draft.meta.id);
                          setEditingContent(draft.content);
                        }}
                      >
                        编辑
                      </button>
                    )}
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                      onClick={() => void copyDraft(draft)}
                    >
                      复制
                    </button>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                      onClick={() => downloadDraft(draft)}
                    >
                      下载 .txt
                    </button>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
                      onClick={() => setDeleteTarget(draft)}
                    >
                      删除
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除自我介绍草稿"
        body="删除后不可恢复。正在编辑但未保存的修改也会一并丢失。"
        confirmLabel="确认删除"
        destructive
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
