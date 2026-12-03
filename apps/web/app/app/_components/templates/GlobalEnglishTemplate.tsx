import type { RenderEntry, RenderModel } from "../../_lib/render/model";
import { formatDateRangeEn, isEnglishResume } from "../../_lib/render/lang";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

/**
 * 13 寰文（global-english）— 外企/国际岗位的英文专项单栏版式。
 * 更大的正文与 1.6 行距的西文阅读节奏、地址行、en-US 日期（Apr 2021 –
 * Present，仅当简历整体为英文时启用；中文数据保持中文日期不破版）、
 * small-caps 感章节题（text-transform，不影响数据）、顶部联系一行分隔。
 */
export function GlobalEnglishTemplate({ model }: { model: RenderModel }) {
  const enDates = !model.appearance?.dateFormat && isEnglishResume(model);
  const dateFormatter = enDates
    ? (entry: RenderEntry) => formatDateRangeEn(entry) ?? entry.dateRange
    : undefined;

  return (
    <article className="flex h-full flex-col leading-[1.6]" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b-[0.14em] border-[#1b1e23] pb-[0.5em]">
        <h1 className="text-[1.6em] font-semibold leading-tight tracking-tight">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.25em] text-[0.92em] text-[#3c434e]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.45em] text-[0.74em] leading-relaxed text-[#5d6570]">
            <PaperContactText text={model.contact.join("  |  ")} />
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section data-paper-section="summary" aria-label="Summary" className="mt-[0.8em]">
          <GlobalHeading title="Profile" zhTitle="个人总结" />
          <p className="mt-[0.3em] whitespace-pre-wrap text-[0.9em] leading-[1.6]">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.85em]"
          heading={<GlobalHeading title={section.title} zhTitle={section.title} />}
        >
          {(entry) => (
            <div>
              <EntryHeader entry={entry} titleSize="0.9em" dateFormatter={dateFormatter} />
              <BulletList entry={entry} size="0.86em" />
              <KeywordLine entry={entry} size="0.7em" />
            </div>
          )}
        </Section>
      ))}
    </article>
  );
}

/** small-caps 感章节题：小字号、大写、宽字距、底部细线。 */
function GlobalHeading({ title, zhTitle }: { title: string; zhTitle: string }) {
  const latinOnly = !/[^\x00-\x7F]/.test(title);
  return (
    <h2
      className="border-b border-[#d9dde3] pb-[0.26em] text-[0.8em] font-semibold tracking-[0.22em] text-[#1b1e23] uppercase"
      aria-label={zhTitle}
    >
      {latinOnly ? title : zhTitle}
    </h2>
  );
}
