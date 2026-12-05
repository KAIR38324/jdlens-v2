"use client";

import { useEffect, useMemo, useState } from "react";
import { HAN_SANS_FAMILY, HAN_SERIF_FAMILY, HAN_UNICODE_RANGE, loadHanPdfFont, loadPdfFonts, loadPdfSerifFont, needsHanFont, PDF_SERIF_FAMILY, type PdfFontWeight } from "../pdf/fonts";
import { getTemplate } from "../templates";
import { renderTextParts, type RenderModel } from "./model";

type PaperFonts = "system" | "sans" | "serif-heading";
type FontBatch = { ready: boolean; promise: Promise<void> | null };
const sans: FontBatch = { ready: false, promise: null };
const serif: FontBatch = { ready: false, promise: null };
const hanSans: FontBatch = { ready: false, promise: null };
const hanSerif: FontBatch = { ready: false, promise: null };

async function openFace(family: string, weight: string, font: PdfFontWeight, unicodeRange?: string): Promise<FontFace> {
  const compressed = new Blob([font.deflatedTtf as unknown as BlobPart]);
  const bytes = await new Response(compressed.stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  return new FontFace(family, bytes, { weight, style: "normal", unicodeRange }).load();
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

async function ensurePaperFonts(mode: PaperFonts, extended: boolean): Promise<void> {
  const faces: Promise<void>[] = [];
  if (mode !== "system") {
    faces.push(ensureFaces(sans, async () => {
      const fonts = await loadPdfFonts();
      return Promise.all([
        openFace("JDLens Noto Sans SC", "400", fonts.regular),
        openFace("JDLens Noto Sans SC", "600 900", fonts.bold),
      ]);
    }));
  }
  if (mode === "serif-heading") {
    faces.push(ensureFaces(serif, async () => [await openFace(PDF_SERIF_FAMILY, "600", await loadPdfSerifFont())]));
  }
  if (extended) {
    faces.push(ensureFaces(hanSans, async () => {
      const [regular, bold] = await Promise.all([loadHanPdfFont("regular"), loadHanPdfFont("bold")]);
      return Promise.all([
        openFace(HAN_SANS_FAMILY, "400", regular, HAN_UNICODE_RANGE),
        openFace(HAN_SANS_FAMILY, "600 900", bold, HAN_UNICODE_RANGE),
      ]);
    }));
    if (mode === "serif-heading") {
      faces.push(ensureFaces(hanSerif, async () => [await openFace(HAN_SERIF_FAMILY, "600", await loadHanPdfFont("serif"), HAN_UNICODE_RANGE)]));
    }
  }
  await Promise.all(faces);
}

/** Delay measurement until every requested face is registered, including on a template switch. */
export function usePaperFonts(model: RenderModel, retry = 0) {
  const mode = model.appearance?.fontFamily === "noto-sans-sc" ? "sans" : getTemplate(model.templateId)?.localFonts ?? "system";
  const extended = useMemo(() => renderTextParts(model).some(needsHanFont), [model]);
  const baseReady = mode === "system" || (sans.ready && (mode !== "serif-heading" || serif.ready));
  const extensionReady = !extended || (hanSans.ready && (mode !== "serif-heading" || hanSerif.ready));
  const ready = typeof FontFace === "undefined" || (baseReady && extensionReady);
  const key = `${mode}|${extended}|${retry}`;
  const [status, setStatus] = useState<{ key: string; error: string | null }>();
  useEffect(() => {
    if (ready) return;
    let alive = true;
    void ensurePaperFonts(mode, extended).then(() => {
      if (alive) setStatus({ key, error: null });
    }).catch(() => {
      if (alive) setStatus({ key, error: "本地字体加载失败，请重试预览。" });
    });
    return () => { alive = false; };
  }, [mode, extended, ready, key]);
  const error = !ready && status?.key === key ? status.error : null;
  return { ready, error };
}
