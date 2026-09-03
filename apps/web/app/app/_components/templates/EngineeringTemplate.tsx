import type { RenderModel } from "../../_lib/render/model";

/** Sidebar-first section ids for the engineering template. */
const SIDEBAR_SECTIONS = new Set(["skills", "languages", "certifications", "awards"]);

/**
 * 研发双栏（template-engineering, scenario: engineering）— high-density
 * two-column layout: skills/languages/certs in a hairline-separated sidebar,
 * experience and projects in the main column. Deliberately different visual
 * language from 克制单栏 (F06 M1: 两个信息密度明显不同的模板).
 * Descriptor supportsPaper is A4-only; the caller is responsible for the
 * paper notice when Letter is requested.
 */
export function EngineeringTemplate({ model }: { model: RenderModel }) {
  const sidebar = model.sections.filter((section) => SIDEBAR_SECTIONS.has(section.sectionId));
  const main = model.sections.filter((section) => !SIDEBAR_SECTIONS.has(section.sectionId));

  return (
    <article className="flex h-full flex-col text-[#191c1f]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-[#191c1f] pb-2">
        <div>
          <h1 className="font-display text-[1.5em] font-semibold leading-tight tracking-tight">
            {model.fullName || "（未填写姓名）"}
          </h1>
          {model.headline ? (
            <p className="mt-0.5 font-mono text-[0.7em] tracking-wider text-[#4a4f54]">
              {model.headline}
            </p>
          ) : null}
        </div>
        {model.contact.length > 0 ? (
          <p className="text-right font-mono text-[0.65em] leading-relaxed text-[#4a4f54]">
            {model.contact.map((item, index) => (
              <span key={index} className="block">
                {item}
              </span>
            ))}
          </p>
        ) : null}
      </header>

      <div className="mt-3 grid flex-1 grid-cols-[1fr_2fr] gap-4">
        <aside className="space-y-3 border-r border-[#e3e0d8] pr-4">
          {model.summary ? (
            <section aria-label="技术摘要">
              <SidebarHeading title="技术摘要" />
              <p className="mt-1 whitespace-pre-wrap text-[0.72em] leading-relaxed">
                {model.summary}
              </p>
            </section>
          ) : null}
          {sidebar.map((section) => (
            <section key={section.sectionId} aria-label={section.title}>
              <SidebarHeading title={section.title} />
              <ul className="mt-1 space-y-1 text-[0.72em] leading-relaxed">
                {section.entries.map((entry) => (
                  <li key={entry.itemId}>
                    <span className="font-medium">{entry.title}</span>
                    {entry.subtitle ? (
                      <span className="text-[#4a4f54]"> · {entry.subtitle}</span>
                    ) : null}
                    {entry.bullets.length > 0 ? (
                      <span className="block text-[#4a4f54]">{entry.bullets.join("、")}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </aside>

        <div className="space-y-3">
          {main.map((section) => (
            <section key={section.sectionId} aria-label={section.title} className="break-inside-avoid-page">
              <h2 className="font-mono text-[0.7em] font-semibold uppercase tracking-[0.15em] text-[#4a4f54]">
                {section.title}
              </h2>
              <ol className="mt-1.5 space-y-2.5">
                {section.entries.map((entry) => (
                  <li key={entry.itemId} className="break-inside-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="text-[0.82em] font-semibold">
                        {entry.title}
                        {entry.subtitle ? (
                          <span className="font-normal text-[#4a4f54]"> — {entry.subtitle}</span>
                        ) : null}
                      </h3>
                      {entry.dateRange ? (
                        <span className="font-mono text-[0.65em] tabular-nums text-[#4a4f54]">
                          {entry.dateRange}
                        </span>
                      ) : null}
                    </div>
                    {entry.bullets.length > 0 ? (
                      <ul className="mt-0.5 list-square space-y-0.5 pl-4 text-[0.75em] leading-relaxed">
                        {entry.bullets.map((bullet, index) => (
                          <li key={index}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                    {entry.keywords.length > 0 ? (
                      <p className="mt-0.5 font-mono text-[0.65em] text-[#4a4f54]">
                        {entry.keywords.join(" / ")}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

function SidebarHeading({ title }: { title: string }) {
  return (
    <h2 className="font-mono text-[0.65em] font-semibold uppercase tracking-[0.15em] text-[#4a4f54]">
      {title}
    </h2>
  );
}
