import { describe, expect, it } from "vitest";
import type { Application } from "@jdlens/contract-client/generated";
import {
  APPLICATION_STATUS_ORDER,
  CUSTOM_FIELD_DEF_PREFIX,
  EMPTY_APPLICATION_QUERY,
  LOW_SAMPLE_THRESHOLD,
  appendApplicationEvent,
  archiveApplication,
  buildNextStep,
  canArchive,
  changeApplicationStatus,
  clearNextStep,
  computeApplicationReminders,
  computeApplicationStats,
  computeCustomFieldImpact,
  createApplication,
  decodeCustomFieldValue,
  encodeCustomFieldValue,
  filterApplications,
  groupApplications,
  isTerminalApplicationStatus,
  median,
  parseCustomFieldDefs,
  restoreApplication,
  serializeCustomFieldDefs,
  sortApplications,
  validateCustomFieldValue,
  type CustomFieldDef,
} from "../applications.js";

const NOW = "2026-03-16T12:00:00.000Z"; // 周一
const T0 = "2026-03-01T08:00:00.000Z";

let seq = 0;
function nextId(): string {
  seq += 1;
  return `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`;
}

function makeApp(overrides: Partial<Parameters<typeof createApplication>[0]> = {}, now = T0) {
  return createApplication(
    { id: nextId(), eventId: nextId(), company: "示例公司", position: "后端工程师", ...overrides },
    now,
  );
}

describe("createApplication", () => {
  it("fills every required field with contract-legal defaults", () => {
    const { application, event } = makeApp();
    expect(application.meta.schemaVersion).toBe("2.0.0");
    expect(application.meta.revision).toBe(1);
    expect(application.meta.archivedAt).toBeNull();
    expect(application.status).toBe("saved");
    expect(application.priority).toBe("unknown");
    expect(application.location).toBeNull();
    expect(application.salary).toBeNull();
    expect(application.notes).toBe("");
    expect(application.tags).toEqual([]);
    expect(application.customFields).toEqual({});
    expect(application.linkedAssetSnapshots).toEqual([]);
    expect(application.contactName).toBeNull();
    expect(application.events).toHaveLength(1);
    expect(event.type).toBe("created");
    expect(event.source).toBe("manual");
    expect(event.title).toBe("创建投递");
    expect(event.toStatus).toBe("saved");
    expect(event.applicationId).toBe(application.meta.id);
  });

  it("builds linked asset snapshots (jd + resumeVariant) when ids are provided", () => {
    const { application } = makeApp({
      jdId: nextId(),
      jdTitle: "高级后端",
      jdCompany: "示例公司",
      resumeVariantId: nextId(),
      resumeVariantTitle: "后端定向版",
    });
    expect(application.linkedAssetSnapshots).toHaveLength(2);
    const [jdSnap, variantSnap] = application.linkedAssetSnapshots as [
      { assetType: string; deleted: boolean; title: string; company: string | null; capturedAt: string },
      { assetType: string; title: string },
    ];
    expect(jdSnap).toMatchObject({
      assetType: "jd",
      deleted: false,
      title: "高级后端",
      company: "示例公司",
      capturedAt: T0,
    });
    expect(variantSnap).toMatchObject({ assetType: "resumeVariant", title: "后端定向版" });
  });
});

describe("changeApplicationStatus", () => {
  it("appends a status_changed event and updates status", () => {
    const { application } = makeApp();
    const result = changeApplicationStatus(application, "applied", NOW, { note: "官网投递" });
    if ("error" in result) throw new Error("expected success");
    expect(result.application.status).toBe("applied");
    expect(result.application.appliedAt).toBe(NOW);
    expect(result.event.type).toBe("status_changed");
    expect(result.event.fromStatus).toBe("saved");
    expect(result.event.toStatus).toBe("applied");
    expect(result.event.note).toBe("官网投递");
    expect(result.application.events).toHaveLength(2);
    expect(result.application.events[1]).toEqual(result.event);
    // 域层不 bump revision（网关 CAS 负责）。
    expect(result.application.meta.revision).toBe(1);
    expect(result.application.meta.updatedAt).toBe(NOW);
  });

  it("keeps an explicit appliedAt when transitioning to applied", () => {
    const { application } = makeApp({ appliedAt: "2026-02-20T00:00:00.000Z" });
    const result = changeApplicationStatus(application, "applied", NOW);
    if ("error" in result) throw new Error("expected success");
    expect(result.application.appliedAt).toBe("2026-02-20T00:00:00.000Z");
  });

  it("returns noop for the same status and invalid for unknown", () => {
    const { application } = makeApp();
    expect(changeApplicationStatus(application, "saved", NOW)).toEqual({ error: "noop" });
    expect(changeApplicationStatus(application, "unknown", NOW)).toEqual({ error: "invalid" });
    // @ts-expect-error 非法枚举值必须被拒绝
    expect(changeApplicationStatus(application, "ghost", NOW)).toEqual({ error: "invalid" });
  });
});

