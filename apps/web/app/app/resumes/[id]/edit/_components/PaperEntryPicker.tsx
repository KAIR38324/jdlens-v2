"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import type { RenderSection } from "../../../../_lib/render/model";
import {
  capturePaperPoint,
  entryLocationKey,
  readPaperLocation,
  revealInPane,
  type PaperPointAnchor,
  type ResumeLocation,
} from "../../../../_lib/render/paper-location";

type EntryLocation = ResumeLocation & { itemId: string };
type Choice = {
  location: EntryLocation;
  title: string;
  context: string;
};
type OpenPage = {
  page: number;
  modelKey: string;
  choices: Choice[];
  first: number;
  scroll: { top: number; left: number };
};

function pageEntries(pane: HTMLElement, page: number): HTMLElement[] {
  return Array.from(pane.querySelectorAll<HTMLElement>(`.pp-sheets .resume-page[data-page="${page}"] [data-paper-entry]`));
}

function entryOnPage(pane: HTMLElement, page: number, location: EntryLocation) {
  return pageEntries(pane, page).find(node => {
    const actual = readPaperLocation(node);
    return actual?.sectionId === location.sectionId && actual.itemId === location.itemId;
  });
}

function readingPoint(pane: HTMLElement, entry: HTMLElement) {
  const view = pane.getBoundingClientRect();
  const points = Array.from(entry.querySelectorAll<HTMLElement>("[data-paper-point]"));
  return points.find(point => {
    const bounds = point.getBoundingClientRect();
    return bounds.bottom > view.top && bounds.top < view.bottom;
  }) ?? points[0] ?? entry;
}

export function PaperEntryPicker({
  paneRef, page, modelKey, sections, ready, selection, onEdit,
}: {
  paneRef: RefObject<HTMLDivElement | null>;
  page: number;
  modelKey: string;
  sections: readonly RenderSection[];
  ready: boolean;
  selection: ResumeLocation | null;
  onEdit: (location: EntryLocation, trigger: HTMLButtonElement, source: { page: string; point: PaperPointAnchor | null }) => void;
}) {
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const highlighted = useRef<HTMLElement | null>(null);
  const [opened, setOpened] = useState<OpenPage | null>(null);

  const clearHighlight = useCallback(() => {
    highlighted.current?.removeAttribute("data-paper-picker-current");
    highlighted.current = null;
  }, []);

  useLayoutEffect(() => clearHighlight, [clearHighlight]);

  useLayoutEffect(() => {
    if (!opened) return;
    if (!ready || opened.modelKey !== modelKey) {
      if (list.current?.contains(document.activeElement)) {
        (ready ? trigger.current : paneRef.current)?.focus({ preventScroll: true });
      }
      clearHighlight();
      setOpened(null);
      return;
    }
    const controls = list.current;
    const first = controls?.querySelectorAll<HTMLButtonElement>("button")[opened.first];
    if (controls && first) {
      first.focus({ preventScroll: true });
      revealInPane(controls, first);
    }
  }, [clearHighlight, modelKey, opened, paneRef, ready]);

  function close(restoreScroll = false) {
    clearHighlight();
    if (restoreScroll && opened) paneRef.current?.scrollTo({ ...opened.scroll, behavior: "instant" });
    setOpened(null);
  }

  function openPage() {
    const pane = paneRef.current;
    if (!pane) return;
    const bySection = new Map(sections.map(section => [section.sectionId, section]));
    const seen = new Set<string>();
    const choices: Choice[] = [];
    for (const node of pageEntries(pane, page)) {
      const location = readPaperLocation(node);
      if (!location?.itemId) continue;
      const key = entryLocationKey(location.sectionId, location.itemId);
      const section = bySection.get(location.sectionId);
      const position = section?.entries.findIndex(entry => entry.itemId === location.itemId) ?? -1;
      if (!section || position < 0 || seen.has(key)) continue;
      seen.add(key);
      choices.push({
        location: { sectionId: location.sectionId, itemId: location.itemId },
        title: section.entries[position]?.title.trim() || "未命名条目",
        context: `${section.title} · 第 ${position + 1} 条${node.dataset.paperEntryFragment === "continued" ? " · 续页" : ""}`,
      });
    }
    const selected = choices.findIndex(({ location }) => selection?.sectionId === location.sectionId && selection.itemId === location.itemId);
    setOpened({ page, modelKey, choices, first: Math.max(0, selected), scroll: { top: pane.scrollTop, left: pane.scrollLeft } });
  }

  function highlight(choice: Choice) {
    clearHighlight();
    const pane = paneRef.current;
    if (!pane || !opened) return;
    const source = entryOnPage(pane, opened.page, choice.location);
    if (!source) return;
    source.setAttribute("data-paper-picker-current", "");
    highlighted.current = source;
    revealInPane(pane, readingPoint(pane, source));
  }

  function edit(choice: Choice) {
    const pane = paneRef.current;
    const origin = trigger.current;
    if (!pane || !origin || !opened || !ready || opened.modelKey !== modelKey) return;
    const source = entryOnPage(pane, opened.page, choice.location);
    if (!source) {
      close();
      origin.focus({ preventScroll: true });
      return;
    }
    const point = capturePaperPoint(pane, choice.location, readingPoint(pane, source));
    close();
    onEdit(choice.location, origin, { page: String(opened.page), point });
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (!opened || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      trigger.current?.focus({ preventScroll: true });
      return;
    }
    const buttons = list.current?.querySelectorAll<HTMLButtonElement>("button");
    if (!buttons?.length) return;
    const current = Array.from(buttons).findIndex(button => button === event.target);
    if (current < 0) return;
    const destinations: Record<string, number> = {
      ArrowUp: Math.max(0, current - 1),
      ArrowDown: Math.min(buttons.length - 1, current + 1),
      Home: 0,
      End: buttons.length - 1,
    };
    const next = buttons[destinations[event.key] ?? -1];
    if (!next || !list.current) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    revealInPane(list.current, next);
  }

  return (
    <div className="rs2-paper-picker" onKeyDown={handleKeys} onBlur={event => {
      if (opened && !event.currentTarget.contains(event.relatedTarget)) close();
    }}>
      <button type="button" ref={trigger} className="rs2-paper-picker__trigger" disabled={!ready}
        aria-expanded={!!opened} aria-controls={opened ? listId : undefined}
        onClick={() => opened ? close(true) : openPage()}>
        本页条目
      </button>
      {opened ? (
        <div className="rs2-paper-picker__panel" id={listId} role="group" aria-label={`第 ${opened.page} 页的条目`}>
          <p>第 {opened.page} 页</p>
          {opened.choices.length ? (
            <div className="rs2-paper-picker__list" ref={list}>
              {opened.choices.map(choice => (
                <button key={entryLocationKey(choice.location.sectionId, choice.location.itemId)} type="button"
                  onFocus={() => highlight(choice)} onClick={() => edit(choice)}>
                  <span>{choice.title}</span>
                  <span>{choice.context}</span>
                </button>
              ))}
            </div>
          ) : <span role="status">本页没有可单独编辑的条目。</span>}
        </div>
      ) : null}
    </div>
  );
}
