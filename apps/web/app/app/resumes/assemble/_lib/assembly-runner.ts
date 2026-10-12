import type { ResumeContent, ResumePresentation, ResumeAssemblyItemLocator } from "@jdlens/contract-client/generated/current";
import type { AssemblyTaskPayload, AssemblyTaskPatch, BusinessGateway } from "@jdlens/local-data";
import { prepareAssemblyRewrite } from "@jdlens/domain";
import { validateCurrentSchema } from "@jdlens/contract-client";
import { assemblyAiError, prepareSuggestions, validateSuggestions, type AssemblyAiSession, type SuggestionResult } from "./assembly-ai";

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

type RunnerGateway = Pick<BusinessGateway, "createAssemblyDraft" | "getAssemblyTask" | "configureAssemblyTask" | "confirmAssemblySource" | "startAssemblyRequest" | "validateAssemblyTask" | "commitAssemblyTask" | "get">;
export interface AssemblyRunnerSnapshot {
  task: AssemblyTaskPayload;
  status: "draft-saving" | "draft-saved" | "suggesting" | "generating" | "validating" | "saving" | "saved" | "failed" | "source-changed" | "cancelled";
  dirty: boolean;
  error: string | null;
  suggestions: SuggestionResult["suggestions"];
  notices: string[];
  retryMode: "facts" | "direction" | "suggestions" | null;
}

