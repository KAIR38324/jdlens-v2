import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  Section,
  SOFT,
  PaperContactText,
  PaperName,
} from "./primitives";

/**
 * 01 墨线 ATS（inkline-ats）— 单栏机器可读基准版式。
 * DOM 顺序 = 视觉顺序 = 文本提取顺序；层级只由字重、字级、留白与一条墨线承担，
 * 灰度即原稿。章节题：小方章 + 字距 + 发丝线。
 */
export function InklineAtsTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics"
        className="flex items-baseline justify-between gap-[1.5em] border-b-[0.2em] pb-[0.5em]"
        style={{ borderColor: "#1b1e23" }}
      >
        <div className="min-w-0">
          <h1 className="text-[1.6em] font-semibold leading-tight tracking-tight">
            <PaperName text={model.fullName} />
          </h1>
          {model.headline ? (
            <p className="mt-[0.25em] text-[0.88em]" style={{ color: SOFT }}>
              {model.headline}
            </p>
          ) : null}
        </div>
        {model.contact.length > 0 ? (
          <p
            className="max-w-[46%] text-right text-[0.68em] leading-relaxed"
            style={{ color: SOFT }}
          >
            {model.contact.map((item, index) => (
              <span key={index} className="block whitespace-pre-wrap" style={{ overflowWrap: "anywhere" }}>
                <PaperContactText text={item} />
              </span>
            ))}
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.8em]">
          <InklineHeading title="个人总结" />
          <p className="mt-[0.3em] whitespace-pre-wrap text-[0.84em] leading-relaxed">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.85em]"
          heading={<InklineHeading title={section.title} />}
        >
          {(entry) => (
            <div>
              <EntryHeader entry={entry} />
              <BulletList entry={entry} />
              <KeywordLine entry={entry} />
            </div>
          )}
        </Section>
      ))}
    </article>
  );
}

function InklineHeading({ title }: { title: string }) {
  return (
    <h2 className="flex items-center gap-[0.5em] border-b border-[#d9dde3] pb-[0.26em] text-[0.82em] font-semibold tracking-[0.18em]">
      <span
        aria-hidden="true"
        className="inline-block h-[0.5em] w-[0.5em] shrink-0 bg-[#1b1e23]"
      />
      <span>{title}</span>
    </h2>
  );
}
