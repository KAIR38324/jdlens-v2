import type { RenderModel, RenderSection } from "../../_lib/render/model";
import { numberFragments } from "../../_lib/render/lang";
import {
  EntryHeader,
  KeywordLine,
  RuleHeading,
  Section,
  PaperContactText,
  PaperName,
  paperColumnAttributes,
} from "./primitives";

const COPPER = "#8a3a12";

const RAIL_SECTIONS = new Set(["skills", "languages", "education"]);

function CompassMark() {
  return (
    <svg
      aria-hidden="true"
      width="0.9em"
      height="0.9em"
      viewBox="0 0 16 16"
      className="mr-[0.3em] inline-block align-baseline"
    >
      <circle cx="8" cy="8" r="7" fill="none" stroke={COPPER} strokeWidth="1.1" />
      <path d="M8 2.5 L9.4 8 L8 13.5 L6.6 8 Z" fill={COPPER} />
      <circle cx="8" cy="8" r="1" fill="#ffffff" />
    </svg>
  );
}

function ContactIcon({ label }: { label: string }) {
  // 内联 SVG（无外部资源）；图标只作陪衬，同一行必有文字。
  const common = {
    width: "0.85em",
    height: "0.85em",
    viewBox: "0 0 16 16",
    className: "mr-[0.35em] inline-block shrink-0 align-[-0.12em]",
    "aria-hidden": true as const,
  };
  if (label === "邮箱" || label === "email")
    return (
      <svg {...common}>
        <rect x="1.5" y="3.5" width="13" height="9" rx="1" fill="none" stroke={COPPER} strokeWidth="1.1" />
        <path d="M2 4.5 L8 9 L14 4.5" fill="none" stroke={COPPER} strokeWidth="1.1" />
      </svg>
    );
  if (label === "电话" || label === "phone")
    return (
      <svg {...common}>
        <path
          d="M3.5 2.5 h3 l1 3 -1.8 1.4 a8 8 0 0 0 3.9 3.9 L11 8.5 l3 1 v3 a1.5 1.5 0 0 1 -1.6 1.5 A12 12 0 0 1 2 4.1 1.5 1.5 0 0 1 3.5 2.5 Z"
          fill="none"
          stroke={COPPER}
          strokeWidth="1.1"
        />
      </svg>
    );
  if (label === "定位" || label === "location")
    return (
      <svg {...common}>
        <path d="M8 14 C4.5 10.5 3 8.4 3 6 a5 5 0 0 1 10 0 c0 2.4 -1.5 4.5 -5 8 Z" fill="none" stroke={COPPER} strokeWidth="1.1" />
        <circle cx="8" cy="6" r="1.6" fill="none" stroke={COPPER} strokeWidth="1.1" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="6.2" fill="none" stroke={COPPER} strokeWidth="1.1" />
      <path d="M2.5 8 h11 M8 2.5 c-3.4 3 -3.4 8.4 0 11 M8 2.5 c3.4 3 3.4 8.4 0 11" fill="none" stroke={COPPER} strokeWidth="1" />
    </svg>
  );
}

/** 把联系行拆回「标签 + 值」，便于配图标；拆不出的原样展示。 */
function contactParts(item: string): { icon: string; text: string } {
  const match = item.match(/^(邮箱|电话|定位|email|phone|location)：?/);
  if (match) {
    const label = match[1]!;
    return { icon: label, text: item.slice(match[0].length) || item };
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item)) return { icon: "邮箱", text: item };
  if (/^[+\d][\d\s-]{5,}$/.test(item)) return { icon: "电话", text: item };
  if (/^https?:\/\//.test(item)) return { icon: "链接", text: item };
  return { icon: "", text: item };
}

/**
 * 10 业绩罗盘（sales-compass）— 销售与客户成功岗位的双栏版式。
 * 姓名配罗盘针标记；联系行为内联 SVG 图标 + 文字（关键信息不靠图标）；
 * 姓名下深色通栏横带反白显示头衔与求职意向；工作经历数字片段以深铜色加粗；
 * 右栏技能分组、语言与完整教育经历。不虚构任何业绩数据。
 */
