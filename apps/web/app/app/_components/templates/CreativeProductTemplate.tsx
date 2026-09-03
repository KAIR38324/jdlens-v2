import type { RenderModel, RenderSection } from "../../_lib/render/model";

/** Sidebar section ids for the creative-product rail. */
const RAIL_SECTIONS = new Set(["skills", "languages", "certifications", "awards"]);

/**
 * 产品创意（template-creative-product, scenario: creative-product）— dark
 * masthead band, then a narrow narrative rail (summary + facts) beside a
 * portfolio-first main column (projects before work). atsRisk is honestly
 * medium: the visual order diverges from a strict single-column reading, so
 * pickers must show the risk notice. Grayscale-safe: the masthead stays a
 * dark block with light text and the timeline uses rules/markers, not color.
 * Descriptor supportsPaper is A4 + Letter.
 */
export function CreativeProductTemplate({ model }: { model: RenderModel }) {
  const rail = model.sections.filter((section) => RAIL_SECTIONS.has(section.sectionId));
  // Portfolio narrative: projects first, then the remaining sections in order.
  const main = [
    ...model.sections.filter((section) => section.sectionId === "projects"),
    ...model.sections.filter(
      (section) => section.sectionId !== "projects" && !RAIL_SECTIONS.has(section.sectionId),
    ),
  ];

  return (
    <article className="flex h-full flex-col text-[#191c1f]">
      <header className="-mx-[16mm] -mt-[14mm] bg-[#191c1f] px-[16mm] py-[6mm] text-white">
        <h1 className="font-display text-[1.7em] font-semibold leading-tight tracking-tight">
          {model.fullName || "（未填写姓名）"}
        </h1>
        {model.headline ? <p className="mt-1 text-[0.9em] text-[#d8d5ce]">{model.headline}</p> : null}
        {model.contact.length > 0 ? (
          <p className="mt-2 text-[0.72em] leading-relaxed text-[#d8d5ce] [overflow-wrap:anywhere]">
            {model.contact.join("　·　")}
          </p>
        ) : null}
      </header>

      {/* DOM order: main narrative first, rail second; grid order places the
          rail visually on the left. */}
      <div className="mt-4 grid flex-1 grid-cols-[2fr_1fr] gap-5">
        <div className="order-2 space-y-4">
          {main.map((section) => (
            <CreativeSection key={section.sectionId} section={section} />
          ))}
        </div>

        <aside className="order-1 space-y-4 border-r border-[#e3e0d8] pr-4">
          {model.summary ? (
            <section aria-label="产品叙事">
              <RailHeading title="产品叙事" />
              <p className="mt-1 whitespace-pre-wrap text-[0.75em] leading-relaxed [overflow-wrap:anywhere]">
                {model.summary}
              </p>
            </section>
          ) : null}
          {rail.map((section) => (
            <section key={section.sectionId} aria-label={section.title} className="break-inside-avoid">
              <RailHeading title={section.title} />
              <ul className="mt-1 space-y-1 text-[0.75em] leading-relaxed">
                {section.entries.map((entry) => (
                  <li key={entry.itemId}>
                    <span className="font-medium [overflow-wrap:anywhere]">{entry.title}</span>
                    {entry.subtitle ? (
                      <span className="text-[#4a4f54]"> · {entry.subtitle}</span>
                    ) : null}
                    {entry.bullets.length > 0 ? (
                      <span className="block text-[#4a4f54] [overflow-wrap:anywhere]">
                        {entry.bullets.join("、")}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </aside>
      </div>
    </article>
  );
}

function RailHeading({ title }: { title: string }) {
  return (
    <h2 className="border-b-2 border-[#191c1f] pb-0.5 text-[0.8em] font-semibold tracking-wide">
      {title}
    </h2>
  );
}

function CreativeSection({ section }: { section: RenderSection }) {
  return (
    <section aria-label={section.title} className="break-inside-avoid-page">
      <h2 className="text-[0.95em] font-semibold tracking-wide">
        <span className="mr-2 inline-block h-[0.7em] w-[0.7em] bg-[#191c1f]" aria-hidden="true" />
        {section.title}
      </h2>
      <ol className="mt-1.5 space-y-3 border-l border-[#e3e0d8] pl-4">
        {section.entries.map((entry) => (
          <li key={entry.itemId} className="relative break-inside-avoid">
            <span
              aria-hidden="true"
              className="absolute -left-[calc(1rem+3.5px)] top-[0.35em] h-[0.45em] w-[0.45em] rounded-full border border-[#191c1f] bg-white"
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="text-[0.88em] font-semibold [overflow-wrap:anywhere]">
                {entry.title}
                {entry.subtitle ? (
                  <span className="font-normal text-[#4a4f54]"> — {entry.subtitle}</span>
                ) : null}
              </h3>
              {entry.dateRange ? (
                <span className="text-[0.7em] tabular-nums text-[#4a4f54]">{entry.dateRange}</span>
              ) : null}
            </div>
            {entry.bullets.length > 0 ? (
              <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[0.8em] leading-relaxed [overflow-wrap:anywhere]">
                {entry.bullets.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            ) : null}
            {entry.keywords.length > 0 ? (
              <p className="mt-0.5 text-[0.7em] text-[#4a4f54]">{entry.keywords.join(" / ")}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
