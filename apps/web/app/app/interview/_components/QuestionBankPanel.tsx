"use client";

/**
 * F11 题库标签页（API-09）。题目列表 + 三态掌握度 + 批量操作 + 手动录入；
 * AI 生成走完整 aiTask 生命周期，候选落在 jd-ai-candidate 审核区，
 * 勾选确认后才逐题入库（失败候选保留并如实报告 X/Y）。
 */
import { SelectField } from "../../_components/fields/SelectField";
import { useCallback, useMemo, useRef, useState } from "react";
import type {
  EvidenceRef,
  JD,
  Question,
  Resume,
} from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import {
  createManualQuestion,
  evidenceRefResolvesInResume,
  QUESTION_CATEGORY_LABELS,
  QUESTION_DIFFICULTY_LABELS,
  QUESTION_MASTERY_LABELS,
  setQuestionMastery,
  type QuestionCategory,
  type QuestionDifficulty,
  type QuestionMastery,
} from "@jdlens/domain";
import { setActiveAiConfigId } from "../../_lib/runtime";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { CollectionEmpty } from "../../_components/CollectionChrome";
import { Action, FilterToggle, StatusTag } from "../../../_ui/Elements";
import { SelectionMark } from "../../_components/SelectionMark";
import { useToast } from "../../_components/Toast";
import {
  commitQuestionCandidates,
  createInterviewAbort,
  InterviewRunSetupError,
  nextMastery,
  runQuestionGeneration,
  taskPayloadFromRow,
  type InterviewRunProgress,
  type QuestionCandidate,
  type QuestionGenParams,
} from "../_lib/interview-run";
import { ResumableTaskBanner, type InterviewPanelProps } from "./InterviewClient";

const CATEGORY_OPTIONS = (
  Object.keys(QUESTION_CATEGORY_LABELS) as QuestionCategory[]
).filter((category) => category !== "unknown");

const DIFFICULTY_OPTIONS = ["easy", "medium", "hard"] as const;

/** 证据解析：简历引用走 domain 解析器；JD 引用查 rawText；其余如实标无法定位。 */
function resolveCandidateEvidence(
  ref: EvidenceRef,
  ctx: { jd: JD | null; resume: Resume | null },
): boolean {
  if (ref.entityType === "resume" && ctx.resume) {
    return evidenceRefResolvesInResume(ref, ctx.resume.content, ctx.resume.meta.id);
  }
  if (ref.entityType === "jd" && ctx.jd) {
    if (ref.entityId !== ctx.jd.meta.id) return false;
    return typeof ref.quote === "string" && ref.quote.length > 0
      ? ctx.jd.rawText.includes(ref.quote)
      : false;
  }
  return false;
}

