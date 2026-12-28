/**
 * RS3 模板共享渲染原语。
 *
 * 约定（与 RS1 分页器 DOM 契约一致）：
 * - 模板根为 <article>，顶层块按文档顺序即语义阅读顺序；
 * - 可分页章节为 <section aria-label> + <h2> + <ol>，条目为 <ol> 直接子 <li>
 *   （li 原子跨页，不可拆断）；
 * - 双栏模板用一个 display:grid 且恰好两个列子节点的容器；
 * - 尺寸一律 em 相对根字号：密度三档通过根字号/行高/页边距缩放自然生效，
 *   模板内不写作死 px/rem 间距。
 * 颜色取 D1 纸张 Token；层级由字重/字级/留白/边框承担，灰度可读。
 */
import { Fragment, type ReactNode } from "react";
import type { RenderEntry, RenderModel, RenderSection } from "../../_lib/render/model";
import { boldNumbers } from "../../_lib/render/lang";
import { splitMixedName, splitWebAddresses, webAddressParts } from "../../_lib/render/line-breaks";
import { getTemplate } from "../../_lib/templates";

export const INK = "#1b1e23";
export const SOFT = "#3c434e";
export const MUTED = "#5d6570";
export const FAINT = "#8a919c";
export const LINE = "#d9dde3";
export const LINE_SOFT = "#e9ecf0";
export const WARM = "#f6f4ef";
export const PAPER = "#ffffff";

/** Move the tracks visually. The template's DOM order remains its PDF reading order. */
export function paperColumnAttributes(model: RenderModel) {
  const fallback = getTemplate(model.templateId)?.sidebar;
  if (!fallback) return {};
  const side = model.appearance?.sidebarSide ?? fallback.side;
  const width = model.appearance?.sidebarWidth ?? fallback.width;
  const adjusted = side !== fallback.side || width !== fallback.width;
  const sidebar = `minmax(0, ${width}%)`;
  const main = "minmax(0, 1fr)";
  return {
    "data-paper-columns": side,
    "data-paper-columns-adjusted": adjusted || undefined,
    style: adjusted ? {
      gridTemplateColumns: side === "left" ? `${sidebar} ${main}` : `${main} ${sidebar}`,
      gridTemplateAreas: side === "left" ? '"sidebar main"' : '"main sidebar"',
    } : undefined,
  };
}

export function PaperName({ text }: { text: string }) {
  const name = text || "（未填写姓名）";
  const parts = splitMixedName(name);
  if (!parts) return name;
  return <>
    {parts.han ? <>{parts.han.prefix}<span className="resume-name-han">{parts.han.text}</span>{parts.han.suffix}</> : parts.leading}
    <span className="resume-name-part">{parts.english}</span>{parts.trailing}
  </>;
}

export function PaperContactText({ text }: { text: string }) {
  return <>{splitWebAddresses(text).map(({ value, address }, index) => address ? (
    <span key={index} data-paper-url="">
      {webAddressParts(value).map((part, position) => <Fragment key={position}>{position > 0 && <wbr />}{part}</Fragment>)}
    </span>
  ) : value)}</>;
}

/** 姓名 + 头衔 + 联系信息的标准页眉（各模板自行决定是否使用）。 */
export function StandardHeader({
  model,
  align = "left",
  nameClassName = "",
  ruleColor = INK,
}: {
  model: RenderModel;
  align?: "left" | "center";
  nameClassName?: string;
  ruleColor?: string;
}) {
  return (
    <header data-paper-section="basics"
      className={`border-b pb-[0.55em] ${align === "center" ? "text-center" : ""}`}
      style={{ borderColor: ruleColor }}
    >
      <h1
        className={`font-semibold leading-tight tracking-tight ${nameClassName}`}
        style={{ fontSize: "1.55em" }}
      >
        <PaperName text={model.fullName} />
      </h1>
      {model.headline ? (
        <p className="mt-[0.28em]" style={{ fontSize: "0.9em", color: SOFT }}>
          {model.headline}
        </p>
      ) : null}
      {model.contact.length > 0 ? (
        <p
          className={`mt-[0.45em] leading-relaxed ${align === "center" ? "" : ""}`}
          style={{ fontSize: "0.72em", color: MUTED }}
        >
          <PaperContactText text={model.contact.join(align === "center" ? " · " : "　·　")} />
        </p>
      ) : null}
    </header>
  );
}

/** 标准条目头：标题（+副标题）左置、日期右置，可换行。 */
export function EntryHeader({
  entry,
  titleSize = "0.88em",
  dateFormatter,
}: {
  entry: RenderEntry;
  titleSize?: string;
  dateFormatter?: (entry: RenderEntry) => string | undefined;
}) {
  const date = dateFormatter ? dateFormatter(entry) : entry.dateRange;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-[1.2em]">
      <h3 className="font-semibold" style={{ fontSize: titleSize }}>
        {entry.title}
        {entry.subtitle ? (
          <span className="font-normal" style={{ color: SOFT }}>
            {"　"}
            {entry.subtitle}
          </span>
        ) : null}
      </h3>
      {date ? (
        <span className="tabular-nums" style={{ fontSize: "0.72em", color: MUTED }}>
          {date}
        </span>
      ) : null}
    </div>
  );
}

