"use client";

import { Dialog } from "./Dialog";

/**
 * Confirmation dialog for destructive or irreversible actions (F04/F13).
 * Destructive actions MUST go through an explicit confirm; the confirm
 * button carries data-tone styling rather than relying on color alone
 * (the label always states the action).
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = "取消",
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            data-loading={busy || undefined}
            style={destructive ? { backgroundColor: "var(--danger)" } : undefined}
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      {body}
    </Dialog>
  );
}
