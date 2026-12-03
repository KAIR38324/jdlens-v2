import type { RenderModel, RenderSection } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  Section,
  SOFT,
  PaperContactText,
  PaperName,
} from "./primitives";

/** 左栏 rail 承载的章节。 */
const RAIL_SECTIONS = new Set(["skills", "languages", "certifications", "awards"]);

/**
 * 04 技档清单（stack-ledger）— 工程师扫描习惯的双栏版式。
 * 左栏深色墨底 rail：技能分组（关键词列表）、语言、证书/奖项；主栏：总结与
 * 经历。bullets 前置「›」，keywords 等宽单独一行。DOM 顺序 rail → 主栏，
 * 双栏视觉但语义清晰，ATS 低风险；rail 深底白字灰度下为深灰底。
 */
export function StackLedgerTemplate({ model }: { model: RenderModel }) {
  const rail = model.sections.filter((section) => RAIL_SECTIONS.has(section.sectionId));
  const main = model.sections.filter((section) => !RAIL_SECTIONS.has(section.sectionId));

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b-[0.16em] border-[#1b1e23] pb-[0.5em]">
        <h1 className="text-[1.5em] font-semibold leading-tight tracking-tight">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.25em] font-mono text-[0.7em] tracking-[0.12em]" style={{ color: SOFT }}>
            {model.headline}
          </p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.4em] text-[0.68em] leading-relaxed" style={{ color: SOFT }}>
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
      </header>

      <div className="mt-[0.7em] grid flex-1 grid-cols-[31%_1fr] gap-[1.2em]">
        {/* 左栏：深色墨底 rail（灰度 = 深灰底） */}
        <aside data-resume-surface="dark" className="bg-[#22262c] px-[0.9em] py-[0.8em] text-[#f2f3f5]">
          {model.summary ? (
            <section data-paper-section="summary" aria-label="技术摘要">
              <RailHeading title="技术摘要" />
              <p className="mt-[0.3em] whitespace-pre-wrap text-[0.72em] leading-relaxed text-[#c9cdd3]">
                {model.summary}
              </p>
            </section>
          ) : null}
          {rail.map((section) => (
            <RailSection key={section.sectionId} section={section} />
          ))}
        </aside>

        {/* 主栏 */}
        <div>
          {main.map((section) => (
            <Section
              key={section.sectionId}
              section={section}
              className="mt-[0.8em] first:mt-0"
              heading={
                <h2 className="border-b border-[#d9dde3] pb-[0.24em] text-[0.8em] font-semibold tracking-[0.16em]">
                  {section.title}
                </h2>
              }
              listClassName="mt-[0.35em] space-y-[0.5em]"
            >
              {(entry) => (
                <div>
                  <EntryHeader entry={entry} titleSize="0.85em" />
                  <BulletList entry={entry} marker="›" size="0.8em" />
                  <KeywordLine entry={entry} mono prefix="" />
                </div>
              )}
            </Section>
          ))}
        </div>
      </div>
    </article>
  );
}

function RailHeading({ title }: { title: string }) {
  return (
    <h2 className="border-b border-[#4a505a] pb-[0.24em] font-mono text-[0.68em] font-semibold uppercase tracking-[0.18em] text-[#e8eaee]">
      {title}
    </h2>
  );
}

function RailSection({ section }: { section: RenderSection }) {
  return (
    <section data-paper-section={section.sectionId} aria-label={section.title} className="mt-[0.75em] first:mt-0">
      <RailHeading title={section.title} />
      <ul className="mt-[0.3em] space-y-[0.45em] text-[0.72em] leading-relaxed">
        {section.entries.map((entry) => (
          <li key={entry.itemId} data-paper-entry={entry.itemId}>
            <span className="font-semibold text-[#f2f3f5]">{entry.title}</span>
            {entry.subtitle ? <span className="text-[#c9cdd3]"> · {entry.subtitle}</span> : null}
            {entry.bullets.length > 0 ? (
              <span className="mt-[0.15em] block text-[#c9cdd3]">
                {entry.bullets.join("、")}
              </span>
            ) : null}
            {entry.keywords.length > 0 ? (
              <span className="mt-[0.15em] block font-mono text-[0.9em] text-[#aab0ba]">
                {entry.keywords.join(" / ")}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
