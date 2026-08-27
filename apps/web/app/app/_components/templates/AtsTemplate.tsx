import type { RenderModel, RenderSection } from "../../_lib/render/model";

/**
 * 克制单栏（template-ats, scenario: ats）— single-column ATS-friendly layout.
 * DOM order equals reading order top-to-bottom, so text extraction follows
 * the visual hierarchy exactly (F06: 保证 ATS 模板的文本提取顺序).
 * Grayscale-safe: hierarchy via type weight and rules, not color.
 */
export function AtsTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col text-[#191c1f]">
      <header className="border-b-2 border-[#191c1f] pb-3">
        <h1 className="font-display text-[1.7em] font-semibold leading-tight tracking-tight">
          {model.fullName || "（未填写姓名）"}
        </h1>
        {model.headline ? (
          <p className="mt-1 text-[0.95em] text-[#4a4f54]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-2 text-[0.8em] leading-relaxed text-[#4a4f54]">
            {model.contact.join("　·　")}
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section aria-label="个人总结" className="mt-4">
          <SectionHeading title="个人总结" />
          <p className="mt-1.5 whitespace-pre-wrap text-[0.85em] leading-relaxed">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <AtsSection key={section.sectionId} section={section} />
      ))}
    </article>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <h2 className="border-b border-[#e3e0d8] pb-1 text-[0.95em] font-semibold tracking-wide">
      {title}
    </h2>
  );
}

function AtsSection({ section }: { section: RenderSection }) {
  return (
    <section aria-label={section.title} className="mt-4 break-inside-avoid-page">
      <SectionHeading title={section.title} />
      <ol className="mt-1.5 space-y-3">
        {section.entries.map((entry) => (
          <li key={entry.itemId} className="break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="text-[0.9em] font-semibold">
                {entry.title}
                {entry.subtitle ? (
                  <span className="font-normal text-[#4a4f54]">　{entry.subtitle}</span>
                ) : null}
              </h3>
              {entry.dateRange ? (
                <span className="text-[0.75em] tabular-nums text-[#4a4f54]">{entry.dateRange}</span>
              ) : null}
            </div>
            {entry.bullets.length > 0 ? (
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[0.85em] leading-relaxed">
                {entry.bullets.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            ) : null}
            {entry.keywords.length > 0 ? (
              <p className="mt-1 text-[0.75em] text-[#4a4f54]">关键词：{entry.keywords.join("、")}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
