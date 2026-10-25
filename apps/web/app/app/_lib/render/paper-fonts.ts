"use client";

import { useEffect, useState } from "react";
import { loadPdfFonts } from "../pdf/fonts";

let loading: Promise<void> | null = null;
export function ensurePaperFonts(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      const fonts = await loadPdfFonts();
      for (const [weight, font] of [["400", fonts.regular], ["600 900", fonts.bold]] as const) {
        const compressed = new Blob([font.deflatedTtf as unknown as BlobPart]);
        const bytes = await new Response(compressed.stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
        const face = new FontFace("JDLens Noto Sans SC", bytes, { weight, style: "normal" });
        await face.load();
        document.fonts.add(face);
      }
    })();
    loading.catch(() => { loading = null; });
  }
  return loading;
}

/** Font readiness participates in measurement; errors never silently export fallback glyphs. */
export function usePaperFonts(required: boolean, retry = 0) {
  const [state, setState] = useState<{ ready: boolean; error: string | null }>({ ready: !required || typeof FontFace === "undefined", error: null });
  useEffect(() => {
    if (!required || typeof FontFace === "undefined") { setState({ ready: true, error: null }); return; }
    let alive = true;
    setState({ ready: false, error: null });
    void ensurePaperFonts().then(() => { if (alive) setState({ ready: true, error: null }); }).catch(() => {
      if (alive) setState({ ready: false, error: "本地字体加载失败，请重试预览或恢复模板字体。" });
    });
    return () => { alive = false; };
  }, [required, retry]);
  return state;
}
