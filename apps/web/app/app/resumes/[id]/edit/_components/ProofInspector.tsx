"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { PdfProofText } from "../../../../_components/PdfProofText";
import type { ProofIssue } from "../../../_lib/proof-issues";

export function ProofInspector({
  issues,
  activeIssueId,
  pages,
  pdfPending,
  pdfError,
  layoutReady,
  layoutError,
  pdfReady,
  sourceChanged,
  paperExpanded,
  onReadPdf,
  onLocate,
  onLocatePage,
  onReturnToText,
  onEdit,
  onClose,
}: {
  issues: readonly ProofIssue[];
  activeIssueId: string | null;
  pages: string[] | null;
  pdfPending: boolean;
  pdfError: string | null;
  layoutReady: boolean;
  layoutError: string | null;
  pdfReady: boolean;
  sourceChanged: boolean;
  paperExpanded: boolean;
  onReadPdf: () => void;
  onLocate: (issue: ProofIssue) => void;
  onLocatePage: (page: number) => void;
  onReturnToText: () => void;
  onEdit: (issue: ProofIssue) => void;
  onClose: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const textPane = useRef<HTMLDivElement>(null);
  const returnToText = useRef<{ trigger: HTMLButtonElement; top: number } | null>(null);
  const onEscapeRef = useRef(onClose);
  onEscapeRef.current = paperExpanded ? onReturnToText : onClose;
  useLayoutEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const panel = closeButton.current?.closest("aside");
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      const active = document.activeElement;
      if ((active === document.body || panel?.contains(active)) && trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);
  useLayoutEffect(() => {
    if (paperExpanded || !returnToText.current) return;
    const { trigger, top } = returnToText.current;
    returnToText.current = null;
    if (trigger.isConnected && textPane.current) {
      textPane.current.scrollTop = top;
      trigger.focus({ preventScroll: true });
    } else {
      closeButton.current?.focus({ preventScroll: true });
    }
  }, [paperExpanded]);
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      onEscapeRef.current();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  const blocking = issues.filter(issue => issue.severity === "blocking");
  const warnings = issues.filter(issue => issue.severity !== "blocking");
  return (
    <aside className="rs2-style-inspector rs2-proof-inspector" aria-label="导出校样">
      <header>
        <div>
          <h2>导出校样</h2>
          <p>{sourceChanged ? "校样已过期" : layoutError ? "纸面渲染失败" : !layoutReady ? "正在准备当前纸面" : issues.length ? `${blocking.length} 项阻断 · ${warnings.length} 项提示` : "未发现版式问题"}</p>
        </div>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="关闭导出校样">关闭</button>
      </header>
      <div ref={textPane} className="rs2-style-inspector__body">
        {layoutError ? <p className="jd-alert" data-tone="danger" role="alert">{layoutError}</p> : null}
        {issues.length ? (
          <ul className="rs2-proof-list">
            {[...blocking, ...warnings].map(issue => (
              <li key={issue.issueId} data-active={activeIssueId === issue.issueId || undefined}>
                <span className="rs2-proof-severity" data-blocking={issue.severity === "blocking" || undefined}>{issue.severity === "blocking" ? "阻断" : "提示"}</span>
                {issue.page ? <span className="rs2-proof-page">第 {issue.page} 页</span> : null}
                <p>{issue.message}</p>
                <div className="rs2-proof-actions">
                  <button type="button" onClick={() => onLocate(issue)}>定位到纸面</button>
                  <button type="button" onClick={() => onEdit(issue)}>去修正</button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <PdfProofText pages={pages} ready={pdfReady} pending={pdfPending} error={pdfError} onRead={onReadPdf}
          onLocatePage={(page, trigger) => {
            returnToText.current = { trigger, top: textPane.current?.scrollTop ?? 0 };
            onLocatePage(page);
          }} />
      </div>
      {paperExpanded ? <footer className="rs2-proof-return">
        <button type="button" className="jd-btn jd-btn--secondary" onClick={onReturnToText}>返回 PDF 文字</button>
        <button type="button" className="jd-btn jd-btn--primary" onClick={onClose}>在纸面编辑</button>
      </footer> : null}
    </aside>
  );
}
