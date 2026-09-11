"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { JD } from "@jdlens/contract-client/generated";
import {
  buildDependencyGraph,
  planDeletion,
  type DeletionPlan,
  type DependentImpact,
} from "@jdlens/domain";
import type {
  BusinessGateway,
  EntityCollectionKey,
  GraphDeleteDependentSpec,
} from "@jdlens/local-data";
import { getBusinessGateway } from "../../_lib/runtime";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { useToast } from "../../_components/Toast";

const SOURCE_TYPE_LABEL: Record<JD["sourceType"], string> = {
  paste: "粘贴",
  url: "URL",
  extension: "扩展",
  manual: "手工",
  unknown: "未知",
};

const PARSE_STATUS_LABEL: Record<JD["parseStatus"], string> = {
  raw: "未分析",
  analyzed: "已分析",
  partial: "部分分析",
  failed: "分析失败",
  unknown: "未知",
};

/** Session-undo payload: removed entities plus pre-detach dependent rows. */
interface DeleteUndoEntry {
  collection: EntityCollectionKey;
  entity: { meta: { id: string } } & Record<string, unknown>;
}

export function collectionLabel(collection: EntityCollectionKey): string {
  const labels: Record<EntityCollectionKey, string> = {
    resumes: "母版简历",
    resumeVariants: "定向简历",
    jds: "JD",
    applications: "投递",
    applicationEvents: "投递事件",
    questions: "面试题",
    selfIntroDrafts: "自我介绍",
    mockInterviewSessions: "面试记录",
    activities: "活动",
    viewConfigs: "视图配置",
  };
  return labels[collection];
}

