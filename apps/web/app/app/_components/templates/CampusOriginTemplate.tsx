import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

const TEAL = "#0e7a5f";

/**
 * 11 启程（campus-origin）— 校招/实习/应届的单栏版式。
 * 页眉下「求职意向」行渲染 targetRoles（源自用户填写，不虚构）；
 * 青绿 accent 轻快但不轻佻；条目更紧凑、技能纯文本「·」分隔；
 * 教育章节以独立标题体系获得视觉优先——尊重用户保存的 sectionOrder，
 * 教育优先只作为视觉建议，绝不覆盖已保存顺序。
 */
export function CampusOriginTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b-[0.14em] pb-[0.45em]" style={{ borderColor: TEAL }}>
        <h1 className="text-[1.55em] font-semibold leading-tight tracking-tight">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.2em] text-[0.88em]" style={{ color: TEAL }}>
            {model.headline}
          </p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.35em] text-[0.68em] leading-relaxed text-[#5d6570]">
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
        {model.targetRoles.length > 0 ? (
          <p className="mt-[0.3em] text-[0.7em] tracking-wide text-[#3c434e]">
            求职意向：{model.targetRoles.join("、")}
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.7em]">
          <CampusHeading title="个人总结" />
          <p className="mt-[0.28em] whitespace-pre-wrap text-[0.82em] leading-relaxed">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.75em]"
          listClassName="mt-[0.3em] space-y-[0.45em]"
          heading={<CampusHeading title={section.title} education={section.sectionId === "education"} />}
        >
          {(entry) => (
            <div>
              <EntryHeader entry={entry} titleSize="0.85em" />
              {section.sectionId === "skills" ? (
                <p className="mt-[0.2em] text-[0.78em] leading-relaxed text-[#3c434e]">
                  {entry.title}
                  {(() => {
                    const terms = [...entry.bullets, ...entry.keywords];
                    return terms.length > 0 ? `　${terms.join(" · ")}` : "";
                  })()}
                </p>
              ) : (
                <>
                  <BulletList entry={entry} size="0.8em" />
                  <KeywordLine entry={entry} size="0.66em" />
                </>
              )}
            </div>
          )}
        </Section>
      ))}
    </article>
  );
}

function CampusHeading({ title, education = false }: { title: string; education?: boolean }) {
  return (
    <h2
      className="flex items-center gap-[0.45em] pb-[0.22em] text-[0.8em] font-semibold tracking-[0.16em]"
      style={{ color: education ? TEAL : "#1b1e23", borderBottom: `0.06em solid ${education ? TEAL : "#d9dde3"}` }}
    >
      <span
        aria-hidden="true"
        className="inline-block h-[0.55em] w-[0.55em] rounded-[0.12em]"
        style={{ backgroundColor: education ? TEAL : "#8a919c" }}
      />
      <span>{title}</span>
    </h2>
  );
}
