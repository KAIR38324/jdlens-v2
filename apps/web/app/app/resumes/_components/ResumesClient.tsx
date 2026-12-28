"use client";

import { pageReads, useInitialRead, type InitialRead } from "../../_components/NavigationReads";
import { PageSkeleton } from "../../_components/PageSkeleton";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  Resume,
  ResumeContent,
  ResumeVariant,
  CustomResume,
} from "@jdlens/contract-client/generated/current";
import type { ResumeVersion } from "@jdlens/contract-client/resume-history";
import {
  buildDependencyGraph,
  computeCompleteness,
  planDeletion,
  type DeletionPlan,
  type DependentImpact,
} from "@jdlens/domain";
import type {
  BusinessGateway,
  EntityCollectionKey,
  GraphDeleteDependentSpec,
  GraphDeleteUndoEntry,
  ResumeFileCollection,
} from "@jdlens/local-data";
import { getBusinessGateway } from "../../_lib/runtime";
import { getTemplate } from "../../_lib/templates";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { ResumeThumbnail } from "../../_components/ResumeThumbnail";
import { CollectionEmpty, CollectionHeader, CollectionSearch } from "../../_components/CollectionChrome";
import { FilterToggle } from "../../../_ui/Elements";
import { WorkIcon } from "../../_components/WorkIcon";
import { SelectionMark } from "../../_components/SelectionMark";
import { WorkMenu } from "../../_components/WorkMenu";
import { useToast } from "../../_components/Toast";
import { readLibraryView, rememberLibraryEdit, rememberLibraryView, takeLibraryReturn, type ResumeLibraryView } from "../_lib/library-view";
import { checkedCustomResume } from "../_lib/custom-resume";
import { ResumeFileExportDialog, ResumeFileImportDialog, type ResumeFileRequest } from "./ResumeFileDialogs";

type Item =
  | { kind: "master"; id: string; name: string; resume: Resume }
  | { kind: "variant"; id: string; name: string; variant: ResumeVariant }
  | { kind: "custom"; id: string; name: string; custom: CustomResume };

const itemCollection = (item: Item): ResumeFileCollection => item.kind === "master" ? "resumes" : item.kind === "variant" ? "resumeVariants" : "customResumes";
const itemEntity = (item: Item) => item.kind === "master" ? item.resume : item.kind === "variant" ? item.variant : item.custom;

interface DeleteTargetState {
  item: Item;
  plan: DeletionPlan;
  /** CAS expectations captured when the dialog opened. */
  revisions: Map<string, number>;
  versions: ResumeVersion[];
}

function deletionVersions(target: DeleteTargetState, cascade: boolean): ResumeVersion[] {
  return target.versions.filter(version => version.owner.collection === itemCollection(target.item) && version.owner.id === target.item.id
    || cascade && [...target.plan.dependents, ...target.plan.transitiveDependents].some(dependent => dependent.entityType === version.owner.collection && dependent.entityId === version.owner.id));
}

const TYPE_LABEL: Record<Item["kind"], string> = { master: "母版", variant: "定向", custom: "自定义" };

