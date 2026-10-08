"use client";

import { useId, useRef, useState } from "react";
import { Dialog } from "../../_components/Dialog";
import { inputClassName } from "../../_components/Field";

const CONFIRMATION_WORD = "永久清除";

/** Mount only while open, so every new attempt starts with an empty phrase. */
export function ClearBusinessDataDialog({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const inputId = useId();
  const [confirmation, setConfirmation] = useState("");
  const submitted = useRef(false);
  const canClear = confirmation === CONFIRMATION_WORD;

  const confirm = () => {
    // Keep the action guarded as well as the button, including repeat clicks.
    if (!canClear || submitted.current) return;
    submitted.current = true;
    onConfirm();
  };

  return (
    <Dialog
      open
      title="清除全部业务数据"
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            style={{ backgroundColor: "var(--danger)" }}
            onClick={confirm}
            disabled={!canClear}
          >
            永久清除
          </button>
        </>
      }
    >
      <p className="text-sm">
        将删除本设备上的全部业务数据与任务状态，<b>不可撤销</b>。API Key 保存在独立密钥库，不受此操作影响。
      </p>
      <label htmlFor={inputId} className="mt-4 block text-sm font-medium">
        请输入“{CONFIRMATION_WORD}”以确认
      </label>
      <input
        id={inputId}
        type="text"
        className={`${inputClassName} mt-2`}
        autoComplete="off"
        spellCheck={false}
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
    </Dialog>
  );
}
