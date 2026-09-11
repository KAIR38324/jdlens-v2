"use client";

/**
 * F11 面试准备主界面（/app/interview）：上下文栏 + 三个标签页
 * （题库 / 自我介绍 / 模拟面试），共享同一份 JD/简历/投递上下文
 * （F11-AC01）。URL 状态 ?jd=&resume=&application=&tab= 经
 * router.replace 同步，刷新/后退可恢复上下文与标签（TRD 恢复键
 * prepContextId+tab）。选择上下文绝不触发网络请求。
 *
 * 恢复语义：挂载时列出未完成的 aiTask 行（API-09~12），显式 恢复/丢弃，
 * 过期任务标注「已过期」——绝不自动重放进行中的流。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type {
  Application,
  JD,
  MockInterviewSession,
  Question,
  Resume,
  SelfIntroDraft,
} from "@jdlens/contract-client/generated";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import type { ContractClient } from "@jdlens/contract-client";
import { computePrepOverview } from "@jdlens/domain";
import { getBusinessGateway, getContractClient } from "../../_lib/runtime";
import {
  isInterviewTaskRow,
  isTaskExpired,
  resolveInterviewAiAvailability,
  taskPayloadFromRow,
  type InterviewAiAvailability,
  type InterviewCapability,
} from "../_lib/interview-run";
import { QuestionBankPanel } from "./QuestionBankPanel";
import { SelfIntroPanel } from "./SelfIntroPanel";
import { MockInterviewPanel } from "./MockInterviewPanel";

export type InterviewTab = "questions" | "intro" | "mock";

const TAB_LABEL: Record<InterviewTab, string> = {
  questions: "题库",
  intro: "自我介绍",
  mock: "模拟面试",
};

/** 标签页 -> 该页负责的 AI 能力（恢复入口按能力过滤）。 */
const TAB_CAPABILITY: Record<InterviewTab, InterviewCapability[]> = {
  questions: ["API-09"],
  intro: ["API-10"],
  mock: ["API-11", "API-12"],
};

export interface InterviewPanelProps {
  gateway: BusinessGateway;
  client: ContractClient;
  ai: InterviewAiAvailability | null;
  jd: JD | null;
  resume: Resume | null;
  application: Application | null;
  questions: Question[];
  drafts: SelfIntroDraft[];
  sessions: MockInterviewSession[];
  /** 本标签页能力的未完成 aiTask 行。 */
  taskRows: TaskStateRow[];
  reload: () => Promise<void>;
}

function parseTab(value: string | null): InterviewTab {
  return value === "intro" || value === "mock" ? value : "questions";
}

