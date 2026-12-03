"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { LayoutIssue, ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated";
import { ResumeThumbnail } from "../../../../_components/ResumeThumbnail";
import { ACCENT_COLORS, normalizeAppearance } from "../../../../_lib/render/appearance";
import { atsRiskNotice, getTemplate, resolveTemplateId, SCENARIO_LABELS, templateMetaLine, TEMPLATES } from "../../../../_lib/templates";

export function StyleInspector({ content, applied, value, trying, initialTab, onChange, onApply, onCancel, onClose, issues, onIssue }: {
  content: ResumeContent;
  applied: ResumePresentation;
  value: ResumePresentation;
  trying: boolean;
  initialTab: "templates" | "style";
  onChange: (value: ResumePresentation) => void;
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
  const originalFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useLayoutEffect(() => {
    originalFocus.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    return () => {
      const active = document.activeElement;
      if ((active === document.body || panel?.contains(active)) && originalFocus.current?.isConnected) {
        originalFocus.current.focus({ preventScroll: true });
      }
    };
  }, []);
  useLayoutEffect(() => {
    panelRef.current?.querySelector<HTMLElement>(initialTab === "templates" ? "[data-template-card], .rs2-template-filters select" : ".rs2-style-fields select")?.focus({ preventScroll: true });
  }, [initialTab]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); closeRef.current(); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const appearance = normalizeAppearance(value.appearance);
  const change = (key: string, input: string | number) => {
    const next = { ...value.appearance };
    if (input === "") delete next[key]; else next[key] = input;
    onChange({ ...value, appearance: next });
  };
  return <aside ref={panelRef} className="rs2-style-inspector" aria-label="样式快捷栏">
    <header><div><h2>{initialTab === "templates" ? "模板试穿" : "字体与排版"}</h2></div><button type="button" aria-label="关闭样式快捷栏" onClick={onClose}>关闭</button></header>
    <div className="rs2-style-inspector__body">
      <details open={initialTab === "templates"} key={`templates-${initialTab}`}>
        <summary>模板 <span className="rs2-template-count">{filtered.length} / {TEMPLATES.length}</span></summary>
        <div className="rs2-template-filters">
          <label>栏数<select aria-label="按栏数筛选模板" value={columnFilter} onChange={event => setColumnFilter(event.target.value)}><option value="">全部</option><option value="1">单栏</option><option value="2">双栏</option></select></label>
          <label>用途<select aria-label="按用途筛选模板" value={scenarioFilter} onChange={event => setScenarioFilter(event.target.value)}><option value="">全部</option>{Object.entries(SCENARIO_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>ATS 风险<select aria-label="按 ATS 风险筛选模板" value={atsFilter} onChange={event => setAtsFilter(event.target.value)}><option value="">全部</option><option value="low">低风险</option><option value="medium">中等</option></select></label>
        </div>
        {filtered.length === 0 ? <div className="rs2-template-empty"><p>没有符合条件的模板。</p><button type="button" onClick={() => { setColumnFilter(""); setScenarioFilter(""); setAtsFilter(""); }}>清除筛选</button></div> : null}
        <div className="rs2-template-grid">
          {filtered.map(template => <button key={template.id} type="button" data-template-card className="rs2-template-card" aria-label={`试穿${template.name}`} aria-pressed={resolveTemplateId(value.templateId) === template.id} onClick={() => onChange({ ...value, templateId: template.id })}>
            <span className="rs2-template-card__paper" aria-hidden="true"><ResumeThumbnail content={content} presentation={{ ...value, templateId: template.id }} /></span>
            <strong>{template.name}</strong>
            <span>{template.columns === 2 ? "双栏" : "单栏"} · {SCENARIO_LABELS[template.scenarios[0] ?? ""]}</span>
          </button>)}
        </div>
      </details>
      <details open={initialTab === "style"} key={`style-${initialTab}`}>
        <summary>字体与排版</summary>
        <div className="rs2-style-fields">
          <label>字体<select aria-label="字体" value={appearance.fontFamily} onChange={event => change("fontFamily", event.target.value)}><option value="template">模板默认字体</option><option value="noto-sans-sc">思源黑体 · 本地</option></select></label>
          <p>PDF 可嵌入思源黑体。作品集式模板默认用思源宋体排标题，也可切换为思源黑体。</p>
          <label>字号<select aria-label="字号" value={appearance.fontSize ?? ""} onChange={event => change("fontSize", event.target.value === "" ? "" : Number(event.target.value))}><option value="">模板默认</option>{[12, 13, 14, 16].map(value => <option key={value} value={value}>{value} pt</option>)}</select></label>
          <label>行距<select aria-label="行距" value={appearance.lineHeight ?? ""} onChange={event => change("lineHeight", event.target.value === "" ? "" : Number(event.target.value))}><option value="">模板默认</option>{[1.3, 1.5, 1.7, 2].map(value => <option key={value} value={value}>{value} 倍</option>)}</select></label>
          <label>模块间距<select aria-label="模块间距" value={appearance.sectionSpacing ?? ""} onChange={event => change("sectionSpacing", event.target.value === "" ? "" : Number(event.target.value))}><option value="">模板默认</option>{[0.6, 0.9, 1.2, 1.6].map(value => <option key={value} value={value}>{value} em</option>)}</select></label>
          <label>纸张<select aria-label="纸张" value={value.paper} onChange={event => onChange({ ...value, paper: event.target.value as "A4" | "Letter" })}><option>A4</option><option>Letter</option></select></label>
          <label>密度<select aria-label="预览密度" value={appearance.density} onChange={event => change("density", event.target.value)}><option value="auto">自动</option><option value="relaxed">舒展</option><option value="standard">标准</option><option value="compact">紧凑</option></select></label>
          <label>页边距<select aria-label="页边距" value={appearance.margin ?? ""} onChange={event => change("margin", event.target.value === "" ? "" : Number(event.target.value))}><option value="">模板默认</option>{[10, 14, 18, 22, 24].map(value => <option key={value} value={value}>{value} mm</option>)}</select></label>
          <label>主题色<select aria-label="主题色" value={appearance.accentColor ?? ""} onChange={event => change("accentColor", event.target.value)}><option value="">模板默认</option>{ACCENT_COLORS.map((color, index) => <option key={color} value={color}>{["墨黑", "靛蓝", "松绿", "棕褐", "深紫"][index]}</option>)}</select></label>
          <button type="button" onClick={() => {
            const next = { ...value.appearance };
            for (const key of ["fontFamily", "fontSize", "density", "lineHeight", "sectionSpacing", "margin", "accentColor"]) delete next[key];
            onChange({ ...value, appearance: next });
          }}>恢复模板样式</button>
        </div>
      </details>
      <details><summary>版式检查 · {issues.length}</summary>{issues.length ? issues.map(issue => <button className="rs2-issue" type="button" key={issue.issueId} onClick={() => onIssue(issue)}>{issue.severity === "blocking" ? "阻断：" : "提示："}{issue.message}</button>) : <p>未发现版式问题。</p>}</details>
    </div>
    <footer>
      <p><span className="rs2-design-label">已应用</span> {appliedTemplate?.name ?? applied.templateId}</p>
      {trying ? <p role="status"><span className="rs2-design-label rs2-design-label--candidate">正在试穿</span> {observedTemplate?.name ?? value.templateId} · {value.paper}</p> : null}
      {observedTemplate ? <details className="rs2-design-details"><summary>版式说明</summary><p>{templateMetaLine(observedTemplate)}</p><p>{observedTemplate.fitNote}</p>{templateNotice ? <p>{templateNotice}</p> : null}</details> : null}
      <div><button type="button" onClick={onCancel} disabled={!trying}>取消试穿</button><button type="button" className="jd-btn jd-btn--primary" onClick={onApply} disabled={!trying}>应用样式</button></div>
    </footer>
  </aside>;
}
