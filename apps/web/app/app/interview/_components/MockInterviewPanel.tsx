"use client";

/**
 * F11 模拟面试标签页（API-11/12）——会话列表与新建。会话运行在
 * MockSessionRunner 中（页内，不用弹窗承载长任务）。删除单个会话与
 * 「清空全部面试历史」都走 destructive ConfirmDialog；清空的范围是
 * 全部会话（不限当前上下文），文案中显式说明（F11-AC07）。
 */
import { SelectField } from "../../_components/fields/SelectField";
import { useMemo, useRef, useState } from "react";
import type { MockInterviewSession, Resume } from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { createMockInterviewSession, isSessionResumable } from "@jdlens/domain";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { StatusTag } from "../../../_ui/Elements";
import { useToast } from "../../_components/Toast";
import { CollectionEmpty } from "../../_components/CollectionChrome";
import { WorkIcon } from "../../_components/WorkIcon";
import { WorkMenu } from "../../_components/WorkMenu";
import { ResumableTaskBanner, type InterviewPanelProps } from "./InterviewClient";
import { deleteAnswerDraft } from "./useAnswerDraft";
import { MockSessionRunner } from "./MockSessionRunner";
import { taskPayloadFromRow } from "../_lib/interview-run";

export const SESSION_STATUS_LABEL: Record<MockInterviewSession["status"], string> = {
  draft: "未开始",
  active: "进行中",
  completed: "已完成",
  abandoned: "已放弃",
  unknown: "未知",
};

const TYPE_SUGGESTIONS = ["行为", "技术", "综合"];

