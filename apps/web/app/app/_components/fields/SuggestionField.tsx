"use client";

import { useRef, useState, type ComponentPropsWithRef } from "react";
import { ChoicePanel } from "./SelectField";
import { usePicker, writeInput } from "./PickerLayer";

/** Free text always wins until the person explicitly chooses a suggestion. */
export function SuggestionField({ suggestions, onChange, onKeyDown, onFocus, onClick, ...props }:
  Omit<ComponentPropsWithRef<"input">, "list"> & { suggestions?: readonly string[] }) {
  const { id, visit, open, expanded, close, finish } = usePicker<HTMLInputElement>();
  const [filter, setFilter] = useState("");
  const selecting = useRef(false);
  const query = filter.trim().normalize("NFKC").toLocaleLowerCase();
  const results = (suggestions ?? []).filter(label => label.normalize("NFKC").toLocaleLowerCase().includes(query));
  const shown = expanded && results.length > 0;
  const reveal = (input: HTMLInputElement) => {
    if (selecting.current || !suggestions?.length) return;
    setFilter("");
    open(input);
  };
  if (!suggestions?.length) return <input {...props} onClick={onClick} onChange={onChange} onKeyDown={onKeyDown} onFocus={onFocus} />;
  return <>
    <input {...props} autoComplete="off" role="combobox" aria-autocomplete="list"
      aria-expanded={shown} aria-controls={shown ? id : undefined}
      onClick={event => { onClick?.(event); if (!shown) reveal(event.currentTarget); }}
      onFocus={event => { onFocus?.(event); reveal(event.currentTarget); }}
      onKeyDown={event => {
        if (!shown && !event.nativeEvent.isComposing && ["ArrowDown","ArrowUp"].includes(event.key)) {
          event.preventDefault();
          setFilter("");
          open(event.currentTarget, event.key);
        } else onKeyDown?.(event);
      }}
      onChange={event => {
        if (!selecting.current) {
          setFilter(event.currentTarget.value);
          open(event.currentTarget);
        }
        onChange?.(event);
      }} />
    {visit && results.length > 0 && <ChoicePanel anchor={visit.anchor} id={id} initialKey={visit.initialKey} inputFilter={filter}
      expanded={expanded} finish={finish} close={close} selected={results.indexOf(String(props.value ?? ""))}
      choices={results.map((text, index) => ({ text, index }))}
      onCommit={index => {
        const text = results[index];
        if (text === undefined) return;
        selecting.current = true;
        try { writeInput(visit.anchor, text); }
        finally { selecting.current = false; }
      }}/>}
  </>;
}
