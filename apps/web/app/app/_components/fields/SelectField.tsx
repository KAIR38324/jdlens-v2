"use client";

import { Fragment, useLayoutEffect, useRef, useState, type ComponentPropsWithRef } from "react";
import { WorkIcon } from "../WorkIcon";
import { fieldLabel, PickerLayer, usePicker } from "./PickerLayer";

type Choice = { index: number; text: string; disabled?: boolean; group?: string; value?: string };
type PanelProps = {
  choices: Choice[];
  id: string;
  selected: number;
  anchor: HTMLSelectElement | HTMLInputElement;
  hint?: string;
  initialKey?: string;
  inputFilter?: string;
  expanded: boolean;
  onCommit: (index: number) => void;
  close: () => void;
  finish: () => void;
};

const arrows: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 };
const normalize = (s: string) => s.trim().normalize("NFKC").toLocaleLowerCase();
const printable = (e: Pick<KeyboardEvent, "key" | "ctrlKey" | "altKey" | "metaKey">) =>
  !e.altKey && !e.ctrlKey && !e.metaKey && e.key.length === 1 && e.key !== " ";

function optionsOf(field: HTMLSelectElement) {
  return Array.from(field.options).filter(option => !option.closest("[hidden]")).map(option => ({
    index: option.index, text: option.label, value: option.value, disabled: option.matches(":disabled"),
    group: option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : undefined,
  }));
}

export function ChoicePanel({ anchor, id, choices, selected, initialKey = "", inputFilter, expanded, onCommit, close, finish, hint }: PanelProps) {
  const suggests = anchor instanceof HTMLInputElement;
  const searchable = !suggests && choices.length >= 8;
  const [filter, setFilter] = useState(searchable && initialKey.length === 1 ? initialKey : "");
  const query = normalize(filter);
  const visible = query ? choices.filter(item => normalize(item.text).includes(query)) : choices;
  const enabled = visible.filter(item => !item.disabled);
  const list = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const activeByMouse = useRef(false);
  const typeAhead = useRef({ time: 0, query: "" });
  const [cursor, setCursor] = useState(() => {
    if (suggests) {
      if (initialKey === "ArrowUp") return enabled.at(-1)?.index;
      if (initialKey === "ArrowDown") return enabled[0]?.index;
      return -1;
    }
    if (initialKey.length === 1) return enabled.find(c => normalize(c.text).startsWith(normalize(initialKey)))?.index ?? enabled[0]?.index;
    if (initialKey === "Home") return enabled[0]?.index;
    if (initialKey === "End") return enabled.at(-1)?.index;
    if (initialKey === "ArrowDown") return (enabled.find(item => item.index > selected) ?? enabled.at(-1))?.index;
    if (initialKey === "ArrowUp") return selected < 0 ? enabled.at(-1)?.index :
      (enabled.filter(item => item.index < selected).at(-1) ?? enabled[0])?.index;
    return selected;
  });
  // Discard a hovered suggestion when typing changes the result set. Enter
  // must not replace the user's free text with a different row at that index.
  const [previousFilter, setPreviousFilter] = useState(inputFilter);
  if (inputFilter !== previousFilter) {
    setPreviousFilter(inputFilter);
    setCursor(-1);
  }
  const current = enabled.findIndex(item => item.index === cursor);
  const active = current < 0 ? (suggests ? -1 : enabled[0]?.index ?? -1) : enabled[current]?.index ?? -1;
  const name = fieldLabel(anchor);
  const optionId = (index: number) => id + "-option-" + index;
  const setActive = (index: number, mouse = false) => {
    activeByMouse.current = mouse;
    setCursor(index);
  };
  const commit = (index: number) => {
    if (!enabled.some(item => item.index === index) || !expanded) return;
    anchor.focus({ preventScroll: true });
    close();
    onCommit(index);
  };
  useLayoutEffect(() => {
    if (expanded && search.current && (initialKey || !matchMedia("(pointer: coarse)").matches)) {
      search.current.focus({ preventScroll: true });
    }
  }, [expanded, initialKey]);
  useLayoutEffect(() => {
    if (!expanded) return;
    const root = list.current, marker = highlight.current;
    const row = root?.querySelector<HTMLElement>('[data-cursor="true"]');
    if (!root || !marker || !row) return;
    const y = row.offsetTop;
    marker.style.transform = "translateY(" + y + "px)";
    marker.style.height = row.offsetHeight + "px";
    if (!activeByMouse.current) {
      if (y < root.scrollTop) root.scrollTop = y;
      else if (y + row.offsetHeight > root.scrollTop + root.clientHeight) {
        root.scrollTop = y + row.offsetHeight - root.clientHeight;
      }
    }
    anchor.setAttribute("aria-activedescendant", row.id);
    return () => { anchor.removeAttribute("aria-activedescendant"); };
  }, [expanded, anchor, active, filter, choices.length]);

  const onKey = (event: KeyboardEvent) => {
    const key = event.key;
    const typing = event.target instanceof HTMLInputElement;
    if (event.metaKey || event.ctrlKey) return;
    const consume = () => { event.preventDefault(); event.stopPropagation(); };
    if (key === "Enter" || (key === " " && !typing)) {
      if (active >= 0 || !suggests) { consume(); commit(active); }
      else close();
      return;
    }
    const edge = key === "Home" || key === "End";
    if (Object.hasOwn(arrows, key) || (edge && !typing)) {
      consume();
      if (!enabled.length) return;
      const start = current < 0 ? enabled.findIndex(item => item.index === active) : current;
      const step = arrows[key] ?? 0;
      const target = edge ? (key === "Home" ? 0 : enabled.length - 1)
        : start < 0 ? (step > 0 ? 0 : enabled.length - 1)
        : Math.min(enabled.length - 1, Math.max(0, start + step));
      setActive(enabled[target]?.index ?? -1);
      return;
    }
    if (typing || !printable(event)) return;
    consume();
    if (search.current) {
      search.current.focus({ preventScroll: true });
      setFilter(old => old + key);
      setActive(-1);
    } else {
      const now = performance.now();
      const value = normalize(key);
      const prefix = (now - typeAhead.current.time < 650 ? typeAhead.current.query : "") + value;
      const rotated = [...enabled.slice(current + 1), ...enabled.slice(0, current + 1)];
      const hit = rotated.find(item => normalize(item.text).startsWith(prefix));
      typeAhead.current = { time: now, query: hit ? prefix : value };
      const match = hit ?? rotated.find(item => normalize(item.text).startsWith(value));
      if (match) setActive(match.index);
    }
  };

  return <PickerLayer anchor={anchor} expanded={expanded} close={close} finish={finish}
    onKey={onKey} kind={suggests ? "suggestions" : "options"}>
    {searchable && <div className="jd-choice-search">
      <WorkIcon name="search" size={17} />
      <input ref={search} aria-label={"筛选" + name} placeholder="搜索选项" autoComplete="off"
        type="search" value={filter} aria-controls={id}
        aria-activedescendant={active < 0 ? undefined : optionId(active)}
        onChange={event => { setFilter(event.target.value); setActive(-1); }} />
    </div>}
    <div className="jd-choices" role="listbox" id={id} ref={list} aria-label={name + "选项"} data-picker-scroll="">
      <div ref={highlight} className="jd-choice-highlight" aria-hidden="true" hidden={active < 0} />
      {visible.map((item, i) => <Fragment key={item.index}>
        {item.group && item.group !== visible[i - 1]?.group &&
          <div className="jd-choice-group" aria-hidden="true">{item.group}</div>}
        <div role="option" id={optionId(item.index)} aria-disabled={item.disabled || undefined}
          aria-selected={selected === item.index} data-cursor={active === item.index}
          aria-label={item.group ? item.group + "，" + item.text : undefined}
          className="jd-choice" onPointerMove={event => {
            if (event.pointerType === "mouse" && !item.disabled && active !== item.index) setActive(item.index, true);
          }} onClick={() => commit(item.index)}>
          {item.value && anchor.hasAttribute("data-status") && <i data-status={item.value} className="jd-choice-dot" />}
          <span>{item.text}</span>
          {selected === item.index && <b aria-hidden="true"><WorkIcon name="check" size={14} /></b>}
        </div>
      </Fragment>)}
    </div>
    {!visible.length && <div role="status" className="jd-choice-note">没有匹配的选项</div>}
    {!query && hint && choices.length === 1 && <div className="jd-choice-note">{hint}</div>}
  </PickerLayer>;
}