describe("appendApplicationEvent / next step / archive", () => {
  it("appends a manual timeline event", () => {
    const { application } = makeApp();
    const { application: next, event } = appendApplicationEvent(
      application,
      { type: "interview", title: "一面", note: "聊了项目", occurredAt: NOW },
      NOW,
    );
    expect(event.source).toBe("manual");
    expect(next.events).toHaveLength(2);
    expect(next.meta.updatedAt).toBe(NOW);
  });

  it("sets and clears the next step", () => {
    const { application } = makeApp();
    const stepped = buildNextStep(
      application,
      { nextStepAt: "2026-03-20T10:00:00.000Z", nextStepType: "interview" },
      NOW,
    );
    expect(stepped.nextStepAt).toBe("2026-03-20T10:00:00.000Z");
    expect(stepped.nextStepType).toBe("interview");
    const cleared = clearNextStep(stepped, NOW);
    expect(cleared.nextStepAt).toBeNull();
    expect(cleared.nextStepType).toBeNull();
  });

  it("archives any status and restores; terminal statuses are only a recommendation", () => {
    const { application } = makeApp();
    expect(canArchive(application)).toBe(true);
    expect(isTerminalApplicationStatus("saved")).toBe(false);
    expect(isTerminalApplicationStatus("rejected")).toBe(true);
    const archived = archiveApplication(application, NOW);
    expect(archived.meta.archivedAt).toBe(NOW);
    expect(canArchive(archived)).toBe(false);
    expect(restoreApplication(archived, NOW).meta.archivedAt).toBeNull();
  });
});

describe("custom field codecs", () => {
  const selectDef: CustomFieldDef = { key: "round", label: "轮次", type: "select", options: ["一面", "二面"] };
  const multiDef: CustomFieldDef = { key: "skills", label: "技能", type: "multiselect", options: ["go", "ts"] };
  const dateDef: CustomFieldDef = { key: "deadline", label: "截止", type: "date", options: [] };
  const numberDef: CustomFieldDef = { key: "rounds", label: "轮数", type: "number", options: [] };
  const checkboxDef: CustomFieldDef = { key: "referral", label: "内推", type: "checkbox", options: [] };

  it("encodes and decodes every type into the contract value domain", () => {
    expect(encodeCustomFieldValue(selectDef, "一面")).toBe("一面");
    expect(encodeCustomFieldValue(multiDef, ["go", "ts"])).toBe('["go","ts"]');
    expect(decodeCustomFieldValue(multiDef, '["go","ts"]')).toEqual(["go", "ts"]);
    expect(encodeCustomFieldValue(dateDef, "2026-03-20T10:00:00.000Z")).toBe("2026-03-20");
    expect(encodeCustomFieldValue(numberDef, "3")).toBe(3);
    expect(encodeCustomFieldValue(numberDef, "abc")).toBeNull();
    expect(encodeCustomFieldValue(checkboxDef, "true")).toBe(true);
    expect(decodeCustomFieldValue(checkboxDef, true)).toBe(true);
    expect(encodeCustomFieldValue(selectDef, null)).toBeNull();
  });

  it("validates values against the definition", () => {
    expect(validateCustomFieldValue(selectDef, "一面")).toEqual({ ok: true });
    expect(validateCustomFieldValue(selectDef, "三面").ok).toBe(false);
    expect(validateCustomFieldValue(dateDef, "2026-3-2").ok).toBe(false);
    expect(validateCustomFieldValue(numberDef, "3" as unknown as number).ok).toBe(false);
    expect(validateCustomFieldValue(multiDef, '["go","rust"]' as string).ok).toBe(false);
    expect(validateCustomFieldValue(multiDef, '["go","ts"]')).toEqual({ ok: true });
  });

  it("round-trips definitions through a ViewConfig filters map", () => {
    const defs = [selectDef, multiDef];
    const filters = serializeCustomFieldDefs(defs);
    expect(Object.keys(filters)).toEqual([`${CUSTOM_FIELD_DEF_PREFIX}round`, `${CUSTOM_FIELD_DEF_PREFIX}skills`]);
    for (const value of Object.values(filters)) expect(value.length).toBeLessThanOrEqual(2000);
    expect(parseCustomFieldDefs(filters)).toEqual(defs);
    // 损坏条目被跳过，不影响其余定义。
    const messy = { ...filters, [`${CUSTOM_FIELD_DEF_PREFIX}bad`]: "{not json", other: 1 };
    expect(parseCustomFieldDefs(messy)).toEqual(defs);
    // 键超长的定义不产出非法 filters 键。
    const longKey: CustomFieldDef = { ...selectDef, key: `k${"x".repeat(70)}` };
    expect(serializeCustomFieldDefs([longKey])).toEqual({});
  });

  it("reports the impact of deleting a custom field", () => {
    const apps = [
      makeApp({ customFields: { round: "一面" } }).application,
      makeApp({ customFields: { round: "二面" } }).application,
      makeApp().application,
    ];
    const impact = computeCustomFieldImpact([selectDef], "round", apps);
    expect(impact).toEqual({ affectedCount: 2, totalCount: 3, sampleValues: ["一面", "二面"] });
    expect(computeCustomFieldImpact([], "ghost", apps).affectedCount).toBe(0);
  });
});

