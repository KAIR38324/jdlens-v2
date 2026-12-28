"use client";

/**
 * F11 模拟面试运行器（API-11/12）——页内长任务界面（绝不用弹窗承载）。
 * - 每轮：回答由用户亲自输入（无自动代答）；跳过 = 该轮保持未作答；
 *   请求澄清可附文本。每次轮次应用后立刻 gateway.update CAS 落库，
 *   冲突 -> 只读 + toast。
 * - 刷新恢复：挂载时从 IndexedDB 重读会话，从打开中的轮次继续，
 *   绝不自动重放进行中的流（F11-AC04）。
 * - 随时结束（F11-AC03）：canFinishSession 即可生成报告；部分报告
 *   （已作答 < 计划题量）在报告视图中带「部分报告」徽标。
 * - 报告守卫：hiringProbabilityIncluded !== false 时拒绝渲染报告，
 *   展示错误提示（契约漂移防线；本应用绝不展示通过率预测）。
 */
import { deleteAnswerDraft, useAnswerDraft } from "./useAnswerDraft";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  EvidenceRef,
  InterviewNextTurnResult,
  InterviewReportResult,
  JD,
  MockInterviewSession,
  Resume,
} from "@jdlens/contract-client/generated";
import type { BusinessGateway } from "@jdlens/local-data";
import type { ContractClient } from "@jdlens/contract-client";
import {
  canFinishSession,
  recommendedQuestionsToBank,
} from "@jdlens/domain";
import { setActiveAiConfigId } from "../../_lib/runtime";
import { StatusTag } from "../../../_ui/Elements";
import { useToast } from "../../_components/Toast";
import {
  buildResumeFacts,
  createInterviewAbort,
  type InterviewAiAvailability,
  type InterviewRunProgress,
} from "../_lib/interview-run";
import {
  buildInterviewPlan,
  isPartialReport,
  openTurnOf,
  reportHasHiringProbabilityDrift,
  requestNextTurn,
  runInterviewReport,
} from "../_lib/interview-mock";

const DIMENSION_LABEL: Record<string, string> = {
  relevance: "相关性",
  structure: "结构",
  factualCredibility: "事实可信度",
  evidenceSufficiency: "证据充分性",
  jobFit: "岗位匹配",
  clarity: "表达清晰度",
};

