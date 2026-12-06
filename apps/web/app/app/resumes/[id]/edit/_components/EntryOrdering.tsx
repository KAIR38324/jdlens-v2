"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent } from "react";
import { WorkIcon } from "../../../../_components/WorkIcon";
import { revealInPane } from "../../../../_lib/render/paper-location";

const ENTRY_DND_TYPE = "application/x-jdlens-entry";
const EDGE_DISTANCE = 44;
const TOUCH_DRAG_DISTANCE = 8;

type Item = { itemId: string; title: string };
type Point = { x: number; y: number };
type Drag = { itemId: string; kind: "native" | "touch" };
type Drop = { itemId: string; position: "before" | "after"; index: number; to: number; moves: boolean };
type OrderControl = "grip" | "menu";

function dropFor(items: readonly Item[], sourceId: string, row: HTMLElement | null, y: number): Drop | null {
  const from = items.findIndex(item => item.itemId === sourceId);
  const index = items.findIndex(item => item.itemId === row?.dataset.editorEntry);
  if (!row || from < 0 || index < 0) return null;
  const bounds = row.getBoundingClientRect();
  const after = y >= bounds.top + bounds.height / 2;
  const slot = index + Number(after);
  const to = slot - Number(from < slot);
  return { itemId: items[index]!.itemId, position: after ? "after" : "before", index, to, moves: from !== to };
}

function entryTitle(item: Item | undefined) {
  const title = item?.title.trim() || "未命名条目";
  return title.length > 32 ? title.slice(0, 32) + "…" : title;
}

