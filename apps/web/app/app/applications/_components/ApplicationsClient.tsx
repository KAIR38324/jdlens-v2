"use client";

import { pageReads, useInitialRead, type InitialRead } from "../../_components/NavigationReads";
import { PageSkeleton } from "../../_components/PageSkeleton";

/**
 * F10 投递管理主控：一份共享 ApplicationQuery 驱动表格/看板/日历/统计四个
 * 视图（F10-AC01：切换视图不改变记录集）；所有状态变更都经过领域命令
 * changeApplicationStatus + 网关 updateApplicationWithEvent（单事务 CAS），
 * 看板拖拽、表格行内编辑、详情页编辑共用同一条命令路径（F10-AC02）。
 *
 * 持久化：scope "applications" 的 ViewConfig 行 —— 每个视图一行（私有配置），
 * 另加一行 name="shared-query" 承载共享查询与自定义字段定义；保存去抖
 * 600ms，CAS 冲突时提示并可重新载入。活动视图与详情侧栏经 ?view= / ?id=
 * 落入 URL，刷新与前进/后退可恢复。
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type {
  Application,
  ApplicationEvent,
  JD,
  ResumeVariant,
  Resume,
  ViewConfig,
} from "@jdlens/contract-client/generated";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import type { BusinessGateway, SourceRevisionExpectation } from "@jdlens/local-data";
import {
  APPLICATION_STATUS_LABELS,
  appendApplicationEvent,
  archiveApplication,
  buildNextStep,
  changeApplicationStatus,
  clearNextStep,
  computeApplicationReminders,
  createApplication,
  EMPTY_APPLICATION_QUERY,
  filterApplications,
  restoreApplication,
  type ApplicationQuery,
  type ApplicationStatus,
  type ApplicationTimelineEventType,
  type CreateApplicationInput,
  type CustomFieldDef,
  type NextStepType,
} from "@jdlens/domain";
import { getBusinessGateway } from "../../_lib/runtime";
import { useToast } from "../../_components/Toast";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { CollectionEmpty, CollectionHeader } from "../../_components/CollectionChrome";
import { WorkIcon } from "../../_components/WorkIcon";
import { WorkMenu } from "../../_components/WorkMenu";
import {
  APPLICATION_VIEW_TYPES,
  defaultViewConfigRow,
  findViewRow,
  isApplicationViewType,
  parseSharedQuery,
  serializeSharedQuery,
  SHARED_QUERY_ROW_NAME,
  type ApplicationViewType,
} from "../_lib/view-config";
import { ApplicationsToolbar } from "./ApplicationsToolbar";
import { ApplicationTableView } from "./ApplicationTableView";
import { ApplicationBoardView } from "./ApplicationBoardView";
import { ApplicationCalendarView } from "./ApplicationCalendarView";
import { ApplicationStatsView } from "./ApplicationStatsView";
import { useApplicationReflow } from "./useApplicationReflow";
import { ApplicationDetailPanel } from "./ApplicationDetailPanel";
import { ApplicationCreateDialog } from "./ApplicationCreateDialog";
import { CustomFieldsDialog } from "./CustomFieldsDialog";
import { RemindersDialog } from "./RemindersDialog";
import { NextStepDialog } from "./NextStepDialog";
import { checkedCustomResume } from "../../resumes/_lib/custom-resume";
import { selectApplicationResume } from "../_lib/resume-reference";
import { rememberApplicationPreview, takeApplicationPreviewReturn } from "../_lib/preview-return";

/** 四个视图共用的投递命令路径；所有写操作都经 CAS，冲突如实提示。 */
export interface ApplicationCommandApi {
  changeStatus(app: Application, toStatus: ApplicationStatus, opts?: { note?: string }): Promise<boolean>;
  /** 非状态字段编辑（无事件）；status 一律走 changeStatus。 */
  updateFields(app: Application, patch: Partial<Application>, onSaved?: (record: Application) => void): Promise<boolean>;
  addEvent(
    app: Application,
    input: { type: ApplicationTimelineEventType; title: string; note?: string; occurredAt?: string },
  ): Promise<boolean>;
  setNextStep(app: Application, nextStepAt: string, nextStepType: NextStepType, withEvent: boolean): Promise<boolean>;
  clearNextStep(app: Application): Promise<boolean>;
  setArchived(app: Application, archived: boolean): Promise<boolean>;
  requestDelete(app: Application): void;
  batchChangeStatus(apps: Application[], toStatus: ApplicationStatus): Promise<void>;
  batchAddTag(apps: Application[], tag: string): Promise<void>;
  batchSetArchived(apps: Application[], archived: boolean): Promise<void>;
  requestBatchDelete(apps: Application[]): void;
  linkResume?(app: Application, kind: "custom" | "variant" | "none", id: string): Promise<boolean>;
}

const SAVE_DEBOUNCE_MS = 600;
const ACTIVE_VIEW_PANEL = "application-results";

function rowKey(viewType: ApplicationViewType, name: string): string {
  return `${viewType}:${name}`;
}