export function ResumesClient({ navigationKey, gateway: injected }: { navigationKey?: string; gateway?: BusinessGateway } = {}) {
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = (gatewayRef.current ??= injected ?? getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [variants, setVariants] = useState<ResumeVariant[]>([]);
  const [customs, setCustoms] = useState<CustomResume[]>([]);
  const [drafts, setDrafts] = useState<Awaited<ReturnType<BusinessGateway["listTaskStates"]>>>([]);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [searchRevision, setSearchRevision] = useState(0);
  const [jdNames, setJdNames] = useState<Map<string, string>>(new Map());
  const initialView = useRef(navigationKey ? readLibraryView(navigationKey) : undefined);
  const [query, setQuery] = useState(initialView.current?.query ?? "");
  const [searchHits, setSearchHits] = useState<Set<string> | null>(null);
  const [searchPending, setSearchPending] = useState(!!initialView.current?.query.trim());
  const [typeFilter, setTypeFilter] = useState<ResumeLibraryView["typeFilter"]>(initialView.current?.typeFilter ?? "all");
  const [showArchived, setShowArchived] = useState(initialView.current?.showArchived ?? false);
  const restoreScrollRef = useRef(initialView.current?.scrollY);
  const restoreFocusRef = useRef(initialView.current?.focusId);
  const restoreViewRef = useRef(initialView.current);
  const entryRef = useRef(navigationKey);
  const viewRef = useRef<ResumeLibraryView>({ query, typeFilter, showArchived, scrollY: initialView.current?.scrollY ?? 0 });
  viewRef.current = { ...viewRef.current, query, typeFilter, showArchived };

  useLayoutEffect(() => {
    const returned = takeLibraryReturn();
    if (returned) {
      entryRef.current = navigationKey;
      setQuery(returned.query);
      setTypeFilter(returned.typeFilter);
      setShowArchived(returned.showArchived);
      setSearchHits(null);
      setSearchPending(!!returned.query.trim());
      restoreScrollRef.current = returned.scrollY;
      restoreFocusRef.current = returned.focusId;
      restoreViewRef.current = returned;
      viewRef.current = returned;
      if (navigationKey) rememberLibraryView(navigationKey, returned);
      return;
    }
    if (entryRef.current === navigationKey) return;
    entryRef.current = navigationKey;
    const view = navigationKey ? readLibraryView(navigationKey) : undefined;
    setQuery(view?.query ?? "");
    setTypeFilter(view?.typeFilter ?? "all");
    setShowArchived(view?.showArchived ?? false);
    setSearchHits(null);
    setSearchPending(!!view?.query.trim());
    restoreScrollRef.current = view?.scrollY;
    restoreFocusRef.current = view?.focusId;
    restoreViewRef.current = view;
    viewRef.current.scrollY = view?.scrollY ?? 0;
  }, [navigationKey]);

  useLayoutEffect(() => {
    if (navigationKey) rememberLibraryView(navigationKey, viewRef.current);
  }, [navigationKey, query, typeFilter, showArchived]);

  useLayoutEffect(() => {
    if (!navigationKey) return;
    const capture = () => {
      viewRef.current.scrollY = window.scrollY;
      rememberLibraryView(navigationKey, viewRef.current);
    };
    window.addEventListener("scroll", capture, { passive: true });
    // Capture before Link navigation can reset the document position.
    document.addEventListener("click", capture, true);
    return () => { window.removeEventListener("scroll", capture); document.removeEventListener("click", capture, true); };
  }, [navigationKey]);

  useLayoutEffect(() => {
    if (loading || searchPending || restoreScrollRef.current === undefined) return;
    const expected = restoreViewRef.current;
    if (expected && (query !== expected.query || typeFilter !== expected.typeFilter || showArchived !== expected.showArchived)) return;
    const top = restoreScrollRef.current;
    restoreScrollRef.current = undefined;
    window.scrollTo({ top, behavior: "instant" });
    const id = restoreFocusRef.current;
    restoreFocusRef.current = undefined;
    if (id) {
      const links = document.querySelectorAll<HTMLAnchorElement>("[data-library-edit-id]");
      const target = Array.from(links).find(link => link.dataset.libraryEditId === id);
      (target ?? document.querySelector<HTMLElement>('input[aria-label="搜索"]'))?.focus({ preventScroll: true });
      delete viewRef.current.focusId;
      if (navigationKey) rememberLibraryView(navigationKey, viewRef.current);
    }
  }, [loading, searchPending, navigationKey, query, typeFilter, showArchived]);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTargetState | null>(null);
  const [renameTarget, setRenameTarget] = useState<Item | null>(null);
  const [exportFile, setExportFile] = useState<ResumeFileRequest | null>(null);
  const [importFileOpen, setImportFileOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async (initial?: InitialRead<"/app/resumes">) => {
    setLoadError(null);
    try {
      if (initial && "error" in initial) throw initial.error;
      const { resumes: resumeList, variants: variantList, customs: customList, tasks, titles } =
        initial && "value" in initial ? initial.value : await pageReads["/app/resumes"](gateway);
      setResumes(resumeList as unknown as Resume[]);
      setVariants(variantList as unknown as ResumeVariant[]);
      setJdNames(new Map(titles));
      setCustoms(customList.map(checkedCustomResume));
      setDrafts(tasks.filter(task => !["completed", "cancelled"].includes(task.status) && (!task.expiresAt || task.expiresAt > new Date().toISOString())));
      setSearchRevision(revision => revision + 1);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useInitialRead("/app/resumes", reload);

  // Debounced local search through the gateway index (F04-AC03).
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchHits(null);
      setSearchPending(false);
      return;
    }
    setSearchPending(true);
    let cancelled = false;
    const timer = setTimeout(() => {
      void gateway
        .search(trimmed, {
          collections: ["resumes", "resumeVariants", "customResumes"],
          includeArchived: showArchived,
        })
        .then((hits) => {
          if (!cancelled) {
            setSearchHits(new Set(hits.map((hit) => `${hit.collection}:${hit.entity.meta.id}`)));
            setSearchPending(false);
          }
        })
        .catch(() => {
          if (!cancelled) { setSearchHits(new Set()); setSearchPending(false); }
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, showArchived, gateway, searchRevision]);

  const items = useMemo<Item[]>(() => {
    const all: Item[] = [
      ...resumes.map((resume) => ({
        kind: "master" as const,
        id: resume.meta.id,
        name: resume.name,
        resume,
      })),
      ...variants.map((variant) => ({
        kind: "variant" as const,
        id: variant.meta.id,
        name: variant.name,
        variant,
      })),
      ...customs.map(custom => ({ kind: "custom" as const, id: custom.meta.id, name: custom.name, custom })),
    ];
    return all
      .filter((item) => (typeFilter === "all" ? true : item.kind === typeFilter))
      .filter((item) => {
        const archivedAt = itemEntity(item).meta.archivedAt;
        return showArchived ? true : archivedAt === null;
      })
      .filter((item) =>
        searchHits === null
          ? true
          : searchHits.has(`${itemCollection(item)}:${item.id}`),
      )
      .sort((a, b) => {
        const aTime = itemEntity(a).meta.updatedAt;
        const bTime = itemEntity(b).meta.updatedAt;
        return aTime < bTime ? 1 : -1;
      });
  }, [resumes, variants, customs, typeFilter, showArchived, searchHits]);

  const parentName = useCallback(
    (variant: ResumeVariant | CustomResume): string =>
      resumes.find((resume) => resume.meta.id === variant.parentResumeId)?.name ?? "（母版已删除）",
    [resumes],
  );

  // ------------------------------------------------------------------
  // Mutations
  // ------------------------------------------------------------------

  const rename = async (item: Item, name: string) => {
    const collection = itemCollection(item);
    const entity = itemEntity(item);
    const result = await gateway.update(collection, { ...entity, name } as never, entity.meta.revision);
    if (result.status !== "ok") {
      toast({ message: "重命名冲突：这份简历已在别处被修改，请刷新后重试", tone: "danger" });
      return;
    }
    toast({ message: "已重命名", tone: "success" });
    await reload();
  };

  const duplicate = async (item: Item) => {
    if (item.kind === "master") {
      const copy: Resume = regenerateIds({
        ...structuredClone(item.resume),
        name: `副本 - ${item.resume.name}`,
      });
      copy.meta.id = crypto.randomUUID();
      copy.completeness = computeCompleteness(copy.content);
      await gateway.create("resumes", copy as never);
    } else if (item.kind === "variant") {
      const copy = regenerateIds({
        ...structuredClone(item.variant),
        name: `副本 - ${item.variant.name}`,
      }) as unknown as ResumeVariant;
      copy.meta.id = crypto.randomUUID();
      await gateway.create("resumeVariants", copy as never);
    } else {
      const copy = structuredClone(item.custom);
      copy.meta.id = crypto.randomUUID(); copy.resultId = copy.meta.id;
      copy.name = `副本 - ${copy.name}`.slice(0, 200);
      const result = await gateway.create("customResumes", checkedCustomResume(copy));
      if (result.status !== "created") throw new Error("复制未完成，请重试");
    }
    toast({ message: "已复制", tone: "success" });
    await reload();
  };

  const setArchived = async (item: Item, archived: boolean) => {
    const collection = itemCollection(item);
    const entity = structuredClone(itemEntity(item));
    entity.meta.archivedAt = archived ? new Date().toISOString() : null;
    const result = await gateway.update(collection, entity as never, entity.meta.revision);
    if (result.status !== "ok") {
      toast({ message: "操作冲突：这份简历已在别处被修改，请刷新后重试", tone: "danger" });
      return;
    }
    toast({ message: archived ? "已归档" : "已恢复", tone: "success" });
    await reload();
  };

  const exportJson = (item: Item) => {
    const entity = itemEntity(item);
    const blob = new Blob([JSON.stringify(entity, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${item.name || "resume"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const requestDelete = async (item: Item) => {
    // F04: deletion with dependents goes through the dependency plan first —
    // never a silent cascade. Revisions are captured as CAS expectations for
    // the atomic graph operation.
    const { entities, versions } = await gateway.exportLibrarySnapshot();
    const graph = buildDependencyGraph(entities);
    const collection = itemCollection(item);
    const plan = planDeletion(collection, item.id, graph);
    const revisions = new Map<string, number>();
    for (const collection_ of Object.values(entities)) {
      for (const entity of collection_) {
        revisions.set(entity.meta.id, entity.meta.revision);
      }
    }
    setDeleteTarget({ item, plan, revisions, versions });
  };

  /**
   * M4-FE-B1：删除/解绑是一个图级原子操作（gateway.deleteEntityGraph）。
   * 任一 dependent 的 revision 冲突或中途失败都整体回滚；snapshot 模式在
   * 解绑 applications←resumeVariants 边前把被删定向简历的关键快照写入
   * Application.linkedAssetSnapshots（F10-AC07）。undo payload 由 gateway
   * 在成功提交后一次性返回，覆盖完整图操作。
   */
  const confirmDelete = async (mode: "detach" | "snapshot" | "delete-with-children" | "plain") => {
    if (!deleteTarget) return;
    const { item, plan, revisions } = deleteTarget;
    setBusy(true);
    try {
      const collection = itemCollection(item);
      const targetRevision = revisions.get(item.id) ?? itemEntity(item).meta.revision;
      const specOf = (dependent: DependentImpact): GraphDeleteDependentSpec => ({
        collection: dependent.entityType,
        entityId: dependent.entityId,
        expectedRevision: revisions.get(dependent.entityId) ?? 0,
        via: dependent.via,
      });
      const orderedTransitive = [...plan.transitiveDependents].sort((a, b) => b.depth - a.depth);
      const detachLike = mode === "detach" || mode === "snapshot";
      const result = await gateway.deleteEntityGraph({
        target: { collection, entityId: item.id, expectedRevision: targetRevision },
        mode: mode === "delete-with-children" || mode === "plain" ? "delete" : mode,
        dependents: plan.dependents
          .filter((dependent) => !detachLike || (dependent.detachable && dependent.via))
          .map(specOf),
        transitiveDependents: orderedTransitive.map(specOf),
        expectedVersions: deletionVersions(deleteTarget, !detachLike),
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
      const undoEntries: GraphDeleteUndoEntry[] = structuredClone(result.undo);
      setDeleteTarget(null);
      toast({
        message:
          mode === "detach"
            ? "已解除关联并删除"
            : mode === "snapshot"
              ? "已保留资产快照、解除关联并删除"
              : undoEntries.length > 1
                ? `已删除 ${undoEntries.length} 个实体`
                : "已删除",
        tone: "success",
        action: {
          label: "撤销",
          onClick: () => {
            let assetRestored = false;
            void (async () => {
              // Session undo: re-create the target first so restored FKs never
              // dangle, then re-create deleted dependents / re-attach detached
              // ones only at the revision produced by this deletion. A fresh
              // read must never authorize replacing later edits with old data.
              setOperationError(null);
              const targetEntry = undoEntries.find(entry => entry.collection === collection && entry.entity.meta.id === item.id);
              if (targetEntry) {
                const restored = await gateway.create(targetEntry.collection, targetEntry.entity as never, targetEntry.versions);
                if (restored.status !== "created") throw new Error("撤销遇到同 ID 资产，请刷新确认后重试");
                assetRestored = true;
              }
              for (const entry of [...undoEntries].reverse()) {
                if (entry.collection === collection && entry.entity.meta.id === item.id) continue;
                const current = (await gateway.get(entry.collection, entry.entity.meta.id)) as
                  | { meta: { id: string; revision: number } }
                  | undefined;
                if (current) {
                  const expectedRevision = entry.entity.meta.revision + 1;
                  if (!detachLike || current.meta.revision !== expectedRevision) {
                    throw new Error("关联记录已修改或重新建立，撤销关联冲突；已保留当前内容和简历关联");
                  }
                  const restored = await gateway.update(
                    entry.collection,
                    { ...entry.entity, meta: { ...entry.entity.meta, revision: expectedRevision } } as never,
                    expectedRevision,
                  );
                  if (restored.status !== "ok") throw new Error("撤销关联遇到版本冲突，请刷新后重试");
                } else {
                  if (detachLike) throw new Error("关联记录已删除，撤销关联冲突；已保留当前删除结果");
                  const restored = await gateway.create(entry.collection, entry.entity as never, entry.versions);
                  if (restored.status !== "created") throw new Error("撤销关联未完成，请刷新确认");
                }
              }
              await reload();
            })().catch(error => {
              const reason = error instanceof Error ? error.message : "本地写入失败";
              setOperationError(assetRestored
                ? `简历资产已恢复；撤销关联未全部完成：${reason}。请在投递详情确认当前简历，必要时手动重新关联。`
                : `撤销未完成：${reason}`);
              void reload();
            });
          },
        },
      });
      await reload();
    } catch (error) {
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

  const filtersActive = query.trim().length > 0 || typeFilter !== "all" || showArchived;

  const deleteDependentCount = deleteTarget
    ? deleteTarget.plan.dependents.length + deleteTarget.plan.transitiveDependents.length
    : 0;
  const allDetachable =
    deleteTarget !== null &&
    deleteTarget.plan.dependents.length > 0 &&
    deleteTarget.plan.dependents.every((dependent) => dependent.detachable);
  // M4-FE-B1 / F10-AC07：snapshot 选项只对「定向简历被投递记录引用」的场景
  // 有意义（snapshotSupported 边 applications←resumeVariants）。
  const hasApplicationDependents =
    deleteTarget !== null &&
    (deleteTarget.item.kind === "variant" || deleteTarget.item.kind === "custom") &&
    deleteTarget.plan.dependents.some(
      (dependent) => dependent.entityType === "applications" && (dependent.via === "resumeVariantId" || dependent.via === "customResumeId"),
    );

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  if (loading || (restoreScrollRef.current !== undefined && searchPending)) {
    return <PageSkeleton kind="resumes" />;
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

  const clearFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setShowArchived(false);
  };
  const assetTypes = [
    { key: "all", label: "全部简历", count: null },
    { key: "master", label: "母版", count: resumes.length },
    { key: "variant", label: "定向简历", count: variants.length },
    { key: "custom", label: "自定义简历", count: customs.length },
  ] as const;

  return (
    <div className="jd-collection">
      <CollectionHeader title="简历资产库">
        <WorkMenu label="导入简历" caption="导入" icon="upload" className="jd-collection-menu--start">
          <Link href="/app/resumes/import"><WorkIcon name="paper" />导入文件</Link>
          <button type="button" onClick={() => setImportFileOpen(true)}><WorkIcon name="archive" />导入可编辑文件</button>
        </WorkMenu>
        <Link href="/app/resumes/assemble" className="jd-work-button">新建自定义简历</Link>
        <Link href="/app/resumes/new" className="jd-btn jd-btn--primary jd-collection-action">
          <WorkIcon name="plus" />新建母版
        </Link>
      </CollectionHeader>
      {operationError && <p className="jd-alert mt-4" role="alert" data-tone="danger">{operationError}</p>}
      <div className="desk-asset-tools">
      <div className="jd-asset-filters">
        <nav aria-label="简历资产类型" className="jd-collection-segments">
          {assetTypes.map(({ key, label, count }) => (
            <button key={key} type="button" className="jd-collection-segment"
              aria-pressed={typeFilter === key} onClick={() => setTypeFilter(key)}>
              <SelectionMark active={typeFilter === key} />
              {label}{count !== null ? <span className="jd-asset-count">{count}</span> : null}
            </button>
          ))}
        </nav>
      </div>
      <div className="jd-collection-toolbar">
        <CollectionSearch label="搜索" placeholder="简历名称或正文" value={query} onChange={setQuery} />
        <div className="jd-collection-toolbar__options">
          <FilterToggle checked={showArchived} onChange={event => setShowArchived(event.target.checked)}>
            显示已归档
          </FilterToggle>
          {filtersActive ? <button type="button" className="jd-work-button" onClick={clearFilters}>清除筛选</button> : null}
        </div>
        <span className="jd-collection-result" role="status">{searchPending ? "正在搜索…" : `共 ${items.length} 份`}</span>
      </div>
      </div>
      {drafts.length > 0 ? (
        <section aria-label="组装草稿" className="jd-asset-drafts">
          <h2>继续组装草稿</h2>
          <ul>{drafts.map(task => (
            <li key={task.id}><Link href={`/app/resumes/assemble?task=${task.id}`}>
              {typeof task.payload.name === "string" && task.payload.name.trim() ? task.payload.name : "未命名组装草稿"}
            </Link></li>
          ))}</ul>
        </section>
      ) : null}

      {items.length === 0 ? (
        resumes.length === 0 && variants.length === 0 && customs.length === 0 && !filtersActive ? (
          <CollectionEmpty icon="document" title="还没有简历" detail="建一份母版保存完整经历，再为不同岗位准备投递稿。">
            <Link href="/app/resumes/new" className="jd-btn jd-btn--primary jd-collection-action">开始七步向导</Link>
          </CollectionEmpty>
        ) : searchPending ? null : (
          <CollectionEmpty icon="search" title="没有匹配的简历">
            <button type="button" className="jd-btn jd-btn--secondary jd-collection-action" onClick={clearFilters}>清除搜索与筛选</button>
          </CollectionEmpty>
        )
      ) : (
        <ul className="jd-assets-grid" aria-label="简历列表">
          {items.map((item, index) => (
            <ResumeCard
              eager={index < 4}
              key={`${item.kind}:${item.id}`}
              item={item}
              parentName={item.kind === "master" ? null : parentName(item.kind === "variant" ? item.variant : item.custom)}
              jdName={item.kind === "variant" ? jdNames.get(item.variant.targetJdId) ?? "（JD已删除）" : null}
              onEdit={() => {
                const view = { ...viewRef.current, scrollY: window.scrollY, focusId: item.id };
                viewRef.current = view;
                if (navigationKey) rememberLibraryView(navigationKey, view);
                rememberLibraryEdit(item.id, view);
              }}
              onRename={() => setRenameTarget(item)}
              onDuplicate={() => { setOperationError(null); void duplicate(item).catch(error => setOperationError(String(error))); }}
              onArchive={() => { setOperationError(null); void setArchived(item, true).catch(error => setOperationError(String(error))); }}
              onRestore={() => { setOperationError(null); void setArchived(item, false).catch(error => setOperationError(String(error))); }}
              onExport={() => exportJson(item)}
              onExportFile={() => setExportFile({ collection: itemCollection(item), id: item.id })}
              onDelete={() => { setOperationError(null); void requestDelete(item).catch(error => setOperationError(String(error))); }}
            />
          ))}
        </ul>
      )}

      {exportFile ? <ResumeFileExportDialog gateway={gateway} request={exportFile} onClose={() => setExportFile(null)} /> : null}
      {importFileOpen ? <ResumeFileImportDialog gateway={gateway} onClose={() => setImportFileOpen(false)} onImported={() => void reload()} /> : null}

      {/* 删除：有依赖时必须先选择处理方式（F04，禁止静默级联） */}
      <Dialog
        open={deleteTarget !== null}
        title={deleteTarget ? `删除「${deleteTarget.item.name}」` : ""}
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
              {deleteTarget.plan.options.includes("delete-with-children") || deleteDependentCount === 0 ? (
                <button
                  type="button"
                  className="jd-btn jd-btn--primary"
                  style={{ backgroundColor: "var(--danger)" }}
                  data-loading={busy || undefined}
                  disabled={busy}
                  onClick={() =>
                    void confirmDelete(deleteDependentCount > 0 ? "delete-with-children" : "plain")
                  }
                >
                  {deleteDependentCount > 0
                    ? `一并删除关联实体（共 ${deleteDependentCount + 1} 个）`
                    : "确认删除"}
                </button>
              ) : null}
            </>
          ) : null
        }
      >
        {deleteTarget && deletionVersions(deleteTarget, true).length > 0 ? <p className="mb-3 rounded-md border border-hairline bg-paper p-2">
          这份简历有 {deletionVersions(deleteTarget, false).length} 条历史。
          {deleteDependentCount > 0 ? ` 一并删除关联简历时会移除共 ${deletionVersions(deleteTarget, true).length} 条历史。` : " 删除时会一并移除，可随简历撤销恢复。"}
        </p> : null}
        {deleteTarget ? (
          deleteTarget.plan.dependents.length + deleteTarget.plan.transitiveDependents.length > 0 ? (
            <>
              <p>以下实体引用了这份{TYPE_LABEL[deleteTarget.item.kind]}简历：</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {[...deleteTarget.plan.dependents, ...deleteTarget.plan.transitiveDependents].map(
                  (dependent) => (
                    <li key={`${dependent.entityType}:${dependent.entityId}`}>
                      {collectionLabel(dependent.entityType)}（{dependent.entityId.slice(0, 8)}…）
                      {dependent.depth > 1 ? "，间接依赖" : ""}
                      {dependent.detachable ? "，可解除关联" : ""}
                    </li>
                  ),
                )}
              </ul>
              <p className="mt-2 text-ink-soft">
                取消则不删除任何内容；删除与解除关联在当前会话内都可撤销一次。
                {allDetachable
                  ? hasApplicationDependents
                    ? "「解除关联后删除」清空引用并保留依赖实体；「保留资产快照」还会把这份定向简历的名称记入投递记录的资产快照后再解除关联。"
                    : "「解除关联后删除」会清空这些实体的引用并保留它们本身。"
                  : ""}
              </p>
            </>
          ) : (
            <p>删除后不可直接恢复（当前会话内可撤销一次）。此操作只影响本设备数据。</p>
          )
        ) : null}
      </Dialog>

      <RenameDialog
        item={renameTarget}
        onCancel={() => setRenameTarget(null)}
        onRename={(name) => {
          if (renameTarget) { setOperationError(null); void rename(renameTarget, name).catch(error => setOperationError(String(error))); }
          setRenameTarget(null);
        }}
      />
    </div>
  );
}

function collectionLabel(collection: EntityCollectionKey): string {
  const labels: Record<EntityCollectionKey, string> = {
    resumes: "母版简历",
    resumeVariants: "定向简历",
    customResumes: "自定义简历",
    jds: "JD",
    applications: "投递",
    applicationEvents: "投递事件",
    questions: "面试题",
    selfIntroDrafts: "自我介绍",
    mockInterviewSessions: "模拟面试",
    activities: "活动",
    viewConfigs: "视图配置",
  };
  return labels[collection];
}

/** Regenerate every uuid in a duplicated content tree (entries + customs). */
function regenerateIds<T extends { content: ResumeContent }>(entity: T): T {
  const mapEntry = <E extends { itemId: string }>(entry: E): E => ({
    ...entry,
    itemId: crypto.randomUUID(),
  });
  entity.content = {
    ...entity.content,
    work: entity.content.work.map(mapEntry),
    projects: entity.content.projects.map(mapEntry),
    education: entity.content.education.map(mapEntry),
    skills: entity.content.skills.map(mapEntry),
    certifications: entity.content.certifications?.map(mapEntry),
    awards: entity.content.awards?.map(mapEntry),
    languages: entity.content.languages?.map(mapEntry),
    customSections: entity.content.customSections?.map((section) => ({
      ...section,
      sectionId: crypto.randomUUID(),
      items: section.items.map(mapEntry),
    })),
  };
  return entity;
}

// Build the real paper only when the card is near the viewport. Observe
// the fixed-size paper slot, never a document, a focus target, or a menu.
const LibraryPaper = memo(function LibraryPaper({ entity, eager }: {
  entity: ReturnType<typeof itemEntity>;
  eager: boolean;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(eager);
  useEffect(() => {
    const node = slot.current;
    if (ready || !node) return;
    if (eager || typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      setReady(true);
    }, { rootMargin: "360px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, ready]);

  return (
    <div className="jd-asset-card__paper" ref={slot} aria-hidden="true">
      {ready || eager
        ? <ResumeThumbnail content={entity.content} presentation={entity.presentation} scale={0.205} />
        : <span className="jd-asset-paper-wait" />}
      <span className="jd-asset-card__paper-note">{entity.presentation.paper}</span>
    </div>
  );
});

function ResumeCard({
  eager,
  item,
  parentName,
  jdName,
  onEdit,
  onRename,
  onDuplicate,
  onArchive,
  onRestore,
  onExport,
  onExportFile,
  onDelete,
}: {
  eager: boolean;
  item: Item;
  parentName: string | null;
  jdName: string | null;
  onEdit: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onExport: () => void;
  onExportFile: () => void;
  onDelete: () => void;
}) {
  const entity = itemEntity(item);
  const archived = entity.meta.archivedAt !== null;
  const completeness =
    item.kind === "master" ? item.resume.completeness : computeCompleteness(entity.content);
  const template = getTemplate(entity.presentation.templateId);
  const title = item.name || "（未命名）";
  const updated = new Date(entity.meta.updatedAt);
  const language = item.kind === "master" ? item.resume.language : item.kind === "custom" ? item.custom.language : "随母版";

  return (
    <li className="jd-asset-card">
      <LibraryPaper entity={entity} eager={eager} />
      <div className="jd-asset-card__content">
        <div className="jd-asset-card__types">
          <span className="jd-collection-tag" data-kind={item.kind}>{TYPE_LABEL[item.kind]}</span>
          {archived ? <span className="jd-collection-tag">已归档</span> : null}
          <time dateTime={entity.meta.updatedAt} title={`更新于 ${updated.toLocaleString("zh-CN")}`}>{updated.toLocaleDateString("zh-CN")}</time>
        </div>
        <h2>{title}</h2>
        {item.kind !== "master" ? <p>派生自：{parentName}</p> : null}
        {item.kind === "variant" ? <p>目标 JD：{jdName}</p> : null}
        {item.kind === "custom" ? <p>{item.custom.direction ? `${item.custom.direction.functionCategory} · ${item.custom.direction.role}${item.custom.direction.industry ? ` · ${item.custom.direction.industry}` : ""}` : "未设置目标方向"} · {item.custom.creationMeta.method === "facts" ? "按原文组装" : "方向改写"} · {item.custom.selection.items.length} 条来源内容</p> : null}
        <dl className="jd-asset-card__facts">
          <div><dt>模板</dt><dd>{template?.name ?? entity.presentation.templateId}</dd></div>
          <div><dt>语言</dt><dd>{language}</dd></div>
          <div><dt>完整度</dt><dd>{Math.round(completeness * 100)}%</dd></div>
        </dl>
      </div>
      <div className="jd-asset-card__actions">
        <Link href={`/app/resumes/${item.id}/preview`} className="jd-work-button" title="预览与导出 PDF">
          <WorkIcon name="eye" />预览
        </Link>
        <Link href={`/app/resumes/${item.id}/edit`} className="jd-work-button" data-library-edit-id={item.id} onNavigate={onEdit}>
          <WorkIcon name="edit" />编辑
        </Link>
        <WorkMenu label={`操作：${title}`}>
          {() => <>
            {item.kind === "master" && !archived ? (
              <Link href={`/app/resumes/assemble?source=${item.id}`}><WorkIcon name="layout" />用此母版组装</Link>
            ) : null}
            <button type="button" onClick={onRename}><WorkIcon name="edit" />重命名</button>
            <button type="button" onClick={onDuplicate}><WorkIcon name="copy" />复制</button>
            <div className="jd-work-menu__divider" />
            <button type="button" onClick={onExportFile}><WorkIcon name="download" />导出可编辑文件</button>
            <button type="button" onClick={onExport}><WorkIcon name="download" />导出 JSON</button>
            <div className="jd-work-menu__divider" />
            <button type="button" onClick={archived ? onRestore : onArchive}>
              <WorkIcon name={archived ? "undo" : "archive"} />{archived ? "恢复" : "归档"}
            </button>
            <button type="button" className="jd-collection-menu-danger" onClick={onDelete}><WorkIcon name="trash" />删除</button>
          </>}
        </WorkMenu>
      </div>
    </li>
  );
}

function RenameDialog({
  item,
  onRename,
  onCancel,
}: {
  item: Item | null;
  onRename: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  useEffect(() => {
    setName(item?.name ?? "");
  }, [item]);
  return (
    <Dialog
      open={item !== null}
      title="重命名"
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            disabled={name.trim().length === 0 || name.trim().length > 200}
            onClick={() => onRename(name.trim())}
          >
            保存
          </button>
        </>
      }
    >
      <Field label="新名称" required>
        {(props) => (
          <input
            {...props}
            className={inputClassName}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        )}
      </Field>
    </Dialog>
  );
}
