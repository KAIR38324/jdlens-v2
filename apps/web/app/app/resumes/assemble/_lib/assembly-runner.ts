import type { ResumeContent, ResumePresentation, ResumeAssemblyItemLocator } from "@jdlens/contract-client/generated/current";
import type { AssemblyTaskPayload, AssemblyTaskPatch, BusinessGateway } from "@jdlens/local-data";

export const ASSEMBLY_CATEGORIES = ["work", "projects", "education", "skills", "certifications", "awards", "languages"] as const;
export const locatorKey = (item: ResumeAssemblyItemLocator) => `${item.category}:${"sectionId" in item ? item.sectionId : ""}:${item.itemId}`;

/** Presentation only determines the initial checkboxes, never what may be chosen. */
export function visibleAssemblyItems(content: ResumeContent, presentation: ResumePresentation): ResumeAssemblyItemLocator[] {
  const hidden = new Set(presentation.hiddenSections);
  return [
    ...ASSEMBLY_CATEGORIES.flatMap(category => hidden.has(category) ? [] : (content[category] ?? []).map(item => ({ kind: "item" as const, category, itemId: item.itemId }))),
    ...(content.customSections ?? []).flatMap(section => hidden.has(section.sectionId) || hidden.has(`custom:${section.sectionId}`) || hidden.has("customSections") ? [] : section.items.map(item => ({ kind: "item" as const, category: "customSections" as const, sectionId: section.sectionId, itemId: item.itemId }))),
  ];
}

type RunnerGateway = Pick<BusinessGateway, "createAssemblyDraft" | "getAssemblyTask" | "configureAssemblyTask" | "confirmAssemblySource" | "validateAssemblyTask" | "commitAssemblyTask" | "get">;
export interface AssemblyRunnerSnapshot {
  task: AssemblyTaskPayload;
  status: "draft-saving" | "draft-saved" | "validating" | "saving" | "saved" | "failed" | "source-changed" | "cancelled";
  dirty: boolean;
  error: string | null;
}

/** UI orchestration only. Every persisted value is the upstream generated task.
 * Mutations share one CAS queue; a commit stays outside it so input/cancel can
 * abort its transaction immediately. No HTTP/AI or database table access. */
export class AssemblyRunner {
  private task: AssemblyTaskPayload;
  private state: AssemblyRunnerSnapshot;
  private listeners = new Set<(state: AssemblyRunnerSnapshot) => void>();
  private queue: Promise<void> = Promise.resolve();
  private failedPatch: AssemblyTaskPatch | null = null;
  private pending = 0;
  private epoch = 0;
  private disposed = false;
  private run: Promise<void> | null = null;
  private controller: AbortController | null = null;
  private confirmedRevision: number | null = null;

  private constructor(private gateway: RunnerGateway, task: AssemblyTaskPayload) {
    this.task = task;
    this.state = { task, dirty: false, error: null, status: task.stage === "completed" ? "saved" : task.stage === "cancelled" ? "cancelled" : "draft-saved" };
  }
  static async open(gateway: RunnerGateway, taskId?: string): Promise<AssemblyRunner> {
    const task = taskId ? await gateway.getAssemblyTask(taskId) : await gateway.createAssemblyDraft();
    if (!task) throw new Error("组装草稿不存在，请返回简历库重新创建");
    if (task.expiresAt <= new Date().toISOString()) throw new Error("组装草稿已过期，请返回简历库重新创建");
    return new AssemblyRunner(gateway, task);
  }
  get snapshot(): AssemblyRunnerSnapshot { return structuredClone(this.state); }
  subscribe(listener: (state: AssemblyRunnerSnapshot) => void): () => void {
    this.listeners.add(listener); listener(this.snapshot); return () => { this.listeners.delete(listener); };
  }
  private emit(update: Partial<Omit<AssemblyRunnerSnapshot, "task">> = {}): void {
    this.state = { ...this.state, ...update, task: this.task };
    if (!this.disposed) for (const listener of this.listeners) listener(this.snapshot);
  }
  private enqueue(operation: () => Promise<void>): Promise<void> {
    const work = this.queue.then(operation);
    this.queue = work.catch(() => undefined);
    return work;
  }
  private invalidate(): number { this.controller?.abort(); this.confirmedRevision = null; return ++this.epoch; }
  invalidateRun(): void { this.invalidate(); }

