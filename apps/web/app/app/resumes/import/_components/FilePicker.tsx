"use client";

import { useCallback, useRef, useState } from "react";
import { preflightImportFileMeta } from "@jdlens/domain";
import type { ImportErrorView } from "../_lib/import-errors";

/**
 * File selection / drop zone with client-side preflight (F03 输入限制).
 * Extension + MIME + size (File.size checked BEFORE any read — the file
 * content is never read locally, it is only handed to the parse request).
 * Illegal input produces a structured error immediately and no request is
 * ever sent.
 */
export function FilePicker({
  disabled = false,
  onFileAccepted,
  onPreflightError,
}: {
  disabled?: boolean;
  onFileAccepted: (file: File) => void;
  onPreflightError: (error: ImportErrorView) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(
    (file: File | undefined | null) => {
      if (!file || disabled) return;
      // Size is read from metadata only — no content read happens here.
      const preflight = preflightImportFileMeta({
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
      if (!preflight.ok) {
        onPreflightError({
          code: preflight.code,
          title:
            preflight.code === "VALIDATION_PAYLOAD_TOO_LARGE"
              ? "文件超过大小上限"
              : preflight.code === "VALIDATION_UNSUPPORTED_MEDIA_TYPE"
                ? "文件类型与要求不符"
                : "不支持的文件格式",
          detail: preflight.message,
          retryable: false,
          dataSafe: true,
          nextStep:
            preflight.code === "VALIDATION_PAYLOAD_TOO_LARGE"
              ? "请压缩或拆分文件后再试；也可以改用七步向导手工创建。"
              : "请选择 PDF 或 DOCX 文件，或改用七步向导手工创建。",
        });
        return;
      }
      onFileAccepted(file);
    },
    [disabled, onFileAccepted, onPreflightError],
  );

  return (
    <div
      role="group"
      aria-label="选择简历文件"
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        handleFile(event.dataTransfer.files?.[0]);
      }}
      className={`rounded-[var(--radius)] border border-dashed px-6 py-12 text-center transition-colors ${
        dragOver ? "border-accent bg-surface" : "border-hairline bg-surface"
      }`}
    >
      <p className="font-display text-xl font-semibold">拖入 PDF / DOCX 简历文件</p>
      <p className="mt-2 text-sm text-ink-soft">
        支持 .pdf 与 .docx，单文件不超过 10MB。加密、损坏或纯扫描文件无法保证解析。
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        aria-label="选择简历文件"
        disabled={disabled}
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className="jd-btn jd-btn--primary mt-6"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        选择文件
      </button>
      <p className="mt-6 text-xs leading-relaxed text-ink-soft">
        隐私说明：文件仅发送至解析接口用于提取文本；JDLens 不保存原始文件，文件内容也不会进入本地备份。
        解析服务是无状态的，请求完成后不保留文件或正文。
      </p>
    </div>
  );
}
