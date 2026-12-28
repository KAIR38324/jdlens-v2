"use client";

import { pageReads, useInitialRead, type InitialRead } from "../../_components/NavigationReads";
import { PageSkeleton } from "../../_components/PageSkeleton";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { CollectionEmpty, CollectionHeader, CollectionSearch } from "../../_components/CollectionChrome";
import { useToast } from "../../_components/Toast";
import { ObjectMark, StatusTag } from "../../../_ui/Elements";
import { WorkIcon } from "../../_components/WorkIcon";
import { WorkMenu } from "../../_components/WorkMenu";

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
    customResumes: "自定义简历",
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

// Restore one visit from a JD opened here, in this tab only.
let returnToList: { id: string; query: string; scrollY: number } | null = null;

export function JdsClient({ gateway: injected }: { gateway?: BusinessGateway } = {}) {
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = injected ?? (gatewayRef.current ??= getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [jds, setJds] = useState<JD[]>([]);
  const [returnPoint] = useState(() => returnToList);
  const [query, setQuery] = useState(returnPoint?.query ?? "");
  const [searchResult, setSearchResult] = useState<{ query: string; hits: Set<string> } | null>(null);
  const trimmed = query.trim();
  const searchPending = Boolean(trimmed && searchResult?.query !== trimmed);
  const collection = useRef<HTMLDivElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    jd: JD;
    plan: DeletionPlan;
    /** Revisions observed when the plan was built (CAS expectations). */
    revisions: Map<string, number>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const undoRef = useRef<DeleteUndoEntry[]>([]);

  const reload = useCallback(async (initial?: InitialRead<"/app/jds">) => {
    setLoadError(null);
    try {
      if (initial && "error" in initial) throw initial.error;
      const list =
        initial && "value" in initial ? initial.value : await pageReads["/app/jds"](gateway);
      setJds(list as unknown as JD[]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useInitialRead("/app/jds", reload);

  // Debounced local full-text search (title/company/location/rawText, TRD §6.4).
  useEffect(() => {
    if (!trimmed || loading) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void gateway
        .search(trimmed, { collections: ["jds"] })
        .then((hits) => {
          if (!cancelled) setSearchResult({ query: trimmed, hits: new Set(hits.map((hit) => hit.entity.meta.id)) });
        })
        .catch(() => {
          if (!cancelled) setSearchResult({ query: trimmed, hits: new Set() });
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, gateway, loading, jds]);

  useLayoutEffect(() => {
    if (!returnPoint || returnToList !== returnPoint || loading || searchPending || loadError) return;
    returnToList = null;
    window.scrollTo({ top: returnPoint.scrollY, behavior: "instant" });
    const link = document.getElementById(`jd-record-${returnPoint.id}`);
    (link ?? collection.current?.querySelector("input"))?.focus({ preventScroll: true });
  }, [returnPoint, loading, searchPending, loadError]);

  const items = useMemo(
    () =>
      jds
        .filter((jd) => !trimmed || searchResult?.hits.has(jd.meta.id))
        .sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt)),
    [jds, searchResult, trimmed],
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
    return <PageSkeleton kind="jds" />;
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
    <div className="jd-collection" ref={collection}>
      <CollectionHeader title="JD 库">
        <Link href="/app/jds/new" className="jd-btn jd-btn--primary jd-collection-action">
          <WorkIcon name="plus" />新建 JD
        </Link>
      </CollectionHeader>

      <div className="jd-collection-toolbar">
        <CollectionSearch label="搜索" placeholder="岗位、公司或正文" value={query} onChange={setQuery} />
        {trimmed ? <button type="button" className="jd-work-button" onClick={() => setQuery("")}>清除搜索</button> : null}
        <span className="jd-collection-result" role="status">{searchPending ? "正在搜索…" : `共 ${items.length} 个岗位`}</span>
      </div>

      {items.length === 0 ? (
        jds.length === 0 && !trimmed ? (
          <CollectionEmpty icon="job" title="还没有 JD" detail="把感兴趣的岗位存下来，方便做匹配和跟进投递。">
            <Link href="/app/jds/new?tab=paste" className="jd-btn jd-btn--primary jd-collection-action">粘贴正文</Link>
            <Link href="/app/jds/new?tab=url" className="jd-btn jd-btn--secondary jd-collection-action">从 URL 抓取</Link>
            <Link href="/app/jds/new?tab=manual" className="jd-work-button">手工创建</Link>
          </CollectionEmpty>
        ) : searchPending ? null : (
          <CollectionEmpty icon="search" title="没有匹配的 JD" detail="可用公司、岗位名称、地点或正文中的词搜索。">
            <button type="button" className="jd-btn jd-btn--secondary jd-collection-action" onClick={() => setQuery("")}>显示全部岗位</button>
          </CollectionEmpty>
        )
      ) : (
        <ul className="jd-record-list" aria-label="JD 列表">
          {items.map((jd) => (
            <li key={jd.meta.id} className="jd-record">
              <Link href={`/app/jds/${jd.meta.id}`} className="jd-record-link" id={`jd-record-${jd.meta.id}`}
                aria-labelledby={`jd-record-title-${jd.meta.id}`} aria-describedby={`jd-record-meta-${jd.meta.id}`}
                onNavigate={() => { returnToList = { id: jd.meta.id, query, scrollY: window.scrollY }; }}>
                <span className="jd-record-icon">{jd.company?.trim() ? <ObjectMark label={jd.company} /> : <ObjectMark icon="job" tone="info" />}</span>
                <span>
                  <span className="jd-record-title" id={`jd-record-title-${jd.meta.id}`}>{jd.title}</span>
                  <span className="jd-record-subtitle" id={`jd-record-meta-${jd.meta.id}`}>
                    {jd.company}{jd.location ? ` · ${jd.location}` : ""}
                  </span>
                </span>
                <span className="jd-record-tags">
                  <span className="jd-collection-tag">{SOURCE_TYPE_LABEL[jd.sourceType]}</span>
                  <StatusTag tone={jd.parseStatus === "analyzed" ? "ai" : jd.parseStatus === "failed" ? "danger" : jd.parseStatus === "partial" ? "warning" : "quiet"}>
                    {PARSE_STATUS_LABEL[jd.parseStatus]}
                  </StatusTag>
                </span>
                <time dateTime={jd.meta.updatedAt} title={`更新于 ${new Date(jd.meta.updatedAt).toLocaleString("zh-CN")}`}>
                  {new Date(jd.meta.updatedAt).toLocaleDateString("zh-CN")}
                </time>
                <span className="jd-record-arrow"><WorkIcon name="right" /></span>
              </Link>
              <WorkMenu label={`操作：${jd.title}`}>
                {() => <button type="button" className="jd-collection-menu-danger" onClick={() => void requestDelete(jd)}>
                  <WorkIcon name="trash" />删除
                </button>}
              </WorkMenu>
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
