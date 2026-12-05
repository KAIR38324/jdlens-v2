"use client";

import { useLayoutEffect, useRef } from "react";

export function PdfProofText({ pages, ready, pending, error, onRead, onLocatePage }: {
  pages: string[] | null;
  ready: boolean;
  pending: boolean;
  error: string | null;
  onRead: () => void;
  onLocatePage?: (page: number, trigger: HTMLButtonElement) => void;
}) {
  const section = useRef<HTMLElement>(null);
  const reading = useRef<HTMLDivElement>(null);
  const restoreReadingFocus = useRef(false);

  useLayoutEffect(() => {
    if (!pages || !restoreReadingFocus.current) return;
    restoreReadingFocus.current = false;
    const active = document.activeElement;
    if (active === document.body || section.current?.contains(active)) reading.current?.focus({ preventScroll: true });
  }, [pages]);

  return (
    <section ref={section} className="rs2-proof-reading" aria-label="PDF 文字顺序" aria-busy={pending || undefined}>
      <h3>PDF 文字顺序</h3>
      {pages ? (
        <div ref={reading} role="region" aria-label="已生成的 PDF 文字" tabIndex={0} className="rs2-proof-pages">
          {pages.map((text, index) => (
            <section key={index} aria-label={`PDF 第 ${index + 1} 页`}>
              <div className="rs2-proof-page-heading">
                <h4>第 {index + 1} 页</h4>
                {onLocatePage ? <button type="button" className="jd-btn jd-btn--secondary" onClick={event => onLocatePage(index + 1, event.currentTarget)}>看第 {index + 1} 页纸面</button> : null}
              </div>
              <pre>{text || "本页没有文字"}</pre>
            </section>
          ))}
        </div>
      ) : (
        <>
          <p>从当前纸面在本机生成 PDF，按文件中的顺序读取文字。</p>
          <button type="button" className="jd-btn jd-btn--secondary" disabled={!ready || pending} onClick={event => {
            restoreReadingFocus.current = document.activeElement === event.currentTarget;
            onRead();
          }}>{pending ? "正在读取…" : "读取 PDF 文字"}</button>
        </>
      )}
      {error ? <p role="alert" className="text-[var(--danger)]">{error}</p> : null}
    </section>
  );
}
