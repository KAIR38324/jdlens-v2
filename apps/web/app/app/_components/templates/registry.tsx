import type { ComponentType } from "react";
import type { RenderModel } from "../../_lib/render/model";
import { InklineAtsTemplate } from "./InklineAtsTemplate";
import { ClassicBalanceTemplate } from "./ClassicBalanceTemplate";
import { HanElegantTemplate } from "./HanElegantTemplate";
import { StackLedgerTemplate } from "./StackLedgerTemplate";
import { ArchBlueprintTemplate } from "./ArchBlueprintTemplate";
import { LeadVistaTemplate } from "./LeadVistaTemplate";
import { ConsultNarrativeTemplate } from "./ConsultNarrativeTemplate";
import { ProductCaseTemplate } from "./ProductCaseTemplate";
import { GrowthPulseTemplate } from "./GrowthPulseTemplate";
import { SalesCompassTemplate } from "./SalesCompassTemplate";
import { CampusOriginTemplate } from "./CampusOriginTemplate";
import { ScholarRecordTemplate } from "./ScholarRecordTemplate";
import { GlobalEnglishTemplate } from "./GlobalEnglishTemplate";
import { BilingualTwinTemplate } from "./BilingualTwinTemplate";
import { PortfolioFolioTemplate } from "./PortfolioFolioTemplate";
import { CHINESE_RESUME_COMPONENTS } from "./ChineseResumeTemplates";
import { DesignerPortfolioTemplate } from "./DesignerPortfolioTemplate";
import { DEFAULT_TEMPLATE_ID } from "../../_lib/templates";

/**
 * 正式模板 ID → 渲染组件的单一事实源。
 * 渲染路径先经 resolveTemplateId（_lib/templates.ts）把旧 ID 映射到正式 ID，
 * 再查本表；本表不维护任何旧 ID 别名，避免选择器与渲染路径漂移。
 */
export const TEMPLATE_COMPONENTS: Record<string, ComponentType<{ model: RenderModel }>> = {
  "inkline-ats": InklineAtsTemplate,
  "classic-balance": ClassicBalanceTemplate,
  "han-elegant": HanElegantTemplate,
  "stack-ledger": StackLedgerTemplate,
  "arch-blueprint": ArchBlueprintTemplate,
  "lead-vista": LeadVistaTemplate,
  "consult-narrative": ConsultNarrativeTemplate,
  "product-case": ProductCaseTemplate,
  "growth-pulse": GrowthPulseTemplate,
  "sales-compass": SalesCompassTemplate,
  "campus-origin": CampusOriginTemplate,
  "scholar-record": ScholarRecordTemplate,
  "global-english": GlobalEnglishTemplate,
  "bilingual-twin": BilingualTwinTemplate,
  "portfolio-folio": PortfolioFolioTemplate,
  ...CHINESE_RESUME_COMPONENTS,
  "designer-portfolio": DesignerPortfolioTemplate,
  "designer-portfolio-clay": DesignerPortfolioTemplate,
};

export const FALLBACK_COMPONENT = TEMPLATE_COMPONENTS[DEFAULT_TEMPLATE_ID]!;