describe("query: filter / sort / group", () => {
  const base = () => [
    makeApp({ company: "Alpha", position: "前端", source: "boss", tags: ["急"], priority: "high" }).application,
    makeApp({ company: "Beta", position: "后端", source: null, tags: [], priority: "low", notes: "内推渠道" })
      .application,
  ];

  it("matches search case-insensitively across company/position/notes/location", () => {
    const apps = base();
    expect(filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, search: "alpha" })).toHaveLength(1);
    expect(filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, search: "内推" })).toHaveLength(1);
    expect(filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, search: "不存在" })).toHaveLength(0);
  });

  it("applies statuses/sources/priorities/tags/date/custom-field filters", () => {
    const apps = base();
    expect(
      filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, sources: ["boss"] }),
    ).toHaveLength(1);
    expect(
      filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, priorities: ["high"] }),
    ).toHaveLength(1);
    expect(filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, tags: ["急"] })).toHaveLength(1);
    // 日期范围：dateTo 日期型按当日结束处理（含边界）。
    const ranged = filterApplications(apps, {
      ...EMPTY_APPLICATION_QUERY,
      dateField: "createdAt",
      dateFrom: "2026-03-01",
      dateTo: "2026-03-01",
    });
    expect(ranged).toHaveLength(2);
    expect(
      filterApplications(apps, { ...EMPTY_APPLICATION_QUERY, dateField: "appliedAt", dateFrom: "2026-01-01" }),
    ).toHaveLength(0);
    const withCf = [
      makeApp({ customFields: { round: "一面" } }).application,
      makeApp().application,
    ];
    expect(
      filterApplications(withCf, {
        ...EMPTY_APPLICATION_QUERY,
        customFieldFilters: [{ key: "round", op: "eq", value: "一面" }],
      }),
    ).toHaveLength(1);
    expect(
      filterApplications(withCf, {
        ...EMPTY_APPLICATION_QUERY,
        customFieldFilters: [{ key: "round", op: "set" }],
      }),
    ).toHaveLength(1);
    expect(
      filterApplications(withCf, {
        ...EMPTY_APPLICATION_QUERY,
        customFieldFilters: [{ key: "round", op: "unset" }],
      }),
    ).toHaveLength(1);
  });

  it("excludes archived applications unless includeArchived is set", () => {
    const { application } = makeApp();
    const archived = archiveApplication(application, NOW);
    expect(filterApplications([application, archived], EMPTY_APPLICATION_QUERY)).toHaveLength(1);
    expect(
      filterApplications([application, archived], { ...EMPTY_APPLICATION_QUERY, includeArchived: true }),
    ).toHaveLength(2);
  });

  it("sorts by status pipeline order and keeps nulls last", () => {
    const applied = makeApp({ status: "applied" }).application;
    const saved = makeApp({ status: "saved" }).application;
    const offer = makeApp({ status: "offer" }).application;
    const sorted = sortApplications([offer, saved, applied], [{ field: "status", direction: "asc" }]);
    expect(sorted.map((app) => app.status)).toEqual(["saved", "applied", "offer"]);
    const noNext = makeApp().application;
    const withNext = buildNextStep(
      makeApp().application,
      { nextStepAt: "2026-03-20T00:00:00.000Z", nextStepType: "interview" },
      NOW,
    );
    const byNext = sortApplications([noNext, withNext], [{ field: "nextStepAt", direction: "asc" }]);
    expect(byNext[1]).toBe(noNext);
    const byNextDesc = sortApplications([noNext, withNext], [{ field: "nextStepAt", direction: "desc" }]);
    expect(byNextDesc[1]).toBe(noNext);
  });

  it("groups by status (all columns incl. empty), month desc, and custom select fields", () => {
    const apps = [
      makeApp({ status: "applied", appliedAt: "2026-03-05T00:00:00.000Z" }).application,
      makeApp({ status: "applied", appliedAt: "2026-01-05T00:00:00.000Z" }).application,
      makeApp({ customFields: { round: "一面" } }).application,
    ];
    const byStatus = groupApplications(apps, "status");
    expect(byStatus.map((group) => group.key)).toEqual([...APPLICATION_STATUS_ORDER]);
    expect(byStatus.find((group) => group.key === "applied")?.items).toHaveLength(2);
    expect(byStatus.find((group) => group.key === "offer")?.items).toEqual([]);

    const byMonth = groupApplications(apps.slice(0, 2), "month");
    expect(byMonth.map((group) => group.key)).toEqual(["2026-03", "2026-01"]);

    const byCustom = groupApplications(apps, "custom:round");
    expect(byCustom.find((group) => group.key === "一面")?.items).toHaveLength(1);
    expect(byCustom.find((group) => group.label === "未填写")?.items).toHaveLength(2);
  });
});