export function useEntryOrdering(items: readonly Item[], onMove: (from: number, to: number) => void) {
  const list = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const point = useRef<Point | null>(null);
  const touchStart = useRef<(Point & { pointerId: number }) | null>(null);
  const refocus = useRef<{ itemId: string; control: OrderControl } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [drop, setDrop] = useState<Drop | null | undefined>(undefined);
  const [feedback, setFeedback] = useState("");

  const announce = useCallback((message: string) => {
    if (timer.current) clearTimeout(timer.current);
    setFeedback(message);
    timer.current = setTimeout(() => setFeedback(""), 4_000);
  }, []);

  const clearDrag = useCallback(() => {
    dragRef.current = null;
    point.current = null;
    touchStart.current = null;
    setDrag(null);
    setDrop(undefined);
  }, []);

  const cancelDrag = useCallback((message = "已取消条目排序") => {
    clearDrag();
    announce(message);
  }, [announce, clearDrag]);

  const begin = (next: Drag) => {
    dragRef.current = next;
    setDrag(next);
    setDrop(undefined);
  };

  const apply = (itemId: string, to: number, control?: OrderControl) => {
    const from = items.findIndex(item => item.itemId === itemId);
    if (from < 0) return;
    const title = entryTitle(items[from]);
    if (to < 0 || to >= items.length || from === to) {
      announce(`「${title}」已在第 ${from + 1} 条`);
      return;
    }
    if (control) refocus.current = { itemId, control };
    onMove(from, to);
    announce(`「${title}」已移到第 ${to + 1} 条，可撤销`);
  };

  useLayoutEffect(() => {
    const focus = refocus.current;
    if (!focus || !list.current) return;
    refocus.current = null;
    const row = Array.from(list.current.querySelectorAll<HTMLElement>("[data-editor-entry]"))
      .find(entry => entry.dataset.editorEntry === focus.itemId);
    const control = row?.querySelector<HTMLElement>(`[data-entry-order-control="${focus.control}"]`);
    if (!control) return;
    control.focus({ preventScroll: true });
    const pane = list.current.closest<HTMLElement>(".rs2-editor-column");
    if (pane) revealInPane(pane, control);
  }, [items]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const rowAt = useCallback((target: EventTarget | null) => {
    const row = target instanceof Element ? target.closest<HTMLElement>("[data-editor-entry]") : null;
    return row?.closest("[data-entry-order-list]") === list.current ? row : null;
  }, []);

  const showDrop = useCallback((next: Drop | null) => {
    setDrop(previous => {
      if (previous === next) return previous;
      if (previous && next && previous.itemId === next.itemId && previous.position === next.position
        && previous.index === next.index && previous.to === next.to && previous.moves === next.moves) return previous;
      return next;
    });
  }, []);

  useEffect(() => {
    if (!drag) return;
    const pane = list.current?.closest<HTMLElement>(".rs2-editor-column");
    let frame = 0;
    const scroll = () => {
      if (!dragRef.current) return;
      const cursor = point.current;
      if (pane && cursor) {
        const { top, bottom, left, right } = pane.getBoundingClientRect();
        if (cursor.x >= left && cursor.x <= right && cursor.y >= top && cursor.y <= bottom) {
          const step = (Math.max(0, cursor.y - bottom + EDGE_DISTANCE) - Math.max(0, top + EDGE_DISTANCE - cursor.y)) / 3;
          const previous = pane.scrollTop;
          if (step) pane.scrollTop += step;
          if (pane.scrollTop !== previous) {
            showDrop(dropFor(items, drag.itemId, rowAt(document.elementFromPoint(cursor.x, cursor.y)), cursor.y));
          }
        }
      }
      frame = requestAnimationFrame(scroll);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !dragRef.current || event.defaultPrevented) return;
      event.preventDefault();
      cancelDrag();
    };
    frame = requestAnimationFrame(scroll);
    document.addEventListener("keydown", escape);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", escape);
    };
  }, [cancelDrag, drag, items, rowAt, showDrop]);

  const nativeSource = (event: DragEvent) => {
    const source = dragRef.current;
    return source?.kind === "native" && Array.from(event.dataTransfer.types).includes(ENTRY_DND_TYPE) ? source : null;
  };

  const listProps = {
    ref: list,
    "data-entry-order-list": "",
    onDragStart(event: DragEvent<HTMLDivElement>) {
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
      const row = rowAt(event.target);
      if (!row) return;
      event.stopPropagation();
      if (items.length < 2 || !row.dataset.editorEntry) {
        event.preventDefault();
        return;
      }
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData(ENTRY_DND_TYPE, row.dataset.editorEntry);
      begin({ itemId: row.dataset.editorEntry, kind: "native" });
    },
    onDragOver(event: DragEvent<HTMLDivElement>) {
      const source = nativeSource(event);
      if (!source) return;
      event.preventDefault();
      event.stopPropagation();
      point.current = { x: event.clientX, y: event.clientY };
      const target = dropFor(items, source.itemId, rowAt(event.target), event.clientY);
      event.dataTransfer.dropEffect = target?.moves ? "move" : "none";
      showDrop(target);
    },
    onDragLeave(event: DragEvent<HTMLDivElement>) {
      if (!dragRef.current || (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) return;
      point.current = null;
      showDrop(null);
    },
    onDrop(event: DragEvent<HTMLDivElement>) {
      const source = nativeSource(event);
      if (!source) return;
      event.preventDefault();
      event.stopPropagation();
      const target = dropFor(items, source.itemId, rowAt(event.target), event.clientY);
      if (!target?.moves || event.dataTransfer.getData(ENTRY_DND_TYPE) !== source.itemId) {
        cancelDrag("此处无法移动条目");
        return;
      }
      clearDrag();
      apply(source.itemId, target.to);
    },
    onDragEnd() {
      if (dragRef.current?.kind === "native") cancelDrag();
    },
  };

  const touchHandlers = (itemId: string) => ({
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.pointerType !== "touch" || !event.isPrimary || items.length < 2 || dragRef.current) return;
      touchStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      const start = touchStart.current;
      if (!start || event.pointerId !== start.pointerId) return;
      if (!dragRef.current) {
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < TOUCH_DRAG_DISTANCE) return;
        begin({ itemId, kind: "touch" });
      }
      point.current = { x: event.clientX, y: event.clientY };
      showDrop(dropFor(items, itemId, rowAt(document.elementFromPoint(event.clientX, event.clientY)), event.clientY));
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (touchStart.current?.pointerId !== event.pointerId) return;
      touchStart.current = null;
      if (dragRef.current?.kind !== "touch") return;
      const target = dropFor(items, itemId, rowAt(document.elementFromPoint(event.clientX, event.clientY)), event.clientY);
      if (!target?.moves) {
        cancelDrag("此处无法移动条目");
        return;
      }
      clearDrag();
      apply(itemId, target.to);
    },
    onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
      if (touchStart.current?.pointerId !== event.pointerId) return;
      touchStart.current = null;
      if (dragRef.current?.kind === "touch") cancelDrag();
    },
  });

  const status = drag
    ? drop?.moves ? `放在第 ${drop.index + 1} 条${drop.position === "before" ? "之前" : "之后"}，移到第 ${drop.to + 1} 条`
      : drop === undefined ? `已抓取「${entryTitle(items.find(item => item.itemId === drag.itemId))}」`
        : drop ? "此处是条目的当前位置" : "只能在当前栏目内排序"
    : feedback;

  return {
    listProps,
    status,
    rowProps: (itemId: string) => ({
      "data-entry-dragging": drag?.itemId === itemId || undefined,
      "data-entry-drop": drop?.moves && drop.itemId === itemId ? drop.position : undefined,
    }),
    touchHandlers,
    apply,
  };
}

