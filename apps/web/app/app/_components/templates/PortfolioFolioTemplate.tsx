import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordChips,
  KeywordLine,
  RuleHeading,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

const PURPLE = "#6b4fa3";

function ConcentricCircles() {
  return (
    <svg
      aria-hidden="true"
      width="3.2em"
      height="3.2em"
      viewBox="0 0 48 48"
      className="shrink-0 opacity-80"
    >
      <circle cx="24" cy="24" r="21" fill="none" stroke="#ffffff" strokeWidth="1.4" />
      <circle cx="24" cy="24" r="13.5" fill="none" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="24" cy="24" r="6.5" fill="none" stroke="#ffffff" strokeWidth="1" />
    </svg>
  );
}

/** 总结首字放大（drop cap，纯展示层）。 */
function DropCap({ text }: { text: string }) {
  if (!text) return null;
  const [first, ...rest] = Array.from(text);
  return (
    <p className="whitespace-pre-wrap text-[0.84em] leading-relaxed">
      <span className="float-left mr-[0.15em] font-semibold leading-[0.9]" style={{ fontSize: "2.1em", color: PURPLE }}>
        {first}
      </span>
      {rest.join("")}
    </p>
  );
}

/**
 * 15 作品辑（portfolio-folio）— 创意/设计/作品集岗位的单栏（语义）版式。
 * 顶部 accent 大色带反白姓名 + 内联 SVG 同心圆（无外部资源）；色带下横排联系
 * 信息；projects 为两列卡片网格（条目原子跨页、跨页保持两列）；技能为 chips；
 * 总结首字放大。语义阅读顺序 = DOM 顺序（columns=1）；灰度下色带为深灰底反白，
 * 卡片靠边框与字级分层。
 */
export function PortfolioFolioTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" data-resume-surface="dark" className="flex items-center justify-between gap-[1em] bg-[#6b4fa3] px-[1em] py-[0.7em] text-[#ffffff]">
        <div className="min-w-0">
          <h1 className="text-[1.6em] font-semibold leading-tight tracking-tight">
            <PaperName text={model.fullName} />
          </h1>
          {model.headline ? (
            <p className="mt-[0.2em] text-[0.86em] text-[#ece7f6]">{model.headline}</p>
          ) : null}
        </div>
        <ConcentricCircles />
      </header>
      {model.contact.length > 0 ? (
        <p className="border-b border-[#d9dde3] py-[0.4em] text-center text-[0.68em] leading-relaxed text-[#3c434e]">
          <PaperContactText text={model.contact.join("　·　")} />
        </p>
      ) : null}

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.75em]">
          <DropCap text={model.summary} />
        </section>
      ) : null}

      {model.sections.map((section) => section.sectionId === "projects" ? (
        <section data-paper-section={section.sectionId} key={section.sectionId} aria-label={section.title} className="mt-[0.8em]">
          <RuleHeading title={section.title} />
          {/* 两列卡片网格：条目原子跨页，网格随切片保持两列 */}
          <ol className="mt-[0.4em] grid grid-cols-2 gap-[0.6em]">
            {section.entries.map((entry) => (
              <li
                key={entry.itemId}
                data-paper-entry={entry.itemId}
                className="break-inside-avoid rounded-[0.3em] border border-[#d9dde3] p-[0.6em]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-[0.6em]">
                  <h3 className="text-[0.84em] font-semibold" style={{ color: PURPLE }}>
                    {entry.title}
                  </h3>
                  {entry.dateRange ? (
                    <span className="text-[0.64em] tabular-nums text-[#5d6570]">
                      {entry.dateRange}
                    </span>
                  ) : null}
                </div>
                {entry.subtitle ? (
                  <p className="mt-[0.15em] text-[0.68em] text-[#5d6570]">{entry.subtitle}</p>
                ) : null}
                <BulletList entry={entry} size="0.76em" />
                <KeywordChips entry={entry} borderColor="#d9dde3" />
              </li>
            ))}
          </ol>
        </section>
      ) : section.sectionId === "skills" ? (
        <section data-paper-section={section.sectionId} key={section.sectionId} aria-label={section.title} className="mt-[0.8em]">
          <RuleHeading title={section.title} />
          <ol className="mt-[0.35em] space-y-[0.4em]">
            {section.entries.map((entry) => (
              <li key={entry.itemId} data-paper-entry={entry.itemId} className="break-inside-avoid">
                <SkillChips entry={entry} />
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.8em]"
          heading={<RuleHeading title={section.title} />}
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

function SkillChips({ entry }: { entry: RenderModel["sections"][number]["entries"][number] }) {
  const terms = [...entry.keywords, ...entry.bullets];
  if (terms.length === 0) {
    return <p className="text-[0.78em] font-semibold">{entry.title}</p>;
  }
  return (
    <p className="flex flex-wrap items-baseline gap-[0.4em]">
      <span className="text-[0.78em] font-semibold">{entry.title}</span>
      {entry.subtitle ? <span className="text-[0.7em] text-[#5d6570]">{entry.subtitle}</span> : null}
      {/* A skill may occur both as a keyword and as a bullet. */}
      {terms.map((term, index) => (
        <span
          key={`${index}:${term}`}
          className="rounded-[0.7em] px-[0.6em] py-[0.1em] text-[0.68em]"
          style={{ backgroundColor: "#efeaf7", color: PURPLE }}
        >
          {term}
        </span>
      ))}
    </p>
  );
}