export function MockSessionRunner({
  gateway,
  client,
  ai,
  session: initialSession,
  jd,
  resume,
  onAnswerUnsaved,
  onClose,
  onChanged,
}: {
  gateway: BusinessGateway;
  client: ContractClient;
  ai: InterviewAiAvailability | null;
  session: MockInterviewSession;
  jd: JD | null;
  resume: Resume | null;
  onAnswerUnsaved?: (unsaved: boolean) => void;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const toast = useToast();
  const [session, setSession] = useState<MockInterviewSession>(initialSession);
  const draft = useAnswerDraft(gateway, session);
  const { answer } = draft;
  useEffect(() => {
    if (!draft.unsaved || !onAnswerUnsaved) return;
    onAnswerUnsaved(true);
    return () => onAnswerUnsaved(false);
  }, [draft.unsaved, onAnswerUnsaved]);
  const [clarifyOpen, setClarifyOpen] = useState(false);
  const [clarifyText, setClarifyText] = useState("");
  const [progress, setProgress] = useState<InterviewRunProgress | null>(null);
  const [lastResult, setLastResult] = useState<InterviewNextTurnResult | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [bankSelected, setBankSelected] = useState<ReadonlySet<number>>(new Set());
  const [bankBusy, setBankBusy] = useState(false);
  const abortRef = useRef<{ signal: AbortSignal; cancel: () => void } | null>(null);

  // 面试计划：由 interviewType + 计划题量确定性重建（刷新后仍是同一份）。
  const plan = useMemo(
    () => buildInterviewPlan(session.interviewType, session.plannedQuestionCount),
    [session.interviewType, session.plannedQuestionCount],
  );
  const sourcesMatch = jd?.meta.id === session.jdId && resume?.meta.id === session.resumeId;
  const resumeFacts = useMemo(() => (resume && sourcesMatch ? buildResumeFacts(resume) : ""), [resume, sourcesMatch]);

  // 刷新恢复：从 IndexedDB 重读会话（拿到最新 revision），从断点继续。
  useEffect(() => {
    let cancelled = false;
    void gateway.get("mockInterviewSessions", initialSession.meta.id).then((fresh) => {
      if (!cancelled && fresh) setSession(fresh as unknown as MockInterviewSession);
    });
    return () => {
      cancelled = true;
    };
  }, [gateway, initialSession.meta.id]);

  const openTurn = openTurnOf(session);
  const answeredCount = session.turns.filter((turn) => turn.answer !== null).length;
  const running = progress !== null;

  /** CAS 落库；冲突 -> 只读 + toast（绝不静默覆盖他人修改）。 */
  const persistSession = useCallback(
    async (next: MockInterviewSession): Promise<boolean> => {
      const result = await gateway.update("mockInterviewSessions", next, session.meta.revision);
      if (result.status === "conflict") {
        setReadOnly(true);
        toast({
          message: "操作冲突：会话已在别处被修改，请刷新后重试",
          tone: "danger",
        });
        return false;
      }
      if (result.status === "ok") {
        setSession(result.entity as unknown as MockInterviewSession);
        if (next.status === "completed" || openTurnOf(next)?.turnId !== openTurnOf(session)?.turnId) {
          await deleteAnswerDraft(gateway, session).catch(() => {
            toast({ message: "进度已保存，但本地回答草稿清理失败", tone: "danger" });
          });
        }
      }
      await onChanged();
      return result.status === "ok";
    },
    [gateway, session, toast, onChanged],
  );

  const runTurn = useCallback(
    async (mode: { kind: "opening" } | { kind: "answer"; text: string } | { kind: "skip" } | { kind: "clarify"; text: string }) => {
      if (!jd || !resume || !sourcesMatch || !ai || readOnly) return;
      setActiveAiConfigId(ai.configId);
      const abort = createInterviewAbort();
      abortRef.current = abort;
      setProgress({ phase: "streaming", eventCount: 0, stage: null, error: null });
      const outcome = await requestNextTurn({
        client,
        gateway,
        provider: ai.invocation,
        session,
        interviewPlan: plan,
        currentAnswer:
          mode.kind === "answer" ? mode.text : mode.kind === "clarify" ? mode.text : null,
        intent:
          mode.kind === "answer" ? "answer" : mode.kind === "clarify" ? "clarify" : "skip",
        opening: mode.kind === "opening",
        jd,
        resumeFacts,
        signal: abort.signal,
        onUpdate: (next) => setProgress(next),
      });
      abortRef.current = null;
      if (outcome.result) {
        setLastResult(outcome.result);
        let nextSession = outcome.session;
        if (nextSession && outcome.provenance) {
          nextSession = {
            ...nextSession,
            providerId: outcome.provenance.providerId,
            model: outcome.provenance.model,
            promptVersion: outcome.provenance.promptVersion,
          };
        }
        if (nextSession) {
          const ok = await persistSession(nextSession);
          if (ok) {
            setClarifyOpen(false);
            setClarifyText("");
          }
        }
      } else if (outcome.session && outcome.session !== session && (mode.kind === "answer" || mode.kind === "skip")) {
        // AI 失败但作答/跳过已纯计算应用：把进度落库，AI 错误单独提示。
        await persistSession(outcome.session);
      }
      setProgress(null);
      if (outcome.progress.phase === "error") {
        toast({ message: outcome.progress.error?.message ?? "下一轮提问失败", tone: "danger" });
      }
    },
    [ai, client, gateway, jd, resume, sourcesMatch, session, plan, resumeFacts, readOnly, persistSession, toast],
  );

  const finishWithReport = async () => {
    if (!jd || !resume || !sourcesMatch || !ai || readOnly || !canFinishSession(session)) return;
    setActiveAiConfigId(ai.configId);
    const abort = createInterviewAbort();
    abortRef.current = abort;
    setReporting(true);
    setProgress({ phase: "streaming", eventCount: 0, stage: null, error: null });
    const outcome = await runInterviewReport({
      client,
      gateway,
      provider: ai.invocation,
      session,
      jd,
      resumeFacts,
      signal: abort.signal,
      onUpdate: (next) => setProgress(next),
    });
    abortRef.current = null;
    if (outcome.report) {
      const nextSession: MockInterviewSession = {
        ...session,
        status: "completed",
        report: outcome.report,
        providerId: outcome.provenance?.providerId ?? session.providerId,
        model: outcome.provenance?.model ?? session.model,
        promptVersion: outcome.provenance?.promptVersion ?? session.promptVersion,
        meta: { ...session.meta, updatedAt: new Date().toISOString() },
      };
      await persistSession(nextSession);
    }
    setProgress(null);
    setReporting(false);
    if (outcome.progress.phase === "error") {
      toast({ message: outcome.progress.error?.message ?? "报告生成失败", tone: "danger" });
    }
  };

  const addRecommendedToBank = async (report: InterviewReportResult) => {
    if (bankSelected.size === 0) return;
    setBankBusy(true);
    const chosen = report.recommendedQuestions.filter((_, index) => bankSelected.has(index));
    const drafts = recommendedQuestionsToBank(
      chosen,
      { jdId: session.jdId, sessionId: session.meta.id },
      new Date().toISOString(),
    );
    let ok = 0;
    for (const draft of drafts) {
      try {
        await gateway.create("questions", draft);
        ok += 1;
      } catch {
        /* 逐题统计，如实报告 */
      }
    }
    setBankBusy(false);
    setBankSelected(new Set());
    toast({
      message:
        ok === drafts.length
          ? `已加入题库 ${ok}/${drafts.length} 题`
          : `已加入题库 ${ok}/${drafts.length} 题；${drafts.length - ok} 题加入失败`,
      tone: ok === drafts.length ? "success" : "danger",
    });
    await onChanged();
  };

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  if (!jd || !resume || !sourcesMatch) {
    return (
      <div className="rounded-[var(--radius)] border border-hairline bg-surface p-6">
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">准备资料与会话不匹配</span>
          <p className="mt-1 text-sm">
            该会话引用的{!jd || jd.meta.id !== session.jdId ? "JD" : "简历"}未选中或已删除，请返回会话列表重新打开。历史记录仍保留在本地。
          </p>
        </div>
        <button type="button" className="jd-btn jd-btn--secondary mt-4" disabled={draft.unsaved} onClick={onClose}>
          返回会话列表
        </button>
      </div>
    );
  }

  const modelChanged =
    ai !== null &&
    session.providerId !== null &&
    (session.providerId !== ai.invocation.providerId || session.model !== ai.invocation.model);

  return (
    <section aria-label="模拟面试会话" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold">
            {session.interviewType}面试 · {jd.title} @ {jd.company}
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            简历：{resume.name} · 已作答 {answeredCount}/{session.plannedQuestionCount} 题 · 共 {session.turns.length} 轮
            {isPartialReport(session) && session.status !== "completed"
              ? " · 未达计划题量（结束将生成部分报告）"
              : ""}
          </p>
        </div>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" disabled={draft.unsaved} onClick={onClose}>
          返回会话列表
        </button>
      </div>

      {/* 模型/配置变更一致性提示（PRD 异常与隐私） */}
      {modelChanged ? (
        <div className="jd-alert" data-tone="info" role="status">
          <span className="jd-alert__label">模型或配置已变更</span>
          <p className="mt-1 text-sm">
            本会话由 {session.providerId}/{session.model ?? "未知模型"} 生成，继续面试可能存在上下文一致性风险。
          </p>
        </div>
      ) : null}

      {readOnly ? (
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">会话已只读</span>
          <p className="mt-1 text-sm">会话在别处被修改，请刷新页面后再继续。</p>
        </div>
      ) : null}

      {/* 最近一次结果的告警与上下文裁剪提示（异常内容告警也走这里，如实展示） */}
      {lastResult && (lastResult.warnings.length > 0 || lastResult.contextTruncated) ? (
        <div className="jd-alert" data-tone="warning" role="status">
          <span className="jd-alert__label">本次提问的提示</span>
          {lastResult.contextTruncated ? (
            <p className="mt-1 text-sm">上下文已裁剪：请求只携带最近 6 轮历史。</p>
          ) : null}
          {lastResult.warnings.map((warning, index) => (
            <p key={index} className="mt-1 text-sm">
              [{warning.code} / {warning.severity}] {warning.message}
            </p>
          ))}
        </div>
      ) : null}

      {lastResult?.action === "finishSuggested" ? (
        <div className="jd-alert" data-tone="info" role="status">
          <span className="jd-alert__label">建议结束</span>
          <p className="mt-1 text-sm">AI 建议结束本场面试并生成报告。是否结束由你决定。</p>
        </div>
      ) : null}

      {/* 进行中 */}
      {running && progress ? (
        <div className="jd-alert" data-tone="info" role="status">
          <span className="jd-alert__label">{reporting ? "正在生成报告" : "正在等待下一轮提问"}</span>
          <p className="mt-1 text-sm">
            已收到 {progress.eventCount} 个事件
            {progress.stage ? `，当前阶段：${progress.stage}` : ""}。
          </p>
          <button
            type="button"
            className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs"
            onClick={() => abortRef.current?.cancel()}
          >
            取消
          </button>
        </div>
      ) : null}

      {/* 操作区 */}
      {session.status !== "completed" && !readOnly ? (
        <div className="jd-workflow-card jd-interview-composer">
          {session.status === "draft" && session.turns.length === 0 ? (
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={!ai || running}
              title={!ai ? "请先在设置页配置 AI" : undefined}
              onClick={() => void runTurn({ kind: "opening" })}
            >
              开始面试
            </button>
          ) : openTurn ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">当前问题：{openTurn.question}</p>
              <textarea
                aria-label="你的回答"
                className="w-full rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm outline-none focus-visible:border-accent"
                rows={4}
                placeholder="亲自输入你的回答；也可以跳过或请求澄清。"
                value={answer}
                disabled={running || reporting || draft.disabled}
                onChange={(event) => draft.change(event.target.value)}
              />
              {draft.failed ? (
                <div role="alert" className="jd-alert" data-tone="danger">
                  <p>草稿未保存。请重试，或复制回答后放弃本次修改。</p>
                  <button type="button" className="jd-btn jd-btn--secondary" disabled={running}
                    onClick={() => draft.change(answer)}>重试保存</button>
                  <button type="button" className="jd-btn jd-btn--secondary" disabled={running}
                    onClick={() => {
                      if (window.confirm("放弃未保存的回答修改并返回会话列表？")) onClose();
                    }}>放弃修改并返回</button>
                </div>
              ) : (
                <p role="status" className="text-xs text-ink-soft">
                  {draft.status}{draft.unsaved ? "请等待保存完成后再离开。" : ""}
                </p>
              )}
              {clarifyOpen ? (
                <input
                  aria-label="澄清说明（可选）"
                  className="w-full rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm outline-none focus-visible:border-accent"
                  placeholder="想澄清什么？（可留空）"
                  value={clarifyText}
                  onChange={(event) => setClarifyText(event.target.value)}
                />
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="jd-btn jd-btn--primary"
                  disabled={!ai || running || answer.trim() === ""}
                  onClick={() => void runTurn({ kind: "answer", text: answer.trim() })}
                >
                  提交回答
                </button>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary"
                  disabled={!ai || running}
                  onClick={() => void runTurn({ kind: "skip" })}
                >
                  跳过本题
                </button>
                {clarifyOpen ? (
                  <>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary"
                      disabled={!ai || running}
                      onClick={() => void runTurn({ kind: "clarify", text: clarifyText.trim() })}
                    >
                      发送澄清请求
                    </button>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary"
                      onClick={() => setClarifyOpen(false)}
                    >
                      收起澄清
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary"
                    disabled={!ai || running}
                    onClick={() => setClarifyOpen(true)}
                  >
                    请求澄清
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-soft">本场面试的提问已结束。</p>
          )}
          {canFinishSession(session) ? (
            <div className="mt-3 border-t border-hairline pt-3">
              <button
                type="button"
                className="jd-btn jd-btn--secondary"
                disabled={!ai || running || reporting}
                data-loading={reporting || undefined}
                title={!ai ? "请先在设置页配置 AI" : undefined}
                onClick={() => void finishWithReport()}
              >
                结束并生成报告
                {isPartialReport(session) ? "（部分报告）" : ""}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 面试计划 */}
      <div className="rounded-[var(--radius)] border border-hairline bg-surface p-3">
        <p className="text-xs text-ink-soft">面试计划</p>
        <ol className="mt-1 flex flex-wrap gap-1.5 text-xs">
          {plan.map((step, index) => (
            <li
              key={index}
              className={`rounded-[var(--radius-sm)] border px-1.5 py-0.5 ${
                index < session.turns.length
                  ? "border-hairline text-ink-soft line-through"
                  : "border-hairline"
              }`}
            >
              {step}
            </li>
          ))}
        </ol>
      </div>

      {/* 历史轮次 */}
      {session.turns.length > 0 ? (
        <ol className="space-y-3">
          {session.turns.map((turn, index) => {
            const isOpen = openTurn?.turnId === turn.turnId && session.status !== "completed";
            return (
              <li
                key={turn.turnId}
                className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
              >
                <p className="text-sm font-medium">
                  第 {index + 1} 问：{turn.question}
                </p>
                {turn.answer !== null && turn.answer !== "" ? (
                  <p className="jd-user-original mt-2 whitespace-pre-wrap text-sm">{turn.answer}</p>
                ) : turn.answeredAt !== null ? (
                  <p className="mt-2 text-xs text-ink-soft">（空回答）</p>
                ) : isOpen ? null : (
                  <p className="mt-2 text-xs text-ink-soft">（未作答，已跳过）</p>
                )}
                {turn.feedback ? (
                  <div className="jd-system-analysis mt-2">
                    <p className="jd-system-analysis__title">AI 反馈 / 澄清</p>
                    <p className="mt-1 text-sm">{turn.feedback}</p>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}


      {/* 报告 */}
      {session.report ? (
        <ReportView
          report={session.report}
          turns={session.turns}
          bankSelected={bankSelected}
          bankBusy={bankBusy}
          onToggleBank={(index) =>
            setBankSelected((current) => {
              const next = new Set(current);
              if (next.has(index)) next.delete(index);
              else next.add(index);
              return next;
            })
          }
          onBankCommit={() => void addRecommendedToBank(session.report!)}
        />
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 报告视图
// ---------------------------------------------------------------------------

// API-12 references point into the session's answers. Check each reference
// separately, since a score may have both supported and stale evidence.
function answerNumber(ref: EvidenceRef, turns: MockInterviewSession["turns"]): number | null {
  if (ref.entityType !== "interviewTurn" || ref.fieldPath !== "/answer" || ref.itemId !== null) return null;
  const index = turns.findIndex((turn) => turn.turnId === ref.entityId);
  const answer = turns[index]?.answer;
  if (typeof answer !== "string") return null;
  const { quote, range } = ref;
  if (quote != null && (typeof quote !== "string" || !quote.length || !answer.includes(quote))) return null;
  if (range == null) return quote == null ? null : index + 1;

  const { start, end, unit } = range;
  const points = Array.from(answer);
  if (
    unit !== "unicodeCodePoint" || !Number.isInteger(start) || !Number.isInteger(end) ||
    start < 0 || end <= start || end > points.length
  ) return null;
  if (quote != null && points.slice(start, end).join("") !== quote) return null;
  return index + 1;
}

function ReportView({
  report,
  turns,
  bankSelected,
  bankBusy,
  onToggleBank,
  onBankCommit,
}: {
  report: InterviewReportResult;
  turns: MockInterviewSession["turns"];
  bankSelected: ReadonlySet<number>;
  bankBusy: boolean;
  onToggleBank: (index: number) => void;
  onBankCommit: () => void;
}) {
  // 契约漂移守卫：绝不渲染通过率/录用概率。
  if (reportHasHiringProbabilityDrift(report)) {
    return (
      <div className="jd-alert" data-tone="danger" role="alert">
        <span className="jd-alert__label">报告数据异常</span>
        <p className="mt-1 text-sm">
          服务端返回了契约禁止的录用概率字段，为避免误导，本次报告不予展示。原始会话记录仍保留。
        </p>
      </div>
    );
  }

  return (
    <section aria-label="面试报告" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-semibold">面试报告</h3>
        {report.partial ? (
          <StatusTag tone="warning" data-tone="warning">部分报告</StatusTag>
        ) : null}
        <span className="text-xs text-ink-soft">
          评分仅为表现参考，不构成录用概率预测
        </span>
      </div>

      {report.insufficientInformation ? (
        <div className="jd-alert" data-tone="warning" role="status">
          <span className="jd-alert__label">信息不足</span>
          <p className="mt-1 text-sm">
            本次面试信息不足，不足以做出可靠判断；以下评分可能缺失或仅供参考。
          </p>
        </div>
      ) : null}

      {/* 六维评分 */}
      <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
        <h4 className="text-sm font-semibold">总体评分（六维）</h4>
        <ul className="mt-3 space-y-3">
          {report.overallScores.map((dimension, index) => (
            <li key={`${dimension.dimension}-${index}`}>
              <div className="grid grid-cols-[5em_minmax(0,1fr)_5ch] items-center gap-2 text-sm tabular-nums">
                <span>{DIMENSION_LABEL[dimension.dimension] ?? dimension.dimension}</span>
                {dimension.score !== null ? (
                  <>
                    <span
                      role="meter"
                      aria-label={DIMENSION_LABEL[dimension.dimension] ?? dimension.dimension}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={dimension.score}
                      className="h-2 rounded-full bg-hairline"
                    >
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${dimension.score}%` }} />
                    </span>
                    <span className="text-right whitespace-nowrap" title={String(dimension.score)}>
                      {dimension.score.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                    </span>
                  </>
                ) : (
                  <span className="col-span-2 text-xs text-ink-soft">信息不足，不足以判断</span>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-soft">建议：{dimension.action}</p>
              {dimension.evidenceRefs.length > 0 ? (
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {dimension.evidenceRefs.map((ref, index) => {
                    const number = answerNumber(ref, turns);
                    return (
                      <li key={index} className="jd-evidence text-xs">
                        {number === null ? (
                          "⚠ 无法定位"
                        ) : (
                          <span className="jd-evidence__path">第 {number} 轮回答</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      {/* 逐轮 */}
      <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
        <h4 className="text-sm font-semibold">逐轮回顾（{report.perTurn.length}）</h4>
        <ul className="mt-3 space-y-3">
          {report.perTurn.map((turn) => (
            <li key={turn.turnId} className="border-t border-hairline pt-3 first:border-t-0 first:pt-0">
              {turn.quotedAnswerExcerpt ? (
                <p className="jd-user-original whitespace-pre-wrap text-sm">
                  「{turn.quotedAnswerExcerpt}」
                </p>
              ) : (
                <p className="text-xs text-ink-soft">（该轮未作答）</p>
              )}
              <p className="mt-1 text-xs text-ink-soft">
                {turn.scores
                  .map(
                    (score) =>
                      `${DIMENSION_LABEL[score.dimension] ?? score.dimension} ${
                        score.score === null ? "信息不足" : score.score
                      }`,
                  )
                  .join(" · ")}
              </p>
              {turn.actions.length > 0 ? (
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
                  {turn.actions.map((action, index) => (
                    <li key={index}>{action}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      {/* 亮点 / 风险 / 行动建议 */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
          <h4 className="text-sm font-semibold">亮点</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {report.strengths.length > 0 ? (
              report.strengths.map((item, index) => <li key={index}>{item}</li>)
            ) : (
              <li className="text-ink-soft">无</li>
            )}
          </ul>
        </div>
        <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
          <h4 className="text-sm font-semibold">风险</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {report.risks.length > 0 ? (
              report.risks.map((item, index) => <li key={index}>{item}</li>)
            ) : (
              <li className="text-ink-soft">无</li>
            )}
          </ul>
        </div>
        <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
          <h4 className="text-sm font-semibold">行动建议</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {report.actions.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* 推荐复习题：用户确认后才入题库 */}
      {report.recommendedQuestions.length > 0 ? (
        <div className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">
              推荐复习题（{report.recommendedQuestions.length}）—— 勾选确认后加入题库
            </h4>
            <button
              type="button"
              className="jd-btn jd-btn--primary px-2 py-1 text-xs"
              disabled={bankSelected.size === 0 || bankBusy}
              data-loading={bankBusy || undefined}
              onClick={onBankCommit}
            >
              加入题库（{bankSelected.size}）
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {report.recommendedQuestions.map((question, index) => (
              <li key={index} className="jd-ai-candidate">
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    aria-label={`选择推荐题：${question.slice(0, 30)}`}
                    checked={bankSelected.has(index)}
                    onChange={() => onToggleBank(index)}
                  />
                  {question}
                </label>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