export function EntryOrderStatus({ section, message }: { section: string; message: string }) {
  return <div className="rs2-entry-order-status" role="status" aria-label={`${section}条目排序`} aria-atomic="true">{message ? <span>{message}</span> : null}</div>;
}

export function EntryOrderGrip({ ordering, index, items, label }: {
  ordering: ReturnType<typeof useEntryOrdering>;
  index: number;
  items: readonly Item[];
  label: string;
}) {
  const itemId = items[index]!.itemId;
  return (
    <button
      type="button"
      draggable={items.length > 1}
      className="rs2-drag-handle rs2-entry-order-grip"
      data-entry-order-control="grip"
      aria-label={label}
      aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End"
      title="拖拽；Alt + ↑/↓/Home/End 调整顺序"
      {...ordering.touchHandlers(itemId)}
      onKeyDown={event => {
        if (!event.altKey) return;
        const destinations: Partial<Record<string, number>> = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: items.length - 1 };
        const target = destinations[event.key];
        if (target === undefined) return;
        event.preventDefault();
        ordering.apply(itemId, target, "grip");
      }}
    ><WorkIcon name="grip" /></button>
  );
}

export function EntryOrderMenu({ ordering, index, items, label, copyDisabled, onCopy, onDelete }: {
  ordering: ReturnType<typeof useEntryOrdering>;
  index: number;
  items: readonly Item[];
  label: string;
  copyDisabled: boolean;
  onCopy: (trigger: HTMLElement) => void;
  onDelete: () => void;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const last = items.length - 1;
  const close = () => {
    if (!menu.current) return;
    menu.current.open = false;
    summary.current?.focus({ preventScroll: true });
  };
  const move = (to: number) => {
    close();
    ordering.apply(items[index]!.itemId, to, "menu");
  };
  return (
    <details ref={menu} className="rs2-action-menu" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={event => {
      if (event.key === "Escape" && event.currentTarget.open) {
        event.preventDefault();
        close();
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      event.currentTarget.open = true;
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)"));
      const focused = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : event.key === "ArrowDown" ? (focused + 1) % buttons.length : (focused > 0 ? focused - 1 : buttons.length - 1);
      buttons[next]?.focus();
    }}>
      <summary ref={summary} data-entry-order-control="menu" aria-label={label} aria-haspopup="menu"><WorkIcon name="more" /></summary>
      <div role="menu" className="rs2-action-menu__list">
        <button type="button" role="menuitem" disabled={index === 0} onClick={() => move(index - 1)}>上移</button>
        <button type="button" role="menuitem" disabled={index === last} onClick={() => move(index + 1)}>下移</button>
        <button type="button" role="menuitem" disabled={index === 0} onClick={() => move(0)}>移至顶部</button>
        <button type="button" role="menuitem" disabled={index === last} onClick={() => move(last)}>移至底部</button>
        <button type="button" role="menuitem" disabled={copyDisabled} onClick={() => {
          close();
          if (summary.current) onCopy(summary.current);
        }}>复制条目</button>
        <button type="button" role="menuitem" className="text-[var(--danger)]" onClick={() => { close(); onDelete(); }}>删除（可撤销）</button>
      </div>
    </details>
  );
}
