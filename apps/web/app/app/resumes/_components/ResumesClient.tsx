"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type {
  Resume,
  ResumeContent,
  ResumeVariant,
} from "@jdlens/contract-client/generated";
import {
  buildDependencyGraph,
  computeCompleteness,
  planDeletion,
  type DeletionPlan,
} from "@jdlens/domain";
import type { BusinessGateway, EntityCollectionKey } from "@jdlens/local-data";
import { getBusinessGateway } from "../../_lib/runtime";
import { getM1Template } from "../../_lib/templates";
import { Dialog } from "../../_components/Dialog";
import { Field, inputClassName } from "../../_components/Field";
import { ResumeThumbnail } from "../../_components/ResumeThumbnail";
import { useToast } from "../../_components/Toast";

type Item =
  | { kind: "master"; id: string; name: string; resume: Resume }
  | { kind: "variant"; id: string; name: string; variant: ResumeVariant };

interface DeletedEntry {
  collection: EntityCollectionKey;
  entity: Resume | ResumeVariant;
}

const TYPE_LABEL: Record<Item["kind"], string> = { master: "母版", variant: "定向" };

export function ResumesClient() {
  const toast = useToast();
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = (gatewayRef.current ??= getBusinessGateway());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [variants, setVariants] = useState<ResumeVariant[]>([]);
  const [query, setQuery] = useState("");
  const [searchHits, setSearchHits] = useState<Set<string> | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | "master" | "variant">("all");
  const [showArchived, setShowArchived] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ item: Item; plan: DeletionPlan } | null>(null);
  const [renameTarget, setRenameTarget] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const undoRef = useRef<DeletedEntry[]>([]);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const [resumeList, variantList] = await Promise.all([
        gateway.list("resumes"),
        gateway.list("resumeVariants"),
      ]);
      setResumes(resumeList as unknown as Resume[]);
      setVariants(variantList as unknown as ResumeVariant[]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "读取本地数据失败");
    } finally {
      setLoading(false);
    }
  }, [gateway]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Debounced local search through the gateway index (F04-AC03).
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchHits(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      void gateway
        .search(trimmed, {
          collections: ["resumes", "resumeVariants"],
          includeArchived: showArchived,
        })
        .then((hits) => {
          if (!cancelled) {
            setSearchHits(new Set(hits.map((hit) => `${hit.collection}:${hit.entity.meta.id}`)));
          }
        })
        .catch(() => {
          if (!cancelled) setSearchHits(new Set());
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, showArchived, gateway]);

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
    ];
    return all
      .filter((item) => (typeFilter === "all" ? true : item.kind === typeFilter))
      .filter((item) => {
        const archivedAt =
          item.kind === "master" ? item.resume.meta.archivedAt : item.variant.meta.archivedAt;
        return showArchived ? true : archivedAt === null;
      })
      .filter((item) =>
        searchHits === null
          ? true
          : searchHits.has(`${item.kind === "master" ? "resumes" : "resumeVariants"}:${item.id}`),
      )
      .sort((a, b) => {
        const aTime = a.kind === "master" ? a.resume.meta.updatedAt : a.variant.meta.updatedAt;
        const bTime = b.kind === "master" ? b.resume.meta.updatedAt : b.variant.meta.updatedAt;
        return aTime < bTime ? 1 : -1;
      });
  }, [resumes, variants, typeFilter, showArchived, searchHits]);

  const parentName = useCallback(
    (variant: ResumeVariant): string =>
      resumes.find((resume) => resume.meta.id === variant.parentResumeId)?.name ?? "（母版已删除）",
    [resumes],
  );

  // ------------------------------------------------------------------
  // Mutations
  // ------------------------------------------------------------------

  const rename = async (item: Item, name: string) => {
    const collection = item.kind === "master" ? "resumes" : "resumeVariants";
    const entity = item.kind === "master" ? item.resume : item.variant;
    const result = await gateway.update(collection, { ...entity, name } as never, entity.meta.revision);
    if (result.status === "conflict") {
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
    } else {
      const copy = regenerateIds({
        ...structuredClone(item.variant),
        name: `副本 - ${item.variant.name}`,
      }) as unknown as ResumeVariant;
      copy.meta.id = crypto.randomUUID();
      await gateway.create("resumeVariants", copy as never);
    }
    toast({ message: "已复制", tone: "success" });
    await reload();
  };

  const setArchived = async (item: Item, archived: boolean) => {
    const collection = item.kind === "master" ? "resumes" : "resumeVariants";
    const entity = structuredClone(item.kind === "master" ? item.resume : item.variant);
    entity.meta.archivedAt = archived ? new Date().toISOString() : null;
    const result = await gateway.update(collection, entity as never, entity.meta.revision);
    if (result.status === "conflict") {
      toast({ message: "操作冲突：这份简历已在别处被修改，请刷新后重试", tone: "danger" });
      return;
    }
    toast({ message: archived ? "已归档" : "已恢复", tone: "success" });
    await reload();
  };

  const exportJson = (item: Item) => {
    const entity = item.kind === "master" ? item.resume : item.variant;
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
    // never a silent cascade.
    const entities = await gateway.exportEntities();
    const graph = buildDependencyGraph(entities);
    const collection = item.kind === "master" ? "resumes" : "resumeVariants";
    const plan = planDeletion(collection, item.id, graph);
    setDeleteTarget({ item, plan });
  };

  const confirmDelete = async (withChildren: boolean) => {
    if (!deleteTarget) return;
    const { item, plan } = deleteTarget;
    setBusy(true);
    try {
      const collection = item.kind === "master" ? "resumes" : "resumeVariants";
      const deleted: DeletedEntry[] = [];
      if (withChildren) {
        // Transitive dependents first (deepest), then direct dependents.
        const ordered = [...plan.transitiveDependents].sort((a, b) => b.depth - a.depth);
        for (const dependent of [...ordered, ...plan.dependents]) {
          const entity = await gateway.get(dependent.entityType, dependent.entityId);
          if (!entity) continue;
          await gateway.remove(dependent.entityType, dependent.entityId);
          deleted.push({ collection: dependent.entityType, entity: entity as Resume | ResumeVariant });
        }
      }
      const entity = item.kind === "master" ? item.resume : item.variant;
      await gateway.remove(collection, item.id);
      deleted.push({ collection, entity });
      undoRef.current = deleted;
      setDeleteTarget(null);
      toast({
        message: withChildren ? `已删除 ${deleted.length} 个实体` : "已删除",
        tone: "success",
        action: {
          label: "撤销",
          onClick: () => {
            void (async () => {
              // Session undo: re-create the removed entities verbatim.
              for (const entry of [...undoRef.current].reverse()) {
                await gateway.create(entry.collection, entry.entity as never);
              }
              undoRef.current = [];
              await reload();
            })();
          },
        },
      });
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const filtersActive = query.trim().length > 0 || typeFilter !== "all" || showArchived;

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10" aria-busy="true">
        <span className="jd-skeleton h-8 w-48" />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <span className="jd-skeleton h-40 w-full" />
          <span className="jd-skeleton h-40 w-full" />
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
      <p className="jd-eyebrow">Resumes</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight">简历资产库</h1>
        <div className="flex gap-3">
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            disabled
            aria-disabled="true"
            title="文件导入（PDF/DOCX）属于 M2 范围，当前版本不可用"
          >
            导入文件 <span className="jd-m1-badge ml-1">M2</span>
          </button>
          <Link href="/app/resumes/new" className="jd-btn jd-btn--primary">
            新建母版
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <Field label="搜索">
          {(props) => (
            <input
              {...props}
              type="search"
              className={`${inputClassName} w-64`}
              placeholder="名称、公司、岗位或正文…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
        </Field>
        <Field label="类型">
          {(props) => (
            <select
              {...props}
              className={inputClassName}
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
            >
              <option value="all">全部</option>
              <option value="master">仅母版</option>
              <option value="variant">仅定向</option>
            </select>
          )}
        </Field>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(event) => setShowArchived(event.target.checked)}
          />
          显示已归档
        </label>
        {filtersActive ? (
          <button
            type="button"
            className="jd-btn jd-btn--secondary mb-0.5 px-2 py-1 text-xs"
            onClick={() => {
              setQuery("");
              setTypeFilter("all");
              setShowArchived(false);
            }}
          >
            清除筛选
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-[var(--radius)] border border-dashed border-hairline px-6 py-12 text-center">
          {resumes.length === 0 && variants.length === 0 && !filtersActive ? (
            <>
              <p className="font-display text-xl font-semibold">还没有简历</p>
              <p className="mt-2 text-sm text-ink-soft">
                用七步向导建立唯一可信的母版，之后为每个岗位派生定向版本。
              </p>
              <Link href="/app/resumes/new" className="jd-btn jd-btn--primary mt-6 inline-block">
                开始七步向导
              </Link>
            </>
          ) : (
            <>
              <p className="font-display text-xl font-semibold">没有匹配的简历</p>
              <p className="mt-2 text-sm text-ink-soft">当前搜索或筛选条件下没有结果。</p>
              <button
                type="button"
                className="jd-btn jd-btn--secondary mt-6"
                onClick={() => {
                  setQuery("");
                  setTypeFilter("all");
                  setShowArchived(false);
                }}
              >
                清除搜索与筛选
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2" aria-label="简历列表">
          {items.map((item) => (
            <ResumeCard
              key={`${item.kind}:${item.id}`}
              item={item}
              parentName={item.kind === "variant" ? parentName(item.variant) : null}
              onRename={() => setRenameTarget(item)}
              onDuplicate={() => void duplicate(item)}
              onArchive={() => void setArchived(item, true)}
              onRestore={() => void setArchived(item, false)}
              onExport={() => exportJson(item)}
              onDelete={() => void requestDelete(item)}
            />
          ))}
        </ul>
      )}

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
              {deleteTarget.plan.options.includes("delete-with-children") ||
              deleteTarget.plan.dependents.length + deleteTarget.plan.transitiveDependents.length === 0 ? (
                <button
                  type="button"
                  className="jd-btn jd-btn--primary"
                  style={{ backgroundColor: "var(--danger)" }}
                  data-loading={busy || undefined}
                  disabled={busy}
                  onClick={() =>
                    void confirmDelete(deleteTarget.plan.dependents.length > 0 || deleteTarget.plan.transitiveDependents.length > 0)
                  }
                >
                  {deleteTarget.plan.dependents.length + deleteTarget.plan.transitiveDependents.length > 0
                    ? `一并删除关联实体（共 ${deleteTarget.plan.dependents.length + deleteTarget.plan.transitiveDependents.length + 1} 个）`
                    : "确认删除"}
                </button>
              ) : null}
            </>
          ) : null
        }
      >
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
                取消则不删除任何内容；一并删除在当前会话内可撤销。
                {deleteTarget.plan.options.includes("detach")
                  ? "解除关联（保留依赖实体、清空引用）随投递模块（M4）提供。"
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
          if (renameTarget) void rename(renameTarget, name);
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

function ResumeCard({
  item,
  parentName,
  onRename,
  onDuplicate,
  onArchive,
  onRestore,
  onExport,
  onDelete,
}: {
  item: Item;
  parentName: string | null;
  onRename: () => void;
  onDuplicate: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onExport: () => void;
  onDelete: () => void;
}) {
  const entity = item.kind === "master" ? item.resume : item.variant;
  const archived = entity.meta.archivedAt !== null;
  const completeness =
    item.kind === "master" ? item.resume.completeness : computeCompleteness(item.variant.content);
  const template = getM1Template(entity.presentation.templateId);

  return (
    <li className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
      <div className="flex gap-4">
        <div className="h-36 w-[104px] shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-hairline">
          <ResumeThumbnail content={entity.content} presentation={entity.presentation} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="jd-m1-badge">{TYPE_LABEL[item.kind]}</span>
            {archived ? <span className="jd-m1-badge">已归档</span> : null}
            <h2 className="truncate font-medium">{item.name || "（未命名）"}</h2>
          </div>
          {item.kind === "variant" ? (
            <p className="mt-1 text-xs text-ink-soft">派生自：{parentName}</p>
          ) : null}
          <dl className="mt-2 space-y-0.5 text-xs text-ink-soft">
            <div className="flex gap-2">
              <dt>完整度</dt>
              <dd>{Math.round(completeness * 100)}%</dd>
            </div>
            <div className="flex gap-2">
              <dt>模板</dt>
              <dd>{template?.name ?? entity.presentation.templateId}</dd>
            </div>
            <div className="flex gap-2">
              <dt>语言 / 纸张</dt>
              <dd>
                {item.kind === "master" ? item.resume.language : "随母版"} · {entity.presentation.paper}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt>更新于</dt>
              <dd>{new Date(entity.meta.updatedAt).toLocaleString("zh-CN")}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-hairline pt-3">
        <Link
          href={`/app/resumes/${item.id}/preview`}
          className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
        >
          预览
        </Link>
        <Link
          href={`/app/resumes/${item.id}/edit`}
          className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
        >
          编辑
        </Link>
        <ActionButton label="复制" onClick={onDuplicate} />
        <ActionButton label="重命名" onClick={onRename} />
        {archived ? (
          <ActionButton label="恢复" onClick={onRestore} />
        ) : (
          <ActionButton label="归档" onClick={onArchive} />
        )}
        <ActionButton label="导出 JSON" onClick={onExport} />
        <button
          type="button"
          className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
          onClick={onDelete}
        >
          删除
        </button>
      </div>
    </li>
  );
}

function ActionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onClick}>
      {label}
    </button>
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
            disabled={name.trim().length === 0}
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