export function ApplicationsClient({ gateway: injected }: { gateway?: BusinessGateway } = {}) {
  const searchParams = useSearchParams();
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injected ?? (gatewayRef.current ??= getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [events, setEvents] = useState<ApplicationEvent[]>([]);
  const [jds, setJds] = useState<JD[]>([]);
  const [variants, setVariants] = useState<ResumeVariant[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [customs, setCustoms] = useState<CustomResume[]>([]);
  const [query, setQuery] = useState<ApplicationQuery>(EMPTY_APPLICATION_QUERY);
  const [defs, setDefs] = useState<CustomFieldDef[]>([]);
  const [rows, setRows] = useState<Record<string, ViewConfig>>({});
  const [nowTick, setNowTick] = useState(() => new Date().toISOString());

  const [createOpen, setCreateOpen] = useState(false);
  const [customFieldsOpen, setCustomFieldsOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [nextStepDraft, setNextStepDraft] = useState<{ date: string } | null>(null);
  const [prefillJdId, setPrefillJdId] = useState<string | null>(null);
  const [prefillVariantId, setPrefillVariantId] = useState<string | null>(null);
  const [prefillError, setPrefillError] = useState<string | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<Application[] | null>(null);
  const [busy, setBusy] = useState(false);

  // URL 是恢复入口；本地状态是渲染真相，变更时镜像回 URL（replace，不污染历史）。
  const [activeView, setActiveView] = useState<ApplicationViewType>(() => {
    const view = searchParams.get("view");
    return isApplicationViewType(view) ? view : "table";
  });
  const [detailId, setDetailId] = useState<string | null>(() => searchParams.get("id"));
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const urlInitialized = useRef(false);
  const detailTrigger = useRef<HTMLElement | null>(null);
  const lastDetailId = useRef<string | null>(null);
  const previewReturn = useRef<ReturnType<typeof takeApplicationPreviewReturn>>(undefined);
  useLayoutEffect(() => {
    previewReturn.current ??= takeApplicationPreviewReturn(searchParams.get("id"));
  }, []);
  const remindersTrigger = useRef<HTMLButtonElement>(null);
  const createTrigger = useRef<HTMLButtonElement>(null);
  // Consume the overview handoff only after local data loads, so the existing
  // dialog opens with its real list and can restore focus to its page trigger.
  const commandQuery = searchParams.toString();
  useLayoutEffect(() => {
    const params = new URLSearchParams(commandQuery);
    if (loading || loadError || params.has("id") || params.has("fromJd") || params.has("fromVariant")) return;
    const key = params.has("create") ? "create" : "reminders";
    if (params.has("create") && params.has("reminders")) return;
    if (params.getAll(key).length !== 1 || params.get(key) !== "1") return;
    const url = new URL(window.location.href);
    url.searchParams.delete(key);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    (key === "create" ? createTrigger : remindersTrigger).current?.focus({ preventScroll: true });
    if (key === "create") setCreateOpen(true);
    else setRemindersOpen(true);
  }, [loading, loadError, commandQuery]);

  const rowsRef = useRef<Record<string, ViewConfig>>({});
  const knownRowsRef = useRef<Set<string>>(new Set());
  const dirtyRowsRef = useRef<Set<string>>(new Set());
  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const timer of Object.values(saveTimersRef.current)) clearTimeout(timer);
      saveTimersRef.current = {};
    };
  }, []);
  const deleteUndoRef = useRef<{ application: Application; events: ApplicationEvent[] } | null>(null);

  const navigate = useCallback(
    (view: ApplicationViewType, id: string | null) => {
      const suffix = id ? `?view=${view}&id=${encodeURIComponent(id)}` : `?view=${view}`;
      // These views share one local dataset. Mirror intent synchronously so
      // refresh during the drawer exit cannot resurrect the previous detail.
      window.history.replaceState(null, "", `/app/applications${suffix}`);
    },
    [],
  );

  // 初始 URL 恢复（?view= / ?id= / ?fromJd=）。
  useEffect(() => {
    if (urlInitialized.current) return;
    urlInitialized.current = true;
    const fromJd = searchParams.getAll("fromJd");
    const fromVariant = searchParams.getAll("fromVariant");
    if (fromJd.length || fromVariant.length) {
      setPrefillJdId(fromJd.length === 1 ? fromJd[0] || null : null);
      setPrefillVariantId(fromVariant.length === 1 ? fromVariant[0] || null : null);
      setPrefillError(fromJd.length > 1 || fromVariant.length > 1 ? "来源参数不明确，请重新选择关联资料。" : null);
      setCreateOpen(true);
    }
  }, []);

  // 浏览器前进/后退：URL 变化同步回本地状态。
  useEffect(() => {
    if (!urlInitialized.current) return;
    const params = new URLSearchParams(commandQuery);
    const viewParam = params.get("view");
    const nextView = isApplicationViewType(viewParam) ? viewParam : "table";
    setActiveView((current) => (current === nextView ? current : nextView));
    const idParam = params.get("id");
    setDetailId((current) => (current === idParam ? current : idParam));
  }, [commandQuery]);

  const captureView = useApplicationReflow(activeView, ACTIVE_VIEW_PANEL);
  const setView = useCallback(
    (view: ApplicationViewType) => {
      captureView(view);
      setActiveView(view);
      navigate(view, detailId);
    },
    [navigate, detailId, captureView],
  );

  const openDetail = useCallback(
    (id: string, trigger?: HTMLElement | null) => {
      detailTrigger.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setDetailId(id);
      navigate(activeView, id);
    },
    [navigate, activeView],
  );

  const closeDetail = useCallback(() => {
    setDetailId(null);
    navigate(activeView, null);
  }, [navigate, activeView]);

  // ------------------------------------------------------------------
  // 加载
  // ------------------------------------------------------------------

  const reload = useCallback(async (initial?: InitialRead<"/app/applications">) => {
    setLoadError(null);
    try {
      if (initial && "error" in initial) throw initial.error;
      const [appList, eventList, jdList, variantList, configList, customList, resumeList] =
        initial && "value" in initial ? initial.value : await pageReads["/app/applications"](gateway);
      const now = new Date().toISOString();
      setApplications(appList as unknown as Application[]);
      setEvents(eventList as unknown as ApplicationEvent[]);
      setJds(jdList as unknown as JD[]);
      setVariants(variantList as unknown as ResumeVariant[]);
      setResumes(resumeList as unknown as Resume[]);
      setCustoms(customList.map(checkedCustomResume));
      setNowTick(now);

      const scoped = (configList as unknown as ViewConfig[]).filter((row) => row.scope === "applications");
      const nextRows: Record<string, ViewConfig> = {};
      for (const viewType of APPLICATION_VIEW_TYPES) {
        const key = rowKey(viewType, viewType);
        const found = findViewRow(scoped, viewType, viewType);
        nextRows[key] = found ?? defaultViewConfigRow(viewType, viewType, now);
        if (found) knownRowsRef.current.add(key);
      }
      const sharedKey = rowKey("table", SHARED_QUERY_ROW_NAME);
      const sharedFound = findViewRow(scoped, "table", SHARED_QUERY_ROW_NAME);
      nextRows[sharedKey] = sharedFound ?? defaultViewConfigRow("table", SHARED_QUERY_ROW_NAME, now);
      if (sharedFound) knownRowsRef.current.add(sharedKey);

      // 初次加载：共享查询与字段定义从 shared-query 行恢复；脏行（有待保存）不被覆盖。
      const isInitial = Object.keys(rowsRef.current).length === 0;
      const merged: Record<string, ViewConfig> = {};
      for (const [key, row] of Object.entries(nextRows)) {
        merged[key] = dirtyRowsRef.current.has(key) && rowsRef.current[key] ? rowsRef.current[key]! : row;
      }
      rowsRef.current = merged;
      setRows(merged);
      if (isInitial && (sharedFound || previewReturn.current)) {
        const origin = previewReturn.current;
        const saved = sharedFound ? parseSharedQuery(sharedFound.filters) : null;
        const sameConfig = origin && (origin.config === null ? !sharedFound :
          sharedFound?.meta.id === origin.config.id && sharedFound.meta.revision === origin.config.revision);
        setQuery(origin?.query ?? saved!.query);
        setDefs(sameConfig ? origin.defs : (saved?.defs ?? []));
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useInitialRead("/app/applications", reload);

  /** CAS 冲突后用户选择「重新载入」：丢弃本地未保存配置，以服务端为准。 */
  const reloadConfigs = useCallback(async () => {
    dirtyRowsRef.current.clear();
    for (const timer of Object.values(saveTimersRef.current)) clearTimeout(timer);
    saveTimersRef.current = {};
    rowsRef.current = {};
    await reload();
  }, [reload]);

  // ------------------------------------------------------------------
  // ViewConfig 持久化（去抖 + CAS）
  // ------------------------------------------------------------------

  const persistRow = useCallback(
    async (key: string) => {
      const row = rowsRef.current[key];
      if (!row) return;
      dirtyRowsRef.current.delete(key);
      try {
        if (knownRowsRef.current.has(key)) {
          const result = await gateway.update("viewConfigs", row as never, row.meta.revision);
          if (result.status === "conflict") {
            if (!mountedRef.current) return;
            toast({
              message: "视图配置已在别处被修改，本地改动未保存",
              tone: "danger",
              action: { label: "重新载入", onClick: () => void reloadConfigs() },
            });
            return;
          }
          if (result.status === "ok") {
            const entity = result.entity as unknown as ViewConfig;
            rowsRef.current[key] = entity;
            setRows((current) => ({ ...current, [key]: entity }));
          }
        } else {
          const result = await gateway.create("viewConfigs", row as never);
          if (result.status === "created") {
            knownRowsRef.current.add(key);
            const entity = result.entity as unknown as ViewConfig;
            rowsRef.current[key] = entity;
            setRows((current) => ({ ...current, [key]: entity }));
          }
        }
      } catch (error) {
        // 卸载后（含测试环境拆除）不再弹 toast，避免拆除后 setState。
        if (!mountedRef.current) return;
        toast({
          message: `视图配置保存失败：${error instanceof Error ? error.message : "未知错误"}`,
          tone: "danger",
          action: { label: "重新载入", onClick: () => void reloadConfigs() },
        });
      }
    },
    [gateway, toast, reloadConfigs],
  );

  const scheduleRowSave = useCallback(
    (key: string, row: ViewConfig) => {
      rowsRef.current[key] = row;
      dirtyRowsRef.current.add(key);
      const existing = saveTimersRef.current[key];
      if (existing) clearTimeout(existing);
      saveTimersRef.current[key] = setTimeout(() => {
        void persistRow(key);
      }, SAVE_DEBOUNCE_MS);
    },
    [persistRow],
  );

  const updateViewRow = useCallback(
    (viewType: ApplicationViewType, updater: (row: ViewConfig) => ViewConfig) => {
      const key = rowKey(viewType, viewType);
      const base = rowsRef.current[key];
      if (!base) return;
      const next = updater(base);
      setRows((current) => ({ ...current, [key]: next }));
      scheduleRowSave(key, next);
    },
    [scheduleRowSave],
  );

  // 共享查询 / 字段定义变化 → 去抖写入 shared-query 行（内容未变则跳过）。
  const sharedKey = rowKey("table", SHARED_QUERY_ROW_NAME);
  const lastSavedSharedFilters = useRef<string>("");
  useEffect(() => {
    if (loading) return;
    const base = rowsRef.current[sharedKey];
    if (!base) return;
    const filters = serializeSharedQuery(query, defs);
    const signature = JSON.stringify(filters);
    if (signature === lastSavedSharedFilters.current) return;
    lastSavedSharedFilters.current = signature;
    scheduleRowSave(sharedKey, { ...base, filters });
  }, [query, defs, loading, sharedKey, scheduleRowSave]);

  // ------------------------------------------------------------------
  // 派生数据：过滤集合 / 提醒（打开后及每次变更都补算）
  // ------------------------------------------------------------------

  const filtered = useMemo(() => filterApplications(applications, query), [applications, query]);
  const reminders = useMemo(
    () => computeApplicationReminders(applications, nowTick),
    [applications, nowTick],
  );

  const visibleId = detailId ?? leavingId;
  const detailApp = visibleId ? (applications.find((app) => app.meta.id === visibleId) ?? null) : null;
  useLayoutEffect(() => {
    if (detailApp) {
      const id = detailApp.meta.id;
      lastDetailId.current = id;
      if (previewReturn.current?.applicationId === id) {
        const { scrollY } = previewReturn.current;
        previewReturn.current = undefined;
        // Wait for the table to measure its container and mount the correct layout.
        requestAnimationFrame(() => {
          if (mountedRef.current && lastDetailId.current === id) window.scrollTo({ top: scrollY, behavior: "instant" });
        });
      }
      return;
    }
    const id = lastDetailId.current;
    if (!id) return;
    lastDetailId.current = null;
    const origin = detailTrigger.current;
    detailTrigger.current = null;
    if (origin?.isConnected && origin.getClientRects().length) {
      origin.focus({ preventScroll: true });
      return;
    }
    // A preview round trip, resize, or virtualized list can replace the opener.
    // Resolve its current node by record identity at the moment focus returns.
    const panel = document.getElementById(ACTIVE_VIEW_PANEL);
    const replacement = Array.from(panel?.querySelectorAll<HTMLElement>("[data-application-open-id]") ?? [])
      .find(element => element.dataset.applicationOpenId === id && element.getClientRects().length);
    if (replacement) replacement.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    (replacement ?? document.getElementById(`${ACTIVE_VIEW_PANEL}-${activeView}`))?.focus({ preventScroll: true });
  }, [detailApp, activeView]);
  const detailEvents = useMemo(
    () =>
      visibleId
        ? events
            .filter((event) => event.applicationId === visibleId)
            .sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1))
        : [],
    [events, visibleId],
  );

  // ------------------------------------------------------------------
  // 命令路径（AC02：所有状态变更共用 changeApplicationStatus + 单事务 CAS）
  // ------------------------------------------------------------------

  const bumpNow = () => setNowTick(new Date().toISOString());

  /**
   * 网关的 CollectionEntityMap 是 domain 结构子类型；边界处收窄回冻结生成类型
   * （与 MatchHomeClient 的 `as unknown as` 约定一致）。
   */
  const saveWithEvent = useCallback(
    async (application: Application, baseRevision: number, event: ApplicationEvent | null) => {
      const saved = await gateway.updateApplicationWithEvent(application as never, baseRevision, event as never);
      if (saved.status !== "ok") return saved;
      return { ...saved, entity: saved.entity as unknown as Application };
    },
    [gateway],
  );

  const conflictToast = useCallback(() => {
    toast({ message: "操作冲突：这条投递已在别处被修改，请刷新后重试", tone: "danger" });
    void reload();
  }, [toast, reload]);

  const changeStatus = useCallback<ApplicationCommandApi["changeStatus"]>(
    async (app, toStatus, opts) => {
      const now = new Date().toISOString();
      const result = changeApplicationStatus(app, toStatus, now, { source: "manual", note: opts?.note });
      if ("error" in result) {
        if (result.error === "invalid") {
          toast({ message: "无法变更为该状态", tone: "danger" });
        }
        return false;
      }
      const saved = await saveWithEvent(result.application, app.meta.revision, result.event);
      if (saved.status === "conflict" || saved.status === "not-found") {
        conflictToast();
        return false;
      }
      setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
      setEvents((current) => [...current, result.event]);
      bumpNow();
      // 撤销 = 补偿状态变更（manual 来源、备注标明撤销；审计事件永不删除）。
      toast({
        message: `已更新状态：${APPLICATION_STATUS_LABELS[toStatus]}`,
        tone: "success",
        action: {
          label: "撤销",
          onClick: () => {
            void (async () => {
              const undoNow = new Date().toISOString();
              const undo = changeApplicationStatus(saved.entity, app.status, undoNow, {
                source: "manual",
                note: `撤销：${APPLICATION_STATUS_LABELS[app.status]} → ${APPLICATION_STATUS_LABELS[toStatus]}`,
              });
              if ("error" in undo) return;
              const undone = await saveWithEvent(
                undo.application,
                saved.entity.meta.revision,
                undo.event,
              );
              if (undone.status === "conflict" || undone.status === "not-found") {
                conflictToast();
                return;
              }
              setApplications((current) =>
                current.map((item) => (item.meta.id === app.meta.id ? undone.entity : item)),
              );
              setEvents((current) => [...current, undo.event]);
              bumpNow();
              toast({ message: "已撤销状态变更", tone: "info" });
            })();
          },
        },
      });
      return true;
    },
    [gateway, toast, conflictToast],
  );

  const updateFields = useCallback<ApplicationCommandApi["updateFields"]>(
    async (app, patch, onSaved) => {
      const now = new Date().toISOString();
      const updated: Application = { ...app, ...patch, meta: { ...app.meta, updatedAt: now } };
      const saved = await saveWithEvent(updated, app.meta.revision, null);
      if (saved.status === "conflict" || saved.status === "not-found") {
        conflictToast();
        return false;
      }
      onSaved?.(saved.entity);
      setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
      bumpNow();
      return true;
    },
    [gateway, conflictToast],
  );

  const addEvent = useCallback<ApplicationCommandApi["addEvent"]>(
    async (app, input) => {
      const now = new Date().toISOString();
      const { application, event } = appendApplicationEvent(app, input, now);
      const saved = await saveWithEvent(application, app.meta.revision, event);
      if (saved.status === "conflict" || saved.status === "not-found") {
        conflictToast();
        return false;
      }
      setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
      setEvents((current) => [...current, event]);
      bumpNow();
      toast({ message: "已记录事件", tone: "success" });
      return true;
    },
    [gateway, toast, conflictToast],
  );

  const setNextStep = useCallback<ApplicationCommandApi["setNextStep"]>(
    async (app, nextStepAt, nextStepType, withEvent) => {
      const now = new Date().toISOString();
      let next = buildNextStep(app, { nextStepAt, nextStepType }, now);
      let event: ApplicationEvent | null = null;
      if (withEvent) {
        const appended = appendApplicationEvent(
          next,
          { type: "follow_up", title: `设定下一步：${nextStepType}`, occurredAt: nextStepAt },
          now,
        );
        next = appended.application;
        event = appended.event;
      }
      const saved = await saveWithEvent(next, app.meta.revision, event);
      if (saved.status === "conflict" || saved.status === "not-found") {
        conflictToast();
        return false;
      }
      setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
      if (event) setEvents((current) => [...current, event!]);
      bumpNow();
      toast({ message: "已设定下一步", tone: "success" });
      return true;
    },
    [gateway, toast, conflictToast],
  );

  const clearNextStepAction = useCallback<ApplicationCommandApi["clearNextStep"]>(
    async (app) => {
      const now = new Date().toISOString();
      const saved = await saveWithEvent(clearNextStep(app, now), app.meta.revision, null);
      if (saved.status === "conflict" || saved.status === "not-found") {
        conflictToast();
        return false;
      }
      setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
      bumpNow();
      return true;
    },
    [gateway, conflictToast],
  );

  const setArchived = useCallback<ApplicationCommandApi["setArchived"]>(
    async (app, archived) => {
      const now = new Date().toISOString();
      const next = archived ? archiveApplication(app, now) : restoreApplication(app, now);
      const saved = await saveWithEvent(next, app.meta.revision, null);
      if (saved.status === "conflict" || saved.status === "not-found") {
        conflictToast();
        return false;
      }
      setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
      bumpNow();
      toast({ message: archived ? "已归档" : "已恢复", tone: "success" });
      return true;
    },
    [gateway, toast, conflictToast],
  );

  const batchChangeStatus = useCallback<ApplicationCommandApi["batchChangeStatus"]>(
    async (apps, toStatus) => {
      const now = new Date().toISOString();
      let ok = 0;
      for (const app of apps) {
        const result = changeApplicationStatus(app, toStatus, now, { source: "manual" });
        if ("error" in result) {
          if (result.error === "noop") ok += 1; // 已在目标状态，视为达成
          continue;
        }
        const saved = await saveWithEvent(result.application, app.meta.revision, result.event);
        if (saved.status === "ok") {
          ok += 1;
          setApplications((current) => current.map((item) => (item.meta.id === app.meta.id ? saved.entity : item)));
          setEvents((current) => [...current, result.event]);
        }
      }
      bumpNow();
      toast({
        message:
          ok === apps.length ? `已更新 ${ok}/${apps.length} 条投递状态` : `已更新 ${ok}/${apps.length} 条投递状态，其余发生冲突或未变`,
        tone: ok === apps.length ? "success" : "danger",
      });
      if (ok !== apps.length) void reload();
    },
    [gateway, toast, reload],
  );

  const batchAddTag = useCallback<ApplicationCommandApi["batchAddTag"]>(
    async (apps, tag) => {
      const trimmed = tag.trim();
      if (!trimmed) return;
      let ok = 0;
      for (const app of apps) {
        if (app.tags.includes(trimmed)) {
          ok += 1;
          continue;
        }
        const done = await updateFields(app, { tags: [...app.tags, trimmed].slice(0, 100) });
        if (done) ok += 1;
      }
      toast({ message: `已为 ${ok}/${apps.length} 条投递添加标签「${trimmed}」`, tone: ok === apps.length ? "success" : "danger" });
    },
    [updateFields, toast],
  );

  const batchSetArchived = useCallback<ApplicationCommandApi["batchSetArchived"]>(
    async (apps, archived) => {
      let ok = 0;
      for (const app of apps) {
        const done = await setArchived(app, archived);
        if (done) ok += 1;
      }
      if (ok !== apps.length) {
        toast({ message: `已${archived ? "归档" : "恢复"} ${ok}/${apps.length} 条投递`, tone: "danger" });
      }
    },
    [setArchived, toast],
  );

  // ------------------------------------------------------------------
  // 删除（图级原子 op：投递 + 其事件，全有或全无；成功后提供会话内撤销）
  // ------------------------------------------------------------------

  const requestDelete = useCallback((app: Application) => setDeleteTargets([app]), []);
  const requestBatchDelete = useCallback((apps: Application[]) => setDeleteTargets(apps), []);

  const confirmDelete = useCallback(async () => {
    if (!deleteTargets || deleteTargets.length === 0) return;
    setBusy(true);
    let ok = 0;
    let lastUndo: { application: Application; events: ApplicationEvent[] } | null = null;
    try {
      for (const app of deleteTargets) {
        const appEvents = events.filter((event) => event.applicationId === app.meta.id);
        const result = await gateway.deleteEntityGraph({
          target: { collection: "applications", entityId: app.meta.id, expectedRevision: app.meta.revision },
          mode: "delete",
          dependents: appEvents.map((event) => ({
            collection: "applicationEvents" as const,
            entityId: event.meta.id,
            expectedRevision: event.meta.revision,
            via: null,
          })),
        });
        if (result.status !== "ok") continue;
        ok += 1;
        lastUndo = { application: app, events: appEvents };
        setApplications((current) => current.filter((item) => item.meta.id !== app.meta.id));
        setEvents((current) => current.filter((item) => item.applicationId !== app.meta.id));
      }
      setDeleteTargets(null);
      if (detailId && deleteTargets.some((app) => app.meta.id === detailId)) closeDetail();
      bumpNow();
      if (ok === 1 && deleteTargets.length === 1 && lastUndo) {
        deleteUndoRef.current = lastUndo;
        toast({
          message: "已删除投递及其时间线",
          tone: "success",
          action: {
            label: "撤销",
            onClick: () => {
              void (async () => {
                const snapshot = deleteUndoRef.current;
                deleteUndoRef.current = null;
                if (!snapshot) return;
                await gateway.create("applications", snapshot.application as never);
                for (const event of snapshot.events) {
                  await gateway.create("applicationEvents", event as never);
                }
                await reload();
              })();
            },
          },
        });
      } else {
        toast({
          message: `已删除 ${ok}/${deleteTargets.length} 条投递`,
          tone: ok === deleteTargets.length ? "success" : "danger",
        });
        if (ok !== deleteTargets.length) void reload();
      }
    } catch (error) {
      toast({
        message: `删除失败，所有数据保持不变：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
      setDeleteTargets(null);
      void reload();
    } finally {
      setBusy(false);
    }
  }, [deleteTargets, events, gateway, toast, reload, detailId, closeDetail]);

  // ------------------------------------------------------------------
  // 创建 / 自定义字段
  // ------------------------------------------------------------------

  const createApp = useCallback(
    async (input: CreateApplicationInput, customId?: string): Promise<string | null> => {
      const sources: SourceRevisionExpectation[] = [];
      if (input.jdId) {
        const expected = jds.find(item => item.meta.id === input.jdId);
        const latest = await gateway.get("jds", input.jdId);
        if (!expected || !latest || latest.meta.archivedAt !== null || latest.meta.revision !== expected.meta.revision) {
          await reload();
          throw new Error("关联 JD 已删除、归档或修改，请重新选择。");
        }
        sources.push({ collection: "jds", id: input.jdId, revision: expected.meta.revision });
      }
      if (input.resumeVariantId) {
        const expected = variants.find(item => item.meta.id === input.resumeVariantId);
        const latest = await gateway.get("resumeVariants", input.resumeVariantId);
        if (!expected || !latest || latest.meta.archivedAt !== null || latest.meta.revision !== expected.meta.revision) {
          await reload();
          throw new Error("关联定向简历已删除、归档或修改，请重新选择。");
        }
        sources.push({ collection: "resumeVariants", id: input.resumeVariantId, revision: expected.meta.revision });
      }
      const now = new Date().toISOString();
      const created = createApplication(input, now);
      const application = customId ? await selectApplicationResume(gateway, created.application, "custom", customId, now) : created.application;
      const event = created.event;
      let result;
      try {
        result = await gateway.createApplicationWithEvent(application as never, event as never, sources);
      } catch (error) {
        if (error instanceof Error && error.name === "SourceRevisionConflictError") {
          await reload();
          const collection = (error as Error & { collection?: string }).collection;
          throw new Error(collection === "jds" ? "关联 JD 已删除、归档或修改，请重新选择。" : "关联定向简历已删除、归档或修改，请重新选择。");
        }
        throw error;
      }
      if (result.status === "exists") {
        toast({ message: "创建失败：记录已存在，请重试", tone: "danger" });
        return null;
      }
      setApplications((current) => [...current, application]);
      setEvents((current) => [...current, event]);
      bumpNow();
      toast({
        message: "已创建投递",
        tone: "success",
        action: { label: "查看", onClick: () => openDetail(application.meta.id, createTrigger.current) },
      });
      return application.meta.id;
    },
    [gateway, toast, openDetail, jds, variants, reload],
  );
  const linkResume = useCallback<NonNullable<ApplicationCommandApi["linkResume"]>>(async (app, kind, id) => {
    const next = await selectApplicationResume(gateway, app, kind, id, new Date().toISOString());
    const saved = await saveWithEvent(next, app.meta.revision, null);
    if (saved.status !== "ok") { conflictToast(); return false; }
    setApplications(current => current.map(item => item.meta.id === app.meta.id ? saved.entity : item));
    bumpNow(); return true;
  }, [gateway, saveWithEvent, conflictToast]);

  /** 删除自定义字段：先把该键从所有投递上剥离（逐条 CAS，诚实 X/Y），再移除定义。 */
  const deleteCustomField = useCallback(
    async (key: string): Promise<void> => {
      const affected = applications.filter((app) => {
        const raw = app.customFields[key];
        return raw !== undefined && raw !== null && raw !== "";
      });
      let ok = 0;
      for (const app of affected) {
        const customFields = { ...app.customFields };
        delete customFields[key];
        const done = await updateFields(app, { customFields });
        if (done) ok += 1;
      }
      setDefs((current) => current.filter((def) => def.key !== key));
      setQuery((current) => ({
        ...current,
        customFieldFilters: current.customFieldFilters.filter((filter) => filter.key !== key),
      }));
      toast({
        message:
          ok === affected.length
            ? `已删除字段并清理 ${ok} 条投递上的取值`
            : `字段已删除；取值清理 ${ok}/${affected.length} 条，其余发生冲突请刷新后重试`,
        tone: ok === affected.length ? "success" : "danger",
      });
    },
    [applications, updateFields, toast],
  );

  const api = useMemo<ApplicationCommandApi>(
    () => ({
      changeStatus,
      updateFields,
      linkResume,
      addEvent,
      setNextStep,
      clearNextStep: clearNextStepAction,
      setArchived,
      requestDelete,
      batchChangeStatus,
      batchAddTag,
      batchSetArchived,
      requestBatchDelete,
    }),
    [
      changeStatus,
      updateFields,
      linkResume,
      addEvent,
      setNextStep,
      clearNextStepAction,
      setArchived,
      requestDelete,
      batchChangeStatus,
      batchAddTag,
      batchSetArchived,
      requestBatchDelete,
    ],
  );

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  if (loading) {
    return <PageSkeleton kind="applications" />;
  }

  if (loadError) {
    return (
      <div className="jd-collection">
        <CollectionHeader title="投递管理" />
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">读取失败</span>
          <p className="mt-1 text-sm">{loadError}。数据仍在本地，未丢失；请重试。</p>
        </div>
        <button type="button" className="jd-btn jd-btn--secondary mt-4" onClick={() => void reload()}>
          重试
        </button>
      </div>
    );
  }

  const tableRow = rows[rowKey("table", "table")] ?? defaultViewConfigRow("table", "table", nowTick);
  const boardRow = rows[rowKey("board", "board")] ?? defaultViewConfigRow("board", "board", nowTick);
  const calendarRow = rows[rowKey("calendar", "calendar")] ?? defaultViewConfigRow("calendar", "calendar", nowTick);

  const empty = filtered.length ? null : applications.length === 0 ? (
    <CollectionEmpty icon="applications" title="还没有投递记录" detail="先添加公司和职位，之后可以随时更新状态和跟进时间。">
      <button type="button" className="jd-btn jd-btn--secondary" onClick={() => setCreateOpen(true)}>
        <WorkIcon name="plus" />记录第一份投递
      </button>
    </CollectionEmpty>
  ) : !query.includeArchived && applications.every(app => app.meta.archivedAt !== null) ? (
    <CollectionEmpty icon="archive" title="投递记录都已归档">
      <button type="button" className="jd-btn jd-btn--secondary"
        onClick={() => setQuery({ ...EMPTY_APPLICATION_QUERY, includeArchived: true })}>查看已归档</button>
    </CollectionEmpty>
  ) : (
    <CollectionEmpty icon="search" title="没有符合条件的投递" detail="换一个公司名、职位或筛选条件试试。">
      <button type="button" className="jd-btn jd-btn--secondary" onClick={() => {
        setQuery(EMPTY_APPLICATION_QUERY);
        document.querySelector<HTMLInputElement>('.desk-applications .jd-collection-search input')?.focus();
      }}>清除搜索和筛选</button>
    </CollectionEmpty>
  );

  return (
    <div className="jd-collection desk-applications">
      <CollectionHeader title="投递管理">
        <WorkMenu label="投递设置" icon="settings" className="jd-collection-menu--start">
          <button type="button" onClick={() => setCustomFieldsOpen(true)}><WorkIcon name="settings" />自定义字段</button>
        </WorkMenu>
        <button type="button" ref={remindersTrigger} className="jd-work-button" onClick={() => setRemindersOpen(true)}>
          <WorkIcon name="bell" />提醒
          {reminders.length > 0 ? <span className="jd-application-reminder-count">{reminders.length}</span> : null}
        </button>
        <button type="button" ref={createTrigger} className="jd-btn jd-btn--primary jd-collection-action" onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setCreateOpen(true);
        }}>
          <WorkIcon name="plus" />新增投递
        </button>
      </CollectionHeader>

      <ApplicationsToolbar
        query={query}
        onQueryChange={setQuery}
        applications={applications}
        defs={defs}
        activeView={activeView}
        onViewChange={setView}
        resultCount={filtered.length}
        panelId={ACTIVE_VIEW_PANEL}
      />

      <div className="jd-application-view" data-shared-items="" role="tabpanel" id={ACTIVE_VIEW_PANEL}
        aria-labelledby={`${ACTIVE_VIEW_PANEL}-${activeView}`}>
        {activeView === "table" ? (
          <ApplicationTableView
            apps={filtered}
            initialDetailId={visibleId}
            empty={empty}
            row={tableRow}
            defs={defs}
            onRowChange={(updater) => updateViewRow("table", updater)}
            api={api}
            onOpenDetail={openDetail}
          />
        ) : null}
        {activeView === "board" ? (
          <ApplicationBoardView
            apps={filtered}
            empty={empty}
            row={boardRow}
            defs={defs}
            onRowChange={(updater) => updateViewRow("board", updater)}
            api={api}
            onOpenDetail={openDetail}
          />
        ) : null}
        {activeView === "calendar" ? (
          <ApplicationCalendarView
            apps={filtered}
            row={calendarRow}
            onRowChange={(updater) => updateViewRow("calendar", updater)}
            onOpenDetail={openDetail}
            onCreateNextStep={(date) => setNextStepDraft({ date })}
          />
        ) : null}
        {activeView === "statistics" ? <ApplicationStatsView apps={filtered} now={nowTick} /> : null}
      </div>

      {detailApp ? (
        <ApplicationDetailPanel
          key={detailApp.meta.id}
          application={detailApp}
          events={detailEvents}
          reminders={reminders.filter((reminder) => reminder.applicationId === detailApp.meta.id)}
          defs={defs}
          jds={jds}
          variants={variants}
          customs={customs}
          resumes={resumes}
          api={api}
          originRef={detailTrigger}
          onExitStart={() => { setLeavingId(detailApp.meta.id); closeDetail(); }}
          onClose={() => setLeavingId(null)}
          activeView={activeView}
          onPreviewVariant={variantId => {
            const row = rowsRef.current[sharedKey];
            const config = knownRowsRef.current.has(sharedKey) && row ? { id: row.meta.id, revision: row.meta.revision } : null;
            rememberApplicationPreview({ applicationId: detailApp.meta.id, variantId, query, defs, config, scrollY: window.scrollY });
          }}
        />
      ) : null}

      <ApplicationCreateDialog
        open={createOpen}
        jds={jds}
        variants={variants}
        customs={customs}
        prefillJdId={prefillJdId}
        prefillVariantId={prefillVariantId}
        prefillError={prefillError}
        onClose={(created) => {
          const url = new URL(window.location.href);
          const fromEntry = url.searchParams.has("fromJd") || url.searchParams.has("fromVariant");
          setCreateOpen(false);
          setPrefillJdId(null);
          setPrefillVariantId(null);
          setPrefillError(null);
          url.searchParams.delete("fromJd");
          url.searchParams.delete("fromVariant");
          window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
          if (fromEntry && !created) requestAnimationFrame(() => createTrigger.current?.focus({ preventScroll: true }));
        }}
        onSubmit={createApp}
      />

      <CustomFieldsDialog
        open={customFieldsOpen}
        defs={defs}
        applications={applications}
        onChange={setDefs}
        onDeleteDef={deleteCustomField}
        onClose={() => setCustomFieldsOpen(false)}
      />

      <RemindersDialog
        open={remindersOpen}
        reminders={reminders}
        applications={applications}
        onOpenDetail={(id) => {
          setRemindersOpen(false);
          openDetail(id, remindersTrigger.current);
        }}
        onClose={() => {
          setRemindersOpen(false);
          // A touch dismissal may finish its pointer focus after the dialog's
          // cleanup; restore the page trigger once that gesture completes.
          requestAnimationFrame(() => remindersTrigger.current?.focus({ preventScroll: true }));
        }}
      />

      {nextStepDraft ? (
        <NextStepDialog
          date={nextStepDraft.date}
          applications={applications}
          onSubmit={async (app, type, withEvent) => {
            const done = await api.setNextStep(app, `${nextStepDraft.date}T09:00:00.000Z`, type, withEvent);
            if (done) setNextStepDraft(null);
          }}
          onClose={() => setNextStepDraft(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTargets !== null}
        title={deleteTargets && deleteTargets.length > 1 ? `删除 ${deleteTargets.length} 条投递` : "删除投递"}
        body={
          <p>
            将一并删除
            {deleteTargets
              ? ` ${deleteTargets.length} 条投递及其 ${deleteTargets.reduce(
                  (sum, app) => sum + events.filter((event) => event.applicationId === app.meta.id).length,
                  0,
                )} 条时间线事件`
              : ""}
            。删除后不可直接恢复（本次会话内可撤销）；关联的 JD 与简历不受影响。
          </p>
        }
        confirmLabel="确认删除"
        destructive
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTargets(null)}
      />
    </div>
  );
}