export function MockInterviewPanel({
  gateway,
  client,
  ai,
  jd,
  resume,
  application,
  sessions,
  taskRows,
  reload,
  onAnswerUnsaved,
  onOpenSession,
  contextResumes,
}: InterviewPanelProps & {
  onAnswerUnsaved?: (unsaved: boolean) => void;
  onOpenSession?: (session: MockInterviewSession) => void;
  contextResumes: Resume[];
}) {
  const toast = useToast();
  const returnFocusRef = useRef<string | null>(null);
  const listHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    interviewType: "综合",
    difficulty: "medium" as MockInterviewSession["difficulty"],
    plannedQuestionCount: 5,
  });
  const [deleteTarget, setDeleteTarget] = useState<MockInterviewSession | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recoveredPartial, setRecoveredPartial] = useState<{
    taskId: string;
    perTurn: { turnId: string; summary: string }[];
  } | null>(null);

  const contextSessions = useMemo(
    () =>
      sessions
        .filter((session) => (jd ? session.jdId === jd.meta.id : true))
        .sort((a, b) => (a.meta.updatedAt < b.meta.updatedAt ? 1 : -1)),
    [sessions, jd],
  );

  const activeSession = useMemo(
    () => sessions.find((session) => session.meta.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );

  const openSession = (session: MockInterviewSession, trigger: string) => {
    returnFocusRef.current = trigger;
    onOpenSession?.(session);
    setActiveSessionId(session.meta.id);
  };

  const createSession = async () => {
    if (!jd || !resume) return;
    setBusy(true);
    try {
      const session = createMockInterviewSession(
        {
          jdId: jd.meta.id,
          resumeId: resume.meta.id,
          applicationId: application?.meta.id ?? null,
          interviewType: form.interviewType,
          difficulty: form.difficulty,
          plannedQuestionCount: form.plannedQuestionCount,
        },
        new Date().toISOString(),
      );
      await gateway.create("mockInterviewSessions", session);
      toast({ message: "已创建面试会话", tone: "success" });
      setCreateOpen(false);
      await reload();
      setActiveSessionId(session.meta.id);
    } catch (error) {
      toast({
        message: `创建失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteAnswerDraft(gateway, deleteTarget);
      await gateway.remove("mockInterviewSessions", deleteTarget.meta.id);
      toast({ message: "已删除面试会话", tone: "success" });
      if (activeSessionId === deleteTarget.meta.id) setActiveSessionId(null);
      setDeleteTarget(null);
      await reload();
    } catch (error) {
      toast({
        message: `删除失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  };

  const clearAll = async () => {
    setBusy(true);
    let ok = 0;
    for (const session of sessions) {
      try {
        await deleteAnswerDraft(gateway, session);
        if (await gateway.remove("mockInterviewSessions", session.meta.id)) ok += 1;
      } catch {
        // Keep counting successful deletions and report partial failure below.
      }
    }
    setBusy(false);
    setConfirmClearAll(false);
    setActiveSessionId(null);
    toast({
      message:
        ok === sessions.length
          ? `已清空全部面试历史（${ok} 场）`
          : `已删除 ${ok}/${sessions.length} 场，其余删除失败`,
      tone: ok === sessions.length ? "success" : "danger",
    });
    await reload();
  };

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  if (activeSession) {
    return (
      <MockSessionRunner
        gateway={gateway}
        client={client}
        ai={ai}
        session={activeSession}
        onAnswerUnsaved={onAnswerUnsaved}
        key={activeSession.meta.id}
        jd={jd}
        resume={resume}
        onClose={() => {
          setActiveSessionId(null);
          requestAnimationFrame(() => {
            const target = returnFocusRef.current ? document.getElementById(returnFocusRef.current) : null;
            if (target) target.focus();
            else listHeadingRef.current?.focus();
          });
        }}
        onChanged={reload}
      />
    );
  }

  return (
    <section aria-label="模拟面试">
      <ResumableTaskBanner
        rows={taskRows}
        onResume={(row) => {
          const payload = taskPayloadFromRow(row);
          const snapshot = payload.task.capability === "API-12" ? payload.draft?.reportPartial : null;
          if (!snapshot || snapshot.incomplete !== true || snapshot.data.perTurn.length === 0) return false;
          setRecoveredPartial({ taskId: row.id, perTurn: snapshot.data.perTurn });
          return true;
        }}
        onDiscard={async (row: TaskStateRow) => {
          await gateway.deleteTaskStateCAS(row.id, row.updatedAt);
          if (recoveredPartial?.taskId === row.id) setRecoveredPartial(null);
          await reload();
        }}
        onRestart={() => undefined}
      />

      {recoveredPartial ? (
        <section className="jd-alert mb-4" data-tone="warning" role="status" aria-label="未完成的面试报告草稿">
          <span className="jd-alert__label">未完成的面试报告草稿</span>
          <p className="mt-1 text-sm">这是失败请求中已收到的部分内容，仅供参考；没有生成最终报告。</p>
          <ul className="mt-2 space-y-2 text-sm">
            {recoveredPartial.perTurn.map((turn) => (
              <li key={turn.turnId}>{turn.summary}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="jd-workflow-panel-heading">
        <h2 ref={listHeadingRef} tabIndex={-1}>模拟面试</h2>
        <p className="text-sm text-ink-soft">
          选择 JD 与简历后创建会话；每轮提问由 AI 生成，回答由你亲自输入 —— 没有自动代答。
        </p>
        <div className="flex gap-2">
          {sessions.length > 0 ? (
            <WorkMenu label="面试历史操作" icon="settings">
              <button type="button" className="jd-collection-menu-danger" onClick={() => setConfirmClearAll(true)}>
                <WorkIcon name="trash" />清空全部面试历史
              </button>
            </WorkMenu>
          ) : null}
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            disabled={!jd || !resume}
            title={!jd ? "请先选择目标 JD" : !resume ? "请先选择简历" : undefined}
            onClick={() => setCreateOpen(true)}
          >
            新建模拟面试
          </button>
        </div>
      </div>

      {contextSessions.length === 0 ? (
        <CollectionEmpty icon="interview" title="还没有模拟面试"
          detail="会话保存在本设备，刷新或重开浏览器后可从断点继续。" />
      ) : (
        <ul className="mt-4 space-y-3">
          {contextSessions.map((session) => (
            <li key={session.meta.id} className="jd-interview-session-row">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="truncate font-medium hover:underline"
                      id={`interview-session-${session.meta.id}-title`}
                      onClick={event => openSession(session, event.currentTarget.id)}
                    >
                      {session.interviewType}面试 · 计划 {session.plannedQuestionCount} 题
                    </button>
                    <StatusTag data-status={session.status}
                      tone={session.status === "completed" ? "success" : session.status === "active" ? "info" : "quiet"}>
                      {SESSION_STATUS_LABEL[session.status]}
                    </StatusTag>
                    {session.report?.partial ? (
                      <StatusTag tone="warning">部分报告</StatusTag>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    简历：{contextResumes.find(source => source.meta.id === session.resumeId)?.name ?? "已删除"} · 已进行 {session.turns.length} 轮 · 更新于{" "}
                    {new Date(session.meta.updatedAt).toLocaleString("zh-CN")}
                    {session.providerId ? ` · ${session.providerId}/${session.model ?? ""}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                    id={`interview-session-${session.meta.id}-action`}
                    onClick={event => openSession(session, event.currentTarget.id)}
                  >
                    {isSessionResumable(session)
                      ? session.status === "draft"
                        ? "开始"
                        : "继续"
                      : "查看"}
                  </button>
                  <WorkMenu label={`会话操作：${session.interviewType}面试 · ${new Date(session.meta.updatedAt).toLocaleString("zh-CN")}`}>
                    <button type="button" className="jd-collection-menu-danger" onClick={() => setDeleteTarget(session)}>
                      <WorkIcon name="trash" />删除
                    </button>
                  </WorkMenu>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 新建会话 */}
      <Dialog
        open={createOpen}
        title="新建模拟面试"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setCreateOpen(false)}
              disabled={busy}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={busy || form.interviewType.trim() === ""}
              data-loading={busy || undefined}
              onClick={() => void createSession()}
            >
              创建会话
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="jd-alert" data-tone="info" role="status">
            <span className="jd-alert__label">上下文</span>
            <p className="mt-1 text-sm">
              JD：{jd ? `${jd.title} @ ${jd.company}` : "未选择"}；简历：{resume?.name ?? "未选择"}
              {application ? `；关联投递：${application.position} @ ${application.company}` : ""}
            </p>
          </div>
          <Field label="面试类型">
            {(props) => (
              <div>
                <input
                  {...props}
                  className={inputClassName}
                  value={form.interviewType}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, interviewType: event.target.value }))
                  }
                />
                <span className="mt-1 flex gap-1">
                  {TYPE_SUGGESTIONS.map((type) => (
                    <button
                      key={type}
                      type="button"
                      className="jd-collection-tag"
                      onClick={() => setForm((current) => ({ ...current, interviewType: type }))}
                    >
                      {type}
                    </button>
                  ))}
                </span>
              </div>
            )}
          </Field>
          <div className="flex gap-3">
            <Field label="难度">
              {(props) => (
                <SelectField
                  {...props}
                  className={inputClassName}
                  value={form.difficulty}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      difficulty: event.target.value as MockInterviewSession["difficulty"],
                    }))
                  }
                >
                  <option value="easy">简单</option>
                  <option value="medium">中等</option>
                  <option value="hard">困难</option>
                </SelectField>
              )}
            </Field>
            <Field label="计划题量（1-30）">
              {(props) => (
                <input
                  {...props}
                  type="number"
                  min={1}
                  max={30}
                  className={inputClassName}
                  value={form.plannedQuestionCount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      plannedQuestionCount: Math.min(
                        30,
                        Math.max(1, Number(event.target.value) || 1),
                      ),
                    }))
                  }
                />
              )}
            </Field>
          </div>
        </div>
      </Dialog>

      {/* 删除单个会话 */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除面试会话"
        body="将删除该会话的全部轮次与报告，此操作不可撤销。"
        confirmLabel="确认删除"
        destructive
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* 清空全部面试历史（范围 = 所有岗位的全部会话，文案显式说明） */}
      <ConfirmDialog
        open={confirmClearAll}
        title="清空全部面试历史"
        body={`将删除本设备上全部 ${sessions.length} 场模拟面试会话（不限于当前所选岗位），包括所有轮次与报告。此操作不可撤销。题库与自我介绍草稿不受影响。`}
        confirmLabel="确认清空全部"
        destructive
        busy={busy}
        onConfirm={() => void clearAll()}
        onCancel={() => setConfirmClearAll(false)}
      />
    </section>
  );
}