export function JdsClient({ gateway: injected }: { gateway?: BusinessGateway } = {}) {
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injected ?? (gatewayRef.current ??= getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jds, setJds] = useState<JD[]>([]);
  const [query, setQuery] = useState("");
  const [searchHits, setSearchHits] = useState<Set<string> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    jd: JD;
    plan: DeletionPlan;
    /** Revisions observed when the plan was built (CAS expectations). */
    revisions: Map<string, number>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const undoRef = useRef<DeleteUndoEntry[]>([]);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const list = await gateway.list("jds");
      setJds(list as unknown as JD[]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Debounced local full-text search (title/company/location/rawText, TRD §6.4).
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchHits(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void gateway
        .search(trimmed, { collections: ["jds"] })
        .then((hits) => {
          if (!cancelled) setSearchHits(new Set(hits.map((hit) => hit.entity.meta.id)));
        })
        .catch(() => {
          if (!cancelled) setSearchHits(new Set());
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, gateway]);

  const items = useMemo(
    () =>
      jds
        .filter((jd) => searchHits === null || searchHits.has(jd.meta.id))
        .sort((a, b) => (a.meta.updatedAt < b.meta.updatedAt ? 1 : -1)),
    [jds, searchHits],
  );

  // ------------------------------------------------------------------
  // Deletion (F07-AC06): dependency plan first, never a silent cascade.
  // ------------------------------------------------------------------

  const requestDelete = async (jd: JD) => {
    const entities = await gateway.exportEntities();
    const graph = buildDependencyGraph(entities);
    const plan = planDeletion("jds", jd.meta.id, graph);
    // Capture the observed revisions as CAS expectations for the atomic op.
    const revisions = new Map<string, number>();
    for (const collection of Object.values(entities)) {
      for (const entity of collection) {
        revisions.set(`${entity.meta.id}`, entity.meta.revision);
      }
    }
    setDeleteTarget({ jd, plan, revisions });
  };

  /**
   * M2-FE-A04：删除/解绑是一个图级原子操作（gateway.deleteEntityGraph）。
   * 任一 dependent 的 revision 冲突或中途失败都整体回滚 —— 绝不留下
   * 半完成的解绑/删除，也不会出现虚假成功提示；undo payload 由 gateway
   * 在成功提交后一次性返回，覆盖完整图操作。
   */
  const confirmDelete = async (mode: "detach" | "snapshot" | "delete-with-children" | "plain") => {
    if (!deleteTarget) return;
    const { jd, plan, revisions } = deleteTarget;
    setBusy(true);
    try {
      const specOf = (dependent: DependentImpact): GraphDeleteDependentSpec => ({
        collection: dependent.entityType,
        entityId: dependent.entityId,
        expectedRevision: revisions.get(dependent.entityId) ?? 0,
        via: dependent.via,
      });
      const orderedTransitive = [...plan.transitiveDependents].sort((a, b) => b.depth - a.depth);
      const detachLike = mode === "detach" || mode === "snapshot";
      const result = await gateway.deleteEntityGraph({
        target: { collection: "jds", entityId: jd.meta.id, expectedRevision: jd.meta.revision },
        mode: mode === "delete-with-children" || mode === "plain" ? "delete" : mode,
        dependents: plan.dependents
          .filter((dependent) => !detachLike || (dependent.detachable && dependent.via))
          .map(specOf),
        transitiveDependents: orderedTransitive.map(specOf),
      });
      if (result.status === "conflict") {
        // 全有或全无：冲突时数据库未做任何变更。
        toast({
          message: "删除未执行：相关实体已在别处被修改，所有数据保持不变；请刷新后重试",
          tone: "danger",
        });
        setDeleteTarget(null);
        await reload();
        return;
      }
      const undo: DeleteUndoEntry[] = result.undo.map((entry) => ({
        collection: entry.collection,
        entity: entry.entity as unknown as DeleteUndoEntry["entity"],
      }));
      undoRef.current = undo;
      setDeleteTarget(null);
      toast({
        message:
          mode === "detach"
            ? "已解除关联并删除 JD"
            : mode === "snapshot"
              ? "已保留资产快照、解除关联并删除 JD"
              : undo.length > 1
                ? `已删除 ${undo.length} 个实体`
                : "已删除 JD",
        tone: "success",
        action: {
          label: "撤销",
          onClick: () => {
            void (async () => {
              // Session undo: re-create the JD first so restored FKs never
              // dangle, then re-create deleted dependents / re-attach
              // detached ones (CAS against the current revision).
              const entries = [...undoRef.current];
              undoRef.current = [];
              const jdEntry = entries.find((entry) => entry.collection === "jds");
              if (jdEntry) await gateway.create("jds", jdEntry.entity as never);
              for (const entry of entries) {
                if (entry.collection === "jds") continue;
                const current = (await gateway.get(entry.collection, entry.entity.meta.id)) as
                  | { meta: { id: string; revision: number } }
                  | undefined;
                if (current) {
                  // Detach undo: restore the original FK value via CAS.
                  await gateway.update(
                    entry.collection,
                    { ...entry.entity, meta: current.meta } as never,
                    current.meta.revision,
                  );
                } else {
                  await gateway.create(entry.collection, entry.entity as never);
                }
              }
              await reload();
            })();
          },
        },
      });
      await reload();
    } catch (error) {
      // 写入中途失败同样整体回滚（gateway 事务语义），如实提示且不伪装成功。
      toast({
        message: `删除失败，所有数据保持不变：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "danger",
      });
      setDeleteTarget(null);
      await reload();
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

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

  const dependentCount = deleteTarget
    ? deleteTarget.plan.dependents.length + deleteTarget.plan.transitiveDependents.length
    : 0;
  const allDetachable =
    deleteTarget !== null &&
    deleteTarget.plan.dependents.length > 0 &&
    deleteTarget.plan.dependents.every((dependent) => dependent.detachable);
  // M4-FE-B1 / F10-AC07：snapshot 第三选项只对「投递记录经 jdId 引用该 JD」
  // 的场景有意义（snapshotSupported 边）。
  const hasApplicationDependents =
    deleteTarget !== null &&
    deleteTarget.plan.dependents.some(
      (dependent) => dependent.entityType === "applications" && dependent.via === "jdId",
    );

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="jd-eyebrow">Job Descriptions</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight">JD 库</h1>
        <Link href="/app/jds/new" className="jd-btn jd-btn--primary">
          新建 JD
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <Field label="搜索">
          {(props) => (
            <input
              {...props}
              type="search"
              className={`${inputClassName} w-64`}
              placeholder="标题、公司、地点或正文…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
        </Field>
        {query.trim() ? (
          <button
            type="button"
            className="jd-btn jd-btn--secondary mb-0.5 px-2 py-1 text-xs"
            onClick={() => setQuery("")}
          >
            清除搜索
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-[var(--radius)] border border-dashed border-hairline px-6 py-12 text-center">
          {jds.length === 0 && !query.trim() ? (
            <>
              <p className="font-display text-xl font-semibold">还没有 JD</p>
              <p className="mt-2 text-sm text-ink-soft">
                粘贴岗位正文、输入公开招聘链接，或手工填写结构化字段——三种方式都不依赖 AI。
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/app/jds/new?tab=paste" className="jd-btn jd-btn--primary">
                  粘贴正文
                </Link>
                <Link href="/app/jds/new?tab=url" className="jd-btn jd-btn--secondary">
                  从 URL 抓取
                </Link>
                <Link href="/app/jds/new?tab=manual" className="jd-btn jd-btn--secondary">
                  手工创建
                </Link>
              </div>
              <p className="mt-6 text-xs text-ink-soft">
                浏览器扩展一键发送将在后续里程碑（F08，M5）提供；当前版本请先使用上述三种方式。
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-xl font-semibold">没有匹配的 JD</p>
              <p className="mt-2 text-sm text-ink-soft">当前搜索条件下没有结果。</p>
              <button
                type="button"
                className="jd-btn jd-btn--secondary mt-6"
                onClick={() => setQuery("")}
              >
                清除搜索
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="mt-8 space-y-3" aria-label="JD 列表">
          {items.map((jd) => (
            <li
              key={jd.meta.id}
              className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/app/jds/${jd.meta.id}`}
                      className="truncate font-medium hover:underline"
                    >
                      {jd.title}
                    </Link>
                    <span className="jd-m1-badge">{SOURCE_TYPE_LABEL[jd.sourceType]}</span>
                    <span className="jd-m1-badge">{PARSE_STATUS_LABEL[jd.parseStatus]}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    {jd.company}
                    {jd.location ? ` · ${jd.location}` : ""} · 更新于{" "}
                    {new Date(jd.meta.updatedAt).toLocaleString("zh-CN")}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Link
                    href={`/app/jds/${jd.meta.id}`}
                    className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  >
                    查看
                  </Link>
                  <button
                    type="button"
                    className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
                    onClick={() => void requestDelete(jd)}
                  >
                    删除
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 删除：有关联实体时必须先列出并选择处理方式（F07-AC06） */}
      <Dialog
        open={deleteTarget !== null}
        title={deleteTarget ? `删除「${deleteTarget.jd.title}」` : ""}
        onClose={() => setDeleteTarget(null)}
        footer={
          deleteTarget ? (
            <>
              <button
                type="button"
                className="jd-btn jd-btn--secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={busy}
              >
                取消
              </button>
              {allDetachable ? (
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary"
                  disabled={busy}
                  data-loading={busy || undefined}
                  onClick={() => void confirmDelete("detach")}
                >
                  解除关联后删除
                </button>
              ) : null}
              {allDetachable && hasApplicationDependents ? (
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary"
                  disabled={busy}
                  data-loading={busy || undefined}
                  onClick={() => void confirmDelete("snapshot")}
                >
                  保留资产快照后解除关联并删除
                </button>
              ) : null}
              <button
                type="button"
                className="jd-btn jd-btn--primary"
                style={{ backgroundColor: "var(--danger)" }}
                data-loading={busy || undefined}
                disabled={busy}
                onClick={() =>
                  void confirmDelete(dependentCount > 0 ? "delete-with-children" : "plain")
                }
              >
                {dependentCount > 0
                  ? `一并删除关联实体（共 ${dependentCount + 1} 个）`
                  : "确认删除"}
              </button>
            </>
          ) : null
        }
      >
        {deleteTarget ? (
          dependentCount > 0 ? (
            <>
              <p>以下实体引用了这份 JD：</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {[...deleteTarget.plan.dependents, ...deleteTarget.plan.transitiveDependents].map(
                  (dependent) => (
                    <li key={`${dependent.entityType}:${dependent.entityId}`}>
                      {collectionLabel(dependent.entityType)}（{dependent.entityId.slice(0, 8)}…）
                      {dependent.depth > 1 ? "，间接依赖" : ""}
                      {dependent.detachable ? "，可解除关联" : "，不可解除关联"}
                    </li>
                  ),
                )}
              </ul>
              <p className="mt-2 text-ink-soft">
                取消则不删除任何内容。
                {allDetachable
                  ? "「解除关联后删除」会清空这些实体的 JD 引用并保留它们本身；「保留资产快照」还会把该 JD 的岗位/公司记入投递记录的资产快照后再解除关联。"
                  : "存在不可解除关联的实体（定向简历/面试记录必须绑定 JD），因此只能一并删除或取消。"}
                两种删除在当前会话内都可撤销一次。
              </p>
            </>
          ) : (
            <p>删除后不可直接恢复（当前会话内可撤销一次）。此操作只影响本设备数据。</p>
          )
        ) : null}
      </Dialog>
    </div>
  );
}
