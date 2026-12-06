"use client";

/**
 * F10 工具栏：搜索、筛选（状态/来源/公司/标签/优先级/日期范围/自定义字段）、
 * 包含已归档开关、活动筛选 chips、视图切换 tabs、新增投递、自定义字段管理、
 * 提醒入口。查询对象只有一份，由父组件持有 —— 切换视图不触碰筛选（AC01）。
 */
import { useId, useMemo, useRef, useState } from "react";
import type { Application } from "@jdlens/contract-client/generated";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  CUSTOM_FIELD_TYPE_LABELS,
  type ApplicationDateField,
  type ApplicationQuery,
  type ApplicationStatus,
  type CustomFieldDef,
} from "@jdlens/domain";
import { inputClassName } from "../../_components/Field";
import { CollectionSearch, CollectionTabs } from "../../_components/CollectionChrome";
import { WorkIcon, type WorkIconName } from "../../_components/WorkIcon";
import { APPLICATION_VIEW_LABELS, APPLICATION_VIEW_TYPES, PRIORITY_LABELS, type ApplicationViewType } from "../_lib/view-config";

const VIEW_ICONS: Readonly<Record<ApplicationViewType, WorkIconName>> = {
  table: "list", board: "applications", calendar: "calendar", statistics: "chart",
};
const VIEW_TABS = APPLICATION_VIEW_TYPES.map(value => ({
  value, label: APPLICATION_VIEW_LABELS[value], icon: VIEW_ICONS[value],
}));

const DATE_FIELD_LABELS: Readonly<Record<ApplicationDateField, string>> = {
  appliedAt: "投递时间",
  nextStepAt: "下一步时间",
  updatedAt: "更新时间",
  createdAt: "创建时间",
};

const PRIORITY_ORDER = ["high", "medium", "low", "unknown"] as const;