/** UI orchestration only. Every persisted value is the upstream generated task.
 * Mutations share one CAS queue; a commit stays outside it so input/cancel can
 * abort its transaction immediately. Provider IO uses the generated client;
 * persistence uses only the formal gateway, with no database table access. */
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
  private runEpoch = -1;
  private runKind = "";
  private commitWork: Promise<void> | null = null;
  private controller: AbortController | null = null;
  private confirmedRevision: number | null = null;

  private constructor(private gateway: RunnerGateway, task: AssemblyTaskPayload) {
    this.task = task;
    const interrupted = task.stage === "generating" || task.stage === "validating";
    this.state = { task, dirty: false, error: interrupted ? "上次 AI 生成已中断，草稿保留。请主动重试或按原文生成。" : task.stage === "saving" ? "上次保存尚未完成，已验证草稿可直接重试保存。" : null, status: task.stage === "completed" ? "saved" : task.stage === "cancelled" ? "cancelled" : interrupted || task.stage === "saving" ? "failed" : "draft-saved", suggestions: [], notices: [], retryMode: task.method === "direction-ai" ? "direction" : "facts" };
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
  private invalidate(clearConfirmation = true): number { this.controller?.abort(); if (clearConfirmation) this.confirmedRevision = null; return ++this.epoch; }
  invalidateRun(): void { if (this.task.stage === "completed") return; this.invalidate(); this.emit({ status: "cancelled", suggestions: [], notices: [], error: null }); }

  /** Failures resolve into persistent UI error state and keep the exact failed patch. */
  update(patch: AssemblyTaskPatch): Promise<void> {
    // The aborted transaction must finish rolling back before the next CAS.
    // Waiting only in the commit phase avoids waiting on a run's draft queue.
    const interruptedCommit = this.commitWork;
    const revision = this.invalidate(); const captured = structuredClone(patch);
    this.pending++; this.emit({ dirty: true, status: "draft-saving", error: null, suggestions: [], notices: [] });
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
    const revision = this.epoch;
    try { await this.sourceRevision(); }
    catch (error) { if (revision !== this.epoch) return; this.invalidate(); this.emit({ suggestions: [], notices: [], ...(error instanceof SourceChoiceRequired ? {} : { status: "failed", error: message(error) }) }); }
  }

  private async sourceRevision(): Promise<number> {
    if (!this.task.source) throw new Error("请选择来源母版");
    const identity = this.task.source; const revision = this.epoch;
    const source = await this.gateway.get("resumes", identity.resumeId);
    if (revision !== this.epoch) throw new Error("Source check invalidated");
    if (!source) throw new SourceUnavailable("来源母版已删除。草稿快照仍保留，请选择其他母版");
    if (source.meta.archivedAt !== null) throw new SourceUnavailable("来源母版已归档，请恢复母版或选择其他母版");
    const captured = identity.sourceResumeVersion;
    if (source.meta.revision !== captured && this.confirmedRevision !== source.meta.revision) {
      this.emit({ status: "source-changed", error: "来源母版已更新。请选择继续原快照，或重新载入并重选内容。" });
      throw new SourceChoiceRequired();
    }
    return source.meta.revision;
  }

  async useCapturedSource(): Promise<void> {
    const interruptedCommit = this.commitWork;
    const revision = this.invalidate();
    await this.enqueue(async () => {
      try {
        if (interruptedCommit) await interruptedCommit;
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

  private launch(kind: string, mode: AssemblyRunnerSnapshot["retryMode"], operation: (active: () => boolean, signal: AbortSignal) => Promise<void>): Promise<void> {
    if (this.run && this.runEpoch === this.epoch && this.runKind === kind) return this.run;
    if (this.task.stage === "completed") { this.emit({ status: "saved" }); return Promise.resolve(); }
    const interruptedCommit = this.commitWork;
    const revision = this.invalidate(false); const controller = new AbortController(); this.controller = controller;
    this.runEpoch = revision; this.runKind = kind;
    this.emit({ error: null, suggestions: [], notices: [], retryMode: mode });
    const active = () => !this.disposed && revision === this.epoch && !controller.signal.aborted;
    const work = (async () => {
      try {
        if (interruptedCommit) await interruptedCommit;
        await this.flush(); if (!active()) return;
        if (this.failedPatch || this.pending) throw new Error("请先重试保存草稿，再生成简历");
        this.emit({ dirty: false });
        await operation(active, controller.signal);
      } catch (error) {
        if (!active() || error instanceof SourceChoiceRequired) return;
        this.emit({ status: "failed", error: error instanceof SourceUnavailable ? message(error) : mode === "facts" || kind === "save" ? `生成保存未完成，名称和选择仍保留：${message(error)}` : assemblyAiError(error) });
      }
    })();
    this.run = work;
    void work.finally(() => { if (this.run === work) this.run = null; if (this.controller === controller) this.controller = null; });
    return work;
  }

  private requireSelection(): void {
    if (!this.task.name?.trim() || this.task.name.trim().length > 200) throw new Error("请填写 1–200 字的简历名称");
    if (!this.task.selection?.items.length) throw new Error("请至少选择一个非基本信息内容条目");
  }

  private async save(active: () => boolean, signal: AbortSignal, confirmedSourceRevision: number): Promise<void> {
    if (!active()) return;
    this.emit({ status: "saving", error: null });
    const task = this.task;
    const work = (async () => {
      await this.gateway.commitAssemblyTask({ taskId: task.taskId, resultId: task.resultId, snapshotId: task.snapshotId, inputRevision: task.inputRevision, expectedUpdatedAt: task.updatedAt, confirmedSourceRevision, ...(task.method === "direction-ai" ? { requestId: task.request?.requestId } : {}), signal });
      if (!active()) return;
      const completed = await this.gateway.getAssemblyTask(task.taskId);
      if (!active()) return;
      if (!completed || completed.stage !== "completed") throw new Error("保存状态尚未确认，请重试");
      this.task = completed; this.emit({ status: "saved", dirty: false, error: null });
    })();
    // A non-rejecting rollback barrier lets new input/new runs proceed after
    // abort without waiting for a provider which ignores cancellation.
    const barrier = work.catch(() => undefined); this.commitWork = barrier;
    try { await work; } finally { if (this.commitWork === barrier) this.commitWork = null; }
  }

  /** Explicit facts authorization discards any AI exchange. No provider IO. */
  generateFacts(): Promise<void> {
    return this.launch("facts", "facts", async (active, signal) => {
        this.requireSelection();
        const confirmedSourceRevision = await this.sourceRevision(); if (!active()) return;
        if (this.task.method !== "facts") await this.enqueue(async () => {
          if (active()) this.task = await this.gateway.configureAssemblyTask(this.task.taskId, { method: "facts" }, this.task.updatedAt);
        });
        if (!active()) return;
        if (this.task.stage !== "saving" || !this.task.validatedResult) {
          this.emit({ status: "validating", error: null });
          await this.enqueue(async () => {
            if (!active()) return;
            this.task = await this.gateway.validateAssemblyTask(this.task.taskId, this.task.updatedAt);
          });
        }
        if (!active()) return;
        await this.save(active, signal, confirmedSourceRevision);
    });
  }

  generateDirection(session: AssemblyAiSession): Promise<void> {
    // Provider/config/client are fixed by the click before queue/network awaits.
    const provider = structuredClone(session.provider); const client = session.client;
    return this.launch("direction", "direction", async (active, signal) => {
      this.requireSelection();
      const confirmedSourceRevision = await this.sourceRevision(); if (!active()) return;
      await this.enqueue(async () => { if (active()) this.task = await this.gateway.configureAssemblyTask(this.task.taskId, { method: "direction-ai" }, this.task.updatedAt); });
      if (!active()) return;
      const task = this.task;
      if (!task.source || !task.sourceContentSnapshot || !task.sourcePresentationSnapshot || !task.direction || !task.selection) throw new Error("Incomplete direction inputs");
      const requestId = crypto.randomUUID(); const authorizedAt = new Date().toISOString();
      const request = prepareAssemblyRewrite({ sourceContent: task.sourceContentSnapshot, sourcePresentation: task.sourcePresentationSnapshot, selectedItems: task.selection.items.map(item => item.locator), includeSummary: task.selection.includeSummary, validator: validateCurrentSchema, newTargetId: () => crypto.randomUUID(), request: { mode: "rewrite", provider, outputLanguage: task.language === "en-US" ? "en-US" : "zh-CN", input: { assemblyTaskId: task.taskId, resultId: task.resultId, inputRevision: task.inputRevision, snapshotId: task.snapshotId, source: task.source, direction: task.direction } } });
      await this.enqueue(async () => { if (active()) this.task = await this.gateway.startAssemblyRequest(task.taskId, { requestId, retryOfRequestId: task.request?.requestId ?? null, requestSnapshot: request }, this.task.updatedAt); });
      if (!active()) return;
      this.emit({ status: "generating" });
      const response = await client.composeResume(request, { requestId, signal });
      if (!active()) return;
      // Reject misattributed envelopes even for an injected transport.
      if (response.requestId !== requestId || response.provider !== provider.providerId || response.model !== provider.model) throw new Error("AI exchange identity differs");
      this.emit({ status: "validating" });
      await this.enqueue(async () => {
        if (!active()) return;
        this.task = await this.gateway.validateAssemblyTask(task.taskId, this.task.updatedAt, { requestId, response: response.data, creationMeta: { method: "direction-ai", generatedAt: new Date().toISOString(), authorizedAt, providerId: provider.providerId, model: provider.model, promptVersion: response.promptVersion, requestId } });
      });
      if (!active()) return;
      const rewritten = new Set(response.data.proposals.map(proposal => proposal.targetId));
      const omitted = request.input.allowedTargets.filter(target => !rewritten.has(target.targetId)).length;
      this.emit({ notices: [...response.warnings, ...response.data.warnings].map(w => w.message).concat(response.data.missingQuestions.map(q => q.question), omitted ? [`${omitted} 个可选字段未提供表达，已保留原文。`] : []) });
      await this.save(active, signal, confirmedSourceRevision);
    });
  }

  getSuggestions(session: AssemblyAiSession): Promise<void> {
    const provider = structuredClone(session.provider); const client = session.client;
    return this.launch("suggestions", "suggestions", async (active, signal) => {
      await this.sourceRevision(); if (!active()) return;
      const request = prepareSuggestions(this.task, provider); const requestId = crypto.randomUUID();
      this.emit({ status: "suggesting" });
      const response = await client.composeResume(request, { requestId, signal });
      if (!active()) return;
      if (response.requestId !== requestId || response.provider !== provider.providerId || response.model !== provider.model) throw new Error("AI exchange identity differs");
      const result = validateSuggestions(request, response.data);
      this.emit({ status: "draft-saved", suggestions: result.suggestions, notices: [...response.warnings, ...result.warnings].map(w => w.message) });
    });
  }

  dismissSuggestions(): void { this.emit({ suggestions: [], notices: [] }); }
  acceptSuggestions(): Promise<void> {
    if (!this.state.suggestions.length) return Promise.resolve();
    return this.update({ selectedItems: this.state.suggestions.map(suggestion => suggestion.locator) });
  }

  /** Already validated expression retries only its stable atomic commit. */
  retrySave(): Promise<void> {
    return this.launch("save", this.task.method === "direction-ai" ? "direction" : "facts", async (active, signal) => {
      if (this.task.stage !== "saving" || !this.task.validatedResult) throw new Error("尚无完整已验证草稿，请重新生成");
      const confirmedSourceRevision = await this.sourceRevision(); if (active()) await this.save(active, signal, confirmedSourceRevision);
    });
  }

  /** Cancel this run, retaining a retryable draft and the same task/result IDs. */
  async cancelRun(): Promise<void> { const revision = this.epoch + 1; await this.update({}); if (revision === this.epoch) this.emit({ status: "cancelled" }); }
  dispose(): void { this.disposed = true; this.invalidate(); this.listeners.clear(); }
}
class SourceChoiceRequired extends Error {}
class SourceUnavailable extends Error {}
function message(error: unknown): string { return error instanceof Error ? error.message : "本地写入失败"; }
