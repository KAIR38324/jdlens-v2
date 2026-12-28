"use client";

import { SelectField } from "../../_components/fields/SelectField";
import { pageReads, useInitialRead, type InitialRead } from "../../_components/NavigationReads";
import { PageSkeleton } from "../../_components/PageSkeleton";

/**
 * F09 匹配首页：创建匹配任务（选母版简历 + JD）与任务列表。
 * 任务行来自本地 taskStates（kind "matchTask"），stage 即行 status；
 * 已完成/失败/取消的任务保留为历史，可继续查看或删除（仅删任务记录，
 * 已生成的定向简历不受影响）。
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { JD, MatchTask, Resume } from "@jdlens/contract-client/generated";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { getBusinessGateway } from "../../_lib/runtime";
import { Dialog } from "../../_components/Dialog";
import { CollectionEmpty, CollectionHeader } from "../../_components/CollectionChrome";
import { Field, inputClassName } from "../../_components/Field";
import { useToast } from "../../_components/Toast";
import { ObjectMark } from "../../../_ui/Elements";
import { WorkIcon } from "../../_components/WorkIcon";
import { WorkMenu } from "../../_components/WorkMenu";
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

// A return within this tab can focus the record that opened the workspace.
let returnToMatch: string | null = null;

export function MatchHomeClient({ gateway: injected }: { gateway?: BusinessGateway } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jdParams = searchParams.getAll("jd");
  const requestedJdId = jdParams.length === 1 ? jdParams[0]! : "";
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injected ?? (gatewayRef.current ??= getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jds, setJds] = useState<JD[]>([]);
  const [rows, setRows] = useState<TaskStateRow[]>([]);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const [resumeId, setResumeId] = useState("");
  const [jdId, setJdId] = useState("");
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskStateRow | null>(null);
  const [purgeConfirm, setPurgeConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async (initial?: InitialRead<"/app/match">) => {
    setLoadError(null);
    try {
      if (initial && "error" in initial) throw initial.error;
      const [resumeList, jdList, taskRows] =
        initial && "value" in initial ? initial.value : await pageReads["/app/match"](gateway);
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

  useInitialRead("/app/match", reload);

  useLayoutEffect(() => {
    if (loading || loadError) return;
    const fragment = window.location.hash.slice(1);
    const rowId = returnToMatch;
    returnToMatch = null;
    const anchor = fragment.startsWith("match-task-") ? fragment : rowId ? `match-task-${rowId}` : null;
    if (anchor) (document.getElementById(anchor) ?? listHeading.current)?.focus();
  }, [loading, loadError]);

  const resumeName = useMemo(() => {
    const map = new Map(resumes.map((resume) => [resume.meta.id, resume.name]));
    return (id: string) => map.get(id) ?? "（简历已删除）";
  }, [resumes]);

  const jdLabel = useMemo(() => {
    const map = new Map(jds.map((jd) => [jd.meta.id, `${jd.title} @ ${jd.company}`]));
    return (id: string) => map.get(id) ?? "（JD 已删除）";
  }, [jds]);

  const activeResumes = useMemo(() => resumes.filter(resume => resume.meta.archivedAt === null), [resumes]);
  const activeJds = useMemo(() => jds.filter(jd => jd.meta.archivedAt === null), [jds]);
  useEffect(() => {
    if (!loading && !loadError) setJdId(activeJds.some(jd => jd.meta.id === requestedJdId) ? requestedJdId : "");
  }, [activeJds, loading, loadError, requestedJdId]);
  const chooseJd = (id: string) => {
    setJdId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("jd", id); else url.searchParams.delete("jd");
    window.history.replaceState(null, "", url);
  };
  const canCreate = activeResumes.some(resume => resume.meta.id === resumeId) && activeJds.some(jd => jd.meta.id === jdId) && !creating;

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
    if (!canCreate || creatingRef.current) return;
    const selectedResumeId = resumeId;
    const selectedJdId = jdId;
    const resume = activeResumes.find((entry) => entry.meta.id === selectedResumeId);
    const jd = activeJds.find((entry) => entry.meta.id === selectedJdId);
    if (!resume || !jd) return;
    creatingRef.current = true;
    setCreating(true);
    try {
      const [latestJd, latestResume] = await Promise.all([gateway.get("jds", selectedJdId), gateway.get("resumes", selectedResumeId)]);
      if (!latestResume || latestResume.meta.archivedAt !== null) {
        setResumeId("");
        creatingRef.current = false;
        setCreating(false);
        toast({ message: "该母版已删除或归档，请选择可用简历", tone: "info" });
        return;
      }
      if (!latestJd || latestJd.meta.archivedAt !== null) {
        setJdId("");
        creatingRef.current = false;
        setCreating(false);
        toast({ message: "该 JD 已删除或归档，请选择可用岗位", tone: "info" });
        return;
      }
      const row = await createMatchTaskRow(gateway, latestResume as Resume, latestJd as JD);
      returnToMatch = row.id;
      router.push(`/app/match/${row.id}`);
    } catch (error) {
      toast({
        message: `创建匹配任务失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
      creatingRef.current = false;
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
    return <PageSkeleton kind="match" />;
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
    <div className="jd-collection jd-workflow">
      <CollectionHeader title="匹配工作区" />

      <section aria-label="新建匹配任务" className="jd-workflow-card desk-match-start">
        <div className="jd-workflow-panel-heading">
          <ObjectMark icon="match" tone="ai" />
          <div>
            <h2>新建匹配任务</h2>
            <p>选择母版和岗位，先查看匹配报告，再决定要采纳哪些改写。</p>
          </div>
        </div>
        {activeResumes.length === 0 || activeJds.length === 0 ? (
          <div className="jd-workflow-actions">
            {activeResumes.length === 0 ? (
              <Link href="/app/resumes/new" className="jd-btn jd-btn--primary jd-collection-action">
                <WorkIcon name="document" />先创建简历
              </Link>
            ) : null}
            {activeJds.length === 0 ? (
              <Link href="/app/jds/new" className={`jd-btn jd-btn--${activeResumes.length ? "primary" : "secondary"} jd-collection-action`}>
                <WorkIcon name="job" />先导入 JD
              </Link>
            ) : null}
          </div>
        ) : (
          <form className="jd-workflow-start" onSubmit={event => {
            event.preventDefault();
            void create();
          }}>
            <Field label="母版简历">
              {props => (
                <SelectField {...props} className={inputClassName} value={resumeId} disabled={creating}
                  onChange={event => setResumeId(event.target.value)}>
                  <option value="">选择简历…</option>
                  {activeResumes.map(resume => <option key={resume.meta.id} value={resume.meta.id}>{resume.name}</option>)}
                </SelectField>
              )}
            </Field>
            <Field label="目标 JD">
              {props => (
                <SelectField {...props} className={inputClassName} value={jdId} disabled={creating}
                  onChange={event => chooseJd(event.target.value)}>
                  <option value="">选择 JD…</option>
                  {activeJds.map(jd => <option key={jd.meta.id} value={jd.meta.id}>{jd.title} @ {jd.company}</option>)}
                </SelectField>
              )}
            </Field>
            <button type="submit" className="jd-btn jd-btn--primary jd-collection-action" disabled={!canCreate}
              data-loading={creating || undefined}>
              <WorkIcon name="plus" />创建并进入工作区
            </button>
          </form>
        )}
      </section>

      <section aria-label="匹配任务列表" className="jd-workflow-section">
        <div className="jd-workflow-panel-heading">
          <div>
            <h2 tabIndex={-1} ref={listHeading}>匹配任务</h2>
            <p>共 {rows.length} 项</p>
          </div>
          {expiredRows.length > 0 ? (
            <WorkMenu label="匹配任务操作" icon="settings">
              <button type="button" onClick={() => setPurgeConfirm(true)}>
                <WorkIcon name="archive" />清理过期任务（{expiredRows.length}）
              </button>
            </WorkMenu>
          ) : null}
        </div>
        {rows.length === 0 ? (
          <CollectionEmpty icon="match" title="还没有匹配任务" detail="开始一个匹配任务后，可在这里继续审核或打开结果。" />
        ) : (
          <ul className="jd-record-list" aria-label="匹配任务">
            {parsedRows.map(({ row, task, corrupted }) => {
              const expired = isMatchTaskRowExpired(row);
              const label = task ? `${resumeName(task.resumeId)} × ${jdLabel(task.jdId)}` : "无法识别的任务记录";
              const updated = new Date(row.updatedAt);
              return (
                <li key={row.id} className="jd-record">
                  {corrupted || !task ? (
                    <div className="jd-workflow-recovery-row">
                      <span className="jd-record-icon"><WorkIcon name="match" /></span>
                      <div><span className="jd-record-title">{label}</span><span className="jd-record-subtitle">该本地记录无法打开，可移除任务记录。</span></div>
                      <span className="jd-collection-tag" data-stage="unknown">数据损坏</span>
                    </div>
                  ) : (
                    <Link href={`/app/match/${row.id}`} className="jd-record-link" aria-label={label}
                      id={`match-task-${row.id}`} onNavigate={() => { returnToMatch = row.id; }}>
                      <span className="jd-record-icon"><WorkIcon name="match" /></span>
                      <span>
                        <span className="jd-record-title">{jdLabel(task.jdId)}</span>
                        <span className="jd-record-subtitle">{resumeName(task.resumeId)}</span>
                      </span>
                      <span className="jd-record-tags">
                        <span className="jd-collection-tag" data-stage={task.stage}>{MATCH_STAGE_LABEL[task.stage]}</span>
                        {expired ? <span className="jd-collection-tag">已过期</span> : null}
                        {task.proposals.length > 0 ? <span className="jd-collection-tag">{task.proposals.length} 条建议</span> : null}
                      </span>
                      <time dateTime={row.updatedAt} title={`更新于 ${updated.toLocaleString("zh-CN")}`}>{updated.toLocaleDateString("zh-CN")}</time>
                      <span className="jd-record-arrow"><WorkIcon name="right" /></span>
                    </Link>
                  )}
                  <WorkMenu label={`任务操作：${label}`}>
                    <button type="button" className="jd-collection-menu-danger" onClick={() => setDeleteTarget(row)}>
                      <WorkIcon name="trash" />删除
                    </button>
                  </WorkMenu>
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
