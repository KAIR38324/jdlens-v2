"use client";

import { SelectField } from "../../../_components/fields/SelectField";
import { SuggestionField } from "../../../_components/fields/SuggestionField";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Resume, ResumeAssemblyItemLocator, ResumeContent } from "@jdlens/contract-client/generated/current";
import { hiddenResumeSectionIds } from "@jdlens/domain";
import type { BusinessGateway, ProviderConfigMasked } from "@jdlens/local-data";
import { AI_CONFIG_CHANGED_EVENT, getBusinessGateway } from "../../../_lib/runtime";
import { ASSEMBLY_CATEGORIES, AssemblyRunner, locatorKey, visibleAssemblyItems, type AssemblyRunnerSnapshot } from "../_lib/assembly-runner";
import { assemblySource } from "../_lib/assembly-source";
import { WorkIcon } from "../../../_components/WorkIcon";
import { CollectionHeader } from "../../../_components/CollectionChrome";
import { inputClassName } from "../../../_components/Field";
import { assemblyAiAccess, suggestionEvidenceQuote, type AssemblyAiAccess } from "../_lib/assembly-ai";

const label = { work: "工作经历", projects: "项目经历", education: "教育经历", skills: "技能", certifications: "证书", awards: "奖项", languages: "语言", customSections: "自定义内容" };
const input = inputClassName;
const button = "jd-btn jd-btn--secondary";
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const FUNCTIONS = ["技术研发", "产品 / 设计", "市场 / 运营", "销售 / 客户", "职能 / 支持", "数据 / 研究", "其他 / 自定义"];
type Card = NonNullable<ResumeContent["work"]>[number];

