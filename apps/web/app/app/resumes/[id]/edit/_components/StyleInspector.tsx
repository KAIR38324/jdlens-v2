"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { LayoutIssue, ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated";
import { ResumeThumbnail } from "../../../../_components/ResumeThumbnail";
import { ACCENT_COLORS, normalizeAppearance } from "../../../../_lib/render/appearance";
import { resolveTemplateId, templateMetaLine, TEMPLATES } from "../../../../_lib/templates";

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
  const panelRef = useRef<HTMLElement>(null);
  const originalFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useLayoutEffect(() => {
    originalFocus.current = document.activeElement as HTMLElement | null;
    return () => { if (originalFocus.current?.isConnected) originalFocus.current.focus({ preventScroll: true }); };
  }, []);
  useLayoutEffect(() => {
    panelRef.current?.querySelector<HTMLElement>(initialTab === "templates" ? "[data-template-card]" : "select")?.focus({ preventScroll: true });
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
    <header><div><h2>样式快捷栏</h2><p>先试穿，满意后应用</p></div><button type="button" aria-label="关闭样式快捷栏" onClick={onClose}>关闭</button></header>
    <div className="rs2-style-inspector__body">
      <details open={initialTab === "templates"} key={`templates-${initialTab}`}>
        <summary>模板 · {TEMPLATES.length} 款</summary>
        <div className="rs2-template-grid">
          {TEMPLATES.map(template => <button key={template.id} type="button" data-template-card className="rs2-template-card" aria-label={`试穿${template.name}`} aria-pressed={resolveTemplateId(value.templateId) === template.id} onClick={() => onChange({ ...value, templateId: template.id })}>
            <span className="rs2-template-card__paper" aria-hidden="true"><ResumeThumbnail content={content} presentation={{ ...value, templateId: template.id }} /></span>
            <strong>{template.name}</strong>
            <span>{resolveTemplateId(applied.templateId) === template.id ? "已应用 · " : ""}{trying && resolveTemplateId(value.templateId) === template.id ? "试穿中 · " : ""}{template.columns} 栏</span>
            <span>{templateMetaLine(template)}</span><span>{template.fitNote}</span>
          </button>)}
        </div>
      </details>
      <details open={initialTab === "style"} key={`style-${initialTab}`}>
        <summary>字体与排版</summary>
        <div className="rs2-style-fields">
          <label>字体<select aria-label="字体" value={appearance.fontFamily} onChange={event => change("fontFamily", event.target.value)}><option value="template">模板默认字体</option><option value="noto-sans-sc">思源黑体 · 本地</option></select></label>
          <p>本地思源黑体含常规与粗体，PDF 可嵌入。模板默认的 PDF 也使用该家族；其他字体尚未提供。</p>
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
    <footer><p>{trying ? "试穿尚未保存，应用后可撤销。" : "当前为已应用样式。"}</p><div><button type="button" onClick={onCancel} disabled={!trying}>取消试穿</button><button type="button" className="jd-btn jd-btn--primary" onClick={onApply} disabled={!trying}>应用样式</button></div></footer>
  </aside>;
}
