import { FALLBACK_COMPONENT, TEMPLATE_COMPONENTS } from "./templates/registry";
import {
  isLegacyTemplateId,
  isOfficialTemplateId,
  resolveTemplateId,
} from "../_lib/templates";
import type { RenderModel } from "../_lib/render/model";
import { appearanceAttributes, appearanceStyle } from "../_lib/render/appearance";

/** Warn once per unknown id instead of on every render. */
const warnedUnknownTemplates = new Set<string>();

function warnUnknownTemplate(id: string) {
  if (warnedUnknownTemplates.has(id)) return;
  warnedUnknownTemplates.add(id);
  console.warn(`[ResumePaper] 未知模板 "${id}"，已回退到墨线 ATS（inkline-ats）渲染。`);
}

const notedLegacyTemplates = new Set<string>();

function noteLegacyTemplate(id: string, resolved: string) {
  if (notedLegacyTemplates.has(id)) return;
  notedLegacyTemplates.add(id);
  console.info(`[ResumePaper] 旧模板 ID "${id}" 经兼容映射渲染为 "${resolved}"；存储值未被修改。`);
}

/**
 * Renders the template body for any templateId (official / legacy / unknown).
 * Legacy ids resolve through the single compatibility map in _lib/templates;
 * unknown ids fall back to the default template with a console warning — never
 * a crash, never silent content loss.
 */
export function TemplateBody({ model }: { model: RenderModel }) {
  const resolved = resolveTemplateId(model.templateId);
  if (!isOfficialTemplateId(model.templateId)) {
    if (isLegacyTemplateId(model.templateId)) noteLegacyTemplate(model.templateId, resolved);
    else warnUnknownTemplate(model.templateId);
  }
  const Component = TEMPLATE_COMPONENTS[resolved] ?? FALLBACK_COMPONENT;
  return <Component model={model} />;
}

/** A4 / Letter dimensions in mm (CSS-native units, exact for print). */
export const PAPER_MM = {
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
} as const;

/**
 * One physical page of a resume at real paper width. This single component is
 * the render path for thumbnails, on-screen preview pages and print/PDF —
 * the three never diverge (F05: 预览与导出同一语义模型).
 *
 * mode "page": fixed paper height, overflow hidden (thumbnails, single-page
 * estimate). mode "flow": auto height, content flows and the browser
 * paginates at print time via @page + break-inside rules (preview/PDF).
 */
export function ResumePaper({
  model,
  scale = 1,
  mode = "page",
  className = "",
}: {
  model: RenderModel;
  /** CSS transform scale for thumbnails (does not affect layout). */
  scale?: number;
  mode?: "page" | "flow";
  className?: string;
}) {
  const paper = PAPER_MM[model.paper];
  const inner = (
    <div
      className={`resume-page resume-appearance bg-white ${className}`}
      {...appearanceAttributes(model.appearance)}
      data-paper={model.paper}
      style={{
        width: `${paper.width}mm`,
        ...(mode === "page" ? { height: `${paper.height}mm`, overflow: "hidden" } : {}),
        padding: model.appearance?.margin !== undefined ? `${model.appearance.margin}mm` : "14mm 16mm",
        fontSize: model.appearance?.fontSize !== undefined ? `${model.appearance.fontSize}pt` : "3.4mm",
        boxSizing: "border-box",
        ...appearanceStyle(model.appearance),
      }}
    >
      <TemplateBody model={model} />
    </div>
  );

  if (scale === 1) return inner;
  return (
    <div
      style={{
        width: `${paper.width * scale}mm`,
        height: `${paper.height * scale}mm`,
        overflow: "hidden",
      }}
      aria-hidden="true"
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {inner}
      </div>
    </div>
  );
}
