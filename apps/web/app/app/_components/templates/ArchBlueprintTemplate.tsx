import type { RenderModel, RenderSection } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  QuoteBlock,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

/** 右栏图纸栏承载的章节。 */
const RAIL_SECTIONS = new Set(["skills", "languages", "certifications", "awards"]);

/**
 * 05 架构图谱（arch-blueprint）— 工程图纸气质的双栏版式。
 * 右栏浅色「图纸栏」：技能以带边框的术语块矩阵呈现（边框而非色块，灰度可读）；
 * 主栏经历区左侧竖向时间线贯穿，条目以空心/实心方点挂线（当前职位实心）；
 * summary 渲染为「架构愿景」引用块；章节题蓝图十字标 + 虚线规尺发丝线。
 */
export function ArchBlueprintTemplate({ model }: { model: RenderModel }) {
  const rail = model.sections.filter((section) => RAIL_SECTIONS.has(section.sectionId));
  const main = model.sections.filter((section) => !RAIL_SECTIONS.has(section.sectionId));

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="flex items-baseline justify-between gap-[1.5em] border-b border-dashed border-[#8a919c] pb-[0.5em]">
        <div className="min-w-0">
          <h1 className="font-mono text-[1.45em] font-semibold leading-tight tracking-tight">
            <PaperName text={model.fullName} />
          </h1>
          {model.headline ? (
            <p className="mt-[0.25em] text-[0.85em] text-[#3c434e]">{model.headline}</p>
          ) : null}
        </div>
        {model.contact.length > 0 ? (
          <p className="max-w-[44%] text-right font-mono text-[0.64em] leading-relaxed text-[#5d6570]">
            {model.contact.map((item, index) => (
              <span key={index} className="block" style={{ overflowWrap: "anywhere" }}>
                <PaperContactText text={item} />
              </span>
            ))}
          </p>
        ) : null}
      </header>

      <div className="mt-[0.7em] grid flex-1 grid-cols-[1fr_29%] gap-[1.2em]">
        {/* 主栏：时间线 */}
        <div>
          {model.summary ? (
            <QuoteBlock barColor="#1b1e23" className="mt-[0.2em]">
              <p className="text-[0.68em] font-mono uppercase tracking-[0.2em] text-[#5d6570]">
                架构愿景
              </p>
              <p className="mt-[0.25em] whitespace-pre-wrap text-[0.82em] leading-relaxed">
                {model.summary}
              </p>
            </QuoteBlock>
          ) : null}
          {main.map((section) => (
            <Section
              key={section.sectionId}
              section={section}
              className="mt-[0.8em]"
              heading={<BlueprintHeading title={section.title} />}
              listClassName="mt-[0.4em] space-y-[0.55em]"
            >
              {(entry) => (
                <div className="relative border-l-[0.14em] border-[#1b1e23] pl-[0.8em]">
                  <span
                    aria-hidden="true"
                    className="absolute"
                    style={{
                      left: "-0.34em",
                      top: "0.32em",
                      width: "0.42em",
                      height: "0.42em",
                      backgroundColor: entry.current ? "#1b1e23" : "#ffffff",
                      border: "0.1em solid #1b1e23",
                    }}
                  />
                  <EntryHeader entry={entry} titleSize="0.85em" />
                  <BulletList entry={entry} size="0.8em" />
                  <KeywordLine entry={entry} mono prefix="" />
                </div>
              )}
            </Section>
          ))}
        </div>

        {/* 右栏：图纸栏 */}
        <aside className="border-l border-[#c8cdd4] bg-[#f6f4ef] px-[0.85em] py-[0.7em]">
          {rail.map((section) => (
            <BlueprintRailSection key={section.sectionId} section={section} />
          ))}
        </aside>
      </div>
    </article>
  );
}

function BlueprintHeading({ title }: { title: string }) {
  return (
    <h2 className="flex items-center gap-[0.45em] border-b border-dashed border-[#8a919c] pb-[0.24em] font-mono text-[0.72em] font-semibold uppercase tracking-[0.18em]">
      <span aria-hidden="true" className="text-[0.85em]">
        ✚
      </span>
      <span>{title}</span>
    </h2>
  );
}

function BlueprintRailSection({ section }: { section: RenderSection }) {
  return (
    <section data-paper-section={section.sectionId} aria-label={section.title} className="mt-[0.7em] first:mt-0">
      <BlueprintHeading title={section.title} />
      {section.sectionId === "skills" ? (
        <div className="mt-[0.35em] space-y-[0.4em]">
          {section.entries.map((entry) => {
            const terms = [...entry.keywords, ...entry.bullets];
            if (terms.length === 0) {
              return (
                <p key={entry.itemId} data-paper-entry={entry.itemId} className="text-[0.68em] font-semibold">
                  {entry.title}
                  {entry.subtitle ? <span className="font-normal text-[#5d6570]"> · {entry.subtitle}</span> : null}
                </p>
              );
            }
            return (
              <div key={entry.itemId} data-paper-entry={entry.itemId}>
                <p className="font-mono text-[0.58em] uppercase tracking-[0.14em] text-[#5d6570]">
                  {entry.title}
                  {entry.subtitle ? ` · ${entry.subtitle}` : ""}
                </p>
                <ul className="mt-[0.2em] flex flex-wrap gap-[0.35em]">
                  {terms.map((term) => (
                    <li
                      key={`${entry.itemId}-${term}`}
                      className="rounded-[0.2em] border border-[#1b1e23] px-[0.5em] py-[0.1em] font-mono text-[0.62em]"
                    >
                      {term}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <ul className="mt-[0.3em] space-y-[0.35em] text-[0.7em] leading-relaxed">
          {section.entries.map((entry) => (
            <li key={entry.itemId} data-paper-entry={entry.itemId}>
              <span className="font-semibold">{entry.title}</span>
              {entry.subtitle ? <span className="text-[#5d6570]"> · {entry.subtitle}</span> : null}
              {entry.bullets.length > 0 ? (
                <span className="block text-[#5d6570]">{entry.bullets.join("、")}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
