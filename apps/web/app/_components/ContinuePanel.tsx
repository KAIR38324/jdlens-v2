"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Resume } from "@jdlens/contract-client/generated";
import { TaskStateConflictError } from "@jdlens/local-data";
import { getBusinessGateway } from "../app/_lib/runtime";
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
export function ContinuePanel({ onSettled, retryToken = 0 }: { onSettled?: (successful: boolean) => void; retryToken?: number }) {
  const [state, setState] = useState<{
    drafts: ResumableDraft[];
    recent: Resume | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const gateway = getBusinessGateway();
    void Promise.all([loadResumableDrafts(gateway), gateway.list("resumes")])
      .then(([{ items }, resumes]) => {
        if (cancelled) return;
        const active = (resumes as unknown as Resume[])
          .filter((r) => r.status === "active" && !r.meta.archivedAt)
          .sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt));
        setState({ drafts: items, recent: active[0] ?? null });
        onSettled?.(true);
      })
      .catch(() => {
        if (!cancelled) { setState({ drafts: [], recent: null }); onSettled?.(false); }
      });
    return () => {
      cancelled = true;
    };
  }, [onSettled, retryToken]);

  if (!state || (state.drafts.length === 0 && !state.recent)) return null;

  const draft = state.drafts[0];

  return (
    <section
      aria-label="继续上次任务"
      className="rounded-[var(--radius)] border border-hairline bg-surface p-6"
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
                onClick={() => {
                  const gateway = getBusinessGateway();
                  // CAS discard paired with the load-time stamp (F-R3-B02):
                  // if another tab moved the row, keep it and drop the card.
                  void discardDraft(gateway, draft.draft.taskId, draft.rowUpdatedAt)
                    .catch((error: unknown) => {
                      if (!(error instanceof TaskStateConflictError)) throw error;
                    })
                    .then(() =>
                      setState((prev) =>
                        prev
                          ? {
                              ...prev,
                              drafts: prev.drafts.filter((d) => d.draft.taskId !== draft.draft.taskId),
                            }
                          : prev,
                      ),
                    );
                }}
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
    </section>
  );
}
