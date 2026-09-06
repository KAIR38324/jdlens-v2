/**
 * F10 投递管理领域规则（PRD §8 F10，TRD-Frontend §6.10）。
 *
 * 纯函数模块：无 IO、无隐藏时钟（所有时间经 `now: string` 注入）、无 React/
 * Dexie 依赖。实体类型直接复用 @jdlens/contract-client 的冻结 v2 生成类型，
 * 绝不手写语义重复。
 *
 * - 状态机基于冻结 8 枚举（saved…unknown）；归档不是删除，由
 *   meta.archivedAt 表达（PRD：归档 ≠ 删除）。
 * - createApplication/changeApplicationStatus/appendApplicationEvent 只产出
 *   实体与事件，原子落库由 local-data 网关
 *   （createApplicationWithEvent/updateApplicationWithEvent）完成。
 * - filter/sort/group 是表格、看板、日历、统计四个视图的共用查询口径；
 *   统计与提醒均携带口径说明与样本量，小样本显式标注（F10-AC05）。
 */

import type {
  Application,
  ApplicationEvent,
  SalaryRange,
} from "@jdlens/contract-client/generated";

export type ApplicationStatus = Application["status"];
export type ApplicationEventType = ApplicationEvent["type"];
export type ApplicationPriority = Application["priority"];

const DAY_MS = 24 * 60 * 60 * 1000;
const EMBEDDED_EVENTS_CAP = 1000;

