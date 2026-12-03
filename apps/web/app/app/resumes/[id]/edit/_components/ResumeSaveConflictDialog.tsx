"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { canonicalStringify } from "@jdlens/domain";
import type { RevisionConflict } from "@jdlens/local-data";
import { Dialog } from "../../../../_components/Dialog";
import type { ResumeAssetData } from "../../../_lib/resume-asset";
import { ResumePaperComparison } from "./ResumePaperComparison";

export function ResumeSaveConflictDialog({ conflict, draft, stored, unavailable, notice, pending, onResolve }: {
  conflict: RevisionConflict;
  draft: ResumeAssetData;
  stored: ResumeAssetData;
  unavailable: boolean;
  notice?: string;
  pending: "copy" | "reload" | null;
  onResolve: (keepCopy: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const comparisonId = useId();
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const diff = useMemo(() => {
    if (!expanded) return [];
    const rows = [
      { label: "名称", changed: draft.name !== stored.name },
      { label: "正文", changed: canonicalStringify(draft.content) !== canonicalStringify(stored.content) },
      { label: "排版设置", changed: canonicalStringify(draft.presentation) !== canonicalStringify(stored.presentation) },
    ];
    if ("language" in draft && "language" in stored) rows.push({ label: "语言", changed: draft.language !== stored.language });
    return rows;
  }, [expanded, draft, stored]);

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice, stored]);

  return (
    <div className="no-print">
      <Dialog open title="保存冲突" dismissible={false} wide={expanded ? "workspace" : false} onClose={() => {}}
        footer={(
          <div className="flex w-full flex-wrap justify-end gap-2">
            {unavailable ? null : <button type="button" className="jd-btn jd-btn--secondary" aria-disabled={Boolean(pending)} data-loading={pending === "reload" || undefined} onClick={() => onResolve(false)}>放弃草稿，重新载入</button>}
            <button type="button" className="jd-btn jd-btn--primary" aria-disabled={Boolean(pending)} data-loading={pending === "copy" || undefined} onClick={() => onResolve(true)}>
              {unavailable ? "另存草稿并打开副本" : "保留我的副本并载入存储版本"}
            </button>
          </div>
        )}
      >
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 basis-56">
            <p>{conflict.actualRevision === conflict.expectedRevision
              ? "存储中的简历已变化，自动保存已暂停。"
              : `另一处修改了这份简历（存储版本 ${conflict.actualRevision}，草稿基于版本 ${conflict.expectedRevision}）。自动保存已暂停。`}</p>
            {expanded ? null : <p className="mt-1 text-ink-soft">你的草稿仍在，可以另存为副本。</p>}
          </div>
          <button type="button" className="jd-btn jd-btn--secondary shrink-0 px-2 py-1 text-xs" aria-expanded={expanded} aria-controls={comparisonId} onClick={() => setExpanded(value => !value)}>
            {expanded ? "收起差异" : "查看差异"}
          </button>
        </div>
        {notice ? <p ref={noticeRef} role="alert" tabIndex={-1} className="mt-2 shrink-0 rounded-[var(--radius-sm)] border border-hairline bg-paper px-2 py-1 font-medium">{notice}</p> : null}
        <div id={comparisonId} hidden={!expanded} className={expanded ? "mt-3 flex min-h-[16rem] flex-1 flex-col" : undefined}>
          {expanded ? (
            <>
              <ul className="mb-2 flex shrink-0 flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="差异摘要">
                {diff.map(({ label, changed }) => <li key={label} className={changed ? "font-semibold" : "text-ink-soft"}>{label}：{changed ? "不一致" : "一致"}</li>)}
              </ul>
              <ResumePaperComparison
                left={{ label: "我的草稿", snapshot: draft }}
                right={{ label: unavailable ? "此前的存储版本" : "存储版本", snapshot: stored }}
              />
            </>
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}
