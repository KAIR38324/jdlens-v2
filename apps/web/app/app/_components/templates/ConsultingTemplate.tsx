import type { RenderModel, RenderSection } from "../../_lib/render/model";

/**
 * 商务咨询（template-consulting, scenario: consulting）— centered masthead
 * with a double rule, then a balanced two-column body (CSS multi-column, so
 * DOM order still equals the semantic reading order top-to-bottom; atsRisk
 * low means text extraction must follow that order exactly). Bullets are
 * structured impact statements. Grayscale-safe: hierarchy via type weight,
 * centering and rules, never color. Descriptor supportsPaper is A4-only.
 */
export function ConsultingTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col text-[#191c1f]">
      <header className="border-b-2 border-[#191c1f] pb-3 text-center">
        <h1 className="font-display text-[1.6em] font-semibold leading-tight tracking-wide">
          {model.fullName || "（未填写姓名）"}
        </h1>
        {model.headline ? (
          <p className="mt-1 text-[0.9em] tracking-wide text-[#4a4f54]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-2 text-[0.75em] leading-relaxed text-[#4a4f54] [overflow-wrap:anywhere]">
            {model.contact.join("　|　")}
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section aria-label="个人总结" className="mt-3 border-b border-[#e3e0d8] pb-3">
          <p className="whitespace-pre-wrap text-[0.85em] leading-relaxed [overflow-wrap:anywhere]">
            {model.summary}
          </p>
        </section>
      ) : null}

      <div className="mt-3 columns-2 gap-6">
        {model.sections.map((section) => (
          <ConsultingSection key={section.sectionId} section={section} />
        ))}
      </div>
    </article>
  );
}

function ConsultingSection({ section }: { section: RenderSection }) {
  return (
    <section aria-label={section.title} className="mb-3">
      <h2 className="border-b border-[#191c1f] pb-0.5 text-[0.85em] font-semibold uppercase tracking-[0.12em]">
        {section.title}
      </h2>
      <ol className="mt-1.5 space-y-2.5">
        {section.entries.map((entry) => (
          <li key={entry.itemId} className="break-inside-avoid">
            <h3 className="text-[0.85em] font-semibold [overflow-wrap:anywhere]">
              {entry.title}
              {entry.subtitle ? (
                <span className="font-normal text-[#4a4f54]">　{entry.subtitle}</span>
              ) : null}
            </h3>
            {entry.dateRange ? (
              <p className="text-[0.7em] tabular-nums text-[#4a4f54]">{entry.dateRange}</p>
            ) : null}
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
          </li>
        ))}
      </ol>
    </section>
  );
}
