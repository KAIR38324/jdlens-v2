/**
 * F06 正式模板注册表与旧 ID 兼容映射。
 *
 * - 生产选择器（创建向导 / 编辑器 / 只读预览）只展示 TEMPLATES 中的
 *   正式模板，元信息以 docs/design/resume-studio/TEMPLATE-CATALOG.md 为准；
 * - 现有简历保存的六个 template-* 旧 ID 通过 LEGACY_TEMPLATE_MAP 确定性映射
 *   到正式模板继续渲染（不崩溃、不丢内容）；存储值不被静默改写，切换模板
 *   是用户显式操作；
 * - 未知 ID 安全回退到 DEFAULT_TEMPLATE_ID 并给出可诊断警告；
 * - 兼容映射、正式注册项与渲染器组件映射的单一事实源：本文件提供 ID 层
 *   映射，templates/registry.tsx 以正式 ID 为键挂组件，渲染路径先
 *   resolveTemplateId 再查组件表，二者不各自维护别名。
 */
import type { TemplateDescriptor } from "@jdlens/contract-client/generated";
import type { SidebarSide } from "./render/appearance";

export interface ResumeTemplate extends TemplateDescriptor {
  /** Short, factual fit note shown in pickers (no marketing claims). */
  fitNote: string;
  /** 模板级主题色（DOM、打印与 PDF 共用的视觉 Token）。 */
  accent?: string;
  /** 本地排版字体；用户指定思源黑体时优先使用用户选择。 */
  localFonts?: "sans" | "serif-heading";
  /** 是否在每页页脚渲染「第 X 页 / 共 Y 页」（DOM 预览与打印路径）。 */
  pageFooter?: boolean;
  /** Visual defaults for templates with a main column and a distinct sidebar. */
  sidebar?: { side: SidebarSide; width: number };
}

const ZH_EN_MIXED: TemplateDescriptor["supportedLanguages"] = ["zh-CN", "en-US", "mixed"];
const CHINESE_PRESET_DEFAULTS: Pick<ResumeTemplate,
  "version" | "supportedLanguages" | "supportedPaper" | "rendererVersion" | "columns" | "localFonts"
> = {
  version: "1.0.0",
  supportedLanguages: ["zh-CN", "mixed"],
  supportedPaper: ["A4", "Letter"],
  rendererVersion: "2.0.0",
  columns: 1,
  localFonts: "sans",
};