type SelectProps = Omit<ComponentPropsWithRef<"select">, "multiple" | "size"> & { emptyHint?: string };

/** Keep native labels, form validation, change events, refs and progressive enhancement.
 * Do not mount a menu or duplicate option data for every cell in a long table. */
export function SelectField({ emptyHint, onMouseDown, onClick, onKeyDown, ...props }: SelectProps) {
  const { id, visit, open, expanded, close, finish } = usePicker<HTMLSelectElement>();
  const field = visit?.anchor;
  const [, invalidateOptions] = useState(0);
  useLayoutEffect(() => {
    if (!expanded || !field) return;
    const update = () => {
      if (field.matches(":disabled")) close();
      else invalidateOptions(value => value + 1);
    };
    const observer = new MutationObserver(update);
    observer.observe(field, { childList: true, characterData: true, subtree: true,
      attributeFilter: ["label", "value", "disabled", "hidden", "selected"] });
    field.addEventListener("change", update);
    return () => { observer.disconnect(); field.removeEventListener("change", update); };
  }, [expanded, field, close]);
  return <>
    <select {...props} data-jd-select="" aria-expanded={expanded} aria-haspopup="listbox"
      aria-controls={expanded ? id : undefined}
      onMouseDown={event => {
        onMouseDown?.(event);
        if (event.button !== 0 || event.defaultPrevented) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
      }}
      onClick={event => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (expanded) close();
        else open(event.currentTarget);
      }}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.ctrlKey || event.metaKey) return;
        if (!["Enter", " ", "ArrowDown", "ArrowUp", "Home", "End", "F4"].includes(event.key) && !printable(event)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!expanded) open(event.currentTarget, event.key === " " || event.altKey ? "" : event.key);
      }} />
    {field && <ChoicePanel anchor={field} id={id} expanded={expanded} initialKey={visit.initialKey}
      choices={optionsOf(field)} selected={field.selectedIndex} hint={emptyHint} close={close} finish={finish}
      onCommit={index => {
        if (index === field.selectedIndex || field.disabled || !field.options[index] || field.options[index].matches(":disabled")) return;
        field.selectedIndex = index;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      }} />}
  </>;
}
