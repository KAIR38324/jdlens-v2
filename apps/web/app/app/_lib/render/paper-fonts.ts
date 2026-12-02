"use client";

import { useEffect, useState } from "react";
import { loadPdfFonts, loadPdfSerifFont, PDF_SERIF_FAMILY, type PdfFontWeight } from "../pdf/fonts";
import { getTemplate } from "../templates";
import type { RenderModel } from "./model";

type PaperFonts = "system" | "sans" | "serif-heading";
type FontBatch = { ready: boolean; promise: Promise<void> | null };
const sans: FontBatch = { ready: false, promise: null };
const serif: FontBatch = { ready: false, promise: null };

async function openFace(family: string, weight: string, font: PdfFontWeight): Promise<FontFace> {
  const compressed = new Blob([font.deflatedTtf as unknown as BlobPart]);
  const bytes = await new Response(compressed.stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  return new FontFace(family, bytes, { weight, style: "normal" }).load();
}

function ensureFaces(batch: FontBatch, open: () => Promise<FontFace[]>): Promise<void> {
  if (!batch.promise) {
    batch.promise = open().then((faces) => {
      for (const face of faces) document.fonts.add(face);
      batch.ready = true;
    }).catch((error: unknown) => {
      batch.promise = null;
      throw error;
    });
  }
  return batch.promise;
}

async function ensurePaperFonts(mode: PaperFonts): Promise<void> {
  const sansFaces = ensureFaces(sans, async () => {
    const fonts = await loadPdfFonts();
    return Promise.all([
      openFace("JDLens Noto Sans SC", "400", fonts.regular),
      openFace("JDLens Noto Sans SC", "600 900", fonts.bold),
    ]);
  });
  if (mode !== "serif-heading") return sansFaces;
  await Promise.all([
    sansFaces,
    ensureFaces(serif, async () => [await openFace(PDF_SERIF_FAMILY, "600", await loadPdfSerifFont())]),
  ]);
}

/** Delay measurement until every requested face is registered, including on a template switch. */
export function usePaperFonts(model: RenderModel, retry = 0) {
  const mode = model.appearance?.fontFamily === "noto-sans-sc" ? "sans" : getTemplate(model.templateId)?.localFonts ?? "system";
  const [status, setStatus] = useState<{ mode: PaperFonts; retry: number; error: string | null }>();
  const ready = mode === "system" || typeof FontFace === "undefined" || (sans.ready && (mode !== "serif-heading" || serif.ready));
  useEffect(() => {
    if (ready) return;
    let alive = true;
    void ensurePaperFonts(mode).then(() => {
      if (alive) setStatus({ mode, retry, error: null });
    }).catch(() => {
      if (alive) setStatus({ mode, retry, error: "本地字体加载失败，请重试预览。" });
    });
    return () => { alive = false; };
  }, [mode, ready, retry]);
  const error = !ready && status?.mode === mode && status.retry === retry ? status.error : null;
  return { ready, error };
}