export function InterviewClient({
  gateway: injectedGateway,
  client: injectedClient,
  checkAiProvider,
}: {
  gateway?: BusinessGateway;
  client?: ContractClient;
  /** Test hook: overrides the secrets-vault AI availability lookup. */
  checkAiProvider?: () => Promise<InterviewAiAvailability | null>;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injectedGateway ?? (gatewayRef.current ??= getBusinessGateway());
  const clientRef = useRef<ContractClient | null>(null);
  const client = injectedClient ?? (clientRef.current ??= getContractClient());

  const tab = parseTab(searchParams.get("tab"));
  const jdId = searchParams.get("jd") ?? "";
  const resumeId = searchParams.get("resume") ?? "";
  const applicationId = searchParams.get("application") ?? "";

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jds, setJds] = useState<JD[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [drafts, setDrafts] = useState<SelfIntroDraft[]>([]);
  const [sessions, setSessions] = useState<MockInterviewSession[]>([]);
  const [taskRows, setTaskRows] = useState<TaskStateRow[]>([]);
  const [ai, setAi] = useState<InterviewAiAvailability | null>(null);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const [jdList, resumeList, applicationList, questionList, draftList, sessionList, aiTasks] =
        await Promise.all([
          gateway.list("jds"),
          gateway.list("resumes"),
          gateway.list("applications"),
          gateway.list("questions"),
          gateway.list("selfIntroDrafts"),
          gateway.list("mockInterviewSessions"),
          gateway.listTaskStates("aiTask"),
        ]);
      setJds(jdList as unknown as JD[]);
      setResumes(resumeList as unknown as Resume[]);
      setApplications(applicationList as unknown as Application[]);
      setQuestions(questionList as unknown as Question[]);
      setDrafts(draftList as unknown as SelfIntroDraft[]);
      setSessions(sessionList as unknown as MockInterviewSession[]);
      setTaskRows(aiTasks.filter(isInterviewTaskRow));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    const lookup = checkAiProvider ?? resolveInterviewAiAvailability;
    void lookup().then((availability) => {
      if (!cancelled) setAi(availability);
    });
    return () => {
      cancelled = true;
    };
  }, [checkAiProvider]);

  // ------------------------------------------------------------------
  // 上下文（URL 即真相；选择只改 URL，不发网络请求）
  // ------------------------------------------------------------------

  const replaceContext = useCallback(
    (patch: { jd?: string; resume?: string; application?: string; tab?: InterviewTab }) => {
      const params = new URLSearchParams();
      const nextJd = patch.jd ?? jdId;
      const nextResume = patch.resume ?? resumeId;
      const nextApplication = patch.application ?? applicationId;
      const nextTab = patch.tab ?? tab;
      if (nextJd) params.set("jd", nextJd);
      if (nextResume) params.set("resume", nextResume);
      if (nextApplication) params.set("application", nextApplication);
      if (nextTab !== "questions") params.set("tab", nextTab);
      const qs = params.toString();
      router.replace(qs ? `/app/interview?${qs}` : "/app/interview", { scroll: false });
    },
    [router, jdId, resumeId, applicationId, tab],
  );

  const jd = useMemo(() => jds.find((entry) => entry.meta.id === jdId) ?? null, [jds, jdId]);
  const resume = useMemo(
    () => resumes.find((entry) => entry.meta.id === resumeId) ?? null,
    [resumes, resumeId],
  );
  const jdApplications = useMemo(
    () => applications.filter((entry) => entry.jdId === jdId),
    [applications, jdId],
  );
  const application = useMemo(
    () => applications.find((entry) => entry.meta.id === applicationId) ?? null,
    [applications, applicationId],
  );

  // 引用状态：已删除 / 已归档（F11-AC01 引用状态感知）。
  const jdMissing = jdId !== "" && !loading && jd === null;
  const resumeMissing = resumeId !== "" && !loading && resume === null;
  const applicationMissing = applicationId !== "" && !loading && application === null;

  // 准备进度与薄弱主题：基于当前上下文的题目与会话。
  const contextQuestions = useMemo(
    () => (jd ? questions.filter((q) => q.jdId === jd.meta.id) : questions),
    [questions, jd],
  );
  const contextSessions = useMemo(
    () => (jd ? sessions.filter((s) => s.jdId === jd.meta.id) : sessions),
    [sessions, jd],
  );
  const overview = useMemo(
    () => computePrepOverview(contextQuestions, contextSessions),
    [contextQuestions, contextSessions],
  );

  const interviewAt = useMemo(() => {
    if (!application || !application.nextStepAt) return null;
    const type = application.nextStepType ?? "";
    if (type !== "interview" && !type.includes("面试")) return null;
    return application.nextStepAt;
  }, [application]);

  const jdFocus = useMemo(() => {
    if (!jd) return [];
    return [
      ...jd.responsibilities.slice(0, 3).map((text) => ({ kind: "职责", text })),
      ...jd.hardSkills.slice(0, 5).map((text) => ({ kind: "技能", text })),
    ].slice(0, 6);
  }, [jd]);

  const tabTaskRows = useMemo(
    () =>
      taskRows.filter((row) => {
        const payload = taskPayloadFromRow(row);
        return (TAB_CAPABILITY[tab] as readonly string[]).includes(payload.task.capability);
      }),
    [taskRows, tab],
  );

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-10" aria-busy="true">
        <span className="jd-skeleton h-8 w-64" />
        <span className="jd-skeleton mt-8 h-24 w-full" />
        <span className="jd-skeleton mt-4 h-96 w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">读取失败</span>
          <p className="mt-1 text-sm">{loadError}。数据仍在本地，请重试。</p>
        </div>
        <button type="button" className="jd-btn jd-btn--secondary mt-4" onClick={() => void reload()}>
          重试
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <p className="jd-eyebrow">Interview</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">面试准备</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        围绕真实 JD 与简历沉淀问答、自我介绍与模拟面试；AI 生成的内容先进入候选区，经你确认后才入库。
      </p>

      {/* 上下文栏（F11-AC01：三个标签页共享同一上下文） */}
      <section
        aria-label="准备上下文"
        className="mt-6 rounded-[var(--radius)] border border-hairline bg-surface p-4"
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">目标 JD（必选）</span>
            <select
              className="w-64 rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm"
              value={jdId}
              onChange={(event) =>
                replaceContext({ jd: event.target.value, application: "" })
              }
            >
              <option value="">选择 JD…</option>
              {jds.map((entry) => (
                <option key={entry.meta.id} value={entry.meta.id}>
                  {entry.title} @ {entry.company}
                  {entry.meta.archivedAt ? "（已归档）" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">简历（自我介绍/模拟面试必选）</span>
            <select
              className="w-56 rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm"
              value={resumeId}
              onChange={(event) => replaceContext({ resume: event.target.value })}
            >
              <option value="">选择简历…</option>
              {resumes.map((entry) => (
                <option key={entry.meta.id} value={entry.meta.id}>
                  {entry.name}
                  {entry.meta.archivedAt ? "（已归档）" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">关联投递（可选）</span>
            <select
              className="w-56 rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm"
              value={applicationId}
              onChange={(event) => replaceContext({ application: event.target.value })}
              disabled={jdId === ""}
            >
              <option value="">不关联</option>
              {jdApplications.map((entry) => (
                <option key={entry.meta.id} value={entry.meta.id}>
                  {entry.position} @ {entry.company}
                  {entry.meta.archivedAt ? "（已归档）" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>

        {jdMissing || resumeMissing || applicationMissing ? (
          <div className="jd-alert mt-3" data-tone="warning" role="status">
            <span className="jd-alert__label">引用已失效</span>
            <p className="mt-1 text-sm">
              {[
                jdMissing ? "所选 JD 已删除" : null,
                resumeMissing ? "所选简历已删除" : null,
                applicationMissing ? "所选投递已删除" : null,
              ]
                .filter(Boolean)
                .join("；")}
              。你仍可选择其他上下文继续准备。
            </p>
          </div>
        ) : null}

        {jd ? (
          <div className="mt-4 space-y-3 border-t border-hairline pt-3 text-sm">
            {jdFocus.length > 0 ? (
              <p>
                <span className="mr-2 text-ink-soft">岗位重点</span>
                {jdFocus.map((item, index) => (
                  <span
                    key={index}
                    className="mr-1.5 inline-block rounded-[var(--radius-sm)] border border-hairline px-1.5 py-0.5 text-xs"
                    title={item.kind}
                  >
                    {item.text}
                  </span>
                ))}
              </p>
            ) : null}
            {interviewAt ? (
              <p>
                <span className="mr-2 text-ink-soft">面试时间</span>
                {new Date(interviewAt).toLocaleString("zh-CN")}
                <span className="ml-1 text-xs text-ink-soft">（来自关联投递的下一步）</span>
              </p>
            ) : null}
            <p>
              <span className="mr-2 text-ink-soft">准备进度</span>
              共 {overview.totalQuestions} 题 · 未开始 {overview.byMastery["not-started"]} · 学习中{" "}
              {overview.byMastery.learning} · 已掌握 {overview.byMastery.mastered} · 已完成面试{" "}
              {overview.completedSessions} 场
              {overview.activeSessions > 0 ? ` · 进行中 ${overview.activeSessions} 场` : ""}
            </p>
            {overview.weakCategories.length > 0 ? (
              <p>
                <span className="mr-2 text-ink-soft">薄弱主题</span>
                {overview.weakCategories.map((weak) => (
                  <span
                    key={weak.category}
                    className="mr-1.5 inline-block rounded-[var(--radius-sm)] border border-[var(--warning)] px-1.5 py-0.5 text-xs text-[var(--warning)]"
                  >
                    {weak.label}（已掌握 {weak.mastered}/{weak.total}）
                  </span>
                ))}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* AI 未配置：fail-closed，按钮在各自面板内禁用 */}
      {!ai ? (
        <div className="jd-alert mt-4" data-tone="warning" role="status">
          <span className="jd-alert__label">AI 未配置</span>
          <p className="mt-1 text-sm">
            题库生成、自我介绍与模拟面试需要可用的 AI 供应商 Key。
            <Link href="/app/settings" className="ml-1 underline underline-offset-2">
              到设置页配置
            </Link>
            。手动录入题目、已有草稿与历史面试记录不受影响。
          </p>
        </div>
      ) : null}

      {/* 标签页 */}
      <div role="tablist" aria-label="面试准备" className="mt-6 flex gap-2 border-b border-hairline">
        {(Object.keys(TAB_LABEL) as InterviewTab[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`px-3 py-2 text-sm ${
              tab === key
                ? "border-b-2 border-accent font-semibold text-ink"
                : "text-ink-soft hover:text-ink"
            }`}
            onClick={() => replaceContext({ tab: key })}
          >
            {TAB_LABEL[key]}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "questions" ? (
          <QuestionBankPanel
            gateway={gateway}
            client={client}
            ai={ai}
            jd={jd}
            resume={resume}
            application={application}
            questions={questions}
            drafts={drafts}
            sessions={sessions}
            taskRows={tabTaskRows}
            reload={reload}
          />
        ) : null}
        {tab === "intro" ? (
          <SelfIntroPanel
            gateway={gateway}
            client={client}
            ai={ai}
            jd={jd}
            resume={resume}
            application={application}
            questions={questions}
            drafts={drafts}
            sessions={sessions}
            taskRows={tabTaskRows}
            reload={reload}
          />
        ) : null}
        {tab === "mock" ? (
          <MockInterviewPanel
            gateway={gateway}
            client={client}
            ai={ai}
            jd={jd}
            resume={resume}
            application={application}
            questions={questions}
            drafts={drafts}
            sessions={sessions}
            taskRows={tabTaskRows}
            reload={reload}
          />
        ) : null}
      </div>
    </div>
  );
}

/** 未完成任务恢复横幅：显式 恢复/丢弃，过期任务标注并提供重新开始。 */
export function ResumableTaskBanner({
  rows,
  onResume,
  onDiscard,
  onRestart,
}: {
  rows: TaskStateRow[];
  /** 恢复（payload draft 存在时）；返回 false 表示无草稿可恢复。 */
  onResume: (row: TaskStateRow) => boolean;
  onDiscard: (row: TaskStateRow) => Promise<void>;
  onRestart: () => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const resumable = rows.filter((row) => {
    const payload = taskPayloadFromRow(row);
    // M4-C2：failed 也纳入打捞入口 —— 失败任务的草稿/部分产出允许显式恢复或丢弃。
    return ["queued", "running", "partial", "validating", "reviewable", "failed"].includes(
      payload.task.status,
    );
  });
  if (resumable.length === 0 && notice === null) return null;
  return (
    <div className="mb-4 space-y-2">
      {notice ? (
        <div className="jd-alert" data-tone="info" role="status">
          <p className="text-sm">{notice}</p>
        </div>
      ) : null}
      {resumable.map((row) => {
        const payload = taskPayloadFromRow(row);
        const expired = isTaskExpired(payload);
        return (
          <div key={row.id} className="jd-alert" data-tone="warning" role="status">
            <span className="jd-alert__label">
              {expired ? "任务已过期" : "有未完成的 AI 任务"}
            </span>
            <p className="mt-1 text-sm">
              上次{payload.task.capability === "API-09" ? "题库生成" : payload.task.capability === "API-10" ? "自我介绍生成" : "模拟面试请求"}
              在 {new Date(row.updatedAt).toLocaleString("zh-CN")} 中断（状态：
              {payload.task.status}）。出于安全考虑不会自动续跑。
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {expired ? (
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  onClick={() => {
                    void onDiscard(row).then(onRestart);
                  }}
                >
                  丢弃并重新开始
                </button>
              ) : (
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  onClick={() => {
                    const restored = onResume(row);
                    if (!restored) {
                      setNotice("该任务没有可恢复的草稿快照，请重新开始。");
                    }
                  }}
                >
                  恢复
                </button>
              )}
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={() => void onDiscard(row)}
              >
                丢弃
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
