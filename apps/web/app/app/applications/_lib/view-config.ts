/**
 * F10 投递管理：视图配置与共享查询的持久化（ViewConfig 行）及视图层纯辅助。
 *
 * 持久化模型（TRD-Frontend §6.10）：
 * - scope "applications" 下每个视图一行（viewType=table|board|calendar|statistics，
 *   name=viewType），承载该视图的 columns/density/grouping/sort/boardCardFields/
 *   calendarRange 等私有配置；
 * - 另有一行 name="shared-query"（viewType="table"），其 filters 以 `q.*` 键
 *   存放共享 ApplicationQuery、以 `cf.*` 键存放自定义字段定义
 *   （serializeCustomFieldDefs）。四个视图共用这一条记录，因此切换视图永远
 *   不会改变记录集（F10-AC01）。
 * filters map 受冻结契约约束（键 ^[A-Za-z][A-Za-z0-9_.-]{0,63}$，值
 * string|number|boolean|null 且 ≤2000 字符）：超限条目跳过，绝不写出无法
 * 通过校验的行。
 */
import type { Application, ApplicationEvent, ViewConfig } from "@jdlens/contract-client/generated";
import {
  APPLICATION_STATUS_COLORS,
  CUSTOM_FIELD_DEF_PREFIX,
  EMPTY_APPLICATION_QUERY,
  parseCustomFieldDefs,
  serializeCustomFieldDefs,
  type ApplicationQuery,
  type ApplicationStatusColor,
  type CustomFieldDef,
} from "@jdlens/domain";

export const APPLICATION_VIEW_TYPES = ["table", "board", "calendar", "statistics"] as const;
export type ApplicationViewType = (typeof APPLICATION_VIEW_TYPES)[number];

export const APPLICATION_VIEW_LABELS: Readonly<Record<ApplicationViewType, string>> = {
  table: "表格",
  board: "看板",
  calendar: "日历",
  statistics: "统计",
};

export const SHARED_QUERY_ROW_NAME = "shared-query";