function toggleInList<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function ApplicationsToolbar({
  query,
  onQueryChange,
  applications,
  defs,
  activeView,
  onViewChange,
  resultCount,
  panelId,
}: {
  query: ApplicationQuery;
  onQueryChange: (query: ApplicationQuery) => void;
  applications: readonly Application[];
  defs: readonly CustomFieldDef[];
  activeView: ApplicationViewType;
  onViewChange: (view: ApplicationViewType) => void;
  resultCount: number;
  panelId: string;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const filterTrigger = useRef<HTMLButtonElement>(null);

  const sourceOptions = useMemo(
    () => [...new Set(applications.map((app) => app.source).filter((source): source is string => source !== null))].sort(),
    [applications],
  );
  const companyOptions = useMemo(
    () => [...new Set(applications.map((app) => app.company))].sort(),
    [applications],
  );
  const tagOptions = useMemo(
    () => [...new Set(applications.flatMap((app) => app.tags))].sort(),
    [applications],
  );

  /** 活动筛选 chips：每一项都可单独清除。 */
  const chips = useMemo(() => {
    const list: { key: string; label: string; clear: () => void }[] = [];
    for (const status of query.statuses) {
      list.push({
        key: `status:${status}`,
        label: `状态：${APPLICATION_STATUS_LABELS[status]}`,
        clear: () => onQueryChange({ ...query, statuses: query.statuses.filter((item) => item !== status) }),
      });
    }
    for (const source of query.sources) {
      list.push({
        key: `source:${source}`,
        label: `来源：${source}`,
        clear: () => onQueryChange({ ...query, sources: query.sources.filter((item) => item !== source) }),
      });
    }
    for (const company of query.companies) {
      list.push({
        key: `company:${company}`,
        label: `公司：${company}`,
        clear: () => onQueryChange({ ...query, companies: query.companies.filter((item) => item !== company) }),
      });
    }
    for (const tag of query.tags) {
      list.push({
        key: `tag:${tag}`,
        label: `标签：${tag}`,
        clear: () => onQueryChange({ ...query, tags: query.tags.filter((item) => item !== tag) }),
      });
    }
    for (const priority of query.priorities) {
      list.push({
        key: `priority:${priority}`,
        label: `优先级：${PRIORITY_LABELS[priority]}`,
        clear: () => onQueryChange({ ...query, priorities: query.priorities.filter((item) => item !== priority) }),
      });
    }
    if (query.dateFrom !== null || query.dateTo !== null) {
      list.push({
        key: "date",
        label: `${DATE_FIELD_LABELS[query.dateField]}：${query.dateFrom ?? "…"} ~ ${query.dateTo ?? "…"}`,
        clear: () => onQueryChange({ ...query, dateFrom: null, dateTo: null }),
      });
    }
    for (const filter of query.customFieldFilters) {
      const def = defs.find((item) => item.key === filter.key);
      list.push({
        key: `cf:${filter.key}:${filter.op}:${String(filter.value ?? "")}`,
        label: `${def?.label ?? filter.key}：${filter.op === "set" ? "已填写" : filter.op === "unset" ? "未填写" : String(filter.value ?? "")}`,
        clear: () =>
          onQueryChange({
            ...query,
            customFieldFilters: query.customFieldFilters.filter((item) => item !== filter),
          }),
      });
    }
    if (query.includeArchived) {
      list.push({
        key: "archived",
        label: "包含已归档",
        clear: () => onQueryChange({ ...query, includeArchived: false }),
      });
    }
    return list;
  }, [query, defs, onQueryChange]);

  const multiCheckGroup = (
    legend: string,
    options: readonly string[],
    selected: readonly string[],
    onToggle: (value: string) => void,
    labelOf: (value: string) => string = (value) => value,
  ) => (
    <fieldset>
      <legend className="text-xs font-medium text-ink-soft">{legend}</legend>
      <div className="mt-1 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
        {options.length === 0 ? (
          <span className="text-xs text-ink-soft">暂无可选项</span>
        ) : (
          options.map((option) => (
            <label
              key={option}
              className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs ${
                selected.includes(option) ? "border-accent bg-[var(--accent-wash)]" : "border-hairline"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={selected.includes(option)}
                onChange={() => onToggle(option)}
              />
              {labelOf(option)}
            </label>
          ))
        )}
      </div>
    </fieldset>
  );

  return (
    <div>
      <div className="jd-collection-tabrow">
        <CollectionTabs label="视图切换" options={VIEW_TABS} active={activeView} onChange={onViewChange} panelId={panelId} />
      </div>
      <div className="jd-collection-toolbar">
        <CollectionSearch label="搜索投递" placeholder="公司或职位" value={query.search}
          onChange={value => onQueryChange({ ...query, search: value })} />
        <button
          type="button"
          className="jd-work-button"
          aria-expanded={filtersOpen} aria-controls={filtersOpen ? filtersId : undefined}
          ref={filterTrigger}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <WorkIcon name="filter" />筛选{chips.length > 0 ? `（${chips.length}）` : ""}
        </button>
        <span className="jd-collection-result" role="status">共 {resultCount} 条</span>
      </div>

      {filtersOpen ? <div id={filtersId}
        className="jd-application-filters space-y-4 rounded-[var(--radius)] border border-hairline bg-surface p-4"
        onKeyDown={event => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          setFiltersOpen(false);
          filterTrigger.current?.focus({ preventScroll: true });
        }}>
          <div className="grid gap-4 md:grid-cols-2">
            {multiCheckGroup(
              "状态",
              APPLICATION_STATUSES,
              query.statuses,
              (value) => onQueryChange({ ...query, statuses: toggleInList(query.statuses, value as ApplicationStatus) }),
              (value) => APPLICATION_STATUS_LABELS[value as ApplicationStatus],
            )}
            {multiCheckGroup("来源", sourceOptions, query.sources, (value) =>
              onQueryChange({ ...query, sources: toggleInList(query.sources, value) }),
            )}
            {multiCheckGroup("公司", companyOptions, query.companies, (value) =>
              onQueryChange({ ...query, companies: toggleInList(query.companies, value) }),
            )}
            {multiCheckGroup("标签", tagOptions, query.tags, (value) =>
              onQueryChange({ ...query, tags: toggleInList(query.tags, value) }),
            )}
            {multiCheckGroup(
              "优先级",
              PRIORITY_ORDER,
              query.priorities,
              (value) => onQueryChange({ ...query, priorities: toggleInList(query.priorities, value as Application["priority"]) }),
              (value) => PRIORITY_LABELS[value as Application["priority"]],
            )}
            <fieldset>
              <legend className="text-xs font-medium text-ink-soft">日期范围</legend>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <select
                  aria-label="日期字段"
                  className={`${inputClassName} w-32`}
                  value={query.dateField}
                  onChange={(event) =>
                    onQueryChange({ ...query, dateField: event.target.value as ApplicationDateField })
                  }
                >
                  {(Object.keys(DATE_FIELD_LABELS) as ApplicationDateField[]).map((field) => (
                    <option key={field} value={field}>
                      {DATE_FIELD_LABELS[field]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label="开始日期"
                  className={`${inputClassName} w-40`}
                  value={query.dateFrom ?? ""}
                  onChange={(event) => onQueryChange({ ...query, dateFrom: event.target.value || null })}
                />
                <span className="text-xs text-ink-soft">至</span>
                <input
                  type="date"
                  aria-label="结束日期"
                  className={`${inputClassName} w-40`}
                  value={query.dateTo ?? ""}
                  onChange={(event) => onQueryChange({ ...query, dateTo: event.target.value || null })}
                />
              </div>
            </fieldset>
          </div>

          {defs.filter((def) => def.type === "select" || def.type === "checkbox" || def.type === "text").length > 0 ? (
            <fieldset>
              <legend className="text-xs font-medium text-ink-soft">自定义字段筛选</legend>
              <div className="mt-1 space-y-2">
                {defs
                  .filter((def) => def.type === "select" || def.type === "checkbox" || def.type === "text")
                  .map((def) => {
                    const active = query.customFieldFilters.find((filter) => filter.key === def.key);
                    return (
                      <div key={def.key} className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="w-28 shrink-0 text-xs">
                          {def.label}
                          <span className="ml-1 text-ink-soft">（{CUSTOM_FIELD_TYPE_LABELS[def.type]}）</span>
                        </span>
                        {def.type === "select" ? (
                          <select
                            aria-label={`${def.label}筛选`}
                            className={`${inputClassName} w-40`}
                            value={active?.op === "eq" ? String(active.value ?? "") : ""}
                            onChange={(event) => {
                              const value = event.target.value;
                              onQueryChange({
                                ...query,
                                customFieldFilters: value
                                  ? [...query.customFieldFilters.filter((filter) => filter.key !== def.key), { key: def.key, op: "eq", value }]
                                  : query.customFieldFilters.filter((filter) => filter.key !== def.key),
                              });
                            }}
                          >
                            <option value="">不限</option>
                            {def.options.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        ) : def.type === "checkbox" ? (
                          <select
                            aria-label={`${def.label}筛选`}
                            className={`${inputClassName} w-40`}
                            value={active?.op === "eq" ? String(active.value ?? "") : ""}
                            onChange={(event) => {
                              const value = event.target.value;
                              onQueryChange({
                                ...query,
                                customFieldFilters: value
                                  ? [
                                      ...query.customFieldFilters.filter((filter) => filter.key !== def.key),
                                      { key: def.key, op: "eq", value: value === "true" },
                                    ]
                                  : query.customFieldFilters.filter((filter) => filter.key !== def.key),
                              });
                            }}
                          >
                            <option value="">不限</option>
                            <option value="true">已勾选</option>
                            <option value="false">未勾选</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            aria-label={`${def.label}包含`}
                            placeholder="包含…"
                            className={`${inputClassName} w-40`}
                            value={active?.op === "contains" ? String(active.value ?? "") : ""}
                            onChange={(event) => {
                              const value = event.target.value;
                              onQueryChange({
                                ...query,
                                customFieldFilters: value
                                  ? [
                                      ...query.customFieldFilters.filter((filter) => filter.key !== def.key),
                                      { key: def.key, op: "contains", value },
                                    ]
                                  : query.customFieldFilters.filter((filter) => filter.key !== def.key),
                              });
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
              </div>
            </fieldset>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={query.includeArchived}
              onChange={(event) => onQueryChange({ ...query, includeArchived: event.target.checked })}
            />
            包含已归档
          </label>
      </div> : null}

      {chips.length > 0 ? (
        <ul aria-label="活动筛选" className="mt-2 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <li key={chip.key} className="flex items-center gap-1 rounded-full border border-hairline px-2.5 py-1 text-xs">
              {chip.label}
              <button type="button" aria-label={`清除筛选：${chip.label}`} className="text-ink-soft" onClick={chip.clear}>
                <WorkIcon name="close" />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="px-2 py-1 text-xs text-accent-ink underline underline-offset-2"
              onClick={() =>
                onQueryChange({ ...query, statuses: [], sources: [], companies: [], tags: [], priorities: [], dateFrom: null, dateTo: null, customFieldFilters: [], includeArchived: false })
              }
            >
              清除全部
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
