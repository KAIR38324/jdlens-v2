"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { getFrozenSchema } from "@jdlens/contract-client";
import type { ResumeContent } from "@jdlens/contract-client/generated";
import type { ResumeAssetData } from "../../../_lib/resume-asset";
import { revealInPane, type ResumeLocation } from "../../../../_lib/render/paper-location";
import { newEmptyEntry } from "../_lib/commands-ext";
import { createSetValueCommand } from "../_lib/paths";
import type { EntryArrayKey } from "../_lib/section-meta";
import type { EditorActions } from "./EntryListEditor";

type Entry = ResumeContent["work"][number];
type SectionKind = EntryArrayKey | "custom";
export type GetCommandState = (id: string) => "applied" | "undone" | undefined;
type LimitSchema = { maxItems: number };

const { properties: entrySchemas } = getFrozenSchema("ResumeContent") as {
  properties: Record<EntryArrayKey, LimitSchema> & {
    customSections: { items: { properties: { items: LimitSchema } } };
  };
};

type RemovedEntry = {
  commandId: string;
  sectionId: string;
  entry: Entry;
  index: number;
  previousId: string | undefined;
  nextId: string | undefined;
};

type FocusDestination = { sectionId: string; itemId: string | undefined; recovery?: boolean };

export type EntryListControls = {
  full: boolean;
  limit: number;
  add: () => void;
  copy: (index: number, trigger: HTMLElement) => void;
  remove: (index: number) => void;
  recoveryAt: (index: number) => ReactNode;
};

function recoveryPosition(receipt: RemovedEntry, entries: readonly Entry[]) {
  const next = entries.findIndex(entry => entry.itemId === receipt.nextId);
  if (next >= 0) return next;
  const previous = entries.findIndex(entry => entry.itemId === receipt.previousId);
  return previous >= 0 ? previous + 1 : Math.min(receipt.index, entries.length);
}

export function useEntryChanges({
  content, actions, getCommandState, onFocusEntry, onSelectEntry,
}: {
  content: ResumeContent;
  actions: EditorActions;
  getCommandState: GetCommandState;
  onFocusEntry: (sectionId: string, itemId: string, trigger: HTMLElement) => void;
  onSelectEntry: (location: ResumeLocation) => void;
}) {
  const [removed, setRemoved] = useState<RemovedEntry[]>([]);
  const pendingFocus = useRef<FocusDestination | null>(null);

  useEffect(() => {
    setRemoved(previous => {
      const retained = previous.filter(receipt => getCommandState(receipt.commandId) !== undefined);
      return retained.length === previous.length ? previous : retained;
    });
  }, [content, getCommandState]);

  useLayoutEffect(() => {
    const destination = pendingFocus.current;
    if (!destination) return;
    pendingFocus.current = null;
    const section = document.getElementById(`editor-section-${destination.sectionId}`);
    const pane = section?.closest<HTMLElement>(".rs2-editor-column");
    if (!section || !pane) return;

    const control = destination.recovery
      ? Array.from(section.querySelectorAll<HTMLButtonElement>("[data-entry-recover]"))
        .find(node => node.dataset.entryRecover === destination.itemId)
      : Array.from(section.querySelectorAll<HTMLElement>("[data-editor-entry]"))
        .find(node => node.dataset.editorEntry === destination.itemId)
        ?.querySelector<HTMLElement>('[data-entry-order-control="menu"]');
    const target = control ?? section.querySelector<HTMLElement>("[data-entry-add]:not(:disabled)") ?? section;
    target.focus({ preventScroll: true });
    revealInPane(pane, target);
  }, [content, removed]);

  return (sectionId: string, kind: SectionKind, path: string, items: Entry[] | undefined): EntryListControls => {
    const entries = items ?? [];
    const limit = kind === "custom" ? entrySchemas.customSections.items.properties.items.maxItems : entrySchemas[kind].maxItems;
    const full = entries.length >= limit;
    const update = (next: Entry[], label: string) => actions.runCommand(createSetValueCommand(path, items, next, label));

    const recover = (receipt: RemovedEntry, index: number) => {
      if (full || entries.some(entry => entry.itemId === receipt.entry.itemId) || getCommandState(receipt.commandId) !== "applied") return;
      pendingFocus.current = { sectionId, itemId: receipt.entry.itemId };
      const next = entries.slice();
      next.splice(index, 0, receipt.entry);
      update(next, "恢复条目");
      onSelectEntry({ sectionId, itemId: receipt.entry.itemId });
    };

    const currentIds = new Set(entries.map(entry => entry.itemId));
    const latestRemoval = new Map<string, RemovedEntry>();
    for (const receipt of removed) {
      if (receipt.sectionId === sectionId && !currentIds.has(receipt.entry.itemId) && getCommandState(receipt.commandId) === "applied") {
        latestRemoval.set(receipt.entry.itemId, receipt);
      }
    }
    const recoveryRows = new Map<number, RemovedEntry[]>();
    for (const receipt of latestRemoval.values()) {
      const index = recoveryPosition(receipt, entries);
      const slot = recoveryRows.get(index);
      if (slot) slot.push(receipt);
      else recoveryRows.set(index, [receipt]);
    }

    return {
      full,
      limit,
      add() {
        if (!full) update([...entries, newEmptyEntry()], "添加条目");
      },
      copy(index, trigger) {
        const item = entries[index];
        if (full || !item) return;
        const copy = { ...structuredClone(item), itemId: crypto.randomUUID() };
        const next = entries.slice();
        next.splice(index + 1, 0, copy);
        update(next, "复制条目");
        onFocusEntry(sectionId, copy.itemId, trigger);
      },
      remove(index) {
        const item = entries[index];
        if (!item) return;
        const command = createSetValueCommand<ResumeAssetData>(path, items, entries.filter((_, position) => position !== index), "删除条目");
        const receipt: RemovedEntry = {
          commandId: command.id, sectionId, entry: structuredClone(item), index,
          previousId: entries[index - 1]?.itemId,
          nextId: entries[index + 1]?.itemId,
        };
        pendingFocus.current = { sectionId, itemId: item.itemId, recovery: true };
        actions.runCommand(command);
        setRemoved(previous => [...previous, receipt]);
        onSelectEntry({ sectionId });
      },
      recoveryAt(index) {
        return recoveryRows.get(index)?.map(receipt => {
          const title = receipt.entry.title.trim() || "未命名条目";
          return <div className="rs2-entry-recovery" key={receipt.commandId}>
            <div className="rs2-entry-recovery__text">
              <p role="status">已删除「{title}」</p>
              {full ? <p>本栏已达 {limit} 条，腾出位置后可恢复。</p> : null}
            </div>
            <button type="button" className="jd-btn jd-btn--secondary"
              data-entry-recover={receipt.entry.itemId} aria-label={`恢复条目「${title}」`}
              disabled={full} onClick={() => recover(receipt, index)}>恢复条目</button>
            <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`关闭「${title}」的删除提示`}
              onClick={() => {
                pendingFocus.current = { sectionId, itemId: entries[index]?.itemId ?? entries.at(-1)?.itemId };
                setRemoved(previous => previous.filter(item => item.sectionId !== sectionId || item.entry.itemId !== receipt.entry.itemId));
              }}>×</button>
          </div>;
        });
      },
    };
  };
}
