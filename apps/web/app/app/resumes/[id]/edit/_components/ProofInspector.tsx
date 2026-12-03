"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { LayoutIssue } from "@jdlens/contract-client/generated";
import type { ResumeLocation } from "../../../../_lib/render/paper-location";

export interface ProofIssue extends LayoutIssue {
  page?: number;
  location?: ResumeLocation;
}

export function ProofInspector({
  issues,
  activeIssueId,
  pages,
  pdfPending,
  pdfError,
  layoutReady,
  layoutError,
  onReadPdf,
  onLocate,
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
  onReadPdf: () => void;
  onLocate: (issue: ProofIssue) => void;
  onEdit: (issue: ProofIssue) => void;
  onClose: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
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
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      onCloseRef.current();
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
          <p>{layoutError ? "纸面渲染失败" : !layoutReady ? "正在准备当前纸面" : issues.length ? `${blocking.length} 项阻断 · ${warnings.length} 项提示` : "未发现版式问题"}</p>
        </div>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="关闭导出校样">关闭</button>
      </header>
      <div className="rs2-style-inspector__body">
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
        <section className="rs2-proof-reading" aria-label="PDF 文字顺序">
          <h3>PDF 文字顺序</h3>
          {pages ? (
            <div role="region" aria-label="已生成的 PDF 文字" tabIndex={0} className="rs2-proof-pages">
              {pages.map((text, index) => (
                <section key={index} aria-label={`PDF 第 ${index + 1} 页`}>
                  <h4>第 {index + 1} 页</h4>
                  <pre>{text || "本页没有文字"}</pre>
                </section>
              ))}
            </div>
          ) : (
            <>
              <p>从当前纸面在本机生成 PDF，按文件中的顺序读取文字。</p>
              <button type="button" className="jd-btn jd-btn--secondary" disabled={!layoutReady || blocking.length > 0 || pdfPending} onClick={onReadPdf}>{pdfPending ? "正在读取…" : "读取 PDF 文字"}</button>
            </>
          )}
          {pdfError ? <p role="alert" className="text-[var(--danger)]">{pdfError}</p> : null}
        </section>
      </div>
    </aside>
  );
}
