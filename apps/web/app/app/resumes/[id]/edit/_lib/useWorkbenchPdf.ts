"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ResumeAsset, ResumeAssetData } from "../../../_lib/resume-asset";
import { isPaperLayoutReady, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import type { RenderModel } from "../../../../_lib/render/model";
import { defaultExportFileName, finalizeExportFileName } from "../../../../_lib/pdf/filename";
import { getBusinessGateway } from "../../../../_lib/runtime";

export function useWorkbenchPdf({
  asset,
  draft,
  model,
  modelKey,
  layout,
  previewRef,
  allowed,
  blocked,
  onCheckSource,
  onDownloaded,
}: {
  asset: ResumeAsset | undefined;
  draft: ResumeAssetData;
  model: RenderModel;
  modelKey: string;
  layout: PaperLayoutInfo | null;
  previewRef: RefObject<HTMLDivElement | null>;
  allowed: boolean;
  blocked: boolean;
  onCheckSource?: () => Promise<boolean>;
  onDownloaded: ((at: string) => void) | undefined;
}) {
  const ready = allowed && !blocked && layout?.modelKey === modelKey && isPaperLayoutReady(layout);
  const identity = `${draft.meta.id}|${modelKey}`;
  const key = ready ? `${layout?.resolvedDensity}|${layout?.pageCount}|${identity}` : null;
  const live = useRef({ identity, key, blocked });
  live.current = { identity, key, blocked };
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [pending, setPending] = useState<"text" | "download" | null>(null);
  const [error, setError] = useState<{ operation: "text" | "download"; message: string } | null>(null);
  const [prepared, setPrepared] = useState<{ key: string; bytes: Uint8Array; pages: string[] } | null>(null);
  const pendingRef = useRef(false);
  const filenameRequest = useRef(0);
  const sourceGeneration = useRef(0);
  const currentPdf = prepared?.key === key ? prepared : null;

  useLayoutEffect(() => {
    if (!blocked) return;
    sourceGeneration.current += 1;
    filenameRequest.current += 1;
    setOpen(false);
    setPrepared(null);
    setError(null);
  }, [blocked]);

  function openDialog() {
    const request = ++filenameRequest.current;
    const base = {
      fullName: draft.content.basics.fullName,
      targetRole: asset?.kind === "custom" ? asset.entity.direction?.role : draft.content.targetRoles?.[0],
    };
    const defaultName = defaultExportFileName(base);
    setError(null);
    setFileName(defaultName);
    setOpen(true);
    if (asset?.kind === "variant" && asset.entity.targetJdId) {
      void getBusinessGateway().get("jds", asset.entity.targetJdId).then(jd => {
        if (!jd || filenameRequest.current !== request) return;
        setFileName(previous => previous === defaultName
          ? defaultExportFileName({ ...base, targetRole: jd.title, company: jd.company })
          : previous);
      }).catch(() => {});
    }
  }

  function closeDialog() {
    if (pendingRef.current) return;
    filenameRequest.current += 1;
    setOpen(false);
  }

  async function run(operation: "text" | "download") {
    const root = previewRef.current;
    if (!root || !key || pendingRef.current) return;
    const generation = sourceGeneration.current;
    // Automatic density can settle during capture. The capture itself verifies
    // the final paper, while this guard holds the document and its choices fixed.
    const isCurrent = () => sourceGeneration.current === generation && live.current.identity === identity && live.current.key !== null &&
      root.isConnected;
    const canCapture = () => isCurrent() && !root.closest('[aria-hidden="true"]') && getComputedStyle(root).visibility !== "hidden";
    pendingRef.current = true;
    setPending(operation);
    setError(null);
    try {
      if (onCheckSource && !(await onCheckSource())) return;
      if (!isCurrent()) throw new Error("当前纸面已变化，请重新检查后再试。");
      const { generateResumePdf, downloadPdf } = await import("../../../../_lib/pdf/export");
      const current = prepared?.key === live.current.key ? prepared : null;
      // The reader can cover the paper while offering the exact bytes already inspected for this layout.
      const outputIsCurrent = () => current ? isCurrent() && live.current.key === current.key : canCapture();
      const bytes = current?.bytes ?? await generateResumePdf(model, { preview: { root, isCurrent: canCapture } });
      const capturedKey = live.current.key;
      const reader = operation === "text" ? await import("../../../../_lib/pdf/read-generated-text") : null;
      if (onCheckSource && !(await onCheckSource())) return;
      if (!capturedKey || capturedKey !== live.current.key || !outputIsCurrent()) throw new Error("当前纸面已变化，请重新检查后再试。");
      if (reader) {
        setPrepared({ key: capturedKey, bytes, pages: reader.readGeneratedPdfText(bytes) });
      } else {
        downloadPdf(bytes, finalizeExportFileName(fileName, draft.name || "resume"));
        filenameRequest.current += 1;
        setOpen(false);
        onDownloaded?.(new Date().toISOString());
      }
    } catch (cause) {
      if (sourceGeneration.current === generation && !live.current.blocked) {
        setError({ operation, message: cause instanceof Error ? cause.message : "PDF 生成失败，请重试。" });
      }
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  return { ready, open, fileName, setFileName, pending, error, pages: currentPdf?.pages ?? null, openDialog, closeDialog, run };
}