export function AssemblyClient({ gateway: injected, taskId, sourceId, ai: injectedAi }: { gateway?: BusinessGateway; taskId?: string; sourceId?: string; ai?: AssemblyAiAccess }) {
  const gatewayRef = useRef<BusinessGateway | null>(null);
  const gateway = (gatewayRef.current ??= injected ?? getBusinessGateway());
  const runnerRef = useRef<AssemblyRunner | null>(null);
  const initRef = useRef<Promise<AssemblyRunner> | null>(null);
  const subscriptionRef = useRef<(() => void) | null>(null);
  const currentTaskRef = useRef(taskId);
  const [state, setState] = useState<AssemblyRunnerSnapshot | null>(null);
  const [sources, setSources] = useState<Resume[]>([]);
  const [sourcesLoaded, setSourcesLoaded] = useState(false);
  const aiRef = useRef<AssemblyAiAccess | null>(null);
  const ai = (aiRef.current ??= injectedAi ?? assemblyAiAccess());
  const [configs, setConfigs] = useState<ProviderConfigMasked[]>([]);
  const [configId, setConfigId] = useState("");
  const configRef = useRef<ProviderConfigMasked | undefined>(undefined);
  configRef.current = configs.find(config => config.id === configId);
  const [fatal, setFatal] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<ResumeAssemblyItemLocator[]>([]);
  const selectedRef = useRef(selected); selectedRef.current = selected;
  const [summary, setSummary] = useState(false);
  const [direction, setDirection] = useState({ functionCategory: "", role: "", industry: "" });
  const [partialDirty, setPartialDirty] = useState(false);
  const [invalidName, setInvalidName] = useState(false);
  const protectedRef = useRef(false);
  const lifecycleRef = useRef(0);
  protectedRef.current = !!state && (state.dirty || ["saving", "validating", "generating", "suggesting"].includes(state.status) || partialDirty || invalidName);
  const hydrate = (runner: AssemblyRunner) => {
    const task = runner.snapshot.task;
    setName(task.name ?? ""); setSelected(task.selection?.items.map(i => i.locator) ?? []); setSummary(task.selection?.includeSummary ?? false);
    setDirection({ functionCategory: task.direction?.functionCategory ?? "", role: task.direction?.role ?? "", industry: task.direction?.industry ?? "" });
    setPartialDirty(false); setInvalidName(false);
  };

  useEffect(() => {
    let alive = true; let unsubscribe: (() => void) | undefined;
    initRef.current ??= (async () => {
      if (taskId && !uuid.test(taskId)) throw new Error("组装草稿地址无效");
      if (sourceId && !uuid.test(sourceId)) throw new Error("来源母版地址无效");
      const runner = await AssemblyRunner.open(gateway, taskId);
      if (!taskId && sourceId) {
        if (!uuid.test(sourceId)) throw new Error("来源母版地址无效");
        const raw = await gateway.get("resumes", sourceId);
        if (!raw || raw.meta.archivedAt !== null) throw new Error("来源母版不存在或已归档，请返回简历库重新选择");
        const source = assemblySource(raw);
        await runner.update({ sourceResumeId: sourceId, selectedItems: visibleAssemblyItems(source.content, source.presentation), includeSummary: !!source.content.basics.summary && !source.presentation.hiddenSections.includes("summary") });
      }
      return runner;
    })();
    void initRef.current.then(async runner => {
      if (!alive) return;
      runnerRef.current = runner; currentTaskRef.current = runner.snapshot.task.taskId;
      hydrate(runner); unsubscribe = runner.subscribe(setState); subscriptionRef.current = unsubscribe;
      const list = await gateway.listAssemblySources(); if (alive) { setSources(list.map(assemblySource)); setSourcesLoaded(true); }
      if (!injected && alive) window.history.replaceState(window.history.state, "", `/app/resumes/assemble?task=${runner.snapshot.task.taskId}`);
      if (alive) await runner.checkSource();
    }).catch(error => { if (alive) setFatal(error instanceof Error ? error.message : "无法载入组装草稿"); });
    return () => { alive = false; unsubscribe?.(); /* Strict Mode may reuse the initialization promise. */ };
  }, [gateway, taskId, sourceId, injected]);

  useEffect(() => {
    const check = () => { void runnerRef.current?.checkSource(); void gateway.listAssemblySources().then(list => setSources(list.map(assemblySource))).catch(() => undefined); };
    const off = gateway.subscribeBroadcast?.(event => { if (event.kind === "entity-revision" && event.collection === "resumes") check(); });
    window.addEventListener("focus", check);
    return () => { off?.(); window.removeEventListener("focus", check); };
  }, [gateway]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const list = await ai.listConfigs();
      if (!alive) return;
      const current = configRef.current;
      const fresh = list.find(config => config.id === current?.id);
      if (current && (!fresh || fresh.updatedAt !== current.updatedAt || fresh.model !== current.model || fresh.baseUrl !== current.baseUrl || fresh.providerId !== current.providerId)) runnerRef.current?.invalidateRun();
      setConfigs(list);
      setConfigId(id => list.some(config => config.id === id) ? id : (list.find(config => config.isDefault) ?? list[0])?.id ?? "");
    };
    const focus = () => { void load().catch(() => { if (alive) setConfigs([]); }); };
    const changed = () => { runnerRef.current?.invalidateRun(); focus(); };
    void load().catch(() => { if (alive) setConfigs([]); });
    window.addEventListener(AI_CONFIG_CHANGED_EVENT, changed); window.addEventListener("focus", focus);
    return () => { alive = false; window.removeEventListener(AI_CONFIG_CHANGED_EVENT, changed); window.removeEventListener("focus", focus); };
  }, [ai]);

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    let confirmedLink = false;
    const beforeUnload = (event: BeforeUnloadEvent) => { if (protectedRef.current) { event.preventDefault(); event.returnValue = ""; } };
    const click = (event: MouseEvent) => {
      if (!protectedRef.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.download) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (!window.confirm("草稿输入或保存尚未完成，离开将取消当前保存。确认离开？")) { event.preventDefault(); event.stopImmediatePropagation(); }
      else { confirmedLink = true; runnerRef.current?.dispose(); setTimeout(() => { confirmedLink = false; }, 0); }
    };
    const pagehide = () => runnerRef.current?.dispose();
    const pageshow = (event: PageTransitionEvent) => {
      if (!event.persisted || !currentTaskRef.current) return;
      void AssemblyRunner.open(gateway, currentTaskRef.current).then(runner => {
        subscriptionRef.current?.(); runnerRef.current = runner; initRef.current = Promise.resolve(runner);
        hydrate(runner); subscriptionRef.current = runner.subscribe(setState); void runner.checkSource();
      }).catch(error => setFatal(error instanceof Error ? error.message : "无法恢复组装草稿"));
    };
    // The Navigation API also covers browser traversal in supporting browsers.
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const navigate = (event: Event) => {
      if (!confirmedLink && protectedRef.current && event.cancelable) {
        if (!window.confirm("保存尚未完成，确认离开并取消当前保存？")) event.preventDefault();
        else runnerRef.current?.dispose();
      }
    };
    window.addEventListener("beforeunload", beforeUnload); document.addEventListener("click", click, true); window.addEventListener("pagehide", pagehide); window.addEventListener("pageshow", pageshow); navigation?.addEventListener("navigate", navigate);
    return () => { window.removeEventListener("beforeunload", beforeUnload); document.removeEventListener("click", click, true); window.removeEventListener("pagehide", pagehide); window.removeEventListener("pageshow", pageshow); navigation?.removeEventListener("navigate", navigate); queueMicrotask(() => { if (lifecycleRef.current === lifecycle) { runnerRef.current?.dispose(); void initRef.current?.then(runner => runner.dispose()); initRef.current = null; runnerRef.current = null; } }); };
  }, [gateway]);

  const update = (patch: Parameters<AssemblyRunner["update"]>[0]) => { void runnerRef.current?.update(patch); };
  const choose = (items: ResumeAssemblyItemLocator[]) => { selectedRef.current = items; setSelected(items); update({ selectedItems: items }); };
  const changeDirection = (field: keyof typeof direction, value: string) => {
    const next = { ...direction, [field]: value }; setDirection(next);
    const f = next.functionCategory.trim(); const r = next.role.trim(); const i = next.industry.trim();
    const full = !!f && !!r && f.length <= 120 && r.length <= 120 && i.length <= 120;
    setPartialDirty(!full && !!(f || r || i)); update({ direction: full ? { functionCategory: f, role: r, ...(i ? { industry: i } : {}) } : undefined });
  };
  const runAi = (mode: "suggestions" | "direction") => {
    const config = configRef.current;
    if (!config) return;
    const session = ai.capture(config);
    if (mode === "suggestions") void runnerRef.current?.getSuggestions(session);
    else void runnerRef.current?.generateDirection(session);
  };
  if (fatal) return <div className="jd-collection jd-resume-entry">
    <CollectionHeader title="组装自定义简历" back={<Link href="/app/resumes" className="jd-collection-back"><WorkIcon name="back" />返回简历库</Link>} />
    <p role="alert" className="jd-alert" data-tone="danger">{fatal}</p>
  </div>;
  if (!state) return <div className="jd-collection jd-resume-entry" aria-busy="true">
    <CollectionHeader title="组装自定义简历" back={<Link href="/app/resumes" className="jd-collection-back"><WorkIcon name="back" />返回简历库</Link>} />
    <p role="status" className="jd-material-panel">正在载入组装草稿…</p>
  </div>;
  const content = state.task.sourceContentSnapshot;
  const hidden = hiddenResumeSectionIds(content, state.task.sourcePresentationSnapshot?.hiddenSections ?? []);
  const chosen = new Set(selected.map(locatorKey));
  const saved = state.status === "saved";
  const generating = ["saving", "validating", "generating", "suggesting"].includes(state.status);
  const canAi = !saved && !!content && !!configRef.current?.hasApiKey && !!direction.functionCategory.trim() && !!direction.role.trim() && !partialDirty;
  const groups = content ? [
    ...ASSEMBLY_CATEGORIES.map(category => ({ id: category, title: label[category], items: (content[category] ?? []).map(item => ({ item, locator: { kind: "item" as const, category, itemId: item.itemId } })), hidden: hidden.has(category) })),
    ...(content.customSections ?? []).map(section => ({ id: section.sectionId, title: section.title, items: section.items.map(item => ({ item, locator: { kind: "item" as const, category: "customSections" as const, sectionId: section.sectionId, itemId: item.itemId } })), hidden: hidden.has(section.sectionId) })),
  ] : [];
  return <div className="jd-collection jd-workflow jd-resume-entry jd-assembly">
    <CollectionHeader title="组装自定义简历" detail="选择母版中的原文，保存为独立版本。"
      back={<Link href="/app/resumes" className="jd-collection-back"><WorkIcon name="back" />返回简历库</Link>} />
    <div className="jd-assembly__action"><p className="jd-assembly__selection">已选 {selected.length} 条 · {(!name.trim() || !content || selected.length === 0) && !saved ? "请填写名称、选择母版和至少一条内容后生成" : "按原文生成不调用 AI"}</p><button className="jd-btn jd-btn--primary" disabled={saved || generating || !content || !name.trim() || name.trim().length > 200 || selected.length === 0} onClick={() => { setPartialDirty(false); void runnerRef.current?.generateFacts(); }}>按原文生成并保存</button></div>
    <p role="status" className="jd-material-lead">{saved ? "自定义简历已保存" : state.status === "suggesting" ? "正在获取建议，当前勾选保持不变" : state.status === "generating" ? "正在按方向生成完整表达，尚未保存" : state.status === "validating" ? "正在校验整份事实与来源，尚未保存" : state.status === "saving" ? "正在保存独立版本，尚未完成" : state.status === "failed" ? "生成或保存尚未完成，输入已保留" : state.dirty || partialDirty || invalidName ? "当前输入尚未全部保存" : state.status === "cancelled" ? "当前生成已取消，草稿可继续使用" : "草稿已保存"}</p>
    {state.error && <div role="alert" className="jd-alert space-y-3" data-tone="danger"><p>{state.error}</p>{state.dirty && <button className={button} onClick={() => { void runnerRef.current?.retryDraft(); }}>重试保存草稿</button>}{state.status === "failed" && !state.dirty && (state.task.stage === "saving" && state.task.validatedResult ? <button className={button} onClick={() => { void runnerRef.current?.retrySave(); }}>重试保存已验证草稿</button> : state.retryMode === "direction" ? <button className={button} disabled={!canAi} onClick={() => runAi("direction")}>重试方向生成</button> : state.retryMode === "suggestions" ? <button className={button} disabled={!canAi} onClick={() => runAi("suggestions")}>重试内容建议</button> : <button className={button} onClick={() => { void runnerRef.current?.generateFacts(); }}>重试生成并保存</button>)}<p className="text-sm">也可以主动点击上方“按原文生成并保存”，保留所选原文。</p></div>}
    {state.status === "source-changed" && <div className="flex flex-wrap gap-2"><button className={button} onClick={() => { void runnerRef.current?.useCapturedSource(); }}>继续原快照</button><button className={button} onClick={() => { setSelected([]); selectedRef.current = []; setSummary(false); void runnerRef.current?.reloadSource(); }}>重新载入并重选</button></div>}
    {generating && <button className={button} onClick={() => { void runnerRef.current?.cancelRun(); }}>取消当前生成</button>}
    {state.notices.length > 0 && <section aria-label="生成提示" className="jd-material-panel"><h2 className="font-semibold">生成提示（不加入简历事实）</h2><ul className="list-disc space-y-2 pl-5">{state.notices.map((notice, index) => <li className="break-words" key={index}>{notice}</li>)}</ul></section>}
    {saved && <section className="jd-material-panel jd-material-saved space-y-3"><p>{state.task.name} · 生成方式：{state.task.validatedResult?.creationMeta.method === "direction-ai" ? "方向 AI" : "原文组装"}</p><div className="flex flex-wrap gap-4"><Link href={`/app/resumes/${state.task.resultId}/preview`}>查看</Link><Link href={`/app/resumes/${state.task.resultId}/edit`}>继续编辑</Link><Link href={`/app/resumes/${state.task.resultId}/preview`}>预览</Link><Link href={`/app/resumes/${state.task.resultId}/preview`}>导出 PDF</Link><Link href="/app/resumes">返回简历库</Link></div></section>}
    <fieldset role="presentation" disabled={saved} className="jd-assembly__fields">
      <div className="jd-material-panel jd-material-source">
      <label className="block space-y-1"><span>简历名称</span><input className={input} value={name} onChange={e => { const value = e.target.value; setName(value); const invalid = value.trim().length > 200; setInvalidName(invalid); if (invalid) runnerRef.current?.invalidateRun(); else update({ name: value.trim() }); }} /></label>{invalidName && <p role="alert">名称最多 200 字，超长输入仅保留在当前页面</p>}
      <label className="block space-y-1"><span>来源母版</span><SelectField className={input} value={state.task.source?.resumeId ?? ""} onChange={e => {
        const source = sources.find(s => s.meta.id === e.target.value); if (!source) return;
        const items = visibleAssemblyItems(source.content, source.presentation); const includeSummary = !!source.content.basics.summary && !source.presentation.hiddenSections.includes("summary");
        setSelected(items); selectedRef.current = items; setSummary(includeSummary); update({ sourceResumeId: source.meta.id, selectedItems: items, includeSummary });
      }}><option value="" disabled>请选择母版</option>{state.task.source && !sources.some(s => s.meta.id === state.task.source?.resumeId) && <option value={state.task.source.resumeId}>来源母版不可用（草稿快照保留）</option>}{sources.map(s => <option key={s.meta.id} value={s.meta.id}>{s.name}</option>)}</SelectField></label>
      <p className="text-sm text-ink-soft">切换母版会替换来源快照并重置为该母版默认可见内容；切换前的勾选不会沿用。</p>
      </div>
      {sourcesLoaded && sources.length === 0 && <div className="jd-material-panel"><p>暂无可选母版。请新建或导入母版，也可以在简历库恢复已归档母版。</p><div className="mt-2 flex flex-wrap gap-3"><Link className="underline" href="/app/resumes/new">新建母版</Link><Link className="underline" href="/app/resumes/import">导入文件</Link></div></div>}
      {content && <><section className="jd-material-panel"><h2 className="font-semibold">基本信息（自动复制）</h2><p className="text-sm">{content.basics.fullName} · {content.basics.email} · {content.basics.phone}</p><label className="mt-3 flex gap-2"><input type="checkbox" checked={summary} disabled={!content.basics.summary} onChange={e => { setSummary(e.target.checked); update({ includeSummary: e.target.checked }); }} />包含原文摘要{hidden.has("summary") ? "（母版中隐藏，可主动选择）" : ""}</label>{content.basics.summary && <details className="mt-2"><summary>展开摘要原文</summary><p className="whitespace-pre-wrap break-words">{content.basics.summary}</p></details>}</section>
      <p className="text-sm">已选 {selected.length} 条。至少选择一个非基本信息条目；无需补齐其他类别。</p>{groups.map(group => <fieldset key={group.id} aria-label={group.title} className="jd-material-panel"><legend className="px-1 font-semibold">{group.title}</legend><div className="mb-3 flex flex-wrap items-center gap-3"><span className="text-sm">已选 {group.items.filter(({ locator }) => chosen.has(locatorKey(locator))).length}/{group.items.length}</span>{group.hidden && <span className="text-sm text-ink-soft">母版中隐藏，可主动选择</span>}<button type="button" className={button} onClick={() => choose([...selectedRef.current.filter(i => !group.items.some(g => locatorKey(g.locator) === locatorKey(i))), ...group.items.map(i => i.locator)])}>全选</button><button type="button" className={button} onClick={() => choose(selectedRef.current.filter(i => !group.items.some(g => locatorKey(g.locator) === locatorKey(i))))}>清空</button></div>{group.items.length === 0 ? <p className="text-sm text-ink-soft">母版暂无此类内容</p> : <div className="space-y-3">{group.items.map(({ item, locator }) => <article key={locatorKey(locator)} className="jd-material-check"><label className="flex gap-3"><input type="checkbox" checked={chosen.has(locatorKey(locator))} onChange={e => choose(e.target.checked ? [...selectedRef.current, locator] : selectedRef.current.filter(i => locatorKey(i) !== locatorKey(locator)))} /><span className="min-w-0 break-words"><strong>{item.title}</strong>{item.subtitle && <span className="block text-sm">{item.subtitle}</span>}<span className="block text-sm text-ink-soft">{dates(item)} · {item.bullets.length} 条要点</span>{item.bullets[0] && <span className="mt-1 block line-clamp-2 whitespace-pre-wrap text-sm">{item.bullets[0]}</span>}</span></label><details className="mt-2"><summary className="cursor-pointer text-sm">展开原文</summary><OriginalCard item={item} /></details></article>)}</div>}</fieldset>)}</>}
      <details className="jd-material-panel"><summary><WorkIcon name="target" />可选目标方向</summary><div className="mt-3 grid gap-3 sm:grid-cols-3">{([["functionCategory", "职能大类"], ["role", "具体岗位"], ["industry", "行业（可选）"]] as const).map(([field, title]) => <label key={field}><span>{title}</span><SuggestionField className={input} value={direction[field]} maxLength={120} suggestions={field === "functionCategory" ? FUNCTIONS : undefined} onChange={e => changeDirection(field, e.target.value)} /></label>)}</div><p className="mt-2 text-sm text-ink-soft">可选择常见职能或自行填写。完整填写职能大类和具体岗位后才保存方向。部分输入仅保留在当前页面；按原文生成不会调用 AI 或改写内容。</p></details>
      <details className="jd-material-panel jd-material-ai"><summary><WorkIcon name="ai" />可选 AI 建议与表达</summary><div className="mt-3 space-y-4"><p className="text-sm">内容建议提供有原文证据的卡片选择理由；可忽略，采用前不改变勾选。方向表达只改写已选原文，经整份事实校验后自动保存独立版本，预览可跳过。</p><label className="block space-y-1"><span>本次 AI 配置</span><SelectField className={input} value={configId} onChange={e => { runnerRef.current?.invalidateRun(); setConfigId(e.target.value); }}><option value="" disabled>请选择 AI 配置</option>{configs.map(config => <option key={config.id} value={config.id}>{config.displayName} · {config.model}{config.hasApiKey ? "" : "（未配置 Key）"}</option>)}</SelectField></label>{(!configs.length || !configRef.current?.hasApiKey) && <p className="text-sm">AI 尚未配置。<Link className="underline" href="/app/settings?section=ai">前往 AI 设置</Link>，也可直接按原文生成。</p>}<p className="text-sm text-ink-soft">请先完整填写可选方向。只有点击以下按钮才发送本次所需内容；Key 仅通过请求头发送。</p><div className="flex flex-wrap gap-3"><button type="button" className={button} disabled={!canAi || state.status === "suggesting"} onClick={() => runAi("suggestions")}>获取内容建议</button><button type="button" className="jd-btn jd-btn--primary" disabled={!canAi || generating || !name.trim() || invalidName || selected.length === 0} onClick={() => runAi("direction")}>按方向生成并保存</button></div><p className="text-sm">原 JD 定制仍在匹配工作台逐项审核。</p></div></details>
      {state.suggestions.length > 0 && <section aria-label="内容选择建议" className="jd-material-panel jd-material-ai space-y-3"><h2 className="font-semibold">AI 内容建议</h2><p className="text-sm">采用将用建议条目替换当前勾选，摘要选择保持不变；你仍可自行增减。</p><ul className="space-y-3">{state.suggestions.map(suggestion => <li key={suggestion.suggestionId} className="jd-material-check space-y-2"><strong>{label[suggestion.locator.category]} · {groups.map(group => group.items.find(card => locatorKey(card.locator) === locatorKey(suggestion.locator))?.item.title).find(Boolean)}</strong><p className="whitespace-pre-wrap break-words">{suggestion.reason}</p>{suggestion.evidenceRefs.map((ref, index) => <blockquote className="whitespace-pre-wrap break-words border-l-2 border-hairline pl-3 text-sm" key={index}>母版原文证据：{content && suggestionEvidenceQuote(content, ref)}</blockquote>)}</li>)}</ul><div className="flex flex-wrap gap-3"><button type="button" className={button} onClick={() => { const items = state.suggestions.map(suggestion => suggestion.locator); setSelected(items); selectedRef.current = items; void runnerRef.current?.acceptSuggestions(); }}>采用选择建议</button><button type="button" className={button} onClick={() => runnerRef.current?.dismissSuggestions()}>忽略建议</button></div></section>}
    </fieldset>
  </div>;
}

export function dates(item: Card): string { const format = (date: NonNullable<Card["startDate"]>) => [date.year, date.month, date.day].filter(value => value !== undefined).join("-"); return [item.startDate ? format(item.startDate) : "", item.current ? "至今" : item.endDate ? format(item.endDate) : ""].filter(Boolean).join(" — "); }
export function OriginalCard({ item }: { item: Card }) { return <div className="mt-2 space-y-2 text-sm"><ul className="list-disc pl-5">{item.bullets.map((bullet, i) => <li key={i} className="whitespace-pre-wrap break-words">{bullet}</li>)}</ul>{item.keywords?.length ? <p>{item.keywords.join("、")}</p> : null}{Object.entries(item.details ?? {}).map(([key, value]) => <p key={key} className="whitespace-pre-wrap break-words">{key}：{typeof value === "string" ? value : JSON.stringify(value)}</p>)}</div>; }