  /** Failures resolve into persistent UI error state and keep the exact failed patch. */
  update(patch: AssemblyTaskPatch): Promise<void> {
    // The aborted transaction must finish rolling back before the next CAS.
    // Waiting only in the commit phase avoids waiting on a run's draft queue.
    const interruptedCommit = this.state.status === "saving" ? this.run : null;
    const revision = this.invalidate(); const captured = structuredClone(patch);
    this.pending++; this.emit({ dirty: true, status: "draft-saving", error: null });
    return this.enqueue(async () => {
      if (interruptedCommit) await interruptedCommit;
      const input = { ...this.failedPatch, ...captured };
      try {
        this.task = await this.gateway.configureAssemblyTask(this.task.taskId, input, this.task.updatedAt);
        this.failedPatch = null;
      } catch (error) {
        this.failedPatch = input;
        if (revision === this.epoch) this.emit({ status: "failed", error: `草稿保存失败，输入仍在页面中：${message(error)}` });
      } finally {
        this.pending--;
        const dirty = this.pending > 0 || this.failedPatch !== null;
        if (revision === this.epoch) this.emit({ dirty, ...(dirty ? {} : { status: "draft-saved", error: null }) });
      }
    });
  }
  retryDraft(): Promise<void> { return this.update(this.failedPatch ?? {}); }
  async flush(): Promise<void> { await this.queue; }
  async checkSource(): Promise<void> {
    if (!this.task.source || this.task.stage === "completed") return;
    try { await this.sourceRevision(); }
    catch (error) { if (!(error instanceof SourceChoiceRequired)) this.emit({ status: "failed", error: message(error) }); }
  }

  private async sourceRevision(): Promise<number> {
    if (!this.task.source) throw new Error("请选择来源母版");
    const source = await this.gateway.get("resumes", this.task.source.resumeId);
    if (!source) throw new Error("来源母版已删除。草稿快照仍保留，请选择其他母版");
    if (source.meta.archivedAt !== null) throw new Error("来源母版已归档，请恢复母版或选择其他母版");
    const captured = this.task.source.sourceResumeVersion;
    if (source.meta.revision !== captured && this.confirmedRevision !== source.meta.revision) {
      this.emit({ status: "source-changed", error: "来源母版已更新。请选择继续原快照，或重新载入并重选内容。" });
      throw new SourceChoiceRequired();
    }
    return source.meta.revision;
  }

  async useCapturedSource(): Promise<void> {
    const revision = this.invalidate();
    await this.enqueue(async () => {
      try {
        const source = this.task.source && await this.gateway.get("resumes", this.task.source.resumeId);
        if (!source || source.meta.archivedAt !== null) throw new Error("来源母版已删除或归档，不能继续保存");
        this.task = await this.gateway.confirmAssemblySource(this.task.taskId, "use-captured", this.task.updatedAt);
        if (revision !== this.epoch) return;
        this.confirmedRevision = source.meta.revision;
        this.emit({ status: "draft-saved", error: null });
      } catch (error) { if (revision === this.epoch) this.emit({ status: "failed", error: message(error) }); }
    });
  }
  async reloadSource(): Promise<void> {
    const sourceId = this.task.source?.resumeId;
    if (sourceId) await this.update({ sourceResumeId: sourceId, selectedItems: [], includeSummary: false });
  }

  /** Repeated clicks share one run; saving retries reuse the validated result. */
  generateFacts(): Promise<void> {
    if (this.run) return this.run;
    if (this.task.stage === "completed") { this.emit({ status: "saved" }); return Promise.resolve(); }
    const revision = this.epoch; const controller = new AbortController(); this.controller = controller;
    const active = () => !this.disposed && revision === this.epoch && !controller.signal.aborted;
    const work = (async () => {
      try {
        await this.flush(); if (!active()) return;
        if (this.failedPatch || this.pending) throw new Error("请先重试保存草稿，再生成简历");
        if (!this.task.name?.trim() || this.task.name.trim().length > 200) throw new Error("请填写 1–200 字的简历名称");
        if (!this.task.selection?.items.length) throw new Error("请至少选择一个非基本信息内容条目");
        const confirmedSourceRevision = await this.sourceRevision(); if (!active()) return;
        if (this.task.stage !== "saving" || !this.task.validatedResult) {
          this.emit({ status: "validating", error: null });
          await this.enqueue(async () => {
            if (!active()) return;
            this.task = await this.gateway.validateAssemblyTask(this.task.taskId, this.task.updatedAt);
          });
        }
        if (!active()) return;
        this.emit({ status: "saving", error: null });
        const task = this.task;
        await this.gateway.commitAssemblyTask({ taskId: task.taskId, resultId: task.resultId, snapshotId: task.snapshotId, inputRevision: task.inputRevision, expectedUpdatedAt: task.updatedAt, confirmedSourceRevision, signal: controller.signal });
        if (!active()) return;
        const completed = await this.gateway.getAssemblyTask(task.taskId);
        if (!active()) return;
        if (!completed || completed.stage !== "completed") throw new Error("保存状态尚未确认，请重试");
        this.task = completed; this.emit({ status: "saved", dirty: false, error: null });
      } catch (error) {
        if (!active() || error instanceof SourceChoiceRequired) return;
        this.emit({ status: "failed", error: `生成保存未完成，名称和选择仍保留：${message(error)}` });
      }
    })();
    this.run = work;
    void work.finally(() => { if (this.run === work) this.run = null; if (this.controller === controller) this.controller = null; });
    return work;
  }

  /** Cancel this run, retaining a retryable draft and the same task/result IDs. */
  async cancelRun(): Promise<void> { await this.update({}); this.emit({ status: "cancelled" }); }
  dispose(): void { this.disposed = true; this.invalidate(); this.listeners.clear(); }
}
class SourceChoiceRequired extends Error {}
function message(error: unknown): string { return error instanceof Error ? error.message : "本地写入失败"; }