export function QuestionBankPanel({
  gateway,
  client,
  ai,
  jd,
  resume,
  questions,
  taskRows,
  reload,
}: InterviewPanelProps) {
  const toast = useToast();

  const [showAll, setShowAll] = useState(false);
  const [masteryFilter, setMasteryFilter] = useState<"all" | QuestionMastery>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | QuestionCategory>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | QuestionDifficulty>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    question: "",
    category: "behavioral" as QuestionCategory,
    difficulty: "unknown" as QuestionDifficulty,
    tags: "",
    answerOutline: "",
    fullAnswer: "",
  });

  const [genOpen, setGenOpen] = useState(false);
  const [genParams, setGenParams] = useState<QuestionGenParams>({
    count: 8,
    categories: [...CATEGORY_OPTIONS],
    difficulty: "mixed",
    outputLanguage: "zh-CN",
  });
  const [genProgress, setGenProgress] = useState<InterviewRunProgress | null>(null);
  const [review, setReview] = useState<{
    row: TaskStateRow;
    candidates: QuestionCandidate[];
    incomplete: boolean;
    selected: ReadonlySet<string>;
    failedIds: ReadonlySet<string>;
  } | null>(null);
  const [committing, setCommitting] = useState(false);
  const abortRef = useRef<{ signal: AbortSignal; cancel: () => void } | null>(null);

  // ------------------------------------------------------------------
  // 列表过滤
  // ------------------------------------------------------------------

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return questions.filter((question) => {
      if (!showAll && jd && question.jdId !== jd.meta.id) return false;
      if (!showAll && !jd && question.jdId !== null) return false;
      if (masteryFilter !== "all" && question.mastery !== masteryFilter) return false;
      if (categoryFilter !== "all" && question.category !== categoryFilter) return false;
      if (difficultyFilter !== "all" && question.difficulty !== difficultyFilter) return false;
      if (needle && !question.question.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [questions, showAll, jd, masteryFilter, categoryFilter, difficultyFilter, search]);

  const toggleSelect = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ------------------------------------------------------------------
  // 掌握度 / 批量操作（CAS；冲突 -> 轻量 toast）
  // ------------------------------------------------------------------

  const conflictToast = useCallback(
    () =>
      toast({
        message: "操作冲突：题目已在别处被修改，请刷新后重试",
        tone: "danger",
      }),
    [toast],
  );

  const cycleMastery = async (question: Question) => {
    const next = setQuestionMastery(question, nextMastery(question.mastery), new Date().toISOString());
    const result = await gateway.update("questions", next, question.meta.revision);
    if (result.status === "conflict") {
      conflictToast();
      return;
    }
    await reload();
  };

  const applyBatchMastery = async (mastery: QuestionMastery) => {
    const targets = questions.filter((q) => selected.has(q.meta.id));
    let ok = 0;
    for (const question of targets) {
      const next = setQuestionMastery(question, mastery, new Date().toISOString());
      const result = await gateway.update("questions", next, question.meta.revision);
      if (result.status === "ok") ok += 1;
    }
    toast({
      message:
        ok === targets.length
          ? `已更新 ${ok}/${targets.length} 题的掌握度`
          : `已更新 ${ok}/${targets.length} 题；其余题目在别处被修改，请刷新后重试`,
      tone: ok === targets.length ? "success" : "danger",
    });
    setSelected(new Set());
    await reload();
  };

  const confirmDeleteSelected = async () => {
    setBusy(true);
    const targets = questions.filter((q) => selected.has(q.meta.id));
    let ok = 0;
    for (const question of targets) {
      if (await gateway.remove("questions", question.meta.id)) ok += 1;
    }
    setBusy(false);
    setConfirmBatchDelete(false);
    setSelected(new Set());
    toast({
      message:
        ok === targets.length
          ? `已删除 ${ok} 题`
          : `已删除 ${ok}/${targets.length} 题，其余删除失败`,
      tone: ok === targets.length ? "success" : "danger",
    });
    await reload();
  };

  const createManual = async () => {
    if (manualForm.question.trim() === "") return;
    setBusy(true);
    try {
      const entity = createManualQuestion(
        {
          question: manualForm.question.trim(),
          category: manualForm.category,
          difficulty: manualForm.difficulty,
          tags: manualForm.tags
            .split(/[,，]/)
            .map((tag) => tag.trim())
            .filter(Boolean),
          jdId: jd?.meta.id ?? null,
          answerOutline: manualForm.answerOutline,
          fullAnswer: manualForm.fullAnswer,
        },
        new Date().toISOString(),
      );
      await gateway.create("questions", entity);
      toast({ message: "已录入题目", tone: "success" });
      setManualOpen(false);
      setManualForm({
        question: "",
        category: "behavioral",
        difficulty: "unknown",
        tags: "",
        answerOutline: "",
        fullAnswer: "",
      });
      await reload();
    } catch (error) {
      toast({
        message: `录入失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------
  // API-09 生成 / 审核 / 入库
  // ------------------------------------------------------------------

  const startGeneration = async () => {
    if (!jd || !ai) return;
    setGenOpen(false);
    setActiveAiConfigId(ai.configId);
    const abort = createInterviewAbort();
    abortRef.current = abort;
    const resumeSummary = resume
      ? [resume.content.basics.headline, resume.content.basics.summary]
          .filter(Boolean)
          .join("\n") || null
      : null;
    try {
      const outcome = await runQuestionGeneration({
        client,
        gateway,
        provider: ai.invocation,
        jd,
        resumeSummary,
        params: genParams,
        signal: abort.signal,
        onUpdate: (_row, progress) => setGenProgress(progress),
      });
      abortRef.current = null;
      if (outcome.candidates && outcome.candidates.length > 0) {
        setReview({
          row: outcome.row,
          candidates: outcome.candidates,
          incomplete: outcome.incomplete,
          selected: new Set(),
          failedIds: new Set(),
        });
      }
      if (outcome.progress.phase === "error") {
        toast({
          message: outcome.progress.error?.message ?? "题库生成失败",
          tone: "danger",
        });
      }
      setGenProgress(null);
      await reload();
    } catch (error) {
      abortRef.current = null;
      setGenProgress(null);
      if (error instanceof InterviewRunSetupError) {
        toast({ message: error.message, tone: "danger" });
      }
    }
  };

  const commitSelected = async () => {
    if (!review || review.selected.size === 0) return;
    setCommitting(true);
    try {
      const result = await commitQuestionCandidates(
        gateway,
        review.row,
        [...review.selected],
      );
      const total = review.selected.size;
      const done = result.createdIds.length;
      toast({
        message:
          result.failedCandidates.length === 0
            ? `已入库 ${done}/${total} 题`
            : `已入库 ${done}/${total} 题；${result.failedCandidates.length} 题入库失败，仍保留在审核区`,
        tone: result.failedCandidates.length === 0 ? "success" : "danger",
      });
      setReview((current) => {
        if (!current) return current;
        const remaining = current.candidates.filter(
          (c) => !result.createdIds.includes(c.candidateId),
        );
        if (remaining.length === 0 && result.failedCandidates.length === 0) return null;
        return {
          ...current,
          row: result.row,
          candidates: remaining,
          selected: new Set(),
          failedIds: new Set(result.failedCandidates.map((c) => c.candidateId)),
        };
      });
      await reload();
    } catch (error) {
      toast({
        message: `入库失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setCommitting(false);
    }
  };

  const resumeTask = (row: TaskStateRow): boolean => {
    const draft = taskPayloadFromRow(row).draft?.questions;
    if (!draft || draft.candidates.length === 0) return false;
    const payload = taskPayloadFromRow(row);
    setReview({
      row,
      candidates: draft.candidates,
      incomplete: draft.incomplete || payload.task.status !== "reviewable",
      selected: new Set(),
      failedIds: new Set(),
    });
    return true;
  };

  const discardTask = async (row: TaskStateRow) => {
    await gateway.deleteTaskStateCAS(row.id, row.updatedAt);
    await reload();
  };

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  const streaming =
    genProgress !== null &&
    (genProgress.phase === "streaming" || genProgress.phase === "partial");

  return (
    <section aria-label="题库">
      <ResumableTaskBanner
        rows={taskRows}
        onResume={resumeTask}
        onDiscard={discardTask}
        onRestart={() => setGenOpen(true)}
      />

      <div className="jd-workflow-panel-heading">
        <h2>题库</h2>
        <div className="jd-workflow-actions">
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => setManualOpen(true)}>
            手动录入
          </button>
          <button type="button" className="jd-btn jd-btn--primary" disabled={!jd || !ai}
            title={!jd ? "请先选择目标 JD" : !ai ? "请先在设置页配置 AI" : undefined}
            onClick={() => setGenOpen(true)}>
            AI 生成题目
          </button>
        </div>
      </div>
      {/* 工具行 */}
      <div className="jd-interview-tools flex flex-wrap items-center gap-2">
        <div className="jd-collection-segments" role="group" aria-label="掌握度筛选">
          {(["all", "not-started", "learning", "mastered"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={masteryFilter === value}
              className="jd-collection-segment"
              onClick={() => setMasteryFilter(value)}
            >
              <SelectionMark active={masteryFilter === value} />
              {value === "all" ? "全部" : QUESTION_MASTERY_LABELS[value]}
            </button>
          ))}
        </div>
        <SelectField
          aria-label="分类筛选"
          className={`${inputClassName} w-32`}
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value as typeof categoryFilter)}
        >
          <option value="all">全部分类</option>
          {CATEGORY_OPTIONS.map((category) => (
            <option key={category} value={category}>
              {QUESTION_CATEGORY_LABELS[category]}
            </option>
          ))}
        </SelectField>
        <SelectField
          aria-label="难度筛选"
          className={`${inputClassName} w-28`}
          value={difficultyFilter}
          onChange={(event) => setDifficultyFilter(event.target.value as typeof difficultyFilter)}
        >
          <option value="all">全部难度</option>
          {DIFFICULTY_OPTIONS.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {QUESTION_DIFFICULTY_LABELS[difficulty]}
            </option>
          ))}
        </SelectField>
        <input
          type="search"
          aria-label="搜索题目"
          placeholder="搜索题目…"
          className={`${inputClassName} w-48`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <FilterToggle checked={showAll} onChange={event => setShowAll(event.target.checked)}>显示全部岗位</FilterToggle>
      </div>

      {/* 批量操作条 */}
      {selected.size > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm">
          <span>已选 {selected.size} 题</span>
          {(["not-started", "learning", "mastered"] as const).map((mastery) => (
            <button
              key={mastery}
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
              onClick={() => void applyBatchMastery(mastery)}
            >
              标记为{QUESTION_MASTERY_LABELS[mastery]}
            </button>
          ))}
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
            onClick={() => setConfirmBatchDelete(true)}
          >
            删除所选
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
            onClick={() => setSelected(new Set())}
          >
            取消选择
          </button>
        </div>
      ) : null}

      {/* 生成进行中 */}
      {streaming && genProgress ? (
        <div className="jd-alert mt-4" data-tone="info" role="status">
          <span className="jd-alert__label">正在生成候选题</span>
          <p className="mt-1 text-sm">
            已收到 {genProgress.eventCount} 个事件
            {genProgress.stage ? `，当前阶段：${genProgress.stage}` : ""}。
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

      {/* AI 候选审核区 */}
      {review ? (
        <section
          aria-label="AI 候选题审核区"
          className="mt-4 rounded-[var(--radius)] border border-hairline bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">
              AI 候选题（{review.candidates.length}）—— 勾选确认后才入库
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={() =>
                  setReview((current) =>
                    current
                      ? {
                          ...current,
                          selected:
                            current.selected.size === current.candidates.length
                              ? new Set()
                              : new Set(current.candidates.map((c) => c.candidateId)),
                        }
                      : current,
                  )
                }
              >
                {review.selected.size === review.candidates.length ? "取消全选" : "全选"}
              </button>
              <button
                type="button"
                className="jd-btn jd-btn--primary px-2 py-1 text-xs"
                disabled={review.selected.size === 0 || committing}
                data-loading={committing || undefined}
                onClick={() => void commitSelected()}
              >
                入库所选（{review.selected.size}）
              </button>
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={() => setReview(null)}
              >
                关闭审核区
              </button>
            </div>
          </div>
          {review.incomplete ? (
            <div className="jd-alert mt-3" data-tone="warning" role="alert">
              <span className="jd-alert__label">结果不完整</span>
              <p className="mt-1 text-sm">
                生成曾被中断，以上只是已收到的候选；缺失范围无法确定。你可以只入库认可的部分。
              </p>
            </div>
          ) : null}
          <ul className="mt-3 space-y-3">
            {review.candidates.map((candidate) => (
              <li key={candidate.candidateId} className="jd-ai-candidate space-y-2">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    aria-label={`选择候选题：${candidate.question.slice(0, 30)}`}
                    checked={review.selected.has(candidate.candidateId)}
                    onChange={() =>
                      setReview((current) => {
                        if (!current) return current;
                        const next = new Set(current.selected);
                        if (next.has(candidate.candidateId)) next.delete(candidate.candidateId);
                        else next.add(candidate.candidateId);
                        return { ...current, selected: next };
                      })
                    }
                  />
                  <span className="text-sm font-medium">{candidate.question}</span>
                </label>
                <p className="text-xs text-ink-soft">
                  <StatusTag className="mr-1" tone="info">{QUESTION_CATEGORY_LABELS[candidate.category]}</StatusTag>
                  <StatusTag className="mr-1">{QUESTION_DIFFICULTY_LABELS[candidate.difficulty]}</StatusTag>
                  {review.failedIds.has(candidate.candidateId) ? (
                    <span className="text-[var(--danger)]">上次入库失败，可重试</span>
                  ) : null}
                </p>
                <div className="jd-system-analysis">
                  <p className="jd-system-analysis__title">AI 的理由</p>
                  <p className="mt-1 text-sm">{candidate.rationale}</p>
                </div>
                {candidate.evidenceRefs.length > 0 ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {candidate.evidenceRefs.map((ref, index) => {
                      const resolved = resolveCandidateEvidence(ref, { jd, resume });
                      return (
                        <li
                          key={index}
                          className="jd-evidence text-xs"
                          title={typeof ref.quote === "string" ? ref.quote : undefined}
                        >
                          <span className="jd-evidence__path">{ref.fieldPath}</span>
                          {resolved ? " ✓" : " ⚠ 无法定位"}
                          {typeof ref.quote === "string" && ref.quote
                            ? `：「${ref.quote.length > 24 ? `${ref.quote.slice(0, 24)}…` : ref.quote}」`
                            : ""}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-soft">无证据引用</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 题目列表 */}
      {visible.length === 0 ? (
        search.trim() || masteryFilter !== "all" || categoryFilter !== "all" || difficultyFilter !== "all" ? (
          <CollectionEmpty icon="search" title="没有符合条件的题目" detail="试试其他关键词，或清除当前筛选。">
            <Action onClick={() => {
              setSearch(""); setMasteryFilter("all"); setCategoryFilter("all"); setDifficultyFilter("all");
            }}>清除搜索和筛选</Action>
          </CollectionEmpty>
        ) : (
          <CollectionEmpty icon="interview" title={jd && !showAll ? "这个岗位还没有题目" : "题库还没有题目"}
            detail="可以手动录入，或选择 JD 后用 AI 生成候选题。勾选确认后才会入库。">
            <Action icon="plus" onClick={() => setManualOpen(true)}>录入第一道题</Action>
            {!showAll && questions.length > 0 && <Action onClick={() => setShowAll(true)}>查看全部题目</Action>}
          </CollectionEmpty>
        )
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((question) => (
            <li
              key={question.meta.id}
              className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  aria-label={`选择题目：${question.question.slice(0, 30)}`}
                  className="mt-1"
                  checked={selected.has(question.meta.id)}
                  onChange={() => toggleSelect(question.meta.id)}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{question.question}</p>
                  <p className="mt-1 text-xs text-ink-soft">
                    <StatusTag className="mr-1" tone="info">{QUESTION_CATEGORY_LABELS[question.category]}</StatusTag>
                    <StatusTag className="mr-1">{QUESTION_DIFFICULTY_LABELS[question.difficulty]}</StatusTag>
                    <StatusTag className="mr-1" data-mastery={question.mastery}
                      tone={question.mastery === "mastered" ? "success" : question.mastery === "learning" ? "warning" : "quiet"}>
                      {QUESTION_MASTERY_LABELS[question.mastery]}
                    </StatusTag>
                    {question.source === "ai" ? (
                      <StatusTag tone="ai" className="mr-1">AI 生成</StatusTag>
                    ) : question.source === "mock_interview" ? (
                      <StatusTag tone="ai" className="mr-1">来自模拟面试</StatusTag>
                    ) : null}
                    {question.tags.map((tag) => (
                      <span key={tag} className="mr-1 font-mono text-[10px]">
                        #{tag}
                      </span>
                    ))}
                  </p>
                </div>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary shrink-0 px-2 py-1 text-xs"
                  title="切换掌握度：未开始 → 学习中 → 已掌握"
                  onClick={() => void cycleMastery(question)}
                >
                  {QUESTION_MASTERY_LABELS[question.mastery]} →{" "}
                  {QUESTION_MASTERY_LABELS[nextMastery(question.mastery)]}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 手动录入 */}
      <Dialog
        open={manualOpen}
        title="手动录入题目"
        onClose={() => setManualOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setManualOpen(false)}
              disabled={busy}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={manualForm.question.trim() === "" || busy}
              data-loading={busy || undefined}
              onClick={() => void createManual()}
            >
              录入
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="题目" required>
            {(props) => (
              <textarea
                {...props}
                className={inputClassName}
                rows={2}
                value={manualForm.question}
                onChange={(event) =>
                  setManualForm((form) => ({ ...form, question: event.target.value }))
                }
              />
            )}
          </Field>
          <div className="flex gap-3">
            <Field label="分类">
              {(props) => (
                <SelectField
                  {...props}
                  className={inputClassName}
                  value={manualForm.category}
                  onChange={(event) =>
                    setManualForm((form) => ({
                      ...form,
                      category: event.target.value as QuestionCategory,
                    }))
                  }
                >
                  {CATEGORY_OPTIONS.map((category) => (
                    <option key={category} value={category}>
                      {QUESTION_CATEGORY_LABELS[category]}
                    </option>
                  ))}
                </SelectField>
              )}
            </Field>
            <Field label="难度">
              {(props) => (
                <SelectField
                  {...props}
                  className={inputClassName}
                  value={manualForm.difficulty}
                  onChange={(event) =>
                    setManualForm((form) => ({
                      ...form,
                      difficulty: event.target.value as QuestionDifficulty,
                    }))
                  }
                >
                  <option value="unknown">未知</option>
                  {DIFFICULTY_OPTIONS.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {QUESTION_DIFFICULTY_LABELS[difficulty]}
                    </option>
                  ))}
                </SelectField>
              )}
            </Field>
          </div>
          <Field label="标签" description="逗号分隔，可留空">
            {(props) => (
              <input
                {...props}
                className={inputClassName}
                value={manualForm.tags}
                onChange={(event) =>
                  setManualForm((form) => ({ ...form, tags: event.target.value }))
                }
              />
            )}
          </Field>
          <Field label="回答要点（可选）">
            {(props) => (
              <textarea
                {...props}
                className={inputClassName}
                rows={2}
                value={manualForm.answerOutline}
                onChange={(event) =>
                  setManualForm((form) => ({ ...form, answerOutline: event.target.value }))
                }
              />
            )}
          </Field>
          <Field label="完整回答（可选）">
            {(props) => (
              <textarea
                {...props}
                className={inputClassName}
                rows={3}
                value={manualForm.fullAnswer}
                onChange={(event) =>
                  setManualForm((form) => ({ ...form, fullAnswer: event.target.value }))
                }
              />
            )}
          </Field>
        </div>
      </Dialog>

      {/* 批量删除确认 */}
      <ConfirmDialog
        open={confirmBatchDelete}
        title="删除所选题目"
        body={`将删除已选的 ${selected.size} 题，此操作不可撤销。`}
        confirmLabel="确认删除"
        destructive
        busy={busy}
        onConfirm={() => void confirmDeleteSelected()}
        onCancel={() => setConfirmBatchDelete(false)}
      />

      {/* AI 生成参数（运行前展示上下文摘要） */}
      <Dialog
        open={genOpen}
        title="AI 生成候选题"
        onClose={() => setGenOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setGenOpen(false)}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={genParams.categories.length === 0}
              onClick={() => void startGeneration()}
            >
              开始生成
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="jd-alert" data-tone="info" role="status">
            <span className="jd-alert__label">上下文摘要</span>
            <p className="mt-1 text-sm">
              JD：{jd ? `${jd.title} @ ${jd.company}` : "未选择"}；简历：
              {resume ? resume.name : "未选择（将以 JD 为主生成）"}；
              {resume ? "已附简历摘要。" : "不含简历摘要。"}
            </p>
          </div>
          <Field label="数量（1-30）">
            {(props) => (
              <input
                {...props}
                type="number"
                min={1}
                max={30}
                className={inputClassName}
                value={genParams.count}
                onChange={(event) =>
                  setGenParams((params) => ({
                    ...params,
                    count: Math.min(30, Math.max(1, Number(event.target.value) || 1)),
                  }))
                }
              />
            )}
          </Field>
          <Field label="分类（至少一项）">
            {() => (
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((category) => (
                  <label key={category} className="flex items-center gap-1 text-xs">
                    <input
                      type="checkbox"
                      checked={genParams.categories.includes(category)}
                      onChange={(event) =>
                        setGenParams((params) => ({
                          ...params,
                          categories: event.target.checked
                            ? [...params.categories, category]
                            : params.categories.filter((c) => c !== category),
                        }))
                      }
                    />
                    {QUESTION_CATEGORY_LABELS[category]}
                  </label>
                ))}
              </div>
            )}
          </Field>
          <div className="flex gap-3">
            <Field label="难度">
              {(props) => (
                <SelectField
                  {...props}
                  className={inputClassName}
                  value={genParams.difficulty}
                  onChange={(event) =>
                    setGenParams((params) => ({
                      ...params,
                      difficulty: event.target.value as QuestionGenParams["difficulty"],
                    }))
                  }
                >
                  <option value="mixed">混合</option>
                  {DIFFICULTY_OPTIONS.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {QUESTION_DIFFICULTY_LABELS[difficulty]}
                    </option>
                  ))}
                </SelectField>
              )}
            </Field>
            <Field label="输出语言">
              {(props) => (
                <SelectField
                  {...props}
                  className={inputClassName}
                  value={genParams.outputLanguage}
                  onChange={(event) =>
                    setGenParams((params) => ({
                      ...params,
                      outputLanguage: event.target.value as "zh-CN" | "en-US",
                    }))
                  }
                >
                  <option value="zh-CN">中文</option>
                  <option value="en-US">English</option>
                </SelectField>
              )}
            </Field>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
