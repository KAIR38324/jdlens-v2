"use client";

import type { LayoutIssue } from "@jdlens/contract-client/generated";
import { Dialog } from "./Dialog";

export function PdfExportDialog({
  open,
  ready,
  pending,
  error,
  fileName,
  paper,
  warnings,
  onFileName,
  onConfirm,
  onClose,
}: {
  open: boolean;
  ready: boolean;
  pending: boolean;
  error: string | null;
  fileName: string;
  paper?: { template: string; size: "A4" | "Letter"; pages: number };
  warnings: readonly LayoutIssue[];
  onFileName: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      title="导出 PDF"
      onClose={onClose}
      dismissible={!pending}
      footer={<>
        <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose} disabled={pending}>取消</button>
        <button type="button" className="jd-btn jd-btn--primary" onClick={onConfirm} disabled={!ready || pending}>
          {pending ? "正在生成…" : warnings.length ? "已知晓，继续导出" : "开始导出"}
        </button>
      </>}
    >
      <label className="block text-xs">
        文件名（可编辑）
        <input aria-label="导出文件名" className="mt-1 w-full rounded-[var(--radius-sm)] border border-hairline bg-surface px-2 py-1.5 text-sm" value={fileName} onChange={event => onFileName(event.target.value)} disabled={pending} />
      </label>
      {paper ? <p className="mt-3 text-xs text-ink-soft">{paper.template} · {paper.size} · {paper.pages} 页</p> : null}
      {warnings.length ? (
        <div className="mt-3">
          <p className="text-xs font-semibold text-[var(--warning)]">布局检查发现 {warnings.length} 项提示</p>
          <ul className="mt-1 max-h-40 space-y-1 overflow-auto text-xs text-ink-soft">
            {warnings.map(issue => <li key={issue.issueId}>{issue.message}</li>)}
          </ul>
        </div>
      ) : null}
      <p className="mt-3 text-xs text-ink-soft">PDF 在本机生成，文字可复制和搜索。</p>
      {!ready && !error ? <p className="mt-3 text-xs text-ink-soft" role="status">正在核对当前纸面</p> : null}
      {error ? <p className="mt-3 text-xs text-[var(--danger)]" role="alert">{error}</p> : null}
    </Dialog>
  );
}