describe("computeApplicationStats", () => {
  it("returns empty sections with sampleSize 0 for empty input", () => {
    const stats = computeApplicationStats([], NOW);
    expect(stats.funnel.sampleSize).toBe(0);
    expect(stats.funnel.lowSample).toBe(true);
    expect(stats.funnel.stages.every((stage) => stage.count === 0)).toBe(true);
    expect(stats.weeklyTrend.weeks).toHaveLength(12);
    expect(stats.channelRates.rows).toEqual([]);
    expect(stats.stageDwell.rows).toEqual([]);
    expect(stats.funnel.methodology.length).toBeGreaterThan(0);
  });

  it("funnel counts applications that ever reached the stage or beyond", () => {
    // A: saved → applied → interview（跳过 assessment，漏斗仍累计）。
    const { application: a0 } = makeApp();
    const a1 = changeApplicationStatus(a0, "applied", "2026-03-02T00:00:00.000Z");
    if ("error" in a1) throw new Error("unexpected");
    const a2 = changeApplicationStatus(a1.application, "interview", "2026-03-05T00:00:00.000Z");
    if ("error" in a2) throw new Error("unexpected");
    // B: 一直 saved。
    const { application: b } = makeApp();
    const stats = computeApplicationStats([a2.application, b], NOW);
    const counts = Object.fromEntries(stats.funnel.stages.map((stage) => [stage.status, stage.count]));
    expect(counts).toEqual({ applied: 1, assessment: 1, interview: 1, offer: 0 });
    expect(stats.funnel.sampleSize).toBe(2);
    expect(stats.funnel.lowSample).toBe(true);
  });

  it("buckets weekly trend into ISO weeks and counts interviews/offers from events", () => {
    const { application } = makeApp({}, NOW); // created at NOW → 本周 applied=1
    const withInterview = appendApplicationEvent(
      application,
      { type: "interview", title: "一面", occurredAt: NOW },
      NOW,
    );
    const offered = changeApplicationStatus(withInterview.application, "offer", NOW);
    if ("error" in offered) throw new Error("unexpected");
    const stats = computeApplicationStats([offered.application], NOW);
    const current = stats.weeklyTrend.weeks[11]!;
    expect(current.weekStart).toBe("2026-03-16");
    expect(current).toMatchObject({ applied: 1, interviews: 1, offers: 1 });
    expect(stats.weeklyTrend.weeks.slice(0, 11).every((week) => week.applied === 0)).toBe(true);
  });

  it("computes channel rates with the documented denominators", () => {
    const replied = makeApp({ source: "boss", status: "rejected" }).application;
    const silent = makeApp({ source: "boss" }).application;
    const offered = makeApp({ source: "liepin", status: "offer" }).application;
    const stats = computeApplicationStats([replied, silent, offered], NOW);
    const boss = stats.channelRates.rows.find((row) => row.source === "boss")!;
    expect(boss).toMatchObject({ total: 2, replied: 1, repliedRate: 50, interviewed: 0, offered: 0 });
    const liepin = stats.channelRates.rows.find((row) => row.source === "liepin")!;
    expect(liepin).toMatchObject({ total: 1, replied: 1, interviewed: 1, offered: 1, offerRate: 100 });
    expect(liepin.lowSample).toBe(true);
    expect(stats.channelRates.methodology).toContain("回复");
  });

  it("computes median stage dwell with ongoing flag for the current status", () => {
    const { application } = makeApp({}, "2026-03-01T00:00:00.000Z");
    const moved = changeApplicationStatus(application, "applied", "2026-03-11T00:00:00.000Z");
    if ("error" in moved) throw new Error("unexpected");
    const stats = computeApplicationStats([moved.application], "2026-03-21T00:00:00.000Z");
    const saved = stats.stageDwell.rows.find((row) => row.status === "saved")!;
    expect(saved).toMatchObject({ medianDays: 10, sampleSize: 1, ongoing: false });
    const applied = stats.stageDwell.rows.find((row) => row.status === "applied")!;
    expect(applied).toMatchObject({ medianDays: 10, sampleSize: 1, ongoing: true });
  });

  it("median handles odd and even sample counts", () => {
    expect(median([1, 3, 2])).toBe(2);
    expect(median([1, 4, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
    expect(LOW_SAMPLE_THRESHOLD).toBe(5);
  });
});

describe("computeApplicationReminders", () => {
  const withStep = (app: Application, nextStepAt: string) =>
    buildNextStep(app, { nextStepAt, nextStepType: "interview" }, NOW);
  // 近期创建，避免触发 14 天 stale 干扰断言。
  const recent = (overrides: Parameters<typeof makeApp>[0] = {}) =>
    makeApp(overrides, "2026-03-10T00:00:00.000Z").application;

  it("flags next steps due today vs overdue (day boundary, terminal statuses exempt)", () => {
    const today = withStep(recent(), "2026-03-16T09:00:00.000Z");
    const yesterday = withStep(recent(), "2026-03-15T09:00:00.000Z");
    const terminal = withStep(recent({ status: "rejected" }), "2026-03-15T09:00:00.000Z");
    const future = withStep(recent(), "2026-03-17T09:00:00.000Z");
    const reminders = computeApplicationReminders([today, yesterday, terminal, future], NOW);
    const byId = new Map(reminders.map((reminder) => [reminder.applicationId, reminder.kind]));
    expect(byId.get(today.meta.id)).toBe("due-today");
    expect(byId.get(yesterday.meta.id)).toBe("overdue");
    expect(byId.has(terminal.meta.id)).toBe(false);
    expect(byId.has(future.meta.id)).toBe(false);
    expect(reminders.find((r) => r.applicationId === today.meta.id)?.id).toBe(
      `${today.meta.id}:due-today`,
    );
  });

  it("flags interview follow-up only after 3 full days without a follow_up event", () => {
    const interviewedAt = "2026-03-12T12:00:00.000Z";
    const baseApp = () => {
      const created = makeApp({ status: "interview" });
      return appendApplicationEvent(
        created.application,
        { type: "interview", title: "一面", occurredAt: interviewedAt },
        interviewedAt,
      ).application;
    };
    // 恰好 3 天：不触发。
    expect(
      computeApplicationReminders([baseApp()], "2026-03-15T12:00:00.000Z").filter(
        (r) => r.kind === "interview-follow-up",
      ),
    ).toHaveLength(0);
    // 超过 3 天：触发。
    const overdue = computeApplicationReminders([baseApp()], NOW);
    expect(overdue.some((r) => r.kind === "interview-follow-up")).toBe(true);
    // 面试后已有跟进：抑制。
    const followedUp = appendApplicationEvent(
      baseApp(),
      { type: "follow_up", title: "发感谢信", occurredAt: "2026-03-13T00:00:00.000Z" },
      "2026-03-13T00:00:00.000Z",
    ).application;
    expect(
      computeApplicationReminders([followedUp], NOW).filter((r) => r.kind === "interview-follow-up"),
    ).toHaveLength(0);
  });

  it("flags stale in-progress statuses at exactly 14 days and skips archived", () => {
    const stale = makeApp({}, "2026-03-02T12:00:00.000Z").application; // 恰好 14 天
    const fresh = makeApp({}, "2026-03-03T12:00:01.000Z").application;
    const archived = archiveApplication(makeApp({}, "2026-02-01T00:00:00.000Z").application, NOW);
    const interviewStatus = makeApp({ status: "interview" }, "2026-02-01T00:00:00.000Z").application;
    const reminders = computeApplicationReminders([stale, fresh, archived, interviewStatus], NOW);
    const staleIds = reminders.filter((r) => r.kind === "stale").map((r) => r.applicationId);
    expect(staleIds).toEqual([stale.meta.id]);
    expect(reminders.some((r) => r.applicationId === archived.meta.id)).toBe(false);
    // 非 saved/applied/assessment 不报 stale。
    expect(reminders.some((r) => r.applicationId === interviewStatus.meta.id && r.kind === "stale")).toBe(
      false,
    );
  });
});