function freshMeta(now: string, id?: string): Application["meta"] {
  return {
    id: id ?? crypto.randomUUID(),
    schemaVersion: "2.0.0",
    revision: 1,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
}

function isApplicationStatus(value: string): value is ApplicationStatus {
  return (APPLICATION_STATUSES as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// 状态常量与标签
// ---------------------------------------------------------------------------

export const APPLICATION_STATUSES = [
  "saved",
  "applied",
  "assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
  "unknown",
] as const satisfies readonly ApplicationStatus[];

export const APPLICATION_STATUS_LABELS: Readonly<Record<ApplicationStatus, string>> = {
  saved: "已收藏",
  applied: "已投递",
  assessment: "笔试/测评",
  interview: "面试",
  offer: "Offer",
  rejected: "未通过",
  withdrawn: "已撤回",
  unknown: "未知",
};

/** PRD 默认展示顺序：进行态在前，终结态随后，unknown 永远垫底。 */
export const APPLICATION_STATUS_ORDER: readonly ApplicationStatus[] = [
  "saved",
  "applied",
  "assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
  "unknown",
];

/**
 * 状态色使用 packages/ui 设计令牌的逻辑名（tokens.css 中的 CSS 变量，
 * 不含 -- 前缀）；domain 不依赖 ui 包，这里只承载名字。
 */
export type ApplicationStatusColor = "accent" | "ai" | "success" | "warning" | "danger" | "info" | "inkSoft";

export const APPLICATION_STATUS_COLORS: Readonly<Record<ApplicationStatus, ApplicationStatusColor>> = {
  saved: "info",
  applied: "accent",
  assessment: "warning",
  interview: "ai",
  offer: "success",
  rejected: "danger",
  withdrawn: "inkSoft",
  unknown: "inkSoft",
};

export const APPLICATION_EVENT_TYPE_LABELS: Readonly<Record<ApplicationEventType, string>> = {
  created: "创建",
  status_changed: "状态变更",
  assessment: "笔试/测评",
  interview: "面试",
  follow_up: "跟进",
  offer: "Offer",
  note: "备注",
  custom: "自定义",
  unknown: "未知",
};

export const NEXT_STEP_TYPES = ["assessment", "interview", "follow_up", "offer"] as const;
export type NextStepType = (typeof NEXT_STEP_TYPES)[number];

export const NEXT_STEP_TYPE_LABELS: Readonly<Record<NextStepType, string>> = {
  assessment: "笔试",
  interview: "面试",
  follow_up: "跟进",
  offer: "Offer 截止",
};

export function nextStepTypeLabel(nextStepType: string | null): string {
  if (nextStepType === null) return "未设置";
  return (NEXT_STEP_TYPE_LABELS as Record<string, string>)[nextStepType] ?? nextStepType;
}

// ---------------------------------------------------------------------------
// 自定义字段定义
// ---------------------------------------------------------------------------

export const CUSTOM_FIELD_TYPES = [
  "text",
  "number",
  "select",
  "multiselect",
  "date",
  "checkbox",
  "link",
] as const;
export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number];

export const CUSTOM_FIELD_TYPE_LABELS: Readonly<Record<CustomFieldType, string>> = {
  text: "文本",
  number: "数字",
  select: "单选",
  multiselect: "多选",
  date: "日期",
  checkbox: "勾选",
  link: "链接",
};

export interface CustomFieldDef {
  key: string;
  label: string;
  type: CustomFieldType;
  /** 仅 select/multiselect 使用；其余类型为空数组。 */
  options: string[];
}

/** ViewConfig.filters 中存放字段定义的保留前缀（值是 JSON 字符串）。 */
export const CUSTOM_FIELD_DEF_PREFIX = "cf.";

const FILTER_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const FILTER_VALUE_MAX = 2000;

/**
 * 把字段定义序列化进 ViewConfig.filters 扁平 map：`cf.<key>` -> JSON 字符串。
 * 不满足冻结 map 约束（键模式 ≤64 字符、值 ≤2000 字符）的定义会被跳过，
 * 绝不产出无法通过契约校验的 filters。
 */
export function serializeCustomFieldDefs(defs: readonly CustomFieldDef[]): Record<string, string> {
  const filters: Record<string, string> = {};
  for (const def of defs) {
    const key = `${CUSTOM_FIELD_DEF_PREFIX}${def.key}`;
    if (!FILTER_KEY_PATTERN.test(key)) continue;
    const value = JSON.stringify({ label: def.label, type: def.type, options: def.options });
    if (value.length > FILTER_VALUE_MAX) continue;
    filters[key] = value;
  }
  return filters;
}

/** 从 filters map 还原字段定义；损坏条目逐项跳过，不让一条坏数据毁掉整份视图配置。 */
export function parseCustomFieldDefs(
  filters: Readonly<Record<string, string | number | boolean | null>>,
): CustomFieldDef[] {
  const defs: CustomFieldDef[] = [];
  for (const [key, raw] of Object.entries(filters)) {
    if (!key.startsWith(CUSTOM_FIELD_DEF_PREFIX) || typeof raw !== "string") continue;
    try {
      const parsed = JSON.parse(raw) as { label?: unknown; type?: unknown; options?: unknown };
      if (typeof parsed.label !== "string") continue;
      if (!(CUSTOM_FIELD_TYPES as readonly string[]).includes(parsed.type as string)) continue;
      defs.push({
        key: key.slice(CUSTOM_FIELD_DEF_PREFIX.length),
        label: parsed.label,
        type: parsed.type as CustomFieldType,
        options: Array.isArray(parsed.options)
          ? parsed.options.filter((option): option is string => typeof option === "string")
          : [],
      });
    } catch {
      continue;
    }
  }
  return defs;
}

// ---------------------------------------------------------------------------
// 自定义字段值编解码（Application.customFields 值域：string|number|boolean|null）
// ---------------------------------------------------------------------------

export type CustomFieldRawValue = string | number | boolean | null;

export function encodeCustomFieldValue(def: CustomFieldDef, value: unknown): CustomFieldRawValue {
  if (value === null || value === undefined || value === "") return null;
  switch (def.type) {
    case "number": {
      const parsed = typeof value === "number" ? value : Number(value);
      return Number.isFinite(parsed) ? parsed : null;
    }
    case "checkbox":
      return value === true || value === "true" || value === 1;
    case "multiselect": {
      const items = Array.isArray(value) ? value : [value];
      return JSON.stringify(items.map((item) => String(item)));
    }
    case "date": {
      const text = String(value);
      const match = /^(\d{4}-\d{2}-\d{2})/.exec(text);
      return match ? match[1]! : null;
    }
    case "text":
    case "select":
    case "link":
      return String(value).slice(0, FILTER_VALUE_MAX);
  }
}

export function decodeCustomFieldValue(def: CustomFieldDef, raw: CustomFieldRawValue): unknown {
  if (raw === null) return null;
  switch (def.type) {
    case "number":
      return typeof raw === "number" ? raw : null;
    case "checkbox":
      return raw === true;
    case "multiselect": {
      if (typeof raw !== "string") return [];
      try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    }
    case "date":
    case "text":
    case "select":
    case "link":
      return typeof raw === "string" ? raw : String(raw);
  }
}

export type CustomFieldValidation = { ok: true } | { ok: false; reason: string };

export function validateCustomFieldValue(def: CustomFieldDef, raw: CustomFieldRawValue): CustomFieldValidation {
  if (raw === null) return { ok: true };
  switch (def.type) {
    case "number":
      return typeof raw === "number" && Number.isFinite(raw)
        ? { ok: true }
        : { ok: false, reason: "必须是数字" };
    case "checkbox":
      return typeof raw === "boolean" ? { ok: true } : { ok: false, reason: "必须是勾选值" };
    case "date":
      return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)
        ? { ok: true }
        : { ok: false, reason: "必须是 YYYY-MM-DD 日期" };
    case "select":
      return typeof raw === "string" && def.options.includes(raw)
        ? { ok: true }
        : { ok: false, reason: "必须是一个预定义选项" };
    case "multiselect": {
      const decoded = decodeCustomFieldValue(def, raw);
      if (!Array.isArray(decoded)) return { ok: false, reason: "必须是多选数组" };
      const invalid = (decoded as unknown[]).some(
        (item) => typeof item !== "string" || !def.options.includes(item),
      );
      return invalid ? { ok: false, reason: "含未定义的选项" } : { ok: true };
    }
    case "link":
      return typeof raw === "string" ? { ok: true } : { ok: false, reason: "必须是链接文本" };
    case "text":
      return typeof raw === "string" ? { ok: true } : { ok: false, reason: "必须是文本" };
  }
}

export interface CustomFieldImpact {
  affectedCount: number;
  totalCount: number;
  /** 受影响投递的原始值样本（≤5 条，null 原样保留）。 */
  sampleValues: (string | null)[];
}

/** 删除/改型自定义字段前的影响面报告（F10-AC04）。 */
export function computeCustomFieldImpact(
  defs: readonly CustomFieldDef[],
  key: string,
  apps: readonly Application[],
): CustomFieldImpact {
  void defs;
  const affected = apps.filter((app) => {
    const raw = app.customFields[key];
    return raw !== undefined && raw !== null && raw !== "";
  });
  return {
    affectedCount: affected.length,
    totalCount: apps.length,
    sampleValues: affected
      .slice(0, 5)
      .map((app) => {
        const raw = app.customFields[key];
        return raw === undefined || raw === null ? null : String(raw);
      }),
  };
}

// ---------------------------------------------------------------------------
// 创建与状态机
// ---------------------------------------------------------------------------

export interface CreateApplicationInput {
  id?: string;
  eventId?: string;
  company: string;
  position: string;
  location?: string | null;
  salary?: SalaryRange | null;
  source?: string | null;
  url?: string | null;
  jdId?: string | null;
  /** 快照标题（linkedAssetSnapshots.title 必填，缺省回退为 position）。 */
  jdTitle?: string;
  jdCompany?: string | null;
  resumeVariantId?: string | null;
  resumeVariantTitle?: string;
  notes?: string;
  tags?: string[];
  priority?: ApplicationPriority;
  status?: ApplicationStatus;
  appliedAt?: string | null;
  customFields?: Record<string, CustomFieldRawValue>;
}

/**
 * 新建投递 + 首条 created 事件（手工来源）。所有契约必填字段填齐合法默认
 * 值；提供 jdId/resumeVariantId 时生成 linkedAssetSnapshots（≤2，capturedAt
 * = now，deleted=false）。meta.revision 先置 1（与网关 create 的 stamp 一致，
 * 网关落库时会重新盖章）。持久化由调用方完成。
 */
export function createApplication(
  input: CreateApplicationInput,
  now: string,
): { application: Application; event: ApplicationEvent } {
  const status = input.status ?? "saved";
  const snapshots: {
    assetType: "jd" | "resumeVariant" | "unknown";
    assetId: string;
    deleted: boolean;
    title: string;
    company: string | null;
    capturedAt: string;
  }[] = [];
  if (input.jdId) {
    snapshots.push({
      assetType: "jd",
      assetId: input.jdId,
      deleted: false,
      title: (input.jdTitle ?? input.position).slice(0, 300) || input.position,
      company: input.jdCompany ?? null,
      capturedAt: now,
    });
  }
  if (input.resumeVariantId) {
    snapshots.push({
      assetType: "resumeVariant",
      assetId: input.resumeVariantId,
      deleted: false,
      title: (input.resumeVariantTitle ?? "简历变体").slice(0, 300) || "简历变体",
      company: null,
      capturedAt: now,
    });
  }
  const meta = freshMeta(now, input.id);
  const event: ApplicationEvent = {
    meta: freshMeta(now, input.eventId),
    applicationId: meta.id,
    type: "created",
    occurredAt: now,
    title: "创建投递",
    note: "",
    fromStatus: null,
    toStatus: status,
    source: "manual",
  };
  const application: Application = {
    meta,
    company: input.company,
    position: input.position,
    location: input.location ?? null,
    salary: input.salary ?? null,
    source: input.source ?? null,
    url: input.url ?? null,
    jdId: input.jdId ?? null,
    resumeVariantId: input.resumeVariantId ?? null,
    linkedAssetSnapshots: snapshots as Application["linkedAssetSnapshots"],
    status,
    appliedAt: input.appliedAt ?? null,
    nextStepAt: null,
    nextStepType: null,
    priority: input.priority ?? "unknown",
    contactName: null,
    contactRole: null,
    contactInfo: null,
    notes: input.notes ?? "",
    tags: (input.tags ?? []).slice(0, 100),
    customFields: { ...(input.customFields ?? {}) },
    events: [event],
  };
  return { application, event };
}

export type ApplicationStatusChangeResult =
  | { application: Application; event: ApplicationEvent }
  | { error: "invalid" | "noop" };

/** 嵌入事件副本追加，超出 1000 条时丢弃最旧的嵌入副本（查询态事件行不受影响）。 */
function appendEmbedded(events: readonly ApplicationEvent[], event: ApplicationEvent): ApplicationEvent[] {
  const next = [...events, event];
  return next.length > EMBEDDED_EVENTS_CAP ? next.slice(next.length - EMBEDDED_EVENTS_CAP) : next;
}

/**
 * 状态转移（纯函数）：同状态返回 noop；`unknown` 及非法目标返回 invalid
 * （M0 冻结报告 §5：未知状态显式失败）。成功时追加 status_changed 事件、
 * 更新 status/updatedAt；目标为 applied 且 appliedAt 为空时补记投递时间。
 * 不 bump revision —— 由网关 CAS 落库时盖章。
 */
export function changeApplicationStatus(
  app: Application,
  toStatus: ApplicationStatus,
  now: string,
  opts: { note?: string; occurredAt?: string; source?: ApplicationEvent["source"]; eventId?: string } = {},
): ApplicationStatusChangeResult {
  if (!isApplicationStatus(toStatus) || toStatus === "unknown") return { error: "invalid" };
  if (app.status === toStatus) return { error: "noop" };
  const occurredAt = opts.occurredAt ?? now;
  const event: ApplicationEvent = {
    meta: freshMeta(now, opts.eventId),
    applicationId: app.meta.id,
    type: "status_changed",
    occurredAt,
    title: `${APPLICATION_STATUS_LABELS[app.status]} → ${APPLICATION_STATUS_LABELS[toStatus]}`,
    note: opts.note ?? "",
    fromStatus: app.status,
    toStatus,
    source: opts.source ?? "manual",
  };
  const application: Application = {
    ...app,
    status: toStatus,
    appliedAt: toStatus === "applied" && app.appliedAt === null ? occurredAt : app.appliedAt,
    meta: { ...app.meta, updatedAt: now },
    events: appendEmbedded(app.events, event),
  };
  return { application, event };
}

/** 时间线事件（备注/笔试/面试/跟进/Offer/自定义，手工来源）。 */
export type ApplicationTimelineEventType = Extract<
  ApplicationEventType,
  "note" | "assessment" | "interview" | "follow_up" | "offer" | "custom"
>;

export function appendApplicationEvent(
  app: Application,
  input: { type: ApplicationTimelineEventType; title: string; note?: string; occurredAt?: string; eventId?: string },
  now: string,
): { application: Application; event: ApplicationEvent } {
  const event: ApplicationEvent = {
    meta: freshMeta(now, input.eventId),
    applicationId: app.meta.id,
    type: input.type,
    occurredAt: input.occurredAt ?? now,
    title: input.title,
    note: input.note ?? "",
    fromStatus: null,
    toStatus: null,
    source: "manual",
  };
  return {
    application: {
      ...app,
      meta: { ...app.meta, updatedAt: now },
      events: appendEmbedded(app.events, event),
    },
    event,
  };
}

// ---------------------------------------------------------------------------
// 下一步 / 归档
// ---------------------------------------------------------------------------

export function buildNextStep(
  app: Application,
  nextStep: { nextStepAt: string; nextStepType: NextStepType },
  now: string,
): Application {
  return {
    ...app,
    nextStepAt: nextStep.nextStepAt,
    nextStepType: nextStep.nextStepType,
    meta: { ...app.meta, updatedAt: now },
  };
}

export function clearNextStep(app: Application, now: string): Application {
  return {
    ...app,
    nextStepAt: null,
    nextStepType: null,
    meta: { ...app.meta, updatedAt: now },
  };
}

/** 建议归档的终结状态；归档本身不做状态限制（用户决定），UI 据此提示。 */
export const ARCHIVE_RECOMMENDED_STATUSES: readonly ApplicationStatus[] = ["offer", "rejected", "withdrawn"];

export function isTerminalApplicationStatus(status: ApplicationStatus): boolean {
  return ARCHIVE_RECOMMENDED_STATUSES.includes(status);
}

/** 任何状态都可归档；仅已归档的不可重复归档。 */
export function canArchive(app: Application): boolean {
  return app.meta.archivedAt === null;
}

export function archiveApplication(app: Application, now: string): Application {
  return { ...app, meta: { ...app.meta, archivedAt: now, updatedAt: now } };
}

export function restoreApplication(app: Application, now: string): Application {
  return { ...app, meta: { ...app.meta, archivedAt: null, updatedAt: now } };
}

// ---------------------------------------------------------------------------
// 查询（四个视图共用的单一事实口径）
// ---------------------------------------------------------------------------

export type ApplicationDateField = "appliedAt" | "nextStepAt" | "updatedAt" | "createdAt";

export interface CustomFieldFilter {
  key: string;
  op: "eq" | "contains" | "set" | "unset";
  value?: string | number | boolean;
}

export interface ApplicationQuery {
  search: string;
  statuses: ApplicationStatus[];
  sources: string[];
  companies: string[];
  tags: string[];
  priorities: ApplicationPriority[];
  dateField: ApplicationDateField;
  /** YYYY-MM-DD（含当日）或完整 ISO；null 表示不限制。 */
  dateFrom: string | null;
  dateTo: string | null;
  customFieldFilters: CustomFieldFilter[];
  includeArchived: boolean;
}

export const EMPTY_APPLICATION_QUERY: ApplicationQuery = {
  search: "",
  statuses: [],
  sources: [],
  companies: [],
  tags: [],
  priorities: [],
  dateField: "updatedAt",
  dateFrom: null,
  dateTo: null,
  customFieldFilters: [],
  includeArchived: false,
};

function dateFieldValue(app: Application, field: ApplicationDateField): string | null {
  switch (field) {
    case "appliedAt":
      return app.appliedAt;
    case "nextStepAt":
      return app.nextStepAt;
    case "updatedAt":
      return app.meta.updatedAt;
    case "createdAt":
      return app.meta.createdAt;
  }
}

function inDateRange(value: string | null, from: string | null, to: string | null): boolean {
  if (from === null && to === null) return true;
  if (value === null) return false;
  if (from !== null && value < from) return false;
  if (to !== null) {
    const end = /^\d{4}-\d{2}-\d{2}$/.test(to) ? `${to}T23:59:59.999Z` : to;
    if (value > end) return false;
  }
  return true;
}

function customFieldMatches(app: Application, filter: CustomFieldFilter): boolean {
  const raw = app.customFields[filter.key];
  const isSet = raw !== undefined && raw !== null && raw !== "";
  switch (filter.op) {
    case "set":
      return isSet;
    case "unset":
      return !isSet;
    case "eq":
      return String(raw ?? "") === String(filter.value ?? "");
    case "contains":
      return String(raw ?? "")
        .toLowerCase()
        .includes(String(filter.value ?? "").toLowerCase());
  }
}

/** 纯过滤：搜索命中公司/职位/备注/地点（大小写不敏感），空数组维度不约束。 */
export function filterApplications(apps: readonly Application[], query: ApplicationQuery): Application[] {
  const search = query.search.trim().toLowerCase();
  return apps.filter((app) => {
    if (!query.includeArchived && app.meta.archivedAt !== null) return false;
    if (query.statuses.length > 0 && !query.statuses.includes(app.status)) return false;
    if (query.sources.length > 0 && !query.sources.includes(app.source ?? "")) return false;
    if (query.companies.length > 0 && !query.companies.includes(app.company)) return false;
    if (query.priorities.length > 0 && !query.priorities.includes(app.priority)) return false;
    if (query.tags.length > 0 && !query.tags.some((tag) => app.tags.includes(tag))) return false;
    if (!inDateRange(dateFieldValue(app, query.dateField), query.dateFrom, query.dateTo)) return false;
    if (search.length > 0) {
      const haystack = [app.company, app.position, app.notes, app.location ?? ""]
        .join("\n")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    for (const filter of query.customFieldFilters) {
      if (!customFieldMatches(app, filter)) return false;
    }
    return true;
  });
}

export type ApplicationSortField =
  | "company"
  | "position"
  | "status"
  | "appliedAt"
  | "nextStepAt"
  | "updatedAt"
  | "createdAt"
  | "priority"
  | "source";

export interface ApplicationSort {
  field: ApplicationSortField | string;
  direction: "asc" | "desc";
}

/** 优先级排序基准：asc 时高优先在前。 */
const PRIORITY_ORDER: readonly ApplicationPriority[] = ["high", "medium", "low", "unknown"];

function compareValues(a: string | number | null, b: string | number | null): number {
  if (a === null && b === null) return 0;
  // null 恒排最后，与方向无关。
  if (a === null) return 1;
  if (b === null) return -1;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function sortKey(app: Application, field: string): string | number | null {
  switch (field) {
    case "company":
      return app.company;
    case "position":
      return app.position;
    case "source":
      return app.source;
    case "status":
      return APPLICATION_STATUS_ORDER.indexOf(app.status);
    case "priority":
      return PRIORITY_ORDER.indexOf(app.priority);
    case "appliedAt":
      return app.appliedAt;
    case "nextStepAt":
      return app.nextStepAt;
    case "createdAt":
      return app.meta.createdAt;
    case "updatedAt":
    default:
      return app.meta.updatedAt;
  }
}

/** 稳定多键排序（ES2019+ 的 Array.sort 稳定）；未知字段按 updatedAt 处理。 */
export function sortApplications(
  apps: readonly Application[],
  sort: readonly ApplicationSort[],
): Application[] {
  const keys = sort.length > 0 ? sort : [{ field: "updatedAt", direction: "desc" as const }];
  return [...apps].sort((a, b) => {
    for (const { field, direction } of keys) {
      const ka = sortKey(a, field);
      const kb = sortKey(b, field);
      // null 恒排最后，与方向无关。
      if (ka === null && kb === null) continue;
      if (ka === null) return 1;
      if (kb === null) return -1;
      const base = compareValues(ka, kb);
      if (base !== 0) return direction === "asc" ? base : -base;
    }
    return 0;
  });
}

export type ApplicationGroupBy = "status" | "source" | "company" | "month" | `custom:${string}` | null;

export interface ApplicationGroup {
  key: string;
  label: string;
  items: Application[];
}

const UNSET_GROUP_KEY = "";
const UNSET_GROUP_LABEL = "未填写";

function groupByKey(
  apps: readonly Application[],
  keyOf: (app: Application) => string,
  labelOf: (key: string) => string,
  orderKeys?: readonly string[],
): ApplicationGroup[] {
  const buckets = new Map<string, Application[]>();
  for (const app of apps) {
    const key = keyOf(app);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(app);
    else buckets.set(key, [app]);
  }
  const keys = orderKeys
    ? [...orderKeys]
    : [...buckets.keys()].sort((a, b) => compareValues(a || null, b || null));
  const groups: ApplicationGroup[] = [];
  const seen = new Set<string>();
  for (const key of keys) {
    seen.add(key);
    const items = buckets.get(key);
    if (orderKeys && !items) {
      groups.push({ key, label: labelOf(key), items: [] });
      continue;
    }
    if (!items) continue;
    groups.push({ key, label: labelOf(key), items });
  }
  if (orderKeys) {
    for (const [key, items] of buckets) {
      if (!seen.has(key)) groups.push({ key, label: labelOf(key), items });
    }
  }
  return groups;
}

/**
 * 分组：status 按 STATUS_ORDER 输出全部状态列（看板需要空列）；month 取自
 * appliedAt ?? createdAt 的 YYYY-MM，降序；空值归入「未填写」。看板额外支持
 * `custom:<key>` 按单选自定义字段分组（PRD F10）。
 */
export function groupApplications(
  apps: readonly Application[],
  groupBy: ApplicationGroupBy,
): ApplicationGroup[] {
  if (groupBy === null) {
    return [{ key: "all", label: "全部", items: [...apps] }];
  }
  if (groupBy === "status") {
    return groupByKey(
      apps,
      (app) => app.status,
      (key) =>
        isApplicationStatus(key) ? APPLICATION_STATUS_LABELS[key] : key,
      [...APPLICATION_STATUS_ORDER],
    );
  }
  if (groupBy === "source") {
    return groupByKey(
      apps,
      (app) => app.source ?? UNSET_GROUP_KEY,
      (key) => (key === UNSET_GROUP_KEY ? UNSET_GROUP_LABEL : key),
    );
  }
  if (groupBy === "company") {
    return groupByKey(apps, (app) => app.company, (key) => key);
  }
  if (groupBy === "month") {
    const buckets = groupByKey(
      apps,
      (app) => {
        const at = app.appliedAt ?? app.meta.createdAt;
        return at ? at.slice(0, 7) : UNSET_GROUP_KEY;
      },
      (key) => (key === UNSET_GROUP_KEY ? UNSET_GROUP_LABEL : key),
    );
    return buckets.sort((a, b) => {
      if (a.key === UNSET_GROUP_KEY) return 1;
      if (b.key === UNSET_GROUP_KEY) return -1;
      return a.key < b.key ? 1 : -1;
    });
  }
  const customKey = groupBy.slice("custom:".length);
  return groupByKey(
    apps,
    (app) => {
      const raw = app.customFields[customKey];
      if (raw === undefined || raw === null || raw === "") return UNSET_GROUP_KEY;
      return String(raw);
    },
    (key) => (key === UNSET_GROUP_KEY ? UNSET_GROUP_LABEL : key),
  );
}

// ---------------------------------------------------------------------------
// 统计（F10-AC05：口径 + 样本量 + 空数据 + 小样本提示）
// ---------------------------------------------------------------------------

export const LOW_SAMPLE_THRESHOLD = 5;

interface StatsMeta {
  sampleSize: number;
  lowSample: boolean;
  /** zh-CN 口径说明，随数据一起交给 UI 展示。 */
  methodology: string;
}

function statsMeta(sampleSize: number, methodology: string): StatsMeta {
  return { sampleSize, lowSample: sampleSize < LOW_SAMPLE_THRESHOLD, methodology };
}

const FUNNEL_STAGES = ["applied", "assessment", "interview", "offer"] as const;
type FunnelStage = (typeof FUNNEL_STAGES)[number];

/** 投递曾到达的状态集合：嵌入事件的 toStatus + 当前状态。 */
function everReachedStatuses(app: Application): Set<ApplicationStatus> {
  const reached = new Set<ApplicationStatus>([app.status]);
  for (const event of app.events) {
    if (event.toStatus !== null && isApplicationStatus(event.toStatus)) {
      reached.add(event.toStatus);
    }
  }
  return reached;
}

/** 漏斗阶段到达口径：曾到达该阶段或其后任一阶段（保证漏斗单调不增）。 */
function reachedFunnelStage(reached: ReadonlySet<ApplicationStatus>, stage: FunnelStage): boolean {
  const rank = FUNNEL_STAGES.indexOf(stage);
  return FUNNEL_STAGES.some((candidate, index) => index >= rank && reached.has(candidate));
}

export interface FunnelStageCount {
  status: FunnelStage;
  label: string;
  count: number;
}

export interface WeeklyTrendPoint {
  /** ISO 周周一日期（YYYY-MM-DD，UTC）。 */
  weekStart: string;
  applied: number;
  interviews: number;
  offers: number;
}

export interface ChannelRateRow {
  source: string;
  label: string;
  total: number;
  replied: number;
  repliedRate: number;
  interviewed: number;
  interviewRate: number;
  offered: number;
  offerRate: number;
  lowSample: boolean;
}

export interface StageDwellRow {
  status: ApplicationStatus;
  label: string;
  /** 中位停留天数（无样本时为 null）。 */
  medianDays: number | null;
  sampleSize: number;
  lowSample: boolean;
  /** 样本中包含「当前仍在该状态」的在途区间。 */
  ongoing: boolean;
}

export interface ApplicationStats {
  funnel: StatsMeta & { stages: FunnelStageCount[] };
  weeklyTrend: StatsMeta & { weeks: WeeklyTrendPoint[] };
  channelRates: StatsMeta & { rows: ChannelRateRow[] };
  stageDwell: StatsMeta & { rows: StageDwellRow[] };
}

/** UTC ISO 周的周一（YYYY-MM-DD）。 */
function isoWeekStart(iso: string): string {
  const date = new Date(Date.parse(iso));
  const day = date.getUTCDay();
  const mondayOffset = (day + 6) % 7;
  return new Date(date.getTime() - mondayOffset * DAY_MS).toISOString().slice(0, 10);
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

interface DwellSample {
  status: ApplicationStatus;
  days: number;
  ongoing: boolean;
}

function dwellSamples(app: Application, nowMs: number): DwellSample[] {
  const samples: DwellSample[] = [];
  const transitions = [...app.events]
    .filter((event) => event.type === "created" || event.type === "status_changed")
    .sort((a, b) => (a.occurredAt < b.occurredAt ? -1 : a.occurredAt > b.occurredAt ? 1 : 0));

  let current: { status: ApplicationStatus; enteredAt: string } | null = null;
  for (const event of transitions) {
    if (event.type === "created") {
      const initial =
        event.toStatus !== null && isApplicationStatus(event.toStatus) ? event.toStatus : app.status;
      current = { status: initial, enteredAt: event.occurredAt };
      continue;
    }
    if (event.toStatus === null || !isApplicationStatus(event.toStatus)) continue;
    if (current) {
      samples.push({
        status: current.status,
        days: round1((Date.parse(event.occurredAt) - Date.parse(current.enteredAt)) / DAY_MS),
        ongoing: false,
      });
    }
    current = { status: event.toStatus, enteredAt: event.occurredAt };
  }
  if (current) {
    samples.push({
      status: current.status,
      days: round1((nowMs - Date.parse(current.enteredAt)) / DAY_MS),
      ongoing: true,
    });
  } else if (transitions.length === 0) {
    samples.push({
      status: app.status,
      days: round1((nowMs - Date.parse(app.meta.createdAt)) / DAY_MS),
      ongoing: true,
    });
  }
  return samples;
}

/**
 * 投递统计。空输入：所有区块为空且 sampleSize=0（UI 据此展示空数据说明）。
 * 口径：
 * - 漏斗：曾到达该阶段或其后阶段的投递数，分母=过滤后集合大小；
 * - 周趋势：近 12 个 ISO 周，applied 取 appliedAt ?? created 事件时间，
 *   interviews 取 interview 事件数，offers 取 offer 事件或转入 offer 数；
 * - 渠道转化：回复=曾进入笔试/面试/Offer/未通过（有回音即算），面试=曾进入
 *   面试或 Offer，分母=该渠道全部投递；
 * - 阶段停留：相邻 status_changed 事件间隔的中位天数，当前状态用
 *   now−进入时间并标记 ongoing。
 */
export function computeApplicationStats(apps: readonly Application[], now: string): ApplicationStats {
  const nowMs = Date.parse(now);

  const stages: FunnelStageCount[] = FUNNEL_STAGES.map((stage) => ({
    status: stage,
    label: APPLICATION_STATUS_LABELS[stage],
    count: apps.filter((app) => reachedFunnelStage(everReachedStatuses(app), stage)).length,
  }));

  const currentWeekStart = isoWeekStart(now);
  const weeks: WeeklyTrendPoint[] = [];
  const weekIndex = new Map<string, WeeklyTrendPoint>();
  for (let back = 11; back >= 0; back -= 1) {
    const weekStart = new Date(Date.parse(currentWeekStart) - back * 7 * DAY_MS)
      .toISOString()
      .slice(0, 10);
    const point: WeeklyTrendPoint = { weekStart, applied: 0, interviews: 0, offers: 0 };
    weeks.push(point);
    weekIndex.set(weekStart, point);
  }
  let trendEvents = 0;
  for (const app of apps) {
    const created = app.events.find((event) => event.type === "created");
    const appliedAt = app.appliedAt ?? created?.occurredAt ?? null;
    if (appliedAt !== null) {
      const point = weekIndex.get(isoWeekStart(appliedAt));
      if (point) {
        point.applied += 1;
        trendEvents += 1;
      }
    }
    for (const event of app.events) {
      const point = weekIndex.get(isoWeekStart(event.occurredAt));
      if (!point) continue;
      if (event.type === "interview") {
        point.interviews += 1;
        trendEvents += 1;
      } else if (event.type === "offer" || (event.type === "status_changed" && event.toStatus === "offer")) {
        point.offers += 1;
        trendEvents += 1;
      }
    }
  }

  const channelBuckets = new Map<string, Application[]>();
  for (const app of apps) {
    const source = app.source ?? "";
    const bucket = channelBuckets.get(source);
    if (bucket) bucket.push(app);
    else channelBuckets.set(source, [app]);
  }
  const rows: ChannelRateRow[] = [...channelBuckets.entries()]
    .map(([source, bucket]) => {
      const total = bucket.length;
      const replied = bucket.filter((app) => {
        const reached = everReachedStatuses(app);
        return (
          reached.has("assessment") || reached.has("interview") || reached.has("offer") || reached.has("rejected")
        );
      }).length;
      const interviewed = bucket.filter((app) => {
        const reached = everReachedStatuses(app);
        return reached.has("interview") || reached.has("offer");
      }).length;
      const offered = bucket.filter((app) => everReachedStatuses(app).has("offer")).length;
      return {
        source,
        label: source === "" ? UNSET_GROUP_LABEL : source,
        total,
        replied,
        repliedRate: total === 0 ? 0 : round1((replied / total) * 100),
        interviewed,
        interviewRate: total === 0 ? 0 : round1((interviewed / total) * 100),
        offered,
        offerRate: total === 0 ? 0 : round1((offered / total) * 100),
        lowSample: total < LOW_SAMPLE_THRESHOLD,
      };
    })
    .sort((a, b) => b.total - a.total || (a.source < b.source ? -1 : 1));

  const allSamples = apps.flatMap((app) => dwellSamples(app, nowMs));
  const dwellBuckets = new Map<ApplicationStatus, DwellSample[]>();
  for (const sample of allSamples) {
    const bucket = dwellBuckets.get(sample.status);
    if (bucket) bucket.push(sample);
    else dwellBuckets.set(sample.status, [sample]);
  }
  const dwellRows: StageDwellRow[] = APPLICATION_STATUS_ORDER.filter((status) =>
    dwellBuckets.has(status),
  ).map((status) => {
    const bucket = dwellBuckets.get(status)!;
    return {
      status,
      label: APPLICATION_STATUS_LABELS[status],
      medianDays: median(bucket.map((sample) => sample.days)),
      sampleSize: bucket.length,
      lowSample: bucket.length < LOW_SAMPLE_THRESHOLD,
      ongoing: bucket.some((sample) => sample.ongoing),
    };
  });

  return {
    funnel: {
      ...statsMeta(apps.length, "漏斗：曾到达该阶段或其后任一阶段的投递数；分母为当前过滤集合大小。"),
      stages,
    },
    weeklyTrend: {
      ...statsMeta(trendEvents, "周趋势：近 12 个 ISO 周；投递取 appliedAt（缺失时取创建事件时间），面试取面试事件数，Offer 取 Offer 事件或转入 Offer 数。"),
      weeks,
    },
    channelRates: {
      ...statsMeta(apps.length, "渠道转化：回复=曾进入笔试/面试/Offer/未通过（有回音即算）；面试=曾进入面试或 Offer；分母为该渠道全部投递。"),
      rows,
    },
    stageDwell: {
      ...statsMeta(allSamples.length, "阶段停留：相邻状态变更事件间隔的中位天数；当前状态按 now−进入时间计入并标记 ongoing。"),
      rows: dwellRows,
    },
  };
}

// ---------------------------------------------------------------------------
// 本地提醒规则
// ---------------------------------------------------------------------------

export type ApplicationReminderKind = "due-today" | "overdue" | "interview-follow-up" | "stale";
export type ApplicationReminderSeverity = "info" | "warning" | "danger";

export interface ApplicationReminder {
  /** 确定性 id：${applicationId}:${kind}。 */
  id: string;
  applicationId: string;
  kind: ApplicationReminderKind;
  severity: ApplicationReminderSeverity;
  title: string;
  detail: string;
  occurredAt: string;
}

const STALE_STATUSES: readonly ApplicationStatus[] = ["saved", "applied", "assessment"];
const STALE_THRESHOLD_DAYS = 14;
const FOLLOW_UP_THRESHOLD_DAYS = 3;

/**
 * 本地提醒：今日待办 / 逾期 / 面试后 3 天未跟进 / 进行态 14 天无状态变化。
 * 已归档投递一律跳过；id 确定性，按 occurredAt 升序输出。
 */
export function computeApplicationReminders(
  apps: readonly Application[],
  now: string,
): ApplicationReminder[] {
  const today = now.slice(0, 10);
  const nowMs = Date.parse(now);
  const reminders: ApplicationReminder[] = [];

  for (const app of apps) {
    if (app.meta.archivedAt !== null) continue;
    const name = `${app.company} · ${app.position}`;

    if (app.nextStepAt !== null) {
      const day = app.nextStepAt.slice(0, 10);
      if (day === today) {
        reminders.push({
          id: `${app.meta.id}:due-today`,
          applicationId: app.meta.id,
          kind: "due-today",
          severity: "info",
          title: `今日待办：${name}`,
          detail: `下一步（${nextStepTypeLabel(app.nextStepType)}）定于今天。`,
          occurredAt: app.nextStepAt,
        });
      } else if (day < today && app.status !== "rejected" && app.status !== "withdrawn") {
        reminders.push({
          id: `${app.meta.id}:overdue`,
          applicationId: app.meta.id,
          kind: "overdue",
          severity: "danger",
          title: `已逾期：${name}`,
          detail: `下一步（${nextStepTypeLabel(app.nextStepType)}）应于 ${day} 完成，已逾期。`,
          occurredAt: app.nextStepAt,
        });
      }
    }

    if (app.status === "interview") {
      const interviews = app.events
        .filter((event) => event.type === "interview")
        .sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1));
      const last = interviews[0];
      if (last && nowMs - Date.parse(last.occurredAt) > FOLLOW_UP_THRESHOLD_DAYS * DAY_MS) {
        const followedUp = app.events.some(
          (event) => event.type === "follow_up" && event.occurredAt > last.occurredAt,
        );
        if (!followedUp) {
          reminders.push({
            id: `${app.meta.id}:interview-follow-up`,
            applicationId: app.meta.id,
            kind: "interview-follow-up",
            severity: "warning",
            title: `面试待跟进：${name}`,
            detail: `上次面试已超过 ${FOLLOW_UP_THRESHOLD_DAYS} 天，尚无跟进记录。`,
            occurredAt: last.occurredAt,
          });
        }
      }
    }

    if (STALE_STATUSES.includes(app.status)) {
      const changes = app.events
        .filter((event) => event.type === "status_changed" || event.type === "created")
        .sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1));
      const lastChangeAt = changes[0]?.occurredAt ?? app.meta.updatedAt;
      if (nowMs - Date.parse(lastChangeAt) >= STALE_THRESHOLD_DAYS * DAY_MS) {
        reminders.push({
          id: `${app.meta.id}:stale`,
          applicationId: app.meta.id,
          kind: "stale",
          severity: "warning",
          title: `长期无进展：${name}`,
          detail: `状态已超过 ${STALE_THRESHOLD_DAYS} 天未变化，建议更新或归档。`,
          occurredAt: lastChangeAt,
        });
      }
    }
  }

  return reminders.sort((a, b) =>
    a.occurredAt < b.occurredAt ? -1 : a.occurredAt > b.occurredAt ? 1 : a.id < b.id ? -1 : 1,
  );
}
