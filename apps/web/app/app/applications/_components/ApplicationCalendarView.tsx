"use client";

/**
 * F10 日历视图：月（7×N 网格，周一起始）/周/日三种模式（持久化在 calendar
 * ViewConfig 的 filters["cal.mode"] 与 calendarRange）。
 * 每天渲染：投递日（appliedAt ?? createdAt）、嵌入事件中的笔试/面试/跟进/
 * Offer（颜色按事件类型固定）、下一步条目（按 nextStepType 着色）。
 * 点击空白日期格 → 设定下一步对话框；点击事件 chip → 打开详情侧栏（?id=）。
 */
import { useMemo, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { Application, ViewConfig } from "@jdlens/contract-client/generated";
import { APPLICATION_EVENT_TYPE_LABELS, nextStepTypeLabel } from "@jdlens/domain";
import { EVENT_TYPE_COLOR, NEXT_STEP_COLOR } from "../_lib/view-config";
import { SelectionMark } from "../../_components/SelectionMark";

type CalendarMode = "month" | "week" | "day";

const MODE_LABELS: Readonly<Record<CalendarMode, string>> = {
  month: "月",
  week: "周",
  day: "日",
};

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"] as const;

interface DayEntry {
  appId: string;
  label: string;
  company: string;
  kind: string;
  color: string;
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

function addDays(day: string, amount: number): string {
  return toDay(new Date(parseDay(day).getTime() + amount * 24 * 60 * 60 * 1000));
}

/** 月视图网格：覆盖 anchor 所在月的周一起始单元格（YYYY-MM-DD + 是否当月）。 */
function monthCells(anchor: string): { day: string; inMonth: boolean }[] {
  const month = anchor.slice(0, 7);
  const first = `${month}-01`;
  const firstDate = parseDay(first);
  const mondayOffset = (firstDate.getUTCDay() + 6) % 7;
  const gridStart = addDays(first, -mondayOffset);
  const cells: { day: string; inMonth: boolean }[] = [];
  let cursor = gridStart;
  // 至少覆盖整月，且行数为整周。
  while (cells.length === 0 || cursor.slice(0, 7) <= month || cells.length % 7 !== 0) {
    cells.push({ day: cursor, inMonth: cursor.slice(0, 7) === month });
    cursor = addDays(cursor, 1);
  }
  return cells;
}

function readMode(row: ViewConfig): CalendarMode {
  const raw = row.filters["cal.mode"];
  return raw === "week" || raw === "day" ? raw : "month";
}

function DayEntries({ entries, onOpen }: {
  entries: DayEntry[];
  onOpen: (id: string, trigger: HTMLElement) => void;
}) {
  const [limit, setLimit] = useState(3);
  if (!entries.length) return null;
  const remaining = entries.length - limit;
  return (
    <>
      <ul>
        {entries.slice(0, limit).map((entry, index) => (
          <li key={`${entry.appId}:${index}`}>
            <button type="button" className="desk-calendar-event" title={entry.label} aria-label={entry.label}
              style={{ "--event-ink": entry.color } as CSSProperties} onClick={event => onOpen(entry.appId, event.currentTarget)}>
              <span>{entry.label}</span>
              <span aria-hidden="true">
                <b>{entry.company}</b>
                {entry.kind}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {entries.length > 3 && (
        <button type="button" className="desk-calendar-more" aria-expanded={limit > 3}
          aria-label={remaining > 0 ? `还有 ${remaining} 项，显示更多日程` : "收起日程"}
          onClick={() => setLimit(remaining > 0 ? limit + 20 : 3)}>
          {remaining > 0 ? `+${remaining}` : "收起"}
        </button>
      )}
    </>
  );
}

export function ApplicationCalendarView({
  apps,
  row,
  onRowChange,
  onOpenDetail,
  onCreateNextStep,
}: {
  apps: readonly Application[];
  row: ViewConfig;
  onRowChange: (updater: (row: ViewConfig) => ViewConfig) => void;
  onOpenDetail: (id: string, trigger: HTMLElement) => void;
  onCreateNextStep: (date: string) => void;
}) {
  const mode = readMode(row);
  // "Today" follows the same device date as the overview. Stored date keys stay unchanged.
  const now = new Date();
  const today = toDay(new Date(now.getTime() - now.getTimezoneOffset() * 60_000));
  const anchor = row.calendarRange?.startDate ?? today;
  const [cursor, setCursor] = useState<string | null>(null);

  const cells = useMemo(() => {
    if (mode === "month") return monthCells(anchor);
    if (mode === "week") {
      const date = parseDay(anchor);
      const monday = addDays(anchor, -((date.getUTCDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, index) => ({ day: addDays(monday, index), inMonth: true }));
    }
    return [{ day: anchor, inMonth: true }];
  }, [mode, anchor]);

  // Only one date is in the tab order. Event controls keep their native tab stops.
  const tabDay = cells.find(cell => cell.day === cursor)?.day
    ?? cells.find(cell => cell.day === today)?.day
    ?? cells.find(cell => cell.inMonth)?.day ?? cells[0]!.day;
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.altKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
    const start = index - index % 7;
    const targets: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, ArrowUp: index - 7, ArrowDown: index + 7,
      Home: event.ctrlKey ? 0 : start, End: event.ctrlKey ? cells.length - 1 : start + 6,
    };
    const target = targets[event.key];
    if (target === undefined || (event.ctrlKey && event.key.startsWith("Arrow"))) return;
    event.preventDefault();
    event.currentTarget.closest('[role="grid"]')?.querySelectorAll<HTMLButtonElement>(".desk-calendar-date")[target]?.focus();
  };

  const entriesByDay = useMemo(() => {
    const map = new Map<string, DayEntry[]>();
    const push = (day: string | null, entry: DayEntry) => {
      if (!day) return;
      const list = map.get(day);
      if (list) list.push(entry);
      else map.set(day, [entry]);
    };
    for (const app of apps) {
      const name = `${app.company} · ${app.position}`;
      const identity = { appId: app.meta.id, company: Array.from(app.company || app.position).slice(0, 2).join("") };
      const appliedDay = (app.appliedAt ?? app.meta.createdAt).slice(0, 10);
      push(appliedDay, { ...identity, kind: "投递", label: `投递：${name}`, color: "var(--info)" });
      for (const event of app.events) {
        if (event.type === "assessment" || event.type === "interview" || event.type === "follow_up" || event.type === "offer") {
          push(event.occurredAt.slice(0, 10), {
            ...identity, kind: APPLICATION_EVENT_TYPE_LABELS[event.type],
            label: `${APPLICATION_EVENT_TYPE_LABELS[event.type]}：${event.title || name}`,
            color: EVENT_TYPE_COLOR[event.type],
          });
        }
      }
      if (app.nextStepAt) {
        push(app.nextStepAt.slice(0, 10), {
          ...identity, kind: "待办",
          label: `下一步（${nextStepTypeLabel(app.nextStepType)}）：${name}`,
          color: NEXT_STEP_COLOR[app.nextStepType ?? "follow_up"] ?? "var(--accent)",
        });
      }
    }
    return map;
  }, [apps]);

  const shift = (direction: -1 | 1) => {
    onRowChange((current) => {
      const base = current.calendarRange?.startDate ?? anchor;
      let nextStart: string;
      if (mode === "month") {
        const date = parseDay(base);
        const shifted = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + direction, 1));
        nextStart = toDay(shifted);
      } else if (mode === "week") {
        nextStart = addDays(base, direction * 7);
      } else {
        nextStart = addDays(base, direction);
      }
      const end = mode === "day" ? nextStart : addDays(nextStart, mode === "week" ? 6 : 41);
      return { ...current, calendarRange: { startDate: nextStart, endDate: end } };
    });
  };

  const goToday = () => {
    onRowChange((current) => ({
      ...current,
      calendarRange: {
        startDate: today,
        endDate: mode === "day" ? today : addDays(today, mode === "week" ? 6 : 41),
      },
    }));
  };

  const heading =
    mode === "month"
      ? `${anchor.slice(0, 4)} 年 ${Number(anchor.slice(5, 7))} 月`
      : mode === "week"
        ? `${cells[0]!.day} ~ ${cells[6]!.day}`
        : anchor;

  return (
    <div className="desk-calendar" data-mode={mode}>
      <div className="desk-calendar-toolbar">
        <div role="group" aria-label="日历模式" className="jd-collection-segments desk-calendar-modes">
          {(Object.keys(MODE_LABELS) as CalendarMode[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              className="jd-collection-segment"
              onClick={() =>
                onRowChange((current) => ({ ...current, filters: { ...current.filters, "cal.mode": item } }))
              }
            >
              <SelectionMark active={mode === item} />{MODE_LABELS[item]}
            </button>
          ))}
        </div>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={() => shift(-1)}>
          上一{MODE_LABELS[mode]}
        </button>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={goToday}>
          今天
        </button>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={() => shift(1)}>
          下一{MODE_LABELS[mode]}
        </button>
        <h2 aria-live="polite">{heading}</h2>
      </div>

      <div role="grid" aria-label="投递日历">
        {mode !== "day" && (
          <div role="row">
            {WEEKDAY_LABELS.map(label => <div key={label} role="columnheader">周{label}</div>)}
          </div>
        )}
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => (
          <div key={cells[week * 7]!.day} role="row">
            {cells.slice(week * 7, week * 7 + 7).map((cell, offset) => (
              <div key={cell.day} role="gridcell" data-outside={!cell.inMonth || undefined}>
                <button
                  type="button"
                  aria-label={`${cell.day}：设定下一步`}
                  aria-current={cell.day === today ? "date" : undefined}
                  title={`${cell.day} · 设定下一步`}
                  className="desk-calendar-date"
                  tabIndex={cell.day === tabDay ? 0 : -1}
                  onFocus={() => setCursor(cell.day)}
                  onKeyDown={event => moveFocus(event, week * 7 + offset)}
                  onClick={() => onCreateNextStep(cell.day)}
                >
                  <span>{Number(cell.day.slice(8))}</span>
                </button>
                <DayEntries entries={entriesByDay.get(cell.day) ?? []} onOpen={onOpenDetail} />
              </div>
            ))}
          </div>
        ))}
      </div>

      {apps.length === 0 && (
        <p className="mt-3 text-sm text-ink-soft">暂无日程。新增投递或调整筛选后，这里会显示投递日期和跟进安排。</p>
      )}
    </div>
  );
}
