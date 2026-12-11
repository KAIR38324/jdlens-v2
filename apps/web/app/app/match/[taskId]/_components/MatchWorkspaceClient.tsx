"use client";

import { PageSkeleton } from "../../../_components/PageSkeleton";

/**
 * F09 匹配工作区（/app/match/[taskId]）。
 *
 * 阶段驱动的单一工作面：
 * - report：自动生成/展示 API-07 匹配报告（五维 + 证据解析），随后进入改写；
 * - rewrite：API-08 建议流式生成（partial 只是草稿，计数展示，可取消）；
 * - review：提案审核队列 —— 采纳 / 编辑后采纳 / 拒绝 / 恢复原文；
 *   E3 只转待补充问题；被事实防线拦截的提案无采纳操作；
 * - completed：定向变体已落库，提供预览链接与母版比较；
 * - failed/cancelled：诚实状态 + 已保留草稿 + 显式重试/转入审核。
 *
 * 恢复语义：刷新后从 taskStates 行恢复阶段与全部决定；进行中的流绝不
 * 自动重放，只展示断点并给出显式重试入口。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type {
  ChangeProposal,
  EvidenceRef,
  JD,
  MatchReport,
  MatchTask,
  Resume,
  ResumeContent,
  Warning,
} from "@jdlens/contract-client/generated";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import {
  decisionFor,
  diffResumeContents,
  evidenceRefResolvesInResume,
  proposalAdoptability,
  type ContentDiff,
  type ProposalAdoptability,
  type SkippedProposalEntry,
} from "@jdlens/domain";
import { getBusinessGateway, getContractClient, setActiveAiConfigId } from "../../../_lib/runtime";
import { CollectionHeader } from "../../../_components/CollectionChrome";
import { useToast } from "../../../_components/Toast";
import { WorkIcon } from "../../../_components/WorkIcon";
import {
  applyMatchDecision,
  commitMatchVariant,
  createMatchAbort,
  idleMatchProgress,
  MATCH_PROMPT_VERSION,
  previewVariantContent,
  promoteDraftsToReview,
  resolveMatchAiAvailability,
  runMatchReport,
  runMatchRewrite,
  taskFromRow,
  LOCAL_PERSIST_ERROR_CODE,
  type MatchAiAvailability,
  type MatchRunProgress,
} from "../../_lib/match-run";
import { MATCH_STAGE_LABEL } from "../../_components/MatchHomeClient";

const STATUS_LABEL: Record<string, string> = {
  met: "满足",
  partial: "部分满足",
  "not-met": "不满足",
  unknown: "未知",
  demonstrated: "已体现",
  missing: "缺失",
};

const RISK_FLAG_LABEL: Record<string, string> = {
  "number-change": "数字变化",
  "date-change": "日期变化",
  "company-change": "公司变化",
  "school-change": "学校变化",
  "title-change": "职位变化",
  "proper-noun-change": "专名变化",
  "insufficient-evidence": "证据不足",
  unknown: "未知风险",
};

const DECISION_LABEL: Record<string, string> = {
  pending: "待审核",
  accepted: "已采纳",
  "accepted-edited": "编辑后采纳",
  rejected: "已拒绝",
  restored: "已恢复原文",
};

/** 提交时被拦截提案的逐条原因文案（与 domain ProposalSkipReason 对应）。 */
const SKIPPED_REASON_LABEL: Record<SkippedProposalEntry["reason"], string> = {
  "no-suggestion": "无可用建议文本",
  "no-evidence": "证据无法在简历中定位",
  "fact-change": "触及事实防线（数字/专名被改写）",
  "path-unresolvable": "目标字段路径无法定位",
};

/** CAS 冲突（其他标签页/会话已写入）：不透原始英文错误，引导刷新。 */
const CAS_CONFLICT_MESSAGE = "数据已在其他标签页/会话被修改，请刷新后重试";

const MATCH_STEPS = [
  { key: "report", label: "匹配报告", icon: "proof" },
  { key: "rewrite", label: "定向建议", icon: "edit" },
  { key: "review", label: "逐条审核", icon: "outline" },
  { key: "completed", label: "定向简历", icon: "document" },
] as const;

