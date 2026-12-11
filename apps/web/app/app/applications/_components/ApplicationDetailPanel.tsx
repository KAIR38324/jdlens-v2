"use client";

/**
 * F10 投递详情侧栏（路由保持，?id= 恢复）：概要编辑、关联资产（JD/简历变体
 * 实时解析；目标已删除时显示「已删除」并以 linkedAssetSnapshots 快照兜底，
 * F10-AC07）、完整时间线（applicationEvents 存储）、下一步设定/清除、备注/
 * 标签/自定义字段编辑、归档/恢复、删除（图级原子流程）。状态编辑与看板
 * 拖拽、表格行内编辑走同一条 changeApplicationStatus 命令路径（AC02）。
 */
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Application, ApplicationEvent, JD, Resume, ResumeVariant } from "@jdlens/contract-client/generated";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { checkedApplication } from "../_lib/resume-reference";
import {
  APPLICATION_EVENT_TYPE_LABELS,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  canArchive,
  encodeCustomFieldValue,
  isTerminalApplicationStatus,
  NEXT_STEP_TYPES,
  NEXT_STEP_TYPE_LABELS,
  nextStepTypeLabel,
  validateCustomFieldValue,
  type ApplicationStatus,
  type ApplicationReminder,
  type ApplicationTimelineEventType,
  type CustomFieldDef,
  type NextStepType,
} from "@jdlens/domain";
import { inputClassName } from "../../_components/Field";
import { WorkIcon } from "../../_components/WorkIcon";
import { lockDocumentScroll } from "../../_lib/scroll-lock";
import type { ApplicationCommandApi } from "./ApplicationsClient";
import { EVENT_TYPE_COLOR, formatDateTime, PRIORITY_LABELS } from "../_lib/view-config";
import { CustomResumeReference } from "./CustomResumeReference";
import type { ApplicationViewType } from "../_lib/view-config";

const EVENT_TYPE_OPTIONS: readonly ApplicationTimelineEventType[] = [
  "note",
  "assessment",
  "interview",
  "follow_up",
  "offer",
  "custom",
];

function LinkedAsset({
  label,
  assetId,
  exists,
  deletedSnapshot,
  snapshotTitle,
  snapshotCompany,
}: {
  label: string;
  assetId: string | null;
  exists: boolean;
  deletedSnapshot: boolean;
  snapshotTitle?: string;
  snapshotCompany?: string | null;
}) {
  if (assetId === null && !deletedSnapshot) {
    return (
      <p className="text-sm text-ink-soft">
        {label}：未关联
      </p>
    );
  }
  if (exists) {
    return (
      <p className="text-sm">
        {label}：{snapshotTitle}
        {snapshotCompany ? ` @ ${snapshotCompany}` : ""}
      </p>
    );
  }
  // F10-AC07：目标已删除 —— 明示并以快照兜底，不留悬空引用假象。
  return (
    <p className="text-sm">
      {label}：<span className="text-[var(--danger)]">已删除</span>
      {snapshotTitle ? (
        <span className="ml-1 text-ink-soft">
          （快照：{snapshotTitle}
          {snapshotCompany ? ` @ ${snapshotCompany}` : ""}）
        </span>
      ) : null}
    </p>
  );
}

