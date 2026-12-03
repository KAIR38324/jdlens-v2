import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  ElegantHeading,
  EntryHeader,
  KeywordLine,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

/**
 * 03 雅正文韵（han-elegant）— 中文排版优先的专项模板。
 * 衬线全文、舒展行距、暖纸色满宽页眉色块（笺纸意象）、对称式全角标点章节题、
 * 日期右对齐、总结首行缩进两字符两端对齐、bullets 用中式圆点「·」。
 * 混排时长英文词以 anywhere 优雅换行，不破版。
 */
export function HanElegantTemplate({ model }: { model: RenderModel }) {
  return (
    <article
      className="flex h-full flex-col font-display leading-[1.64]"
      style={{ color: "#1b1e23" }}
    >
      <header data-paper-section="basics" className="bg-[#f6f4ef] px-[1.1em] py-[0.85em] text-center">
        <h1 className="text-[1.65em] font-semibold tracking-[0.08em]">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.3em] text-[0.88em] tracking-[0.12em]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.5em] text-[0.7em] leading-relaxed text-[#5d6570]">
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.9em]">
          <ElegantHeading title="个人总结" />
          <p
            className="mt-[0.4em] whitespace-pre-wrap text-justify indent-[2em] text-[0.86em]"
            style={{ overflowWrap: "anywhere" }}
          >
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.9em]"
          heading={<ElegantHeading title={section.title} />}
        >
          {(entry) => (
            <div>
              <EntryHeader entry={entry} />
              <BulletList entry={entry} marker="·" size="0.84em" />
              <KeywordLine entry={entry} prefix="关键词：" />
            </div>
          )}
        </Section>
      ))}
    </article>
  );
}