export function isApplicationViewType(value: string | null): value is ApplicationViewType {
  return value !== null && (APPLICATION_VIEW_TYPES as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// 共享 ApplicationQuery <-> filters map（q.* 键）
// ---------------------------------------------------------------------------

const FILTER_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const FILTER_VALUE_MAX = 2000;

function putJsonArray(filters: Record<string, string | number | boolean | null>, key: string, values: readonly string[]): void {
  if (!FILTER_KEY_PATTERN.test(key)) return;
  const encoded = JSON.stringify(values);
  if (encoded.length <= FILTER_VALUE_MAX) filters[key] = encoded;
}

function readJsonArray(raw: string | number | boolean | null | undefined): string[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/** 共享查询 + 字段定义 → filters map（供 shared-query 行）。 */
export function serializeSharedQuery(
  query: ApplicationQuery,
  defs: readonly CustomFieldDef[],
): Record<string, string | number | boolean | null> {
  const filters: Record<string, string | number | boolean | null> = {
    ...serializeCustomFieldDefs(defs),
    "q.search": query.search.slice(0, FILTER_VALUE_MAX),
    "q.dateField": query.dateField,
    "q.dateFrom": query.dateFrom,
    "q.dateTo": query.dateTo,
    "q.includeArchived": query.includeArchived,
  };
  putJsonArray(filters, "q.statuses", query.statuses);
  putJsonArray(filters, "q.sources", query.sources);
  putJsonArray(filters, "q.companies", query.companies);
  putJsonArray(filters, "q.tags", query.tags);
  putJsonArray(filters, "q.priorities", query.priorities);
  putJsonArray(filters, "q.customFieldFilters", query.customFieldFilters.map((filter) => JSON.stringify(filter)));
  return filters;
}

/** filters map → 共享查询 + 字段定义；损坏条目回退到空查询对应维度。 */
export function parseSharedQuery(
  filters: Readonly<Record<string, string | number | boolean | null>>,
): { query: ApplicationQuery; defs: CustomFieldDef[] } {
  const dateField = filters["q.dateField"];
  const query: ApplicationQuery = {
    ...EMPTY_APPLICATION_QUERY,
    search: typeof filters["q.search"] === "string" ? (filters["q.search"] as string) : "",
    statuses: readJsonArray(filters["q.statuses"]) as ApplicationQuery["statuses"],
    sources: readJsonArray(filters["q.sources"]),
    companies: readJsonArray(filters["q.companies"]),
    tags: readJsonArray(filters["q.tags"]),
    priorities: readJsonArray(filters["q.priorities"]) as ApplicationQuery["priorities"],
    dateField:
      dateField === "appliedAt" || dateField === "nextStepAt" || dateField === "createdAt" || dateField === "updatedAt"
        ? dateField
        : "updatedAt",
    dateFrom: typeof filters["q.dateFrom"] === "string" ? (filters["q.dateFrom"] as string) : null,
    dateTo: typeof filters["q.dateTo"] === "string" ? (filters["q.dateTo"] as string) : null,
    customFieldFilters: readJsonArray(filters["q.customFieldFilters"])
      .map((item) => {
        try {
          return JSON.parse(item) as ApplicationQuery["customFieldFilters"][number];
        } catch {
          return null;
        }
      })
      .filter((item): item is ApplicationQuery["customFieldFilters"][number] => item !== null),
    includeArchived: filters["q.includeArchived"] === true,
  };
  return { query, defs: parseCustomFieldDefs(filters) };
}

// ---------------------------------------------------------------------------
// ViewConfig 行工厂与读取辅助
// ---------------------------------------------------------------------------

export function freshViewConfigMeta(now: string, id?: string): ViewConfig["meta"] {
  return {
    id: id ?? crypto.randomUUID(),
    schemaVersion: "2.0.0",
    revision: 1,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
}

/** 一行新视图配置的合法默认值（所有冻结必填字段填齐）。 */
export function defaultViewConfigRow(viewType: ApplicationViewType, name: string, now: string): ViewConfig {
  return {
    meta: freshViewConfigMeta(now),
    scope: "applications",
    viewType,
    name,
    filters: {},
    grouping: null,
    columns: [],
    density: "comfortable",
    boardCardFields: [],
    calendarRange: null,
    sort: [],
  };
}

/** 在已加载的行中查找一行（viewType + name 唯一）。 */
export function findViewRow(rows: readonly ViewConfig[], viewType: ApplicationViewType, name: string): ViewConfig | undefined {
  return rows.find((row) => row.scope === "applications" && row.viewType === viewType && row.name === name);
}

// ---------------------------------------------------------------------------
// 展示辅助（状态色 / 事件色 / 优先级标签）
// ---------------------------------------------------------------------------

/** 状态色逻辑名 → tokens.css 中的 CSS 变量名（含 -- 前缀）。 */
export function statusColorVar(status: Application["status"]): string {
  const logical: ApplicationStatusColor = APPLICATION_STATUS_COLORS[status] ?? "inkSoft";
  return logical === "inkSoft" ? "var(--ink-soft)" : `var(--${logical})`;
}

/** 事件颜色按类型固定（不按公司），映射到设计令牌变量。 */
export const EVENT_TYPE_COLOR: Readonly<Record<ApplicationEvent["type"], string>> = {
  created: "var(--info)",
  status_changed: "var(--ink-soft)",
  assessment: "var(--warning)",
  interview: "var(--ai)",
  follow_up: "var(--accent)",
  offer: "var(--success)",
  note: "var(--info)",
  custom: "var(--info)",
  unknown: "var(--ink-soft)",
};

export const NEXT_STEP_COLOR: Readonly<Record<string, string>> = {
  assessment: "var(--warning)",
  interview: "var(--ai)",
  follow_up: "var(--accent)",
  offer: "var(--success)",
};

export const PRIORITY_LABELS: Readonly<Record<Application["priority"], string>> = {
  high: "高",
  medium: "中",
  low: "低",
  unknown: "未设置",
};

/** 自定义字段定义在表格列 / 看板字段中的 id 前缀（区分内建列）。 */
export const CUSTOM_COLUMN_PREFIX = "cf:";

export function formatDateTime(iso: string | null): string {
  if (iso === null) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("zh-CN");
}

export function formatDate(iso: string | null): string {
  if (iso === null) return "—";
  return iso.slice(0, 10);
}

/** 生成符合 filters 键模式的自定义字段 key（ASCII，保证可序列化）。 */
export function generateCustomFieldKey(existing: readonly CustomFieldDef[]): string {
  let index = existing.length + 1;
  const taken = new Set(existing.map((def) => def.key));
  while (taken.has(`field_${index}`)) index += 1;
  return `field_${index}`;
}

export { CUSTOM_FIELD_DEF_PREFIX };
