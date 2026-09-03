import type { RenderModel, RenderSection } from "../../_lib/render/model";

/** Compact-grid section ids: rendered as two-column fact lists at the end. */
const COMPACT_SECTIONS = new Set(["skills", "certifications", "awards", "languages"]);

/**
 * 校招/学术（template-campus-academic, scenario: campus-academic）— education
 * is lifted to the top and visually emphasized (thick left rule per entry);
 * skills/certs/awards/languages close as a compact two-column fact grid.
 * DOM order equals the rendered reading order (header → summary → education →
 * experience → compact facts), so text extraction stays semantic (atsRisk
 * low). Descriptor supportsPaper is A4-only, languages zh-CN only.
 */
export function CampusAcademicTemplate({ model }: { model: RenderModel }) {
  const education = model.sections.filter((section) => section.sectionId === "education");
  const compact = model.sections.filter((section) => COMPACT_SECTIONS.has(section.sectionId));
  const main = model.sections.filter(
    (section) => section.sectionId !== "education" && !COMPACT_SECTIONS.has(section.sectionId),
  );

  return (
    <article className="flex h-full flex-col text-[#191c1f]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-[#191c1f] pb-2">
        <div>
          <h1 className="font-display text-[1.55em] font-semibold leading-tight">
            {model.fullName || "（未填写姓名）"}
          </h1>
          {model.headline ? (
            <p className="mt-0.5 text-[0.85em] text-[#4a4f54]">{model.headline}</p>
          ) : null}
        </div>
        {model.contact.length > 0 ? (
          <p className="text-right text-[0.7em] leading-relaxed text-[#4a4f54] [overflow-wrap:anywhere]">
            {model.contact.map((item, index) => (
              <span key={index} className="block">
                {item}
              </span>
            ))}
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section aria-label="个人总结" className="mt-3">
          <SectionHeading title="个人总结" />
          <p className="mt-1 whitespace-pre-wrap text-[0.82em] leading-relaxed [overflow-wrap:anywhere]">
            {model.summary}
          </p>
        </section>
      ) : null}

      {education.map((section) => (
        <section
          key={section.sectionId}
          aria-label={section.title}
          className="mt-3 break-inside-avoid-page"
        >
          <SectionHeading title={section.title} />
          <ol className="mt-1.5 space-y-2.5">
            {section.entries.map((entry) => (
              <li
                key={entry.itemId}
                className="break-inside-avoid border-l-2 border-[#191c1f] pl-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="text-[0.95em] font-semibold [overflow-wrap:anywhere]">
                    {entry.title}
                    {entry.subtitle ? (
                      <span className="font-normal text-[#4a4f54]">　{entry.subtitle}</span>
                    ) : null}
                  </h3>
                  {entry.dateRange ? (
                    <span className="text-[0.72em] tabular-nums text-[#4a4f54]">
                      {entry.dateRange}
                    </span>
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
                  <p className="mt-0.5 text-[0.72em] text-[#4a4f54]">{entry.keywords.join("、")}</p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ))}

      {main.map((section) => (
        <CampusSection key={section.sectionId} section={section} />
      ))}

      {compact.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
          {compact.map((section) => (
            <section key={section.sectionId} aria-label={section.title} className="break-inside-avoid">
              <SectionHeading title={section.title} />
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
        </div>
      ) : null}
    </article>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <h2 className="border-b border-[#e3e0d8] pb-0.5 text-[0.9em] font-semibold tracking-wide">
      {title}
    </h2>
  );
}

function CampusSection({ section }: { section: RenderSection }) {
  return (
    <section aria-label={section.title} className="mt-3 break-inside-avoid-page">
      <SectionHeading title={section.title} />
      <ol className="mt-1.5 space-y-2.5">
        {section.entries.map((entry) => (
          <li key={entry.itemId} className="break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="text-[0.85em] font-semibold [overflow-wrap:anywhere]">
                {entry.title}
                {entry.subtitle ? (
                  <span className="font-normal text-[#4a4f54]">　{entry.subtitle}</span>
                ) : null}
              </h3>
              {entry.dateRange ? (
                <span className="text-[0.72em] tabular-nums text-[#4a4f54]">{entry.dateRange}</span>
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
              <p className="mt-0.5 text-[0.72em] text-[#4a4f54]">{entry.keywords.join("、")}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