export function ApplicationDetailPanel({
  application,
  events,
  reminders,
  defs,
  jds,
  variants,
  customs = [],
  resumes = [],
  api,
  onClose,
  activeView = "table",
  onPreviewVariant,
}: {
  application: Application;
  events: readonly ApplicationEvent[];
  reminders: readonly ApplicationReminder[];
  defs: readonly CustomFieldDef[];
  jds: readonly JD[];
  variants: readonly ResumeVariant[];
  customs?: readonly CustomResume[];
  resumes?: readonly Resume[];
  api: ApplicationCommandApi;
  onClose: () => void;
  activeView?: ApplicationViewType;
  onPreviewVariant?: (variantId: string) => void;
}) {
  const [resumeError, setResumeError] = useState<string | null>(null);
  const customApplication = "customResumeId" in application || "customResumeSnapshot" in application ? checkedApplication(application) : undefined;
  const [resumeBusy, setResumeBusy] = useState(false);
  const chooseResume = async (value: string) => {
    if (!api.linkResume) return;
    const [kind, id = ""] = value.split(":"); setResumeBusy(true); setResumeError(null);
    try { if (!await api.linkResume(application, kind === "custom" ? "custom" : kind === "variant" ? "variant" : "none", id)) setResumeError("简历关联保存未完成，请重试"); }
    catch (error) { setResumeError(error instanceof Error ? error.message : "简历关联失败"); }
    finally { setResumeBusy(false); }
  };
  const [draft, setDraft] = useState({
    company: application.company,
    position: application.position,
    location: application.location ?? "",
    source: application.source ?? "",
    url: application.url ?? "",
    appliedAt: application.appliedAt?.slice(0, 10) ?? "",
    contactName: application.contactName ?? "",
    contactRole: application.contactRole ?? "",
    contactInfo: application.contactInfo ?? "",
    notes: application.notes,
    tags: application.tags.join(","),
  });
  const [eventType, setEventType] = useState<ApplicationTimelineEventType>("note");
  const [eventTitle, setEventTitle] = useState("");
  const [eventNote, setEventNote] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [nextStepDate, setNextStepDate] = useState(application.nextStepAt?.slice(0, 10) ?? "");
  const [nextStepType, setNextStepType] = useState<NextStepType>(
    NEXT_STEP_TYPES.includes(application.nextStepType as NextStepType)
      ? (application.nextStepType as NextStepType)
      : "follow_up",
  );

  // 切换投递时同步草稿。
  useEffect(() => {
    setDraft({
      company: application.company,
      position: application.position,
      location: application.location ?? "",
      source: application.source ?? "",
      url: application.url ?? "",
      appliedAt: application.appliedAt?.slice(0, 10) ?? "",
      contactName: application.contactName ?? "",
      contactRole: application.contactRole ?? "",
      contactInfo: application.contactInfo ?? "",
      notes: application.notes,
      tags: application.tags.join(","),
    });
    setNextStepDate(application.nextStepAt?.slice(0, 10) ?? "");
  }, [application]);

  const drawerTitle = useRef<HTMLHeadingElement>(null);
  const drawerContent = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => lockDocumentScroll(), []);
  useLayoutEffect(() => {
    if (drawerContent.current) drawerContent.current.scrollTop = 0;
    drawerTitle.current?.focus({ preventScroll: true });
  }, [application.meta.id]);

  const commitText = (field: "company" | "position" | "location" | "source" | "url" | "contactName" | "contactRole" | "contactInfo" | "notes") => {
    const value = draft[field];
    const current = application[field] ?? (field === "notes" ? "" : null);
    const next = field === "company" || field === "position" || field === "notes" ? value : value || null;
    if (next === current) return;
    if ((field === "company" || field === "position") && value.trim() === "") return;
    void api.updateFields(application, { [field]: field === "company" || field === "position" ? value.trim() : next });
  };

  const commitTags = () => {
    const tags = draft.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean).slice(0, 100);
    if (JSON.stringify(tags) === JSON.stringify(application.tags)) return;
    void api.updateFields(application, { tags });
  };

  const commitAppliedAt = () => {
    const next = draft.appliedAt ? `${draft.appliedAt}T09:00:00.000Z` : null;
    if (next === application.appliedAt) return;
    void api.updateFields(application, { appliedAt: next });
  };

  const commitCustomField = (def: CustomFieldDef, value: unknown) => {
    const encoded = encodeCustomFieldValue(def, value);
    const validation = validateCustomFieldValue(def, encoded);
    if (!validation.ok) return;
    if ((application.customFields[def.key] ?? null) === encoded) return;
    void api.updateFields(application, { customFields: { ...application.customFields, [def.key]: encoded } });
  };

  // 删除会把 FK 置空，deleted 快照仍是独立的历史证据；有 FK 时只能匹配
  // 同一 assetId，不能借同类旧资产的名称冒充当前引用。多次删除取最新快照。
  const findSnapshot = (assetType: "jd" | "resumeVariant", assetId: string | null) =>
    application.linkedAssetSnapshots
      .filter((snapshot) => snapshot.assetType === assetType &&
        (assetId === null ? snapshot.deleted : snapshot.assetId === assetId))
      .sort((left, right) => Date.parse(right.capturedAt) - Date.parse(left.capturedAt))[0];
  const jdSnapshot = findSnapshot("jd", application.jdId);
  const variantSnapshot = findSnapshot("resumeVariant", application.resumeVariantId);
  const jd = application.jdId ? jds.find((item) => item.meta.id === application.jdId) : undefined;
  const variant = application.resumeVariantId
    ? variants.find((item) => item.meta.id === application.resumeVariantId)
    : undefined;

  const custom = customApplication?.customResumeId ? customs.find(item => item.meta.id === customApplication.customResumeId && item.meta.archivedAt === null) : undefined;
  const parentId = variant?.meta.archivedAt === null && variant.targetJdId === jd?.meta.id ? variant.parentResumeId : custom?.parentResumeId;
  const parent = parentId ? resumes.find(item => item.meta.id === parentId && item.meta.archivedAt === null) : undefined;
  const interviewParams = new URLSearchParams({ jd: application.jdId ?? "", application: application.meta.id });
  if (parent) interviewParams.set("resume", parent.meta.id);

  return (
    <aside
      aria-label={`投递详情：${application.company}`}
      className="jd-application-drawer fixed inset-y-0 right-0 flex flex-col border-l border-hairline bg-surface shadow-[var(--shadow-popover)]"
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <header className="jd-application-drawer__header">
        <div>
          <h2 tabIndex={-1} ref={drawerTitle} aria-label={`${application.company} · ${application.position}`}>{application.position}</h2>
          <p>{application.company}</p>
        </div>
        <button type="button" aria-label="关闭详情" className="jd-work-button jd-work-icon-button" onClick={onClose}>
          <WorkIcon name="close" />
        </button>
      </header>

      <div role="region" aria-label="投递详情内容" tabIndex={0} className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-4" ref={drawerContent}>
        {jd?.meta.archivedAt === null ? <div>
          <Link href={`/app/interview?${interviewParams}`} className="jd-btn jd-btn--secondary jd-collection-action"><WorkIcon name="interview" />准备面试</Link>
          <p className="mt-1 text-xs text-ink-soft">{parent ? `来源母版：${parent.name}` : "请选择来源母版"}</p>
        </div> : null}
        {application.meta.archivedAt !== null ? (
          <p className="jd-alert text-xs" data-tone="info">
            <span className="jd-alert__label">已归档</span> 归档于 {formatDateTime(application.meta.archivedAt)}；归档不是删除，可恢复。
          </p>
        ) : null}

        {reminders.length > 0 ? (
          <section aria-label="本条投递的提醒">
            <ul className="space-y-1.5">
              {reminders.map((reminder) => (
                <li key={reminder.id} className="jd-alert text-xs" data-tone={reminder.severity}>
                  <span className="jd-alert__label">{reminder.title}</span> {reminder.detail}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {customApplication?.customResumeSnapshot && (
          <section aria-label="投递稿" className="space-y-2">
            <h3 className="text-sm font-semibold">投递稿</h3>
            <p className="text-xs text-ink-soft">投递时留存的只读快照，不随原稿更新。</p>
            <CustomResumeReference application={customApplication} customs={customs} />
          </section>
        )}

        {/* 概要编辑 */}
        <section aria-label="概要" className="space-y-3">
          <h3 className="text-sm font-semibold">概要</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium">
              公司
              <input
                type="text"
                className={`${inputClassName} mt-1`}
                value={draft.company}
                onChange={(event) => setDraft({ ...draft, company: event.target.value })}
                onBlur={() => commitText("company")}
              />
            </label>
            <label className="block text-xs font-medium">
              职位
              <input
                type="text"
                className={`${inputClassName} mt-1`}
                value={draft.position}
                onChange={(event) => setDraft({ ...draft, position: event.target.value })}
                onBlur={() => commitText("position")}
              />
            </label>
            <label className="block text-xs font-medium">
              状态（变更会记录事件）
              <select
                aria-label="详情状态"
                className={`${inputClassName} mt-1`}
                value={application.status}
                onChange={(event) => void api.changeStatus(application, event.target.value as ApplicationStatus)}
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {APPLICATION_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium">
              优先级
              <select
                className={`${inputClassName} mt-1`}
                value={application.priority}
                onChange={(event) => void api.updateFields(application, { priority: event.target.value as Application["priority"] })}
              >
                {(Object.keys(PRIORITY_LABELS) as (keyof typeof PRIORITY_LABELS)[]).map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABELS[priority]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium">
              来源
              <input
                type="text"
                className={`${inputClassName} mt-1`}
                value={draft.source}
                onChange={(event) => setDraft({ ...draft, source: event.target.value })}
                onBlur={() => commitText("source")}
              />
            </label>
            <label className="block text-xs font-medium">
              地点
              <input
                type="text"
                className={`${inputClassName} mt-1`}
                value={draft.location}
                onChange={(event) => setDraft({ ...draft, location: event.target.value })}
                onBlur={() => commitText("location")}
              />
            </label>
            <label className="block text-xs font-medium">
              投递日期
              <input
                type="date"
                className={`${inputClassName} mt-1`}
                value={draft.appliedAt}
                onChange={(event) => setDraft({ ...draft, appliedAt: event.target.value })}
                onBlur={commitAppliedAt}
              />
            </label>
            <label className="block text-xs font-medium">
              链接
              <input
                type="url"
                className={`${inputClassName} mt-1`}
                value={draft.url}
                onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                onBlur={() => commitText("url")}
              />
            </label>
            <label className="block text-xs font-medium">
              联系人
              <input
                type="text"
                className={`${inputClassName} mt-1`}
                value={draft.contactName}
                onChange={(event) => setDraft({ ...draft, contactName: event.target.value })}
                onBlur={() => commitText("contactName")}
              />
            </label>
            <label className="block text-xs font-medium">
              联系人角色
              <input
                type="text"
                className={`${inputClassName} mt-1`}
                value={draft.contactRole}
                onChange={(event) => setDraft({ ...draft, contactRole: event.target.value })}
                onBlur={() => commitText("contactRole")}
              />
            </label>
          </div>
          <label className="block text-xs font-medium">
            标签（逗号分隔）
            <input
              type="text"
              className={`${inputClassName} mt-1`}
              value={draft.tags}
              onChange={(event) => setDraft({ ...draft, tags: event.target.value })}
              onBlur={commitTags}
            />
          </label>
          <label className="block text-xs font-medium">
            备注
            <textarea
              rows={3}
              className={`${inputClassName} mt-1`}
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
              onBlur={() => commitText("notes")}
            />
          </label>
        </section>

        {/* 关联资产 */}
        <section aria-label="关联资产" className="space-y-1">
          <h3 className="text-sm font-semibold">关联资产</h3>
          {api.linkResume && <label className="block text-sm">使用的简历<select aria-label="使用的简历" className={inputClassName} disabled={resumeBusy} value={customApplication?.customResumeId ? `custom:${customApplication.customResumeId}` : application.resumeVariantId ? `variant:${application.resumeVariantId}` : "none"} onChange={event => { void chooseResume(event.target.value); }}><option value="none">不关联简历</option><optgroup label="定向简历">{variants.filter(resume => resume.meta.archivedAt === null || resume.meta.id === application.resumeVariantId).map(resume => <option key={resume.meta.id} value={`variant:${resume.meta.id}`}>{resume.name}</option>)}</optgroup><optgroup label="自定义简历">{customs.filter(resume => resume.meta.archivedAt === null || resume.meta.id === customApplication?.customResumeId).map(resume => <option key={resume.meta.id} value={`custom:${resume.meta.id}`}>{resume.name}</option>)}</optgroup></select></label>}
          {resumeError && <p role="alert">{resumeError}</p>}
          <LinkedAsset
            label="JD"
            assetId={application.jdId}
            exists={jd !== undefined}
            deletedSnapshot={jdSnapshot?.deleted === true}
            snapshotTitle={jd?.title ?? jdSnapshot?.title}
            snapshotCompany={jd?.company ?? jdSnapshot?.company ?? null}
          />
          <LinkedAsset
            label="简历变体"
            assetId={application.resumeVariantId}
            exists={variant !== undefined}
            deletedSnapshot={variantSnapshot?.deleted === true}
            snapshotTitle={variant?.name ?? variantSnapshot?.title}
            snapshotCompany={null}
          />
          <div className="flex flex-wrap gap-2">
            {jd ? <Link className="jd-work-button" href={`/app/jds/${encodeURIComponent(jd.meta.id)}`}>查看 JD</Link> : null}
            {variant ? <Link className="jd-work-button" href={`/app/resumes/${encodeURIComponent(variant.meta.id)}/preview?fromApplication=${encodeURIComponent(application.meta.id)}&fromView=${activeView}`} onNavigate={() => onPreviewVariant?.(variant.meta.id)}>查看定向稿</Link> : null}
          </div>
          {variant && <p className="text-xs text-ink-soft">定向稿显示当前内容，可能与投递时不同。</p>}
          {customApplication && !customApplication.customResumeSnapshot && <CustomResumeReference application={customApplication} customs={customs} />}
        </section>

        {/* 下一步 */}
        <section aria-label="下一步" className="space-y-2">
          <h3 className="text-sm font-semibold">下一步</h3>
          <p className="text-xs text-ink-soft">
            当前：{application.nextStepAt ? `${formatDateTime(application.nextStepAt)} · ${nextStepTypeLabel(application.nextStepType)}` : "未设置"}
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="block text-xs font-medium">
              日期
              <input
                type="date"
                className={`${inputClassName} mt-1 w-40`}
                value={nextStepDate}
                onChange={(event) => setNextStepDate(event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium">
              类型
              <select
                className={`${inputClassName} mt-1 w-28`}
                value={nextStepType}
                onChange={(event) => setNextStepType(event.target.value as NextStepType)}
              >
                {NEXT_STEP_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {NEXT_STEP_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
              disabled={!nextStepDate}
              onClick={() => void api.setNextStep(application, `${nextStepDate}T09:00:00.000Z`, nextStepType, false)}
            >
              设定
            </button>
            {application.nextStepAt !== null ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={() => void api.clearNextStep(application)}
              >
                清除
              </button>
            ) : null}
          </div>
        </section>

        {/* 自定义字段 */}
        {defs.length > 0 ? (
          <section aria-label="自定义字段" className="space-y-2">
            <h3 className="text-sm font-semibold">自定义字段</h3>
            {defs.map((def) => {
              const raw = application.customFields[def.key] ?? null;
              return (
                <div key={def.key} className="text-xs font-medium">
                  {def.label}
                  {def.type === "checkbox" ? (
                    <input
                      type="checkbox"
                      aria-label={def.label}
                      className="ml-2"
                      checked={raw === true}
                      onChange={(event) => commitCustomField(def, event.target.checked)}
                    />
                  ) : def.type === "select" ? (
                    <select
                      aria-label={def.label}
                      className={`${inputClassName} mt-1`}
                      value={typeof raw === "string" ? raw : ""}
                      onChange={(event) => commitCustomField(def, event.target.value || null)}
                    >
                      <option value="">未选择</option>
                      {def.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : def.type === "multiselect" ? (
                    <span className="mt-1 flex flex-wrap gap-2">
                      {def.options.map((option) => {
                        const selected = (() => {
                          if (typeof raw !== "string") return false;
                          try {
                            const parsed: unknown = JSON.parse(raw);
                            return Array.isArray(parsed) && parsed.includes(option);
                          } catch {
                            return false;
                          }
                        })();
                        return (
                          <label key={option} className="flex items-center gap-1 text-xs font-normal">
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={(event) => {
                                const current = (() => {
                                  if (typeof raw !== "string") return [] as string[];
                                  try {
                                    const parsed: unknown = JSON.parse(raw);
                                    return Array.isArray(parsed) ? parsed.map(String) : [];
                                  } catch {
                                    return [] as string[];
                                  }
                                })();
                                const next = event.target.checked
                                  ? [...current, option]
                                  : current.filter((item) => item !== option);
                                commitCustomField(def, next);
                              }}
                            />
                            {option}
                          </label>
                        );
                      })}
                    </span>
                  ) : (
                    <input
                      type={def.type === "number" ? "number" : def.type === "date" ? "date" : "text"}
                      aria-label={def.label}
                      className={`${inputClassName} mt-1`}
                      defaultValue={raw === null ? "" : String(raw)}
                      key={`${def.key}:${String(raw ?? "")}`}
                      onBlur={(event) => commitCustomField(def, event.target.value || null)}
                    />
                  )}
                </div>
              );
            })}
          </section>
        ) : null}

        {/* 时间线 */}
        <section aria-label="时间线" className="space-y-2">
          <h3 className="text-sm font-semibold">时间线（{events.length}）</h3>
          <ul className="space-y-1.5">
            {events.map((event) => (
              <li key={event.meta.id} className="rounded-[var(--radius)] border border-hairline px-3 py-2 text-sm" style={{ borderLeft: `3px solid ${EVENT_TYPE_COLOR[event.type]}` }}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{event.title}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{formatDateTime(event.occurredAt)}</span>
                </div>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {APPLICATION_EVENT_TYPE_LABELS[event.type]}
                  {event.note ? ` · ${event.note}` : ""}
                </p>
              </li>
            ))}
          </ul>
          <div className="rounded-[var(--radius)] border border-dashed border-hairline p-3">
            <h4 className="text-xs font-semibold">记录事件</h4>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select
                aria-label="事件类型"
                className={inputClassName}
                value={eventType}
                onChange={(event) => setEventType(event.target.value as ApplicationTimelineEventType)}
              >
                {EVENT_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {APPLICATION_EVENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              <input
                type="date"
                aria-label="事件日期"
                className={inputClassName}
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
              />
            </div>
            <input
              type="text"
              aria-label="事件标题"
              placeholder="标题（如：一面通过）"
              className={`${inputClassName} mt-2`}
              value={eventTitle}
              onChange={(event) => setEventTitle(event.target.value)}
            />
            <textarea
              aria-label="事件备注"
              rows={2}
              placeholder="备注（可选）"
              className={`${inputClassName} mt-2`}
              value={eventNote}
              onChange={(event) => setEventNote(event.target.value)}
            />
            <button
              type="button"
              className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs"
              disabled={!eventTitle.trim()}
              onClick={() => {
                void api
                  .addEvent(application, {
                    type: eventType,
                    title: eventTitle.trim(),
                    note: eventNote.trim() || undefined,
                    occurredAt: eventDate ? `${eventDate}T09:00:00.000Z` : undefined,
                  })
                  .then((done) => {
                    if (done) {
                      setEventTitle("");
                      setEventNote("");
                      setEventDate("");
                    }
                  });
              }}
            >
              添加事件
            </button>
          </div>
        </section>

        {/* 归档 / 删除 */}
        <section aria-label="归档与删除" className="flex flex-wrap gap-2 border-t border-hairline pt-4">
          {canArchive(application) ? (
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => void api.setArchived(application, true)}
            >
              归档{isTerminalApplicationStatus(application.status) ? "" : "（建议用于终结状态）"}
            </button>
          ) : (
            <button type="button" className="jd-btn jd-btn--secondary" onClick={() => void api.setArchived(application, false)}>
              恢复
            </button>
          )}
          <button
            type="button"
            className="jd-btn jd-btn--secondary text-[var(--danger)]"
            onClick={() => api.requestDelete(application)}
          >
            删除投递
          </button>
        </section>
      </div>
    </aside>
  );
}
