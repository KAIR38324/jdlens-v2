"use client";

/**
 * F10 日历视图：月（7×N 网格，周一起始）/周/日三种模式（持久化在 calendar
 * ViewConfig 的 filters["cal.mode"] 与 calendarRange）。
 * 每天渲染：投递日（appliedAt ?? createdAt）、嵌入事件中的笔试/面试/跟进/
 * Offer（颜色按事件类型固定）、下一步条目（按 nextStepType 着色）。
 * 点击空白日期格 → 设定下一步对话框；点击事件 chip → 打开详情侧栏（?id=）。
 */
import { useMemo } from "react";
import type { Application, ViewConfig } from "@jdlens/contract-client/generated";
import { APPLICATION_EVENT_TYPE_LABELS, nextStepTypeLabel } from "@jdlens/domain";
import { EVENT_TYPE_COLOR, NEXT_STEP_COLOR } from "../_lib/view-config";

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
  const today = new Date().toISOString().slice(0, 10);
  const anchor = row.calendarRange?.startDate ?? `${today.slice(0, 7)}-01`;

  const cells = useMemo(() => {
    if (mode === "month") return monthCells(anchor);
    if (mode === "week") {
      const date = parseDay(anchor);
      const monday = addDays(anchor, -((date.getUTCDay() + 6) % 7));
      return Array.from({ length: 7 }, (_, index) => ({ day: addDays(monday, index), inMonth: true }));
    }
    return [{ day: anchor, inMonth: true }];
  }, [mode, anchor]);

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
      const appliedDay = (app.appliedAt ?? app.meta.createdAt).slice(0, 10);
      push(appliedDay, { appId: app.meta.id, label: `投递：${name}`, color: "var(--info)" });
      for (const event of app.events) {
        if (event.type === "assessment" || event.type === "interview" || event.type === "follow_up" || event.type === "offer") {
          push(event.occurredAt.slice(0, 10), {
            appId: app.meta.id,
            label: `${APPLICATION_EVENT_TYPE_LABELS[event.type]}：${event.title || name}`,
            color: EVENT_TYPE_COLOR[event.type],
          });
        }
      }
      if (app.nextStepAt) {
        push(app.nextStepAt.slice(0, 10), {
          appId: app.meta.id,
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
        startDate: mode === "month" ? `${today.slice(0, 7)}-01` : today,
        endDate: mode === "day" ? today : addDays(today, 41),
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
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <div role="group" aria-label="日历模式" className="flex rounded-[var(--radius)] border border-hairline">
          {(Object.keys(MODE_LABELS) as CalendarMode[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              className={`px-3 py-1 text-sm ${mode === item ? "bg-[var(--accent-wash)] font-medium" : "text-ink-soft"}`}
              onClick={() =>
                onRowChange((current) => ({ ...current, filters: { ...current.filters, "cal.mode": item } }))
              }
            >
              {MODE_LABELS[item]}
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
        <h2 className="ml-2 font-display text-lg font-semibold">{heading}</h2>
      </div>

      <div role="grid" aria-label="投递日历" className={`grid gap-px overflow-hidden rounded-[var(--radius)] border border-hairline bg-hairline ${mode === "day" ? "grid-cols-1" : "grid-cols-7"}`}>
        {mode !== "day"
          ? WEEKDAY_LABELS.map((label) => (
              <div key={label} role="columnheader" className="bg-surface px-2 py-1 text-center text-xs text-ink-soft">
                周{label}
              </div>
            ))
          : null}
        {cells.map((cell) => {
          const entries = entriesByDay.get(cell.day) ?? [];
          return (
            <div
              key={cell.day}
              role="gridcell"
              className={`min-h-24 bg-surface p-1.5 ${cell.inMonth ? "" : "opacity-50"} ${cell.day === today ? "outline-2 outline-accent" : ""}`}
            >
              <button
                type="button"
                aria-label={`${cell.day}：设定下一步`}
                title="点击为此日期设定下一步"
                className="block w-full text-left text-xs text-ink-soft hover:text-ink"
                onClick={() => onCreateNextStep(cell.day)}
              >
                {Number(cell.day.slice(8, 10))} 日
              </button>
              <ul className="mt-1 space-y-0.5">
                {entries.map((entry, index) => (
                  <li key={`${entry.appId}:${index}`}>
                    <button
                      type="button"
                      className="block w-full truncate rounded px-1 text-left text-xs hover:bg-[var(--accent-wash)]"
                      style={{ borderLeft: `2px solid ${entry.color}` }}
                      onClick={event => onOpenDetail(entry.appId, event.currentTarget)}
                    >
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {apps.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">当前筛选下没有投递，日历为空；调整筛选或新增投递后此处会显示投递日与事件。</p>
      ) : null}
    </div>
  );
}