function MatchSteps({ task }: { task: MatchTask }) {
  const known = MATCH_STEPS.findIndex(step => step.key === task.stage);
  const active = known >= 0 ? known : task.report ? 1 : 0;
  return (
    <nav aria-label="匹配流程">
      <ol className="jd-workflow-stages">
        {MATCH_STEPS.map(({ key, label, icon }, index) => (
          <li key={key} aria-current={index === active ? "step" : undefined}
            data-stage-state={index < active ? "done" : undefined}>
            <WorkIcon name={icon} />{label}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function MatchWorkspaceClient({ gateway: injected }: { gateway?: BusinessGateway } = {}) {
  const params = useParams<{ taskId: string }>();
  const taskId = params.taskId;
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injected ?? (gatewayRef.current ??= getBusinessGateway());

  const [loadState, setLoadState] = useState<"loading" | "ready" | "not-found" | "error">("loading");
  const [row, setRow] = useState<TaskStateRow | null>(null);
  const [resume, setResume] = useState<Resume | null>(null);
  const [jd, setJd] = useState<JD | null>(null);
  const [ai, setAi] = useState<MatchAiAvailability | null>(null);
  const [progress, setProgress] = useState<MatchRunProgress>(idleMatchProgress);
  const [sessionMeta, setSessionMeta] = useState<{
    provider: MatchAiAvailability["invocation"];
    promptVersion: string;
  } | null>(null);
  const [sessionInfo, setSessionInfo] = useState<{ missingScopes: string[]; warnings: Warning[] } | null>(null);
  const [committedVariantId, setCommittedVariantId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const compareTrigger = useRef<HTMLButtonElement>(null);
  const [committing, setCommitting] = useState(false);
  const [checkingSources, setCheckingSources] = useState(false);
  const [sourceInvalid, setSourceInvalid] = useState(false);
  const sourceCheckRef = useRef(false);
  const abortRef = useRef<{ signal: AbortSignal; cancel: () => void } | null>(null);
  const autoStartedRef = useRef(false);

  // payload 校验失败 = 本地数据损坏：显式展示，绝不静默强转。
  const { task, taskCorrupted } = useMemo(() => {
    if (!row) return { task: null as MatchTask | null, taskCorrupted: false };
    try {
      return { task: taskFromRow(row), taskCorrupted: false };
    } catch {
      return { task: null as MatchTask | null, taskCorrupted: true };
    }
  }, [row]);

  // CAS 冲突 toast（三处写入共用）；其余错误透中文前缀 + 原始消息。
  const notifyWriteFailure = useCallback(
    (error: unknown, prefix: string) => {
      if (error instanceof TaskStateConflictError) {
        toast({
          message: CAS_CONFLICT_MESSAGE,
          tone: "danger",
          action: { label: "刷新", onClick: () => window.location.reload() },
        });
        return;
      }
      toast({
        message: `${prefix}：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    },
    [toast],
  );

  // ------------------------------------------------------------------
  // 加载与恢复
  // ------------------------------------------------------------------

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const taskRow = await gateway.getTaskState(taskId);
        if (!taskRow || taskRow.kind !== "matchTask") {
          if (!cancelled) setLoadState("not-found");
          return;
        }
        const t = taskFromRow(taskRow);
        const [resumeEntity, jdEntity] = await Promise.all([
          gateway.get("resumes", t.resumeId),
          gateway.get("jds", t.jdId),
        ]);
        if (cancelled) return;
        setRow(taskRow);
        setResume((resumeEntity as unknown as Resume) ?? null);
        setJd((jdEntity as unknown as JD) ?? null);
        setLoadState("ready");
      } catch {
        if (!cancelled) setLoadState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gateway, taskId]);

  useEffect(() => {
    let cancelled = false;
    void resolveMatchAiAvailability().then((availability) => {
      if (!cancelled) setAi(availability);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 每次生成或保存前从本地权威记录重新读取，不能把较新的来源当作旧任务的输入。
  const validateSources = useCallback(async (currentRow: TaskStateRow) => {
    const currentTask = taskFromRow(currentRow);
    const [latestResume, latestJd] = await Promise.all([
      gateway.get("resumes", currentTask.resumeId),
      gateway.get("jds", currentTask.jdId),
    ]);
    if (!latestResume || !latestJd ||
      latestResume.meta.id !== currentTask.resumeId || latestJd.meta.id !== currentTask.jdId ||
      latestResume.meta.archivedAt !== null || latestJd.meta.archivedAt !== null ||
      latestResume.meta.revision !== currentTask.inputRevisions.resumeRevision ||
      latestJd.meta.revision !== currentTask.inputRevisions.jdRevision) {
      setSourceInvalid(true);
      if (latestJd) setJd(latestJd as unknown as JD);
      return null;
    }
    return { resume: latestResume as unknown as Resume, jd: latestJd as unknown as JD };
  }, [gateway]);

  // ------------------------------------------------------------------
  // 流运行
  // ------------------------------------------------------------------

  const handleUpdate = useCallback((nextRow: TaskStateRow, nextProgress: MatchRunProgress) => {
    setRow(nextRow);
    setProgress(nextProgress);
  }, []);

  const runWithCurrentSources = useCallback(async (kind: "report" | "rewrite") => {
    if (!row || !resume || !jd || !ai || sourceCheckRef.current || sourceInvalid) return;
    sourceCheckRef.current = true;
    setCheckingSources(true);
    try {
      const sources = await validateSources(row);
      if (!sources) return;
      setActiveAiConfigId(ai.configId);
      const abort = createMatchAbort();
      abortRef.current = abort;
      const args = { client: getContractClient(), gateway, provider: ai.invocation,
        ...sources, row, signal: abort.signal, onUpdate: handleUpdate };
      if (kind === "report") {
        const outcome = await runMatchReport(args);
        if (outcome.completedMeta) setSessionMeta(outcome.completedMeta);
        if (outcome.progress.phase === "error") toast({ message: outcome.progress.error?.message ?? "报告生成失败", tone: "danger" });
      } else {
        const outcome = await runMatchRewrite(args);
        if (outcome.completedMeta) setSessionMeta(outcome.completedMeta);
        if (outcome.missingScopes !== null || outcome.warnings !== null) {
          setSessionInfo({ missingScopes: outcome.missingScopes ?? [], warnings: outcome.warnings ?? [] });
        }
        if (outcome.progress.phase === "error") toast({ message: outcome.progress.error?.message ?? "建议生成失败", tone: "danger" });
      }
    } catch (error) {
      notifyWriteFailure(error, "无法核对来源或生成");
    } finally {
      abortRef.current = null;
      sourceCheckRef.current = false;
      setCheckingSources(false);
    }
  }, [row, resume, jd, ai, sourceInvalid, validateSources, gateway, handleUpdate, toast, notifyWriteFailure]);
  const startReport = useCallback(() => runWithCurrentSources("report"), [runWithCurrentSources]);
  const startRewrite = useCallback(() => runWithCurrentSources("rewrite"), [runWithCurrentSources]);

  // 首次进入：report 阶段且无任何产出时自动开始生成报告。
  useEffect(() => {
    if (autoStartedRef.current) return;
    if (loadState !== "ready" || !row || !resume || !jd || !ai) return;
    const t = taskFromRow(row);
    if (t.stage === "report" && t.report === null && t.reportPartial === null) {
      autoStartedRef.current = true;
      void startReport();
    }
  }, [loadState, row, resume, jd, ai, startReport]);

  // ------------------------------------------------------------------
  // 审核决定 / 提交
  // ------------------------------------------------------------------

  const decide = async (
    proposalId: string,
    decision: "accepted" | "accepted-edited" | "rejected" | "restored",
    editedText?: string,
  ) => {
    if (!row) return;
    try {
      const nextRow = await applyMatchDecision(gateway, row, proposalId, decision, editedText);
      setRow(nextRow);
    } catch (error) {
      notifyWriteFailure(error, "决定保存失败");
    }
  };

  const promoteDrafts = async () => {
    if (!row) return;
    try {
      const nextRow = await promoteDraftsToReview(gateway, row);
      setRow(nextRow);
      toast({ message: "已将保留的草稿建议转入审核队列", tone: "success" });
    } catch (error) {
      notifyWriteFailure(error, "转入审核失败");
    }
  };

  const commit = async () => {
    if (!row || !resume || !jd || !task || sourceCheckRef.current || sourceInvalid) return;
    sourceCheckRef.current = true;
    setCommitting(true);
    try {
      const provider = sessionMeta?.provider ?? ai?.invocation;
      if (!provider) {
        toast({ message: "缺少生成来源信息，无法提交：请重新生成建议", tone: "danger" });
        return;
      }
      const sources = await validateSources(row);
      if (!sources) return;
      const result = await commitMatchVariant({
        gateway,
        row,
        resume: sources.resume,
        jd: sources.jd,
        provider,
        promptVersion: sessionMeta?.promptVersion ?? MATCH_PROMPT_VERSION,
        strategySummary: `定向优化：${sources.jd.title}@${sources.jd.company}（默认事实保护已声明）`,
      });
      setCommittedVariantId(result.entityId);
      const nextRow = await gateway.getTaskState(taskId);
      if (nextRow) setRow(nextRow);
      if (result.skipped.length > 0) {
        // 诚实完成文案：被事实保护拦截的已采纳提案逐条列出原因。
        const detail = result.skipped.map((entry) => {
          const proposal = task.proposals.find((p) => p.proposalId === entry.proposalId);
          return `${proposal?.targetField ?? entry.proposalId}：${SKIPPED_REASON_LABEL[entry.reason]}`;
        });
        toast({
          message: `${
            result.status === "created" ? "定向简历已生成，但" : "该变体已存在；"
          }${result.skipped.length} 条已采纳提案因事实保护未应用：${detail.join("；")}`,
          tone: "info",
        });
      } else {
        toast({
          message: result.status === "created" ? "定向简历已生成" : "该变体已存在，未重复创建",
          tone: "success",
        });
      }
    } catch (error) {
      if (error instanceof Error && error.name === "SourceRevisionConflictError") setSourceInvalid(true);
      else notifyWriteFailure(error, "提交失败，未写入任何数据");
    } finally {
      sourceCheckRef.current = false;
      setCommitting(false);
    }
  };

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  if (loadState === "loading") {
    return <PageSkeleton kind="match-task" />;
  }

  if (taskCorrupted) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">任务数据损坏</span>
          <p className="mt-1 text-sm">
            该匹配任务的本地记录不符合当前数据结构，无法安全打开。原始数据仍在本地，未做任何修改。
          </p>
        </div>
        <p className="mt-6">
          <Link href="/app/match" className="jd-btn jd-btn--secondary">
            返回匹配列表
          </Link>
        </p>
      </div>
    );
  }

  if (loadState !== "ready" || !row || !task) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="jd-alert" data-tone={loadState === "error" ? "danger" : "warning"} role="alert">
          <span className="jd-alert__label">
            {loadState === "error" ? "读取失败" : "未找到这个匹配任务"}
          </span>
          <p className="mt-1 text-sm">
            {loadState === "error" ? "本地数据读取失败，请重试。" : "它可能已被删除。"}
          </p>
        </div>
        <p className="mt-6">
          <Link href="/app/match" className="jd-btn jd-btn--secondary">
            返回匹配列表
          </Link>
        </p>
      </div>
    );
  }

  if (!resume || !jd) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="jd-alert" data-tone="danger" role="alert">
          <span className="jd-alert__label">源实体缺失</span>
          <p className="mt-1 text-sm">
            该任务引用的{!resume ? "简历" : "JD"}已被删除，任务无法继续。任务记录仍保留在本地。
          </p>
        </div>
        <p className="mt-6">
          <Link href="/app/match" className="jd-btn jd-btn--secondary">
            返回匹配列表
          </Link>
        </p>
      </div>
    );
  }

  const staleSources = sourceInvalid || resume.meta.archivedAt !== null || jd.meta.archivedAt !== null ||
    resume.meta.id !== task.resumeId || jd.meta.id !== task.jdId ||
    resume.meta.revision !== task.inputRevisions.resumeRevision || jd.meta.revision !== task.inputRevisions.jdRevision;
  const generationBlocked = staleSources || checkingSources || committing;
  const streaming = progress.phase === "streaming" || progress.phase === "partial";
  const comparison = compareOpen ? (
    <ComparePanel
      diffs={diffResumeContents(resume.content, previewVariantContent(resume, row).content)}
      onClose={() => {
        setCompareOpen(false);
        compareTrigger.current?.focus({ preventScroll: true });
      }}
    />
  ) : null;

  return (
    <div className="jd-collection jd-workflow">
      <Link href={`/app/match#match-task-${encodeURIComponent(task.taskId)}`} scroll={false}
        className="jd-work-button jd-collection-back">
        <WorkIcon name="back" />返回列表
      </Link>
      <CollectionHeader title={jd.title} detail={
        <p>{jd.company} · 母版 {resume.name} · 简历 v{task.inputRevisions.resumeRevision} / JD v{task.inputRevisions.jdRevision}</p>
      }>
        {task.stage === "failed" || task.stage === "cancelled" || task.stage === "unknown" ? (
          <span className="jd-collection-tag">{MATCH_STAGE_LABEL[task.stage]}</span>
        ) : null}
      </CollectionHeader>
      <MatchSteps task={task} />
      {staleSources ? <div className="jd-alert mb-3" data-tone="warning" role="alert">
        <span className="jd-alert__label">来源已修改，请重新创建匹配任务</span>
        <p>已有报告和审核结果仍保留；当前来源不能用于此任务的生成或保存。</p>
        <Link href={jd.meta.archivedAt === null ? `/app/match?jd=${encodeURIComponent(jd.meta.id)}` : "/app/match"}>重新创建匹配任务</Link>
      </div> : null}

      {/* AI 不可用（缺 Key）：诚实状态，绝不静默 */}
      {!ai ? (
        <div className="jd-workflow-notice mb-3" role="status">
          <WorkIcon name="settings" /><span>AI 未配置。已有报告和审核结果仍可查看。</span>
          <Link href="/app/settings">到设置页配置</Link>
        </div>
      ) : null}

      {/* 进行中断点（刷新恢复）：绝不自动重放 */}
      {task.stage === "report" && task.report === null && task.reportPartial !== null && !streaming ? (
        <InterruptedBanner
          text="报告生成曾被中断（草稿快照已保留）。"
          actionLabel="重新生成报告"
          disabled={!ai || generationBlocked}
          onAction={() => void startReport()}
        />
      ) : null}
      {task.stage === "rewrite" && !streaming ? (
        <InterruptedBanner
          text={`建议生成曾被中断${task.rewritePartial ? `（已保留 ${task.rewritePartial.proposals.length} 条草稿）` : ""}。`}
          actionLabel="重新生成建议"
          disabled={!ai || generationBlocked}
          onAction={() => void startRewrite()}
        />
      ) : null}

      {/* 阶段主体 */}
      {task.stage === "report" ? (
        <ReportStage
          task={task}
          resume={resume}
          progress={progress}
          streaming={streaming}
          aiReady={ai !== null}
          blocked={generationBlocked}
          onCancel={() => abortRef.current?.cancel()}
          onRewrite={() => void startRewrite()}
          onRetryReport={() => void startReport()}
        />
      ) : null}

      {task.stage === "rewrite" ? (
        <section aria-label="生成建议" className="jd-workflow-card">
          <h2 className="jd-workflow-section-title">{streaming ? "正在生成定向建议" : "定向建议待恢复"}</h2>
          <p className="mt-2 text-sm text-ink-soft">
            已收到 {progress.eventCount} 个事件
            {task.rewritePartial ? `，已完成 ${task.rewritePartial.proposals.length} 条草稿建议` : ""}
            。草稿只是前缀快照，校验通过后才会进入审核队列。
          </p>
          {streaming ? <button
            type="button"
            className="jd-btn jd-btn--secondary mt-4"
            onClick={() => abortRef.current?.cancel()}
          >
            取消
          </button> : null}
        </section>
      ) : null}

      {task.stage === "review" ? (
        <ReviewStage
          task={task}
          resume={resume}
          sessionInfo={sessionInfo}
          committing={committing || generationBlocked}
          compareAction={
            <button type="button" className="jd-work-button" ref={compareTrigger}
              aria-expanded={compareOpen} onClick={() => setCompareOpen(open => !open)}>
              <WorkIcon name="layout" />{compareOpen ? "收起比较" : "预览与母版的差异"}
            </button>
          }
          comparison={comparison}
          onDecide={(id, decision, text) => void decide(id, decision, text)}
          onCommit={() => void commit()}
        />
      ) : null}

      {task.stage === "failed" || task.stage === "cancelled" ? (
        <section aria-label="任务状态" className="jd-workflow-card">
          <div className="jd-alert" data-tone={task.stage === "failed" ? "danger" : "warning"} role="alert">
            <span className="jd-alert__label">{task.stage === "failed" ? "任务失败" : "任务已取消"}</span>
            <p className="mt-1 text-sm">
              {progress.error
                ? `${progress.error.code}：${progress.error.message}`
                : task.stage === "failed"
                  ? "生成过程中断。"
                  : "你取消了本次生成。"}
              {progress.error?.code === LOCAL_PERSIST_ERROR_CODE
                ? ""
                : `已收到的草稿快照已保留；任务在第 ${progress.eventCount} 个事件后${
                    task.stage === "failed" ? "失败" : "被取消"
                  }，后续内容的缺失范围无法确定。`}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {task.rewritePartial && task.rewritePartial.proposals.length > 0 ? (
              <button type="button" className="jd-btn jd-btn--primary" onClick={() => void promoteDrafts()}>
                将 {task.rewritePartial.proposals.length} 条已完成草稿转入审核
              </button>
            ) : null}
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              disabled={!ai || generationBlocked}
              onClick={() => void startReport()}
            >
              重新生成报告
            </button>
            {task.report !== null ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary"
                disabled={!ai || generationBlocked}
                onClick={() => void startRewrite()}
              >
                重新生成建议
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {task.stage === "completed" ? (
        <>
          <CompletedStage task={task} variantId={committedVariantId} jdAvailable={jd.meta.archivedAt === null} compareAction={
            <button type="button" className="jd-work-button" ref={compareTrigger}
              aria-expanded={compareOpen} onClick={() => setCompareOpen(open => !open)}>
              <WorkIcon name="layout" />{compareOpen ? "收起比较" : "与母版比较"}
            </button>
          } />
          {comparison}
        </>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 子组件
// ---------------------------------------------------------------------------

function InterruptedBanner({
  text,
  actionLabel,
  disabled,
  onAction,
}: {
  text: string;
  actionLabel: string;
  disabled: boolean;
  onAction: () => void;
}) {
  return (
    <div className="jd-alert mt-6" data-tone="warning" role="status">
      <span className="jd-alert__label">进度已恢复</span>
      <p className="mt-1 text-sm">{text}出于安全考虑不会自动续跑，请显式重试。</p>
      <button
        type="button"
        className="jd-btn jd-btn--secondary mt-3 px-2 py-1 text-xs"
        disabled={disabled}
        onClick={onAction}
      >
        {actionLabel}
      </button>
    </div>
  );
}

function EvidenceChips({
  refs,
  content,
  resumeId,
}: {
  refs: EvidenceRef[];
  content: ResumeContent;
  resumeId: string;
}) {
  if (refs.length === 0) return <p className="mt-1 text-xs text-ink-soft">无证据引用</p>;
  return (
    <ul className="mt-1 flex flex-wrap gap-1.5">
      {refs.map((ref, index) => {
        const resolved = evidenceRefResolvesInResume(ref, content, resumeId);
        return (
          <li
            key={index}
            className={`rounded-[var(--radius-sm)] border px-1.5 py-0.5 font-mono text-[10px] ${
              resolved ? "border-hairline text-ink-soft" : "border-[var(--warning)] text-[var(--warning)]"
            }`}
            title={ref.quote ?? undefined}
          >
            {resolved ? "✓" : "⚠ 无法定位"} {ref.fieldPath}
            {ref.quote ? `：「${ref.quote.length > 24 ? `${ref.quote.slice(0, 24)}…` : ref.quote}」` : ""}
          </li>
        );
      })}
    </ul>
  );
}

function ReportStage({
  task,
  resume,
  progress,
  streaming,
  aiReady,
  blocked,
  onCancel,
  onRewrite,
  onRetryReport,
}: {
  task: MatchTask;
  resume: Resume;
  progress: MatchRunProgress;
  streaming: boolean;
  aiReady: boolean;
  blocked: boolean;
  onCancel: () => void;
  onRewrite: () => void;
  onRetryReport: () => void;
}) {
  if (task.report === null) {
    return (
      <section aria-label="生成报告" className="jd-workflow-card">
        <h2 className="jd-workflow-section-title">{streaming ? "正在生成匹配报告" : "匹配报告"}</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {streaming ? `已收到 ${progress.eventCount} 个事件` : "报告会对照岗位要求和母版经历"}
          {task.reportPartial ? `，草稿中已覆盖 ${task.reportPartial.capabilities.length} 项能力` : ""}。
        </p>
        {streaming ? (
          <button type="button" className="jd-btn jd-btn--secondary mt-4" onClick={onCancel}>
            取消
          </button>
        ) : aiReady ? (
          <button type="button" className="jd-btn jd-btn--primary mt-4" disabled={blocked} onClick={onRetryReport}>
            生成报告
          </button>
        ) : null}
      </section>
    );
  }
  return (
    <section aria-label="匹配报告">
      <ReportView report={task.report} content={resume.content} resumeId={resume.meta.id} action={
        <div className="jd-match-result__action">
          <button type="button" className="jd-btn jd-btn--primary jd-collection-action" disabled={!aiReady || blocked}
            onClick={onRewrite}>
            <WorkIcon name="edit" />生成定向改写建议
          </button>
          {!aiReady ? <span className="text-xs text-ink-soft">配置 AI 后可用</span> : null}
        </div>
      } />
    </section>
  );
}

function ReportView({
  report,
  content,
  resumeId,
  action,
}: {
  report: MatchReport;
  content: ResumeContent;
  resumeId: string;
  action: React.ReactNode;
}) {
  return (
    <>
      <div className="jd-workflow-card jd-match-result">
        <div className="jd-match-result__score">
          <strong aria-label="匹配得分">{report.score}</strong><span>匹配得分</span>
        </div>
        <div className="jd-match-result__copy">
          <h2 className="jd-workflow-section-title">匹配报告</h2>
          <p>{report.scoring.explanation}</p>
          <p>评分仅反映匹配程度，与录用概率无关。</p>
        </div>
        {action}
      </div>

      <div className="jd-match-result-detail">
      <ReportSection title={`基本条件（${report.basicFit.length}）`}>
        <ul className="space-y-3">
          {report.basicFit.map((item, index) => (
            <li key={index}>
              <p className="text-sm">
                <span className="jd-m1-badge mr-2">{STATUS_LABEL[item.status]}</span>
                {item.criterion}
              </p>
              <EvidenceChips refs={item.evidenceRefs} content={content} resumeId={resumeId} />
            </li>
          ))}
        </ul>
      </ReportSection>

      <ReportSection title="关键词覆盖">
        <div className="space-y-2 text-sm">
          <KeywordRow label="已覆盖" words={report.keywordCoverage.covered} tone="ok" />
          <KeywordRow label="较弱" words={report.keywordCoverage.weak} tone="warn" />
          <KeywordRow label="缺失" words={report.keywordCoverage.missing} tone="danger" />
        </div>
      </ReportSection>

      <ReportSection title={`能力对照（${report.capabilities.length}）`}>
        <ul className="space-y-3">
          {report.capabilities.map((item, index) => (
            <li key={index}>
              <p className="text-sm">
                <span className="jd-m1-badge mr-2">{STATUS_LABEL[item.status]}</span>
                {item.capability}
              </p>
              <EvidenceChips refs={item.evidenceRefs} content={content} resumeId={resumeId} />
            </li>
          ))}
        </ul>
      </ReportSection>

      <ReportSection title={`风险（${report.risks.length}）`}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {report.risks.map((risk, index) => (
            <li key={index}>{risk}</li>
          ))}
        </ul>
      </ReportSection>

      <ReportSection title={`策略建议（${report.strategies.length}）`}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {report.strategies.map((strategy, index) => (
            <li key={index}>{strategy}</li>
          ))}
        </ul>
      </ReportSection>

      <ReportSection title={`待澄清问题（${report.questions.length}）`}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {report.questions.map((question, index) => (
            <li key={index}>{question}</li>
          ))}
        </ul>
      </ReportSection>
      </div>
    </>
  );
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="jd-workflow-card">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function KeywordRow({ label, words, tone }: { label: string; words: string[]; tone: "ok" | "warn" | "danger" }) {
  return (
    <p>
      <span className="mr-2 text-ink-soft">{label}</span>
      {words.length === 0 ? (
        <span className="text-ink-soft">无</span>
      ) : (
        words.map((word) => (
          <span
            key={word}
            className={`mr-1.5 inline-block rounded-[var(--radius-sm)] border px-1.5 py-0.5 text-xs ${
              tone === "danger"
                ? "border-[var(--danger)] text-[var(--danger)]"
                : tone === "warn"
                  ? "border-[var(--warning)] text-[var(--warning)]"
                  : "border-hairline"
            }`}
          >
            {word}
          </span>
        ))
      )}
    </p>
  );
}

function ReviewStage({
  task,
  resume,
  sessionInfo,
  committing,
  compareAction,
  comparison,
  onDecide,
  onCommit,
}: {
  task: MatchTask;
  resume: Resume;
  sessionInfo: { missingScopes: string[]; warnings: Warning[] } | null;
  committing: boolean;
  compareAction: React.ReactNode;
  comparison: React.ReactNode;
  onDecide: (
    proposalId: string,
    decision: "accepted" | "accepted-edited" | "rejected" | "restored",
    editedText?: string,
  ) => void;
  onCommit: () => void;
}) {
  const counts = useMemo(() => {
    const result = { accepted: 0, rejected: 0, pending: 0 };
    for (const proposal of task.proposals) {
      const decision = decisionFor(task, proposal.proposalId)?.decision ?? "pending";
      if (decision === "accepted" || decision === "accepted-edited") result.accepted += 1;
      else if (decision === "rejected") result.rejected += 1;
      else result.pending += 1;
    }
    return result;
  }, [task]);

  return (
    <section aria-label="审核建议" className="jd-workflow-section">
      {sessionInfo && (sessionInfo.missingScopes.length > 0 || sessionInfo.warnings.length > 0) ? (
        <div className="jd-alert mb-4" data-tone="warning" role="status">
          <span className="jd-alert__label">结果范围说明</span>
          {sessionInfo.missingScopes.length > 0 ? (
            <p className="mt-1 text-sm">以下范围未覆盖：{sessionInfo.missingScopes.join("；")}</p>
          ) : null}
          {sessionInfo.warnings.map((warning, index) => (
            <p key={index} className="mt-1 text-sm">
              [{warning.severity}] {warning.message}
            </p>
          ))}
        </div>
      ) : null}

      <div className="jd-match-review-commands">
        <div className="jd-workflow-panel-heading">
          <div>
            <h2>审核建议</h2>
            <p role="status">共 {task.proposals.length} 条建议 · 已采纳 {counts.accepted} · 已拒绝 {counts.rejected} · 待审 {counts.pending}</p>
          </div>
          <div className="jd-workflow-actions">
            {compareAction}
            <button type="button" className="jd-btn jd-btn--primary jd-collection-action"
              disabled={counts.accepted === 0 || committing} data-loading={committing || undefined} onClick={onCommit}>
              <WorkIcon name="document" />生成定向版本
            </button>
          </div>
        </div>
      </div>
      {counts.accepted === 0 ? (
        <p className="mt-2 text-xs text-ink-soft">至少采纳一条建议后才能生成定向版本。</p>
      ) : null}
      {comparison}

      <ul className="mt-4 space-y-4">
        {task.proposals.map((proposal) => (
          <ProposalCard
            key={proposal.proposalId}
            task={task}
            proposal={proposal}
            content={resume.content}
            resumeId={resume.meta.id}
            onDecide={onDecide}
          />
        ))}
      </ul>
    </section>
  );
}

function ProposalCard({
  task,
  proposal,
  content,
  resumeId,
  onDecide,
}: {
  task: MatchTask;
  proposal: ChangeProposal;
  content: ResumeContent;
  resumeId: string;
  onDecide: (
    proposalId: string,
    decision: "accepted" | "accepted-edited" | "rejected" | "restored",
    editedText?: string,
  ) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(proposal.suggestedText ?? "");
  const decision = decisionFor(task, proposal.proposalId)?.decision ?? "pending";
  const adoptability: ProposalAdoptability = proposalAdoptability(proposal, content, resumeId);

  const blockedReason =
    adoptability.kind === "blocked"
      ? adoptability.reason === "no-evidence"
        ? "证据无法在简历中定位"
        : adoptability.reason === "fact-change"
          ? "触及事实防线（数字/专名被改写）"
          : "无可用建议文本"
      : null;

  return (
    <li className="jd-match-proposal">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] text-ink-soft">{proposal.targetField}</span>
        <span className="jd-m1-badge">{proposal.evidenceLevel}</span>
        {proposal.normalizedOnly ? <span className="jd-m1-badge">仅规范化</span> : null}
        {proposal.riskFlags.map((flag) => (
          <span
            key={flag}
            className="rounded-[var(--radius-sm)] border border-[var(--warning)] px-1 font-mono text-[10px] text-[var(--warning)]"
          >
            {RISK_FLAG_LABEL[flag] ?? flag}
          </span>
        ))}
        <span className="ml-auto jd-m1-badge" data-decision={decision}>
          {DECISION_LABEL[decision]}
        </span>
      </div>

      {proposal.evidenceLevel === "E3" ? (
        <div className="mt-3 text-sm">
          <p className="text-ink-soft">E3 建议只能转为待补充问题，永远不会落入简历：</p>
          <p className="mt-1 font-medium">{proposal.question ?? "（无问题文本）"}</p>
        </div>
      ) : (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div>
            <p className="text-xs text-ink-soft">原文</p>
            <p className="jd-match-proposal__copy mt-1 text-sm">
              {proposal.originalText}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-soft">建议</p>
            {editing ? (
              <textarea
                aria-label="编辑建议文本"
                className="mt-1 w-full rounded-[var(--radius-sm)] border border-hairline bg-surface p-2 text-sm"
                rows={4}
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
              />
            ) : (
              <p className="jd-match-proposal__copy jd-match-proposal__copy--suggested mt-1 text-sm">
                {proposal.suggestedText ?? "（无建议文本）"}
              </p>
            )}
          </div>
        </div>
      )}

      <dl className="mt-3 space-y-1 text-xs text-ink-soft">
        <div>
          <dt className="inline font-medium text-ink">原因：</dt>
          <dd className="inline">{proposal.reason}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-ink">JD 要求：</dt>
          <dd className="inline">{proposal.jdRequirement}</dd>
        </div>
      </dl>

      <EvidenceChips refs={proposal.evidenceRefs} content={content} resumeId={resumeId} />

      {blockedReason ? (
        <p className="mt-2 text-xs text-[var(--danger)]" role="status">
          已被事实防线拦截：{blockedReason}。此建议不可采纳。
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {adoptability.kind === "adoptable" && decision !== "accepted" ? (
          <button
            type="button"
            className="jd-btn jd-btn--primary px-2 py-1 text-xs"
            onClick={() => onDecide(proposal.proposalId, "accepted")}
          >
            采纳
          </button>
        ) : null}
        {adoptability.kind === "adoptable" && !editing && decision !== "accepted-edited" ? (
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
            onClick={() => {
              setEditText(proposal.suggestedText ?? "");
              setEditing(true);
            }}
          >
            编辑后采纳
          </button>
        ) : null}
        {editing ? (
          <>
            <button
              type="button"
              className="jd-btn jd-btn--primary px-2 py-1 text-xs"
              disabled={editText.trim() === ""}
              onClick={() => {
                onDecide(proposal.proposalId, "accepted-edited", editText);
                setEditing(false);
              }}
            >
              确认采纳编辑文本
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
              onClick={() => setEditing(false)}
            >
              取消编辑
            </button>
          </>
        ) : null}
        {decision !== "rejected" ? (
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
            onClick={() => onDecide(proposal.proposalId, "rejected")}
          >
            拒绝
          </button>
        ) : null}
        {decision !== "pending" && decision !== "restored" ? (
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
            onClick={() => onDecide(proposal.proposalId, "restored")}
          >
            恢复原文
          </button>
        ) : null}
      </div>
    </li>
  );
}

function CompletedStage({
  task,
  variantId,
  jdAvailable,
  compareAction,
}: {
  task: MatchTask;
  variantId: string | null;
  jdAvailable: boolean;
  compareAction: React.ReactNode;
}) {
  const accepted = task.decisions.filter(
    (entry) => entry.decision === "accepted" || entry.decision === "accepted-edited",
  ).length;
  return (
    <section aria-label="已完成" className="jd-workflow-card">
      <h2 className="jd-workflow-section-title">定向版本已生成</h2>
      <p className="mt-2 text-sm text-ink-soft">
        已采纳 {accepted} 条建议并落入新变体；母版简历未被修改。
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {variantId ? (
          <Link href={`/app/resumes/${variantId}/preview`} className="jd-btn jd-btn--primary jd-collection-action">
            <WorkIcon name="eye" />预览 / 导出定向简历
          </Link>
        ) : (
          <Link href="/app/resumes" className="jd-btn jd-btn--primary">
            到资产库查看定向简历
          </Link>
        )}
        {jdAvailable ? <Link href={`/app/applications?fromJd=${encodeURIComponent(task.jdId)}${variantId ? `&fromVariant=${encodeURIComponent(variantId)}` : ""}`} className="jd-btn jd-btn--secondary jd-collection-action"><WorkIcon name="plus" />记录投递</Link> : null}
        {compareAction}
      </div>
      {!variantId ? <p className="mt-2 text-xs text-ink-soft">重新打开的任务无法确定已生成的版本，请在资产库核对后选择；记录投递仅预选岗位。</p> : null}
    </section>
  );
}

function ComparePanel({ diffs, onClose }: { diffs: ContentDiff[]; onClose: () => void }) {
  return (
    <section
      aria-label="与母版比较"
      className="jd-workflow-card jd-workflow-section"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">字段级差异（{diffs.length}）</h2>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onClose}>
          收起
        </button>
      </div>
      {diffs.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">当前决定下与母版无差异。</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {diffs.map((diff) => (
            <li key={diff.fieldPath} className="rounded-[var(--radius-sm)] border border-hairline p-3">
              <p className="font-mono text-[10px] text-ink-soft">{diff.fieldPath}</p>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <p className="whitespace-pre-wrap rounded-[var(--radius-sm)] bg-[var(--paper)] p-2 text-sm">
                  <span className="mr-1 text-xs text-ink-soft">母版</span>
                  {diff.before || "（空）"}
                </p>
                <p className="whitespace-pre-wrap rounded-[var(--radius-sm)] bg-[var(--paper)] p-2 text-sm">
                  <span className="mr-1 text-xs text-ink-soft">变体</span>
                  {diff.after || "（空）"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
