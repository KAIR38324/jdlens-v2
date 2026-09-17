import { AtsTemplate } from "./templates/AtsTemplate";
import { EngineeringTemplate } from "./templates/EngineeringTemplate";
import { ConsultingTemplate } from "./templates/ConsultingTemplate";
import { CampusAcademicTemplate } from "./templates/CampusAcademicTemplate";
import { CreativeProductTemplate } from "./templates/CreativeProductTemplate";
import { InternationalBilingualTemplate } from "./templates/InternationalBilingualTemplate";
import type { RenderModel } from "../_lib/render/model";

/** Warn once per unknown id instead of on every render. */
const warnedUnknownTemplates = new Set<string>();

function warnUnknownTemplate(id: string) {
  if (warnedUnknownTemplates.has(id)) return;
  warnedUnknownTemplates.add(id);
  console.warn(`[ResumePaper] 未知模板 "${id}"，已回退到 template-ats 渲染。`);
}

/**
 * Renders the template body for a known templateId. Unknown ids fall back to
 * the ATS single-column template with a console warning — never a crash.
 */
export function TemplateBody({ model }: { model: RenderModel }) {
  switch (model.templateId) {
    case "template-ats":
      return <AtsTemplate model={model} />;
    case "template-engineering":
      return <EngineeringTemplate model={model} />;
    case "template-consulting":
      return <ConsultingTemplate model={model} />;
    case "template-campus-academic":
      return <CampusAcademicTemplate model={model} />;
    case "template-creative-product":
      return <CreativeProductTemplate model={model} />;
    case "template-international-bilingual":
      return <InternationalBilingualTemplate model={model} />;
    default:
      warnUnknownTemplate(model.templateId);
      return <AtsTemplate model={model} />;
  }
}

/** A4 / Letter dimensions in mm (CSS-native units, exact for print). */
const PAPER_MM = {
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
      className={`resume-page bg-white ${className}`}
      data-paper={model.paper}
      style={{
        width: `${paper.width}mm`,
        ...(mode === "page" ? { height: `${paper.height}mm`, overflow: "hidden" } : {}),
        padding: "14mm 16mm",
        fontSize: "3.4mm",
        boxSizing: "border-box",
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