export function SalesCompassTemplate({ model }: { model: RenderModel }) {
  const rail = model.sections.filter((section) => RAIL_SECTIONS.has(section.sectionId));
  const main = model.sections.filter((section) => !RAIL_SECTIONS.has(section.sectionId));
  const columns = paperColumnAttributes(model);
  const railEdge = columns["data-paper-columns"] === "left" ? "border-r pr-[1em]" : "border-l pl-[1em]";
  const intent = [model.headline, ...(model.targetRoles ?? [])].filter(
    (value, index, list) => value && list.indexOf(value) === index,
  );

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="pb-[0.35em]">
        <h1 className="text-[1.6em] font-semibold leading-tight tracking-tight">
          <CompassMark />
          <PaperName text={model.fullName} />
        </h1>
        {model.contact.length > 0 ? (
          <p className="mt-[0.4em] flex flex-wrap gap-x-[1.2em] gap-y-[0.25em] text-[0.68em] text-[#3c434e]">
            {model.contact.map((item, index) => {
              const parts = contactParts(item);
              return (
                <span key={index} className="inline-flex min-w-0 max-w-full items-center">
                  {parts.icon ? <ContactIcon label={parts.icon} /> : null}
                  <span className="min-w-0"><PaperContactText text={parts.text} /></span>
                </span>
              );
            })}
          </p>
        ) : null}
      </header>

      {intent.length > 0 ? (
        <div className="mt-[0.4em] bg-[#22262c] px-[0.9em] py-[0.5em] text-[#f2f3f5]">
          <p className="text-[0.85em] font-semibold tracking-wide">{intent.join(" · ")}</p>
        </div>
      ) : null}

      <div {...columns} className="mt-[0.65em] grid flex-1 grid-cols-[1fr_28%] gap-[1.1em]">
        <div data-paper-lane="main">
          {model.summary ? (
            <section data-paper-section="summary" aria-label="个人总结">
              <RuleHeading title="个人总结" />
              <p className="mt-[0.3em] whitespace-pre-wrap text-[0.82em] leading-relaxed">
                {model.summary}
              </p>
            </section>
          ) : null}
          {main.map((section) => (
            <Section
              key={section.sectionId}
              section={section}
              className="mt-[0.8em]"
              heading={<RuleHeading title={section.title} />}
            >
              {(entry) => (
                <div>
                  <EntryHeader entry={entry} />
                  {entry.bullets.length > 0 ? (
                    <ul className="mt-[0.28em] space-y-[0.14em]">
                      {entry.bullets.map((bullet, index) => (
                        <li key={index} data-paper-point="" className="flex gap-[0.5em] text-[0.8em]">
                          <span aria-hidden="true" className="shrink-0 text-[#5d6570]">
                            •
                          </span>
                          <span className="min-w-0 whitespace-pre-wrap" style={{ overflowWrap: "anywhere" }}>
                            {numberFragments(bullet, { color: COPPER })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <KeywordLine entry={entry} />
                </div>
              )}
            </Section>
          ))}
        </div>

        <aside data-paper-lane="sidebar" className={`${railEdge} border-[#d9dde3]`}>
          {rail.map((section) => (
            <RailSection key={section.sectionId} section={section} />
          ))}
        </aside>
      </div>
    </article>
  );
}

function RailSection({ section }: { section: RenderSection }) {
  return (
    <Section section={section} className="mt-[0.7em] first:mt-0" listClassName="mt-[0.3em] space-y-[0.4em] text-[0.72em] leading-relaxed"
      heading={<h2 className="border-b border-[#d9dde3] pb-[0.22em] text-[0.72em] font-semibold tracking-[0.16em]">{section.title}</h2>}>
      {entry => <>
        <span className="font-semibold">{entry.title}</span>
        {entry.subtitle ? <span className="text-[#5d6570]"> · {entry.subtitle}</span> : null}
        {entry.bullets.length > 0 ? (
          <span className="block text-[#5d6570]">{entry.bullets.join("、")}</span>
        ) : null}
        {entry.keywords.length > 0 ? (
          <span className="block font-mono text-[0.9em] text-[#5d6570]">{entry.keywords.join(" / ")}</span>
        ) : null}
      </>}
    </Section>
  );
}
