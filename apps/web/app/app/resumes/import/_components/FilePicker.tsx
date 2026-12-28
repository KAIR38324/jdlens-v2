"use client";

import { DeskIllustration } from "../../../../_ui/DeskIllustration";
import { WorkIcon } from "../../../_components/WorkIcon";
import { useCallback, useRef, useState } from "react";
import { preflightImportFileMeta } from "@jdlens/domain";
import type { ImportErrorView } from "../_lib/import-errors";

/**
 * File selection / drop zone with client-side preflight (F03 输入限制).
 * Extension + MIME + size (File.size checked BEFORE any read — the file
 * content is not read by this picker; the pipeline chooses local Markdown
 * reading or the PDF/DOCX parse endpoint).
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
              : "请选择 PDF、DOCX 或 Markdown 文件，或改用七步向导手工创建。",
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
      className="jd-material-drop"
      data-dragover={dragOver || undefined}
    >
      <DeskIllustration name="resume" />
      <h2>拖入简历文件</h2>
      <p className="jd-material-formats">
        支持 .pdf、.docx、.md 与 .markdown，单文件不超过 10MB。Markdown 使用 UTF-8，整篇不超过 20000 字符；加密、损坏或纯扫描文件无法保证解析。
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.md,.markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/markdown,text/x-markdown"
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
        className="jd-btn jd-btn--primary mt-3"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <WorkIcon name="upload" />选择文件
      </button>
      <p className="jd-material-privacy">
        <WorkIcon name="shield" />
        <span>Markdown 在本机读取；PDF/DOCX 由无状态解析接口提取文本。使用 AI 时，提取原文会发送给你配置的 AI 提供方。
        JDLens 不保存原始文件；已提取原文和草稿仅在本地保留用于恢复导入，导入任务不进入备份。</span>
      </p>
    </div>
  );
}
