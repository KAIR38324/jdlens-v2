import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  CenteredRuleHeading,
  EntryHeader,
  KeywordLine,
  Section,
  SOFT,
  PaperContactText,
  PaperName,
} from "./primitives";

/**
 * 02 衡仪经典（classic-balance）— 居中对称轴的经典商务版式。
 * 衬线姓名、居中章节题、左右发丝线随标题宽度自动延伸；联系信息合并为一行
 * 「·」分隔。DOM 顺序与单栏一致（居中只是视觉对齐）。
 */
export function ClassicBalanceTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col font-display" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b border-[#1b1e23] pb-[0.6em] text-center">
        <h1 className="text-[1.7em] font-semibold leading-tight tracking-wide">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.3em] text-[0.9em]" style={{ color: SOFT }}>
            {model.headline}
          </p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.5em] text-[0.72em] leading-relaxed" style={{ color: SOFT }}>
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.9em]">
          <CenteredRuleHeading title="个人总结" />
          <p className="mx-auto mt-[0.35em] max-w-[92%] whitespace-pre-wrap text-center text-[0.84em] leading-relaxed">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.95em]"
          heading={<CenteredRuleHeading title={section.title} />}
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
