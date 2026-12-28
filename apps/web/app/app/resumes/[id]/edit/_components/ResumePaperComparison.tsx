"use client";

import { SelectField } from "../../../../_components/fields/SelectField";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { isPaperLayoutReady, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import { paperSizeInPixels, ZoomedSheets } from "../../../../_components/ZoomedSheets";
import { buildRenderModel } from "../../../../_lib/render/model";
import { paperTargets, revealInPane } from "../../../../_lib/render/paper-location";
import { getTemplate } from "../../../../_lib/templates";
import type { ResumeEditableContent } from "../../../_lib/resume-asset";
import { findPaperDifferences, type PaperDifference } from "../_lib/paper-comparison";
import { PreviewErrorBoundary } from "./PreviewErrorBoundary";
import styles from "./resume-paper-comparison.module.css";

type ComparedResume = { label: string; snapshot: ResumeEditableContent };

function ComparisonPaper({ side, visible, actualSize, difference }: {
  side: ComparedResume;
  visible: boolean;
  actualSize: boolean;
  difference: PaperDifference | undefined;
}) {
  const headingId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [layout, setLayout] = useState<PaperLayoutInfo | null>(null);
  const [locatedPage, setLocatedPage] = useState<string | null>(null);
  const { content, presentation } = side.snapshot;
  const model = useMemo(() => buildRenderModel(content, presentation), [content, presentation]);
  const modelKey = useMemo(() => JSON.stringify(model), [model]);
  const ready = layout?.modelKey === modelKey && isPaperLayoutReady(layout);
  const fittedScale = viewportWidth ? (viewportWidth - 24) / paperSizeInPixels(model.paper).width : 0.38;
  const scale = actualSize ? 1 : Math.min(1, Math.max(0.1, fittedScale));

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const update = () => setViewportWidth(viewport.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!difference) viewportRef.current?.scrollTo?.({ top: 0, left: 0 });
  }, [difference]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !ready || !difference) return;
    const targets = paperTargets(viewport, difference.location);
    for (const target of targets) target.dataset.comparisonTarget = "true";
    const first = targets[0];
    setLocatedPage(first?.closest<HTMLElement>("[data-page]")?.dataset.page ?? null);
    if (first) revealInPane(viewport, first, true);
    return () => {
      for (const target of targets) delete target.dataset.comparisonTarget;
    };
  }, [difference, layout, ready, scale]);

  const template = getTemplate(model.templateId) ?? getTemplate("inkline-ats");
  return (
    <section className={styles.card} data-inactive={!visible || undefined} inert={!visible} aria-hidden={!visible || undefined}>
      <header className={styles.caption}>
        <div className="min-w-0">
          <h3 id={headingId} className="text-sm font-semibold">{side.label}</h3>
          <p className="text-xs text-ink-soft">{template?.name} · {model.paper}{ready ? ` · ${layout.pageCount} 页` : ""}</p>
        </div>
        {difference && ready ? (
          <span role="status" className={styles.location}>{locatedPage ? `第 ${locatedPage} 页` : "纸面未显示此处"}</span>
        ) : null}
      </header>
      <div role="region" aria-labelledby={headingId} className={styles.viewport} ref={viewportRef} tabIndex={visible ? 0 : -1}>
        <div className="mx-auto w-max">
          <PreviewErrorBoundary resetKey={modelKey} onError={() => setLayout(null)}>
            <ZoomedSheets model={model} scale={scale} measurementScale={1} onLayout={setLayout} className={styles.sheet} />
          </PreviewErrorBoundary>
        </div>
      </div>
    </section>
  );
}

export function ResumePaperComparison({ left, right }: { left: ComparedResume; right: ComparedResume }) {
  const compareRef = useRef<HTMLDivElement>(null);
  const [sideBySide, setSideBySide] = useState(false);
  const [activeSide, setActiveSide] = useState<"left" | "right">("left");
  const [actualSize, setActualSize] = useState(false);
  const [differenceKey, setDifferenceKey] = useState("");
  const differences = useMemo(() => findPaperDifferences(left.snapshot, right.snapshot), [left.snapshot, right.snapshot]);
  const selected = differences.find(item => item.key === differenceKey);

  useLayoutEffect(() => {
    const root = compareRef.current;
    if (!root) return;
    const update = () => setSideBySide(root.clientWidth >= 820);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={compareRef} className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <div className={styles.controls}>
        {differences.length ? (
          <label className={styles.differences}>
            <span className="text-xs font-semibold">定位差异</span>
            <SelectField value={selected?.key ?? ""} onChange={event => setDifferenceKey(event.target.value)}>
              <option value="">页首</option>
              {differences.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </SelectField>
          </label>
        ) : null}
        <button type="button" className="jd-btn jd-btn--secondary ml-auto shrink-0 px-2 py-1 text-xs" onClick={() => setActualSize(size => !size)}>
          {actualSize ? "适合宽度" : "实际大小"}
        </button>
      </div>
      {sideBySide ? null : (
        <div role="group" aria-label="选择对照稿件" className={styles.switcher}>
          <button type="button" aria-pressed={activeSide === "left"} onClick={() => setActiveSide("left")}>{left.label}</button>
          <button type="button" aria-pressed={activeSide === "right"} onClick={() => setActiveSide("right")}>{right.label}</button>
        </div>
      )}
      <div className={styles.papers} data-side-by-side={sideBySide || undefined}>
        <ComparisonPaper side={left} visible={sideBySide || activeSide === "left"} actualSize={actualSize} difference={selected} />
        <ComparisonPaper side={right} visible={sideBySide || activeSide === "right"} actualSize={actualSize} difference={selected} />
      </div>
    </div>
  );
}
