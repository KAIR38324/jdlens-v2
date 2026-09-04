import type { RenderModel, RenderSection } from "../../_lib/render/model";

/**
 * 国际双语（template-international-bilingual, scenario: international-bilingual）
 * — international convention: a contact band under the name, then every entry
 * is a two-column row with the date range on a left rail and the content on
 * the right. DOM order keeps title before date (semantic reading order,
 * atsRisk low); the visual date rail is achieved with grid order, so text
 * extraction still follows title → details → dates. Section headings span
 * full width with a hairline rule. Grayscale-safe: hierarchy via weight and
 * rules only. Descriptor supportsPaper is Letter-only, languages zh-CN/en-US.
 */
export function InternationalBilingualTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col text-[#191c1f]">
      <header className="border-b border-[#191c1f] pb-2.5">
        <h1 className="font-display text-[1.6em] font-semibold leading-tight tracking-tight">
          {model.fullName || "（未填写姓名）"}
        </h1>
        {model.headline ? (
          <p className="mt-0.5 text-[0.9em] text-[#4a4f54]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-1.5 border-t border-[#e3e0d8] pt-1.5 text-[0.72em] leading-relaxed text-[#4a4f54] [overflow-wrap:anywhere]">
            {model.contact.join("  |  ")}
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section aria-label="Summary 个人总结" className="mt-3">
          <BilingualHeading title="个人总结" />
          <p className="mt-1 whitespace-pre-wrap text-[0.83em] leading-relaxed [overflow-wrap:anywhere]">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <BilingualSection key={section.sectionId} section={section} />
      ))}
    </article>
  );
}

function BilingualHeading({ title }: { title: string }) {
  return (
    <h2 className="border-b border-[#e3e0d8] pb-1 text-[0.9em] font-semibold uppercase tracking-[0.12em]">
      {title}
    </h2>
  );
}

function BilingualSection({ section }: { section: RenderSection }) {
  return (
    <section aria-label={section.title} className="mt-3 break-inside-avoid-page">
      <BilingualHeading title={section.title} />
      <ol className="mt-1.5 space-y-2.5">
        {section.entries.map((entry) => (
          <li key={entry.itemId} className="grid grid-cols-[1fr_3.2fr] gap-x-4 break-inside-avoid">
            {/* DOM order: content first (semantic), date rail visually left. */}
            <div className="order-2">
              <h3 className="text-[0.85em] font-semibold [overflow-wrap:anywhere]">
                {entry.title}
                {entry.subtitle ? (
                  <span className="font-normal text-[#4a4f54]"> — {entry.subtitle}</span>
                ) : null}
              </h3>
              {entry.bullets.length > 0 ? (
                <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[0.8em] leading-relaxed [overflow-wrap:anywhere]">
                  {entry.bullets.map((bullet, index) => (
                    <li key={index}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
              {entry.keywords.length > 0 ? (
                <p className="mt-0.5 text-[0.7em] text-[#4a4f54]">{entry.keywords.join(" · ")}</p>
              ) : null}
            </div>
            <div className="order-1 border-r border-[#e3e0d8] pr-3 text-right">
              {entry.dateRange ? (
                <span className="text-[0.7em] tabular-nums leading-relaxed text-[#4a4f54]">
                  {entry.dateRange}
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
