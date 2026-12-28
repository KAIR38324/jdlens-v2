"use client";

import { useState, type ComponentPropsWithRef } from "react";
import { WorkIcon } from "../WorkIcon";
import { fieldLabel, PickerLayer, usePicker, writeInput } from "./PickerLayer";

const pad = (n: number) => String(n).padStart(2, "0");
const dateString = (d: Date) => String(d.getFullYear()).padStart(4, "0") + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const calendarDate = (str: string) => new Date(str + "T12:00:00");
const shiftDays = (d: Date, offset: number) => {
  const result = new Date(d);
  result.setDate(result.getDate() + offset);
  return result;
};
const shiftMonths = (d: Date, offset: number) => {
  const start = new Date(d);
  start.setDate(1);
  start.setMonth(start.getMonth() + offset);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1, 0);
  start.setDate(Math.min(end.getDate(), d.getDate()));
  return start;
};

function Calendar({ anchor, expanded, id, close, finish }: {
  anchor: HTMLInputElement; expanded: boolean; id: string; close: () => void; finish: () => void;
}) {
  const today = dateString(new Date());
  const valid = (day: string) => (!anchor.min || day >= anchor.min) && (!anchor.max || day <= anchor.max);
  const [cursor, setCursor] = useState(() => calendarDate(anchor.value || (valid(today) ? today : anchor.min || anchor.max)));
  const [months, setMonths] = useState(false);
  const date = dateString(cursor);
  const month = cursor.getMonth();
  const start = shiftDays(cursor, 1 - cursor.getDate());
  const first = shiftDays(start, -((start.getDay() + 6) % 7));
  const commit = (value: string) => {
    if (!expanded || (value && !valid(value))) return;
    anchor.focus({ preventScroll: true });
    close();
    writeInput(anchor, value);
  };
  const chooseMonth = (n: number) => { setCursor(shiftMonths(cursor, n - month)); setMonths(false); };
  const onKey = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const offset: Record<string, number> = { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 };
    if (Object.hasOwn(offset, event.key)) {
      const step = offset[event.key] ?? 0;
      setCursor(months ? shiftMonths(cursor, Math.abs(step) === 7 ? Math.sign(step) * 3 : step) : shiftDays(cursor, step));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      setCursor(shiftMonths(cursor, (event.key === "PageUp" ? -1 : 1) * (months || event.shiftKey ? 12 : 1)));
    } else if (event.key === "Home" || event.key === "End") {
      const jump = (cursor.getDay() + 6) % 7;
      setCursor(shiftDays(cursor, event.key === "Home" ? -jump : 6 - jump));
    } else if (event.key === "Enter" || event.key === " ") {
      if (months) setMonths(false);
      else commit(date);
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };
  return <PickerLayer kind="calendar" anchor={anchor} expanded={expanded} onKey={onKey} close={close} finish={finish}>
    <div id={id} role="dialog" aria-label={fieldLabel(anchor) + "日历"} className="jd-date-panel" data-picker-scroll="">
      <div className="jd-date-nav">
        <button type="button" tabIndex={-1} aria-label={months ? "上一年" : "上个月"} onClick={() => setCursor(shiftMonths(cursor, months ? -12 : -1))}><WorkIcon name="left" size={16}/></button>
        <button type="button" tabIndex={-1} aria-pressed={months} onClick={() => setMonths(!months)}>
          {cursor.getFullYear()} 年{!months && " " + (month + 1) + " 月"}<WorkIcon name={months ? "up" : "down"} size={15}/>
        </button>
        <button type="button" tabIndex={-1} aria-label={months ? "下一年" : "下个月"} onClick={() => setCursor(shiftMonths(cursor, months ? 12 : 1))}><WorkIcon name="right" size={16}/></button>
      </div>
      <span className="sr-only" aria-live="polite">{date}</span>
      {months ? <div className="jd-date-months" key={cursor.getFullYear()}>
        {Array.from({length:12}, (_, n) => <button type="button" tabIndex={-1} key={n} data-cursor={month === n}
          onClick={() => chooseMonth(n)}>{n + 1} 月</button>)}
      </div> : <div className="jd-date-grid" key={date.slice(0, 7)}>
        {["一","二","三","四","五","六","日"].map(week => <span key={week}>{week}</span>)}
        {Array.from({ length: 42 }, (_, n) => {
          const d = shiftDays(first, n);
          const day = dateString(d);
          return <button type="button" key={day} tabIndex={-1} aria-label={day} aria-pressed={day === anchor.value}
            aria-current={day === today ? "date" : undefined} disabled={!valid(day)}
            data-other={d.getMonth() !== month} data-cursor={day === date} onClick={() => commit(day)}>{d.getDate()}</button>;
        })}
      </div>}
      <div className="jd-date-actions">
        <button type="button" tabIndex={-1} onClick={() => commit("")} disabled={!anchor.value}>清空</button>
        <button type="button" tabIndex={-1} onClick={() => commit(today)} disabled={!valid(today)}>今天</button>
      </div>
    </div>
  </PickerLayer>;
}

export function DateField({ onClick, onKeyDown, onMouseDown, ...props }: Omit<ComponentPropsWithRef<"input">,"type">) {
  const { id, visit, open, expanded, close, finish } = usePicker<HTMLInputElement>();
  return <>
    <input {...props} type="date" data-jd-date="" data-empty={!props.value}
      aria-haspopup="dialog" aria-controls={expanded ? id : undefined}
      onMouseDown={event => {
        onMouseDown?.(event);
        if (!event.defaultPrevented && event.button === 0) {
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
        }
      }}
      onClick={event => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (expanded) close(); else open(event.currentTarget);
      }}
      onKeyDown={event => {
        if (!expanded && (event.key === " " || (event.key === "ArrowDown" && event.altKey) || event.key === "F4")) {
          event.preventDefault(); event.stopPropagation(); open(event.currentTarget);
        } else onKeyDown?.(event);
      }} />
    {visit && <Calendar id={id} anchor={visit.anchor} expanded={expanded} close={close} finish={finish}/>}
  </>;
}
