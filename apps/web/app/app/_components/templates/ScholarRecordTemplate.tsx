import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  QuoteBlock,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

/**
 * 12 学术志（scholar-record）— 学术/科研/教职申请的单栏版式。
 * 衬线全文、更宽的版心留白（内层补 padding 模拟 18mm 页边距）；
 * summary 变为「研究方向」引用块；projects 渲染为「代表作」悬挂缩进编号列表；
 * bullets 用破折号；章节题小号大写距款。尊重用户 sectionOrder（教育是否置前
 * 由用户数据决定，模板只做视觉层级）。
 */
export function ScholarRecordTemplate({ model }: { model: RenderModel }) {
  return (
    <article
      className="flex h-full flex-col px-[1.2em] font-display leading-[1.6]"
      style={{ color: "#1b1e23" }}
    >
      <header data-paper-section="basics" className="border-b border-[#1b1e23] pb-[0.55em] text-center">
        <h1 className="text-[1.6em] font-semibold tracking-[0.06em]">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.3em] text-[0.88em] italic text-[#3c434e]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.45em] text-[0.7em] leading-relaxed text-[#5d6570]">
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <QuoteBlock barColor="#1b1e23" className="mx-auto mt-[0.8em] max-w-[92%] text-center">
          <p className="text-[0.66em] font-semibold uppercase tracking-[0.28em] text-[#5d6570]">
            研究方向
          </p>
          <p className="mt-[0.3em] whitespace-pre-wrap text-[0.85em] italic leading-relaxed">
            {model.summary}
          </p>
        </QuoteBlock>
      ) : null}

      {model.sections.map((section) => section.sectionId !== "projects" ? (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.9em]"
          heading={<ScholarHeading title={section.title} />}
        >
          {(entry) => (
            <div>
              <EntryHeader entry={entry} titleSize="0.86em" />
              <BulletList entry={entry} marker="–" />
              <KeywordLine entry={entry} />
            </div>
          )}
        </Section>
      ) : (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.9em]"
          heading={<ScholarHeading title="代表作" />}
          listClassName="mt-[0.35em] space-y-[0.4em]"
        >
          {(entry, index) => (
            <div className="flex gap-[0.6em] pl-[0.2em]">
              <span aria-hidden="true" className="shrink-0 font-semibold text-[#5d6570]" style={{ fontSize: "0.78em" }}>
                [{index + 1}]
              </span>
              <div className="min-w-0">
                <h3 className="text-[0.86em] font-semibold">
                  {entry.title}
                  {entry.subtitle ? (
                    <span className="font-normal text-[#3c434e]">　{entry.subtitle}</span>
                  ) : null}
                </h3>
                {entry.dateRange ? (
                  <p className="text-[0.68em] tabular-nums text-[#5d6570]">{entry.dateRange}</p>
                ) : null}
                <BulletList entry={entry} marker="–" />
                <KeywordLine entry={entry} />
              </div>
            </div>
          )}
        </Section>
      ))}
    </article>
  );
}

function ScholarHeading({ title }: { title: string }) {
  return (
    <h2 className="text-center text-[0.78em] font-semibold uppercase tracking-[0.3em] text-[#1b1e23]">
      {title}
    </h2>
  );
}
