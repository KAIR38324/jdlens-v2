import { AtsTemplate } from "./templates/AtsTemplate";
import { EngineeringTemplate } from "./templates/EngineeringTemplate";
import type { RenderModel } from "../_lib/render/model";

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
      {model.templateId === "template-engineering" ? (
        <EngineeringTemplate model={model} />
      ) : (
        <AtsTemplate model={model} />
      )}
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