export const TEMPLATES: readonly ResumeTemplate[] = [
  {
    id: "inkline-ats",
    version: "3.0.0",
    name: "墨线 ATS",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["ats"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "单栏、视觉顺序与 DOM 语义顺序完全一致，是机器可读的基准版式。层级只由字重、字级、留白和一条墨线承担；章节题为小方章加字距与发丝线，姓名左置、联系信息右置双列。无底色、无装饰图形，灰度即原稿，对比度全部 ≥7:1。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "全行业网申与 ATS 机筛；单栏语义顺序最稳，文本提取友好。",
  },
  {
    id: "classic-balance",
    version: "3.0.0",
    name: "衡仪经典",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["consulting"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "居中对称轴是经典商务简历的百年惯例：衬线姓名、居中章节题、左右发丝线随标题宽度自动延伸，联系方式合并为一行「·」分隔。庄重感来自对称而非装饰，与墨线 ATS 的左对齐骨架完全不同。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "通用白领、职能与金融岗位；经典居中商务版式。",
  },
  {
    id: "han-elegant",
    version: "3.0.0",
    name: "雅正文韵",
    supportedLanguages: ["zh-CN", "mixed"],
    scenarios: ["consulting"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "中文排版优先的专项模板：衬线全文与舒展行距，暖纸色满宽页眉色块（笺纸意象），章节题对称式「· 工作经历 ·」配全角标点节奏，日期右对齐，总结首行缩进两字符两端对齐，bullets 用中式圆点。不做任何西式装饰线；长英文词以 anywhere 换行保证混排不破版。",
    columns: 1,
    density: "low",
    atsRisk: "low",
    fitNote: "中文文化场景、编辑与公职岗位；中文层级与标点节奏优先。",
  },
  {
    id: "stack-ledger",
    version: "3.0.0",
    name: "技档清单",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["engineering"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "左栏深色墨底 rail 承载技能分组（关键词列表）、语言、证书与奖项，主栏承载总结与经历；条目 bullets 前置「›」，keywords 用等宽字体单独一行，服务工程师先技能栈、再项目证据的扫描习惯。rail 深底白字在灰度下为深灰底依然清晰；DOM 为 rail 节在前，ATS 解析稳定。",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "技术研发与工程师岗位；技能栈前置、项目证据跟进。",
    sidebar: { side: "left", width: 31 },
  },
  {
    id: "arch-blueprint",
    version: "3.0.0",
    name: "架构图谱",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["engineering"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "右栏浅色「图纸栏」（暖纸底加左边细线），技能以带边框的术语块矩阵呈现——边框而非色块，灰度可读；主栏经历区左侧竖向时间线贯穿，条目以空心/实心方点挂线（当前职位实心）；summary 渲染为「架构愿景」引用块；章节题用蓝图十字标与虚线规尺发丝线，等宽字体点缀系统名。与技档清单的深色 rail 形成对照。",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "架构师与复杂技术栈岗位；时间线与术语块矩阵。",
    sidebar: { side: "right", width: 29 },
  },
  {
    id: "lead-vista",
    version: "3.0.0",
    name: "领御",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["consulting"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "页眉下「领导力速览」统计带：从业年限、任职数、项目数、语言数全部由数据实时计算，大数字加小标签四格横排；工作经历 bullets 内数字片段自动加粗。管理岗的第一眼是“管过多大摊子”，统计带直接回答；没有的数据不显示。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "管理与领导力岗位；速览带突出团队与成果规模。",
  },
  {
    id: "consult-narrative",
    version: "3.0.0",
    name: "析策",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["consulting"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "咨询提案风：summary 为左侧粗竖线引用块；每个条目最后一条 bullet 视为“结果”，加左侧强调边并加粗句中数字；条目间留白显著大于其他模板；章节题小字距款加底部细线；每页页脚显示「第 X 页 / 共 Y 页」。叙事节奏：情境 → 行动 → 结果。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "商务咨询与分析师岗位；问题—行动—结果叙事。",
    pageFooter: true,
  },
  {
    id: "product-case",
    version: "3.0.0",
    name: "产品案",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["creative-product"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "「代表产品」卡片带置页眉下：projects 前两项渲染为大指标卡片（从 bullets 提取首个数字片段作大字指标），一行成果加关键词标签；主栏工作经历为日期左置的紧凑时间线；右栏放技能与语言；第 3 项起项目在主栏以标准条目续列，长内容不丢字段。产品经理的简历第一屏是产品证据。",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "产品经理与产品运营；产品证据与指标前置。",
    sidebar: { side: "right", width: 27 },
  },
  {
    id: "growth-pulse",
    version: "3.0.0",
    name: "增长看板",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["creative-product"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "页眉下 KPI 横带：遍历全部工作经历 bullets 提取「数字+%」片段取前 4，大数字加来源公司；bullets 数字自动加粗；技能区为三列文本矩阵；章节题 accent 短竖条。增长岗以结果指标开场，信息密度高但不破版；没有 % 指标时横带整体隐藏。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "增长、运营与市场岗位；结果指标开场。",
  },
  {
    id: "sales-compass",
    version: "3.0.0",
    name: "业绩罗盘",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["consulting"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "姓名配罗盘针标记；联系行为内联 SVG 图标加文字；姓名下深色通栏横带反白显示头衔与求职意向；工作经历数字片段以深铜色加粗；右栏放技能分组、语言与完整教育经历。不虚构熟练度与业绩——数据里没有的绝不出现。",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "销售与客户成功岗位；业绩、客户与周期信息醒目。",
    accent: "#8a3a12",
    sidebar: { side: "right", width: 28 },
  },
  {
    id: "campus-origin",
    version: "3.0.0",
    name: "启程",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["campus-academic"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "校园招聘的心智是「潜力与基础」：页眉下「求职意向」行渲染 targetRoles，青绿 accent 轻快但不轻佻；条目更紧凑、技能纯文本「·」分隔、教育章节以独立标题体系获得视觉优先。尊重用户保存的 sectionOrder——教育优先只作为视觉建议，不覆盖已保存顺序。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "校招、实习与应届岗位；潜力与基础并重。",
    accent: "#0e7a5f",
  },
  {
    id: "scholar-record",
    version: "3.0.0",
    name: "学术志",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["campus-academic"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "学术风：衬线全文、更宽的页边距；summary 变为「研究方向」引用块；projects 渲染为「代表作」悬挂缩进编号列表；bullets 用破折号；章节题小号大写距款。经得起长篇论文与课题列表的多条目扩展。",
    columns: 1,
    density: "low",
    atsRisk: "low",
    fitNote: "学术、科研与教职申请；长篇著述可扩展。",
  },
  {
    id: "global-english",
    version: "3.0.0",
    name: "寰文",
    supportedLanguages: ["en-US", "mixed"],
    scenarios: ["international-bilingual"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "国际英文专项：更大的正文与 1.6 行距的西文阅读节奏、地址行、en-US 日期（Apr 2021 – Present）、small-caps 感章节题（text-transform，中文数据不受影响）、顶部联系一行分隔。英文简历为主验证场景，中文内容同样不破版。",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "外企与国际岗位；英文阅读节奏与日期惯例。",
  },
  {
    id: "bilingual-twin",
    version: "3.0.0",
    name: "同衡",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["international-bilingual"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "中英镜像双栏：左栏中文、右栏同一事实的英文部分，栏间发丝线，全宽双语页眉。只渲染用户真实提供的中英内容：按脚本拆分既有文本，缺失的一侧不虚构；内容基本为单一语言时诚实降级为单栏。阅读顺序为左栏完整再到右栏完整（DOM 语义正确，双栏对旧解析器不友好），标准双语内容为两页，续页双栏同时延展避免单侧大块留白。",
    columns: 2,
    density: "medium",
    atsRisk: "medium",
    fitNote: "跨国团队与双语岗位；同一事实中英镜像。",
  },
  {
    id: "portfolio-folio",
    version: "3.0.0",
    name: "作品辑",
    supportedLanguages: ZH_EN_MIXED,
    scenarios: ["creative-product"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale:
      "创意作品风：顶部 accent 大色带反白姓名加内联 SVG 同心圆装饰（纯内联、无外部资源），色带下横排联系信息；projects 渲染为两列卡片网格（条目成对分页、跨页保持两列），卡片细边框加关键词小标签；技能为 chips；总结首字放大。语义阅读顺序等于 DOM 顺序（columns=1），视觉强但正文可提取；色带灰度为深灰底反白，卡片靠边框与字级分层。",
    columns: 1,
    density: "medium",
    atsRisk: "medium",
    fitNote: "创意、设计与作品集岗位；项目卡片网格。",
    accent: "#6b4fa3",
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "qingjian-apply",
    name: "网申单栏",
    scenarios: ["ats"],
    designRationale: "姓名与联系方式沿同一左轴，使用墨色通栏线和字重建立层级；日期靠右，正文保持连续的单栏阅读顺序。",
    density: "medium",
    atsRisk: "low",
    fitNote: "适合网申与通用投递；纯文本题头，单栏阅读。",
    accent: "#273340",
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "campus-jade",
    name: "校招实习",
    scenarios: ["campus-academic"],
    designRationale: "青绿色题头把身份和已填写的求职意向分区；教育章节用浅色背板突出，院校与专业分别成行。",
    density: "medium",
    atsRisk: "low",
    fitNote: "适合应届、实习与转专业；突出教育和求职方向。",
    accent: "#205748",
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "career-chronicle",
    name: "社招时间轴",
    scenarios: ["consulting"],
    designRationale: "居中题头与左侧日期轴帮助浏览任职历史。每个有日期的条目内部独立对齐，其他条目自然占据整行。",
    density: "medium",
    atsRisk: "medium",
    fitNote: "适合社招与管理岗；沿左侧日期扫描多段任职。",
    accent: "#3b4760",
    pageFooter: true,
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "engineering-dossier",
    name: "研发技术",
    scenarios: ["engineering"],
    designRationale: "深色身份区下接浅底联系区。条目内已有的技术关键词置于经历描述前，以对应项目、工具与交付。",
    density: "high",
    atsRisk: "low",
    fitNote: "适合开发、数据与研发；技术栈贴近所属项目。",
    accent: "#143952",
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "impact-brief",
    name: "项目成果",
    scenarios: ["creative-product", "consulting"],
    designRationale: "朱砂竖线与纸面浅底区隔每段工作和项目，数字在原句中加粗，保留指标的语境、单位和阅读顺序。",
    density: "medium",
    atsRisk: "low",
    fitNote: "适合产品、运营与咨询；成果数字在原句中突出。",
    accent: "#8a352e",
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "designer-portfolio",
    name: "作品集式简历（白底）",
    scenarios: ["creative-product"],
    designRationale: "宋体题头与独立作品集地址建立身份区，项目左侧列职责与日期、右侧描述取舍和量化要点，工作与教育技能在下方分列。",
    columns: 2,
    density: "medium",
    atsRisk: "medium",
    fitNote: "适合产品和交互设计；项目优先，白底细线。",
    accent: "#90432d",
    localFonts: "serif-heading",
    // The details grid uses 1.32fr / 1fr with a 4% gutter.
    sidebar: { side: "right", width: 96 / 2.32 },
  },
  {
    ...CHINESE_PRESET_DEFAULTS,
    id: "designer-portfolio-clay",
    name: "作品集式简历（陶土配色）",
    scenarios: ["creative-product"],
    designRationale: "沿用项目优先的作品集构图，用深陶土色组织题头联系信息，浅色带跟随有量化要点的项目，强调证据和对应关系。",
    columns: 2,
    density: "medium",
    atsRisk: "medium",
    fitNote: "适合产品和交互设计；陶土色突出作品集与项目结果。",
    accent: "#793d2e",
    localFonts: "serif-heading",
    sidebar: { side: "right", width: 96 / 2.32 },
  },
] as const;

export const DEFAULT_TEMPLATE_ID = "inkline-ats";

/** 旧注册表 ID → RS3 正式模板 ID（确定性、保持场景与栏数语义）。 */
export const LEGACY_TEMPLATE_MAP: Readonly<Record<string, string>> = {
  "template-ats": "inkline-ats",
  "template-engineering": "stack-ledger",
  "template-consulting": "consult-narrative",
  "template-campus-academic": "campus-origin",
  "template-creative-product": "portfolio-folio",
  "template-international-bilingual": "bilingual-twin",
};

export const LEGACY_TEMPLATE_IDS = Object.keys(LEGACY_TEMPLATE_MAP);

const OFFICIAL_IDS = new Set(TEMPLATES.map((template) => template.id));

export function isOfficialTemplateId(id: string): boolean {
  return OFFICIAL_IDS.has(id);
}

export function isLegacyTemplateId(id: string): boolean {
  return id in LEGACY_TEMPLATE_MAP;
}

/**
 * 渲染/展示统一入口：正式 ID 原样返回；旧 ID 走兼容映射；未知 ID 回退默认
 * 模板（调用方负责可诊断警告）。纯函数，不改写存储值。
 */
export function resolveTemplateId(id: string): string {
  if (OFFICIAL_IDS.has(id)) return id;
  const mapped = LEGACY_TEMPLATE_MAP[id];
  if (mapped) return mapped;
  return DEFAULT_TEMPLATE_ID;
}

/**
 * 按任意（正式/旧/未知）templateId 取正式模板描述符；未知 ID 返回默认模板，
 * 保证选择器与渲染路径永不拿到 undefined 后漂移。
 */
export function getTemplate(id: string): ResumeTemplate | undefined {
  const resolved = resolveTemplateId(id);
  return TEMPLATES.find((template) => template.id === resolved);
}

/** Scenario labels for pickers (all six scenarios stay covered). */
export const SCENARIO_LABELS: Record<string, string> = {
  ats: "ATS 极简",
  engineering: "技术研发",
  consulting: "商务咨询",
  "campus-academic": "校招/学术",
  "creative-product": "产品创意",
  "international-bilingual": "国际双语",
};

const LANGUAGE_LABELS: Record<string, string> = {
  "zh-CN": "中文",
  "en-US": "English",
  mixed: "中英混合",
  unknown: "未知",
};

const DENSITY_LABELS: Record<string, string> = {
  low: "推荐低密度",
  medium: "推荐中密度",
  high: "推荐高密度",
  unknown: "未知密度",
};

const ATS_RISK_LABELS: Record<string, string> = {
  low: "ATS 低风险",
  medium: "ATS 风险中等",
  high: "ATS 风险高",
  unknown: "ATS 风险未知",
};

/**
 * One-line factual meta for template pickers (F06-AC03): scenario, languages,
 * columns, density, paper support and ATS risk. No marketing claims.
 */
export function templateMetaLine(template: ResumeTemplate): string {
  const scenarios = template.scenarios.map((s) => SCENARIO_LABELS[s] ?? s).join("/");
  const languages = template.supportedLanguages.map((l) => LANGUAGE_LABELS[l] ?? l).join("/");
  const columns = template.columns === 2 ? "双栏" : "单栏";
  const density = DENSITY_LABELS[template.density] ?? template.density;
  const atsRisk = ATS_RISK_LABELS[template.atsRisk] ?? template.atsRisk;
  return `${scenarios} · ${languages} · ${columns} · ${density} · ${template.supportedPaper.join("/")} · ${atsRisk}`;
}

/** Honest ATS-risk caution for non-low-risk templates, shown in pickers. */
export function atsRiskNotice(template: ResumeTemplate): string | null {
  if (template.atsRisk === "medium") {
    return "该模板版式较自由（双栏或视觉化），文本提取顺序可能与视觉顺序不同；投递走 ATS 系统的岗位前建议人工检查。";
  }
  if (template.atsRisk === "high") {
    return "该模板不利于 ATS 解析；投递走 ATS 系统的岗位请改用低风险模板。";
  }
  return null;
}
