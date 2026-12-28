"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Resume } from "@jdlens/contract-client/generated";
import { TaskStateConflictError } from "@jdlens/local-data";
import { getBusinessGateway } from "../app/_lib/runtime";
import { WorkIcon } from "../app/_components/WorkIcon";
import { WorkMenu } from "../app/_components/WorkMenu";
import { DeskIllustration } from "../_ui/DeskIllustration";
import { ConfirmDialog } from "../app/_components/ConfirmDialog";
import {
  discardDraft,
  loadResumableDrafts,
  type ResumableDraft,
} from "../app/resumes/new/_lib/draft-storage";

/**
 * Returning-user panel (F01-AC03): shows a resumable wizard draft and/or the
 * most recently updated resume. NOTHING auto-redirects — continuation only
 * ever happens after an explicit click. Renders nothing for first-time
 * visitors (no drafts, no resumes).
 */
export type Continuation = { drafts: ResumableDraft[]; recent: Resume | null };

export function continuationFor(drafts: ResumableDraft[], resumes: Resume[]): Continuation {
  const active = resumes.filter(r => r.status === "active" && !r.meta.archivedAt)
    .sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt));
  return { drafts, recent: active[0] ?? null };
}

export function ContinuePanel({ initial, reminderCount = 0 }: { initial?: Continuation; reminderCount?: number }) {
  const variant = initial ? "overview" : "landing";
  const [state, setState] = useState<Continuation | null>(initial ?? null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [discardBusy, setDiscardBusy] = useState(false);
  const [discardError, setDiscardError] = useState<string | null>(null);
  const overviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    const gateway = getBusinessGateway();
    void Promise.all([loadResumableDrafts(gateway), gateway.list("resumes")])
      .then(([{ items }, resumes]) => {
        if (cancelled) return;
        setState(continuationFor(items, resumes as unknown as Resume[]));
      })
      .catch(() => {
        if (!cancelled) setState({ drafts: [], recent: null });
      });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  if (!state) return null;

  const draft = state.drafts[0];
  const discard = async () => {
    if (!draft) return;
    const gateway = getBusinessGateway();
    setDiscardBusy(true);
    setDiscardError(null);
    try {
      await discardDraft(gateway, draft.draft.taskId, draft.rowUpdatedAt);
      setState((prev) => prev ? {
        ...prev,
        drafts: prev.drafts.filter((d) => d.draft.taskId !== draft.draft.taskId),
      } : prev);
      setConfirmDiscard(false);
      requestAnimationFrame(() => {
        if (variant === "overview") overviewHeading.current?.focus({ preventScroll: true });
        else document.querySelector<HTMLAnchorElement>('.home-header a[href="/app"]')?.focus({ preventScroll: true });
      });
    } catch (error) {
      setConfirmDiscard(false);
      setDiscardError(error instanceof TaskStateConflictError
        ? "草稿已在其他页面更新，请重新读取后再丢弃。"
        : "未能丢弃草稿，请重试。");
    } finally {
      setDiscardBusy(false);
    }
  };
  const confirmation = <ConfirmDialog open={confirmDiscard} title="丢弃向导草稿"
    body="将删除这份未完成的向导草稿，已保存的简历不受影响。此操作不可撤销。"
    confirmLabel="确认丢弃" destructive busy={discardBusy}
    onConfirm={() => void discard()} onCancel={() => { if (!discardBusy) setConfirmDiscard(false); }} />;

  if (variant === "overview") {
    return (
      <section aria-label="继续上次任务" className="jd-overview-next"
        onPointerMove={event => {
          if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const artwork = event.currentTarget.querySelector<HTMLElement>(".desk-next-art");
          if (!artwork) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - .5;
          const y = (event.clientY - rect.top) / rect.height - .5;
          artwork.style.setProperty("--lens-x", Math.round(x * 48) + "px");
          artwork.style.setProperty("--lens-y", Math.round(y * 27) + "px");
        }}
        onPointerLeave={event => {
          const art = event.currentTarget.querySelector<HTMLElement>(".desk-next-art");
          art?.style.removeProperty("--lens-x");
          art?.style.removeProperty("--lens-y");
        }}>
        <div className="desk-next-art"><DeskIllustration name="desk" /></div>
        <h2 ref={overviewHeading} tabIndex={-1}><WorkIcon name="target" />下一步</h2>
        {draft ? (
          <article className="jd-overview-action">
            <div className="jd-overview-action__body">
              <h3>继续母版向导</h3>
              <p>第 {Math.min(draft.draft.currentStep + 1, 7)} / 7 步 · 更新于 {new Date(draft.draft.updatedAt).toLocaleString("zh-CN")}</p>
              <div className="jd-entry-actions">
                <Link href="/app/resumes/new" className="jd-btn jd-btn--primary jd-collection-action">继续向导 <WorkIcon name="right" /></Link>
                <WorkMenu label="向导草稿操作"><button type="button" className="jd-collection-menu-danger" onClick={() => setConfirmDiscard(true)}><WorkIcon name="trash" />丢弃草稿</button></WorkMenu>
              </div>
            </div>
          </article>
        ) : null}
        {state.recent ? (
          <article className="jd-overview-action">
            <div className="jd-overview-action__body">
              <h3>最近的简历：{state.recent.name}</h3>
              <p>更新于 {new Date(state.recent.meta.updatedAt).toLocaleString("zh-CN")}</p>
              <div className="jd-entry-actions">
                <Link href={`/app/resumes/${state.recent.meta.id}/edit`} className={`jd-btn ${draft ? "jd-btn--secondary" : "jd-btn--primary"} jd-collection-action`}>继续编辑 <WorkIcon name="right" /></Link>
              </div>
            </div>
          </article>
        ) : null}
        {!draft && !state.recent ? (
          <article className="jd-overview-action">
            <div className="jd-overview-action__body">
              <h3>创建第一份母版简历</h3>
              <p>先整理一份完整经历，再为不同岗位定制简历。</p>
              <div className="jd-entry-actions">
                <Link href="/app/resumes/new" className="jd-btn jd-btn--primary jd-collection-action">新建母版简历 <WorkIcon name="right" /></Link>
                <Link href="/app/resumes/import" className="jd-btn jd-btn--secondary"><WorkIcon name="upload" />导入文件</Link>
              </div>
            </div>
          </article>
        ) : null}
        {reminderCount > 0 ? (
          <Link href="/app/applications?reminders=1" className="jd-work-button mt-3"><WorkIcon name="bell" />查看 {reminderCount} 条投递提醒 <WorkIcon name="right" /></Link>
        ) : null}
        {discardError ? <p className="jd-alert mt-3" data-tone="danger" role="alert">{discardError}</p> : null}
        {confirmation}
      </section>
    );
  }

  if (!draft && !state.recent) return null;

  return (
    <section
      aria-label="继续上次任务"
      className="rounded-[var(--desk-r-panel)] bg-surface p-6"
    >
      <p className="jd-eyebrow">欢迎回来</p>
      <div className="mt-3 space-y-3 text-sm">
        {draft ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              你有一份未完成的母版向导（进行到第{" "}
              <span className="font-mono">{Math.min(draft.draft.currentStep + 1, 7)}</span> / 7 步，
              更新于 {new Date(draft.draft.updatedAt).toLocaleString("zh-CN")}）。
            </p>
            <div className="flex gap-2">
              <Link href="/app/resumes/new" className="jd-btn jd-btn--primary px-3 py-1.5 text-xs">
                继续向导
              </Link>
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-3 py-1.5 text-xs"
                onClick={() => setConfirmDiscard(true)}
              >
                丢弃草稿
              </button>
            </div>
          </div>
        ) : null}
        {state.recent ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              最近的简历：<span className="font-medium">{state.recent.name}</span>（
              {new Date(state.recent.meta.updatedAt).toLocaleString("zh-CN")} 更新）。
            </p>
            <Link
              href={`/app/resumes/${state.recent.meta.id}/edit`}
              className="jd-btn jd-btn--secondary px-3 py-1.5 text-xs"
            >
              继续编辑
            </Link>
          </div>
        ) : null}
      </div>
      {discardError ? <p className="jd-alert mt-3" data-tone="danger" role="alert">{discardError}</p> : null}
      {confirmation}
    </section>
  );
}