/** bullets 列表；marker 为展示符号，boldNums 只加粗数字片段（源文本不变）。 */
export function BulletList({
  entry,
  marker = "•",
  className = "",
  itemClassName = "",
  boldNums = false,
  size = "0.82em",
}: {
  entry: RenderEntry;
  marker?: string;
  className?: string;
  itemClassName?: string;
  boldNums?: boolean;
  size?: string;
}) {
  if (entry.bullets.length === 0) return null;
  return (
    <ul className={`mt-[0.28em] space-y-[0.14em] ${className}`}>
      {entry.bullets.map((bullet, index) => (
        <li key={index} data-paper-point="" className={`flex gap-[0.5em] ${itemClassName}`} style={{ fontSize: size }}>
          <span aria-hidden="true" className="shrink-0" style={{ color: MUTED }}>
            {marker}
          </span>
          <span className="min-w-0 whitespace-pre-wrap" style={{ overflowWrap: "anywhere" }}>
            {boldNums ? boldNumbers(bullet) : bullet}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 关键词行（等宽/小号，可选 mono）。 */
export function KeywordLine({
  entry,
  mono = false,
  prefix = "关键词：",
  size = "0.68em",
}: {
  entry: RenderEntry;
  mono?: boolean;
  prefix?: string;
  size?: string;
}) {
  if (entry.keywords.length === 0) return null;
  return (
    <p
      className={`mt-[0.3em] ${mono ? "font-mono" : ""}`}
      style={{ fontSize: size, color: MUTED }}
    >
      {prefix}
      {entry.keywords.join(mono ? " / " : "、")}
    </p>
  );
}

/** 关键词 chips（作品辑等视觉模板）。 */
export function KeywordChips({
  entry,
  borderColor = LINE,
  size = "0.66em",
}: {
  entry: RenderEntry;
  borderColor?: string;
  size?: string;
}) {
  if (entry.keywords.length === 0) return null;
  return (
    <p className="mt-[0.45em] flex flex-wrap gap-[0.4em]">
      {/* Preserve repeated words from the source without colliding React keys. */}
      {entry.keywords.map((keyword, index) => (
        <span
          key={`${index}:${keyword}`}
          className="rounded-[0.35em] border px-[0.55em] py-[0.12em]"
          style={{ fontSize: size, color: SOFT, borderColor }}
        >
          {keyword}
        </span>
      ))}
    </p>
  );
}

/** 标准章节骨架：<section> + 标题 + <ol> 条目。渲染定制由 children 完成。 */
export function Section({
  section,
  heading,
  listClassName = "mt-[0.35em] space-y-[0.55em]",
  className = "mt-[0.9em]",
  children,
}: {
  section: RenderSection;
  heading: ReactNode;
  listClassName?: string;
  className?: string;
  children: (entry: RenderEntry, index: number) => ReactNode;
}) {
  return (
    <section data-paper-section={section.sectionId} aria-label={section.title} className={className}>
      {heading}
      <ol className={listClassName}>
        {section.entries.map((entry, index) => (
          <li key={entry.itemId} data-paper-entry={entry.itemId} className="break-inside-avoid">
            {children(entry, index)}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** 默认章节题：字距 + 下发丝线。 */
export function RuleHeading({
  title,
  size = "0.85em",
  align = "left",
}: {
  title: string;
  size?: string;
  align?: "left" | "center";
}) {
  return (
    <h2
      className={`border-b pb-[0.28em] font-semibold tracking-[0.14em] ${
        align === "center" ? "text-center" : ""
      }`}
      style={{ fontSize: size, borderColor: LINE, color: INK }}
    >
      {title}
    </h2>
  );
}

/** 居中章节题 + 两侧自动延伸发丝线（衡仪经典）。 */
export function CenteredRuleHeading({ title, size = "0.85em" }: { title: string; size?: string }) {
  return (
    <h2
      className="flex items-center gap-[0.8em] font-semibold tracking-[0.14em]"
      style={{ fontSize: size, color: INK }}
    >
      <span aria-hidden="true" className="h-px flex-1" style={{ backgroundColor: LINE }} />
      <span>{title}</span>
      <span aria-hidden="true" className="h-px flex-1" style={{ backgroundColor: LINE }} />
    </h2>
  );
}

/** 「· 章节题 ·」对称式全角标点标题（雅正文韵）。 */
export function ElegantHeading({ title, size = "0.9em" }: { title: string; size?: string }) {
  return (
    <h2
      className="text-center font-semibold tracking-[0.3em]"
      style={{ fontSize: size, color: INK }}
    >
      <span style={{ color: FAINT }}>· </span>
      {title}
      <span style={{ color: FAINT }}> ·</span>
    </h2>
  );
}

/** 引用块（粗竖线），用于总结/研究方向/架构愿景。 */
export function QuoteBlock({
  children,
  barColor = INK,
  className = "",
  style,
}: {
  children: ReactNode;
  barColor?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-paper-section="summary"
      className={`border-l-[0.22em] pl-[0.8em] ${className}`}
      style={{ borderColor: barColor, ...style }}
    >
      {children}
    </div>
  );
}
