"use client";

import { SelectField } from "../../../../_components/fields/SelectField";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { WorkIcon } from "../../../../_components/WorkIcon";
import { SelectionMark } from "../../../../_components/SelectionMark";
import { validateSchema } from "@jdlens/contract-client";
import type { LayoutIssue, ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated";
import { isPaperLayoutReady, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import { ResumeThumbnail } from "../../../../_components/ResumeThumbnail";
import { ACCENT_COLORS, normalizeAppearance, PAPER_DATE_FORMATS, PAPER_STYLE_RANGES } from "../../../../_lib/render/appearance";
import type { RenderModel } from "../../../../_lib/render/model";
import type { ResumeLocation } from "../../../../_lib/render/paper-location";
import { atsRiskNotice, getTemplate, resolveTemplateId, SCENARIO_LABELS, templateMetaLine, TEMPLATES } from "../../../../_lib/templates";

const DENSITY_LABELS = { relaxed: "舒展", standard: "标准", compact: "紧凑" } as const;
const STYLE_KEYS = ["fontFamily", "density", "accentColor", "sidebarSide", "dateFormat", ...Object.keys(PAPER_STYLE_RANGES)];
type NumericStyle = keyof typeof PAPER_STYLE_RANGES;

function NumericStyleSelect({ setting, label, value, onChange }: {
  setting: NumericStyle;
  label: string;
  value: number | undefined;
  onChange: (setting: NumericStyle, value: string | number) => void;
}) {
  const { min, max, step, unit } = PAPER_STYLE_RANGES[setting];
  const options = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => Number((min + index * step).toFixed(2)));
  // Existing resumes can use values inside the range that predate these increments.
  if (value !== undefined && !options.includes(value)) options.push(value);
  options.sort((a, b) => a - b);
  return <label>{label}
    <SelectField aria-label={label} value={value ?? ""} onChange={event => onChange(setting, event.target.value === "" ? "" : Number(event.target.value))}>
      <option value="">模板默认</option>
      {options.map(option => <option key={option} value={option}>{option}{unit === "%" ? unit : ` ${unit}`}</option>)}
    </SelectField>
  </label>;
}

function pageStartLabel(model: RenderModel, location: ResumeLocation) {
  if (location.sectionId === "basics") return "基本信息";
  if (location.sectionId === "summary") return "个人总结";
  const section = model.sections.find(section => section.sectionId === location.sectionId);
  const entry = section?.entries.find(entry => entry.itemId === location.itemId);
  return entry?.title.trim() ? `${section?.title} · ${entry.title}` : section?.title;
}

export function StyleInspector({
  content, applied, appliedPaper, appliedLayout, value, model, layout, activePageStart, onLocatePageStart,
  trying, initialTab, onTabChange, onChange, onApply, onCancel, onClose, issues, onIssue, autoExpanded, onTemplateSelected,
}: {
  content: ResumeContent;
  applied: ResumePresentation;
  appliedPaper: RenderModel["paper"];
  appliedLayout: PaperLayoutInfo | null;
  value: ResumePresentation;
  model: RenderModel;
  layout: PaperLayoutInfo | null;
  activePageStart: number | undefined;
  onLocatePageStart: (page: number) => void;
  trying: boolean;
  initialTab: "templates" | "style";
  onTabChange: (tab: "templates" | "style") => void;
  onChange: (value: ResumePresentation) => void;
  autoExpanded: boolean;
  onTemplateSelected: () => void;
  onApply: () => void;
  onCancel: () => void;
  onClose: () => void;
  issues: LayoutIssue[];
  onIssue: (issue: LayoutIssue) => void;
}) {
  const [columnFilter, setColumnFilter] = useState("");
  const [scenarioFilter, setScenarioFilter] = useState("");
  const [atsFilter, setAtsFilter] = useState("");
  const appliedTemplate = getTemplate(applied.templateId);
  const observedTemplate = getTemplate(value.templateId);
  const templateNotice = observedTemplate ? atsRiskNotice(observedTemplate) : null;
  const filtered = TEMPLATES.filter(template =>
    (!columnFilter || String(template.columns) === columnFilter) &&
    (!scenarioFilter || template.scenarios.some(scenario => scenario === scenarioFilter)) &&
    (!atsFilter || template.atsRisk === atsFilter));
  const panelRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  const tabScroll = useRef({ templates: 0, style: 0 });
  const originalFocus = useRef<HTMLElement | null>(null);
  const expandedReturnFocus = useRef<HTMLElement | null>(null);
  const selectedTemplateCard = useRef<HTMLButtonElement | null>(null);
  const selectedTemplateScroll = useRef(0);
  const wasAutoExpanded = useRef(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useLayoutEffect(() => {
    originalFocus.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    return () => {
      const active = document.activeElement;
      if ((active === document.body || panel?.contains(active) || active === expandedReturnFocus.current) && originalFocus.current?.isConnected) {
        originalFocus.current.focus({ preventScroll: true });
      }
    };
  }, []);
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (bodyRef.current) bodyRef.current.scrollTop = tabScroll.current[initialTab];
    if (panel?.contains(document.activeElement) && document.activeElement?.closest(".rs2-design-tabs")) return;
    panel?.querySelector<HTMLElement>(initialTab === "templates" ? "[data-template-card], .rs2-template-filters select" : ".rs2-style-fields select")?.focus({ preventScroll: true });
  }, [initialTab]);
  useLayoutEffect(() => {
    const wasExpanded = wasAutoExpanded.current;
    wasAutoExpanded.current = autoExpanded;
    if (autoExpanded) {
      expandedReturnFocus.current = panelRef.current?.closest(".rs2-shell")?.querySelector<HTMLButtonElement>(".rs2-mobile-design[aria-expanded='true']") ?? null;
    } else if (wasExpanded) {
      if (bodyRef.current) bodyRef.current.scrollTop = selectedTemplateScroll.current;
      if (selectedTemplateCard.current?.isConnected && selectedTemplateCard.current.getClientRects().length) selectedTemplateCard.current.focus({ preventScroll: true });
      expandedReturnFocus.current = null;
    }
  }, [autoExpanded]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); closeRef.current(); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const appearance = normalizeAppearance(value.appearance);
  const sidebar = observedTemplate?.sidebar;
  const sidebarSide = appearance.sidebarSide ?? sidebar?.side;
  const sidebarWidth = appearance.sidebarWidth ?? sidebar?.width;
  const canSaveStyle = !trying || validateSchema("ResumePresentation", value).valid;
  const appliedPageCount = isPaperLayoutReady(appliedLayout) ? appliedLayout?.pageCount : undefined;
  const observedPageCount = isPaperLayoutReady(layout) ? layout?.pageCount : undefined;
  const pageDelta = appliedPageCount !== undefined && observedPageCount !== undefined ? observedPageCount - appliedPageCount : null;
  const pageStarts = layout?.pageStarts ?? [];
  const change = (key: string, input: string | number) => {
    const next = { ...value.appearance };
    if (input === "") delete next[key]; else next[key] = input;
    onChange({ ...value, appearance: next });
  };
  const showTab = (tab: typeof initialTab) => {
    if (tab === initialTab) return;
    tabScroll.current[initialTab] = bodyRef.current?.scrollTop ?? 0;
    onTabChange(tab);
  };
  const finishTrial = (action: () => void) => {
    action();
    if (autoExpanded) return;
    const panel = panelRef.current;
    const expanded = panel?.closest(".rs2-shell")?.querySelector<HTMLButtonElement>(".rs2-mobile-design[aria-expanded='true']");
    const tab = panel?.querySelector<HTMLButtonElement>(".rs2-design-tabs button[aria-pressed='true']");
    const target = [expanded, tab].find(button => button && !button.disabled && button.getClientRects().length > 0);
    expandedReturnFocus.current = target === expanded ? target ?? null : null;
    target?.focus({ preventScroll: true });
  };
  return <aside ref={panelRef} className="rs2-style-inspector" aria-label="样式快捷栏">
    <header>
      <div><h2>排版</h2>
        <div className="rs2-design-tabs" role="group" aria-label="排版选项">
          <button type="button" aria-pressed={initialTab === "templates"} aria-controls={bodyId} onClick={() => showTab("templates")}>
            <SelectionMark active={initialTab === "templates"} panelId={bodyId} />模板
          </button>
          <button type="button" aria-pressed={initialTab === "style"} aria-controls={bodyId} onClick={() => showTab("style")}>
            <SelectionMark active={initialTab === "style"} panelId={bodyId} />样式
          </button>
        </div>
      </div>
      {initialTab === "templates" && <span className="rs2-template-count" aria-live="polite" aria-atomic="true">{filtered.length} / {TEMPLATES.length} 款</span>}
      <button type="button" aria-label="关闭样式快捷栏" title="关闭排版" onClick={onClose}><WorkIcon name="close" /></button>
    </header>
    <div id={bodyId} ref={bodyRef} className="rs2-style-inspector__body">
      {initialTab === "templates" ? <section aria-label="可试穿的模板" className="rs2-design-options">
        <div className="rs2-template-filters">
          <label>栏数<SelectField aria-label="按栏数筛选模板" value={columnFilter} onChange={event => setColumnFilter(event.target.value)}><option value="">全部</option><option value="1">单栏</option><option value="2">双栏</option></SelectField></label>
          <label>用途<SelectField aria-label="按用途筛选模板" value={scenarioFilter} onChange={event => setScenarioFilter(event.target.value)}><option value="">全部</option>{Object.entries(SCENARIO_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</SelectField></label>
          <label>ATS 风险<SelectField aria-label="按 ATS 风险筛选模板" value={atsFilter} onChange={event => setAtsFilter(event.target.value)}><option value="">全部</option><option value="low">低风险</option><option value="medium">中等</option></SelectField></label>
        </div>
        {filtered.length === 0 ? <div className="rs2-template-empty"><p>没有符合条件的模板。</p><button type="button" onClick={() => { setColumnFilter(""); setScenarioFilter(""); setAtsFilter(""); }}>清除筛选</button></div> : null}
        <div className="rs2-template-grid">
          {filtered.map(template => <button key={template.id} type="button" data-template-card className="rs2-template-card" aria-label={`试穿${template.name}`} aria-pressed={resolveTemplateId(value.templateId) === template.id} onClick={event => { selectedTemplateCard.current = event.currentTarget; selectedTemplateScroll.current = bodyRef.current?.scrollTop ?? 0; onChange({ ...value, templateId: template.id }); onTemplateSelected(); }}>
            <span className="rs2-template-card__paper" aria-hidden="true"><ResumeThumbnail content={content} presentation={{ ...value, templateId: template.id }} /></span>
            <strong>{template.name}</strong>
            <span>{template.columns === 2 ? "双栏" : "单栏"} · {SCENARIO_LABELS[template.scenarios[0] ?? ""]}</span>
          </button>)}
        </div>
      </section> : <section aria-label="样式选项" className="rs2-design-options">
        <div className="rs2-style-groups">
          <fieldset className="rs2-style-fields">
            <legend>纸张与适页</legend>
            <label>纸张<SelectField aria-label="纸张" value={value.paper} onChange={event => onChange({ ...value, paper: event.target.value as "A4" | "Letter" })}><option value="A4">A4</option><option value="Letter">Letter</option></SelectField></label>
            <label>密度<SelectField aria-label="预览密度" value={appearance.density} onChange={event => change("density", event.target.value === "auto" ? "" : event.target.value)}>
              <option value="auto">{layout && observedPageCount ? `自动（当前${DENSITY_LABELS[layout.resolvedDensity]}）` : "自动"}</option>
              {Object.entries(DENSITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </SelectField></label>
            <NumericStyleSelect setting="margin" label="页边距" value={appearance.margin} onChange={change} />
          </fieldset>
          {sidebar && sidebarWidth !== undefined ? <fieldset className="rs2-style-fields">
            <legend>纸面分栏</legend>
            <div className="rs2-column-diagram" aria-hidden="true" data-side={sidebarSide} style={{
              gridTemplateColumns: sidebarSide === "left"
                ? `${sidebarWidth}% ${100 - sidebarWidth}%`
                : `${100 - sidebarWidth}% ${sidebarWidth}%`,
            }}><span>主栏</span><span>侧栏</span></div>
            <label>侧栏位置<SelectField value={appearance.sidebarSide ?? ""} onChange={event => change("sidebarSide", event.target.value)}>
              <option value="">模板默认（{sidebar.side === "left" ? "左侧" : "右侧"}）</option>
              <option value="left">左侧</option><option value="right">右侧</option>
            </SelectField></label>
            <NumericStyleSelect setting="sidebarWidth" label="侧栏宽度" value={appearance.sidebarWidth} onChange={change} />
          </fieldset> : null}
          {pageStarts.length ? <details className="rs2-page-starts">
            <summary>续页起点 <span className="rs2-template-count">{pageStarts.length} 页</span></summary>
            <ol aria-label="续页起始内容">
              {pageStarts.map(start => {
                const labels = start.locations.map(location => {
                  const label = pageStartLabel(model, location);
                  return label && location.lane ? `${location.lane === "main" ? "主栏" : "侧栏"} · ${label}` : label;
                }).filter(Boolean);
                return <li key={start.page}><button type="button" aria-label={`查看第 ${start.page} 页起始内容`} aria-pressed={activePageStart === start.page} onClick={() => onLocatePageStart(start.page)}>
                  <span>第 {start.page} 页</span>
                  <span>{labels.length ? labels.map((label, index) => <span key={index}>{label}</span>) : "查看纸面"}</span>
                </button></li>;
              })}
            </ol>
          </details> : null}
          <fieldset className="rs2-style-fields">
            <legend>文字与间距</legend>
            <label>字体<SelectField aria-label="字体" value={appearance.fontFamily} onChange={event => change("fontFamily", event.target.value === "template" ? "" : event.target.value)}><option value="template">模板默认</option><option value="noto-sans-sc">思源黑体</option></SelectField></label>
            <label>日期写法<SelectField value={appearance.dateFormat ?? ""} onChange={event => change("dateFormat", event.target.value)}>
              <option value="">模板默认</option>
              {PAPER_DATE_FORMATS.map(format => <option key={format.value} value={format.value}>{format.example}</option>)}
            </SelectField></label>
            <NumericStyleSelect setting="fontSize" label="字号" value={appearance.fontSize} onChange={change} />
            <NumericStyleSelect setting="lineHeight" label="行距" value={appearance.lineHeight} onChange={change} />
            <NumericStyleSelect setting="sectionSpacing" label="模块间距" value={appearance.sectionSpacing} onChange={change} />
            <label>主题色<SelectField aria-label="主题色" value={appearance.accentColor ?? ""} onChange={event => change("accentColor", event.target.value)}><option value="">模板默认</option>{ACCENT_COLORS.map((color, index) => <option key={color} value={color}>{["墨黑", "靛蓝", "松绿", "棕褐", "深紫"][index]}</option>)}</SelectField></label>
          </fieldset>
          <button type="button" className="rs2-style-reset" disabled={!STYLE_KEYS.some(key => Object.hasOwn(value.appearance, key))} onClick={() => {
            const next = { ...value.appearance };
            for (const key of STYLE_KEYS) delete next[key];
            onChange({ ...value, appearance: next });
          }}>恢复模板样式</button>
        </div>
      </section>}
      <details><summary>版式检查 · {issues.length}</summary>{issues.length ? issues.map(issue => <button className="rs2-issue" type="button" key={issue.issueId} onClick={() => onIssue(issue)}>{issue.severity === "blocking" ? "阻断：" : "提示："}{issue.message}</button>) : <p>未发现版式问题。</p>}</details>
    </div>
    <footer>
      <div className="rs2-paper-comparison" data-trying={trying || undefined} aria-label="纸张与页数对比" role="group">
        <div><span className="rs2-design-label">已应用</span><strong>{appliedTemplate?.name ?? applied.templateId}</strong><span data-testid="applied-page-count">{appliedPaper} · {appliedPageCount ? `${appliedPageCount} 页` : "页数待核对"}</span></div>
        {trying ? <div data-candidate role="status" aria-label="试穿页数"><span className="rs2-design-label rs2-design-label--candidate">正在试穿</span><strong>{observedTemplate?.name ?? value.templateId}</strong><span data-testid="trial-page-count">{model.paper} · {observedPageCount ? `${observedPageCount} 页` : layout?.error ? "渲染失败" : "正在核对页数"}</span></div> : null}
      </div>
      {trying && pageDelta !== null ? <p className="rs2-page-delta">{pageDelta === 0 ? "试穿前后页数相同" : `比已应用${pageDelta > 0 ? "多" : "少"} ${Math.abs(pageDelta)} 页`}</p> : null}
      {observedTemplate ? <details className="rs2-design-details"><summary>版式说明</summary><p>{templateMetaLine(observedTemplate)}</p><p>{observedTemplate.fitNote}</p>{templateNotice ? <p>{templateNotice}</p> : null}</details> : null}
      {!canSaveStyle ? <p className="text-xs text-ink-soft" role="status">当前排版设置超出此简历可保存的范围，请减少自定义设置后再应用。</p> : null}
      <div><button type="button" onClick={() => finishTrial(onCancel)} disabled={!trying}>取消试穿</button><button type="button" className="jd-btn jd-btn--primary" onClick={() => finishTrial(onApply)} disabled={!trying || !observedPageCount || !canSaveStyle}>应用样式</button></div>
    </footer>
  </aside>;
}
