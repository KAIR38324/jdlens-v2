"use client";

/**
 * F09 匹配首页：创建匹配任务（选母版简历 + JD）与任务列表。
 * 任务行来自本地 taskStates（kind "matchTask"），stage 即行 status；
 * 已完成/失败/取消的任务保留为历史，可继续查看或删除（仅删任务记录，
 * 已生成的定向简历不受影响）。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { JD, MatchTask, Resume } from "@jdlens/contract-client/generated";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { getBusinessGateway } from "../../_lib/runtime";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { useToast } from "../../_components/Toast";
import { createMatchTaskRow, isMatchTaskRowExpired, taskFromRow } from "../_lib/match-run";

export const MATCH_STAGE_LABEL: Record<MatchTask["stage"], string> = {
  report: "生成报告",
  rewrite: "生成建议",
  review: "审核建议",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
  unknown: "未知",
};

export function MatchHomeClient({ gateway: injected }: { gateway?: BusinessGateway } = {}) {
  const router = useRouter();
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injected ?? (gatewayRef.current ??= getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jds, setJds] = useState<JD[]>([]);
  const [rows, setRows] = useState<TaskStateRow[]>([]);
  const [resumeId, setResumeId] = useState("");
  const [jdId, setJdId] = useState("");
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskStateRow | null>(null);
  const [purgeConfirm, setPurgeConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const [resumeList, jdList, taskRows] = await Promise.all([
        gateway.list("resumes"),
        gateway.list("jds"),
        gateway.listTaskStates("matchTask"),
      ]);
      setResumes(resumeList as unknown as Resume[]);
      setJds(jdList as unknown as JD[]);
      setRows(
        [...taskRows].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
      );
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const resumeName = useMemo(() => {
    const map = new Map(resumes.map((resume) => [resume.meta.id, resume.name]));
    return (id: string) => map.get(id) ?? "（简历已删除）";
  }, [resumes]);

  const jdLabel = useMemo(() => {
    const map = new Map(jds.map((jd) => [jd.meta.id, `${jd.title} @ ${jd.company}`]));
    return (id: string) => map.get(id) ?? "（JD 已删除）";
  }, [jds]);

  const canCreate = resumeId !== "" && jdId !== "" && !creating;

  // payload 逐行校验：损坏行不静默强转，标注「数据损坏」且只允许删除。
  const parsedRows = useMemo(
    () =>
      rows.map((row) => {
        try {
          return { row, task: taskFromRow(row), corrupted: false };
        } catch {
          return { row, task: null, corrupted: true };
        }
      }),
    [rows],
  );

  const expiredRows = useMemo(
    () => parsedRows.filter(({ row }) => isMatchTaskRowExpired(row)),
    [parsedRows],
  );

  const purgeExpired = async () => {
    if (expiredRows.length === 0) return;
    setBusy(true);
    try {
      for (const { row } of expiredRows) {
        await gateway.deleteTaskState(row.id);
      }
      toast({ message: `已清理 ${expiredRows.length} 条过期任务`, tone: "success" });
      setPurgeConfirm(false);
      await reload();
    } catch (error) {
      toast({
        message: `清理失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    if (!canCreate) return;
    const resume = resumes.find((entry) => entry.meta.id === resumeId);
    const jd = jds.find((entry) => entry.meta.id === jdId);
    if (!resume || !jd) return;
    setCreating(true);
    try {
      const row = await createMatchTaskRow(gateway, resume, jd);
      router.push(`/app/match/${row.id}`);
    } catch (error) {
      toast({
        message: `创建匹配任务失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
      setCreating(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await gateway.deleteTaskState(deleteTarget.id);
      toast({ message: "已删除匹配任务记录", tone: "success" });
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

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10" aria-busy="true">
        <span className="jd-skeleton h-8 w-48" />
        <div className="mt-8 grid gap-4">
          <span className="jd-skeleton h-24 w-full" />
          <span className="jd-skeleton h-24 w-full" />
        </div>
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
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="jd-eyebrow">Match</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight">匹配工作区</h1>
      </div>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        选一份母版简历和一个 JD，生成匹配报告与定向改写建议；所有建议经你逐条审核后才落入新变体，母版永不被修改。
      </p>

      {/* 创建任务 */}
      <section aria-label="新建匹配任务" className="mt-8 rounded-[var(--radius)] border border-hairline bg-surface p-4">
        <h2 className="text-sm font-semibold">新建匹配任务</h2>
        {resumes.length === 0 || jds.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">
            需要至少一份母版简历和一个 JD。
            {resumes.length === 0 ? (
              <Link href="/app/resumes/new" className="ml-1 underline underline-offset-2">
                先创建简历
              </Link>
            ) : null}
            {jds.length === 0 ? (
              <Link href="/app/jds/new" className="ml-1 underline underline-offset-2">
                先导入 JD
              </Link>
            ) : null}
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Field label="母版简历">
              {(props) => (
                <select
                  {...props}
                  className={`${inputClassName} w-56`}
                  value={resumeId}
                  onChange={(event) => setResumeId(event.target.value)}
                >
                  <option value="">选择简历…</option>
                  {resumes.map((resume) => (
                    <option key={resume.meta.id} value={resume.meta.id}>
                      {resume.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="目标 JD">
              {(props) => (
                <select
                  {...props}
                  className={`${inputClassName} w-64`}
                  value={jdId}
                  onChange={(event) => setJdId(event.target.value)}
                >
                  <option value="">选择 JD…</option>
                  {jds.map((jd) => (
                    <option key={jd.meta.id} value={jd.meta.id}>
                      {jd.title} @ {jd.company}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              disabled={!canCreate}
              data-loading={creating || undefined}
              onClick={() => void create()}
            >
              创建并进入工作区
            </button>
          </div>
        )}
      </section>

      {/* 任务列表 */}
      <section aria-label="匹配任务列表" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">匹配任务</h2>
          {expiredRows.length > 0 ? (
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
              onClick={() => setPurgeConfirm(true)}
            >
              清理过期任务（{expiredRows.length}）
            </button>
          ) : null}
        </div>
        {rows.length === 0 ? (
          <div className="mt-4 rounded-[var(--radius)] border border-dashed border-hairline px-6 py-10 text-center">
            <p className="font-display text-lg font-semibold">还没有匹配任务</p>
            <p className="mt-2 text-sm text-ink-soft">创建任务后，可随时回到这里继续；刷新或重开浏览器不会丢失进度。</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {parsedRows.map(({ row, task, corrupted }) => {
              const expired = isMatchTaskRowExpired(row);
              if (corrupted || !task) {
                return (
                  <li
                    key={row.id}
                    className="rounded-[var(--radius)] border border-[var(--danger)] bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-ink-soft">（无法识别的任务记录）</span>
                          <span className="jd-m1-badge" data-stage="unknown">
                            数据损坏
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-soft">
                          本地记录不符合当前数据结构，无法安全打开；原始数据未被修改。
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
                          onClick={() => setDeleteTarget(row)}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  </li>
                );
              }
              return (
                <li
                  key={row.id}
                  className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/app/match/${row.id}`}
                          className="truncate font-medium hover:underline"
                        >
                          {resumeName(task.resumeId)} × {jdLabel(task.jdId)}
                        </Link>
                        <span className="jd-m1-badge" data-stage={task.stage}>
                          {MATCH_STAGE_LABEL[task.stage]}
                        </span>
                        {expired ? (
                          <span className="jd-m1-badge" data-stage="unknown">
                            已过期
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-ink-soft">
                        {task.proposals.length > 0 ? `${task.proposals.length} 条建议 · ` : ""}
                        更新于 {new Date(row.updatedAt).toLocaleString("zh-CN")}
                        {expired
                          ? ` · 已于 ${new Date(row.expiresAt as string).toLocaleString("zh-CN")} 过期`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Link
                        href={`/app/match/${row.id}`}
                        className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                      >
                        {task.stage === "completed" ? "查看" : "继续"}
                      </Link>
                      <button
                        type="button"
                        className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
                        onClick={() => setDeleteTarget(row)}
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialog
        open={deleteTarget !== null}
        title="删除匹配任务记录"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={busy}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              style={{ backgroundColor: "var(--danger)" }}
              data-loading={busy || undefined}
              disabled={busy}
              onClick={() => void confirmDelete()}
            >
              确认删除
            </button>
          </>
        }
      >
        <p>
          只删除这条任务记录；已生成的定向简历、母版简历与 JD 均不受影响。进行中的任务删除后无法恢复进度。
        </p>
      </Dialog>

      <Dialog
        open={purgeConfirm}
        title="清理过期任务"
        onClose={() => setPurgeConfirm(false)}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setPurgeConfirm(false)}
              disabled={busy}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              style={{ backgroundColor: "var(--danger)" }}
              data-loading={busy || undefined}
              disabled={busy}
              onClick={() => void purgeExpired()}
            >
              确认清理
            </button>
          </>
        }
      >
        <p>
          将删除 {expiredRows.length}
          条已过期的匹配任务记录；已生成的定向简历、母版简历与 JD 均不受影响。此操作不可撤销。
        </p>
      </Dialog>
    </div>
  );
}
