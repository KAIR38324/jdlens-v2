import { Fragment } from "react";
import type { RenderEntry, RenderModel } from "../../_lib/render/model";
import { firstNumberFragment } from "../../_lib/render/lang";
import {
  BulletList,
  EntryHeader,
  KeywordChips,
  KeywordLine,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

const RAIL_SECTIONS = new Set(["skills", "languages", "certifications", "awards"]);

/**
 * 08 产品案（product-case）— 产品经理的双栏版式。
 * 页眉下「代表产品」卡片带：projects 前两项为大指标卡片（从 bullets 提取首个
 * 数字片段作大字指标，一行成果 + 关键词标签，没有数字则退化为普通卡片）；
 * 第 3 项起项目在主栏以标准条目续列（不丢字段）；主栏工作经历为日期左置的
 * 紧凑时间线；右栏技能与语言。
 */
export function ProductCaseTemplate({ model }: { model: RenderModel }) {
  const rail = model.sections.filter((section) => RAIL_SECTIONS.has(section.sectionId));
  const main = model.sections.filter((section) => !RAIL_SECTIONS.has(section.sectionId));

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b-[0.16em] border-[#1b1e23] pb-[0.45em]">
        <h1 className="text-[1.5em] font-semibold leading-tight tracking-tight">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.2em] text-[0.88em] text-[#3c434e]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.35em] text-[0.68em] leading-relaxed text-[#5d6570]">
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
      </header>

      <div className="mt-[0.6em] grid flex-1 grid-cols-[1fr_27%] gap-[1.1em]">
        <div>
          {main.map((section) => section.sectionId === "projects" ? (
            <Fragment key={section.sectionId}>
              <section data-paper-section={section.sectionId} aria-label={section.title} className="mt-[0.75em]">
                <h2 className="border-b border-[#d9dde3] pb-[0.22em] text-[0.78em] font-semibold tracking-[0.16em]">
                  {section.title}
                </h2>
                <ol className="mt-[0.35em] grid grid-cols-2 gap-[0.6em]">
                  {section.entries.slice(0, 2).map((entry) => (
                    <li key={entry.itemId} data-paper-entry={entry.itemId} className="break-inside-avoid rounded-[0.3em] border border-[#d9dde3] p-[0.6em]">
                      <ProductCard entry={entry} />
                    </li>
                  ))}
                </ol>
              </section>
              {section.entries.length > 2 ? (
                <Section
                  section={{ ...section, title: "更多项目", entries: section.entries.slice(2) }}
                  className="mt-[0.75em]"
                  heading={<h2 className="border-b border-[#d9dde3] pb-[0.22em] text-[0.78em] font-semibold tracking-[0.16em]">更多项目</h2>}
                  listClassName="mt-[0.35em] space-y-[0.5em]"
                >
                  {(entry) => <div><EntryHeader entry={entry} /><BulletList entry={entry} /><KeywordLine entry={entry} /></div>}
                </Section>
              ) : null}
            </Fragment>
          ) : (
            <Section
              key={section.sectionId}
              section={section}
              className="mt-[0.75em] first:mt-0"
              heading={
                <h2 className="border-b border-[#d9dde3] pb-[0.22em] text-[0.78em] font-semibold tracking-[0.16em]">
                  {section.title}
                </h2>
              }
              listClassName="mt-[0.35em] space-y-[0.5em]"
            >
              {(entry) => (
                <div className="flex gap-[0.9em]">
                  {entry.dateRange ? (
                    <span
                      className="w-[6.5em] shrink-0 pt-[0.15em] text-right text-[0.66em] leading-snug tabular-nums text-[#5d6570]"
                    >
                      {entry.dateRange}
                    </span>
                  ) : null}
                  <div className="min-w-0 flex-1 border-l border-[#e9ecf0] pl-[0.8em]">
                    <h3 className="text-[0.84em] font-semibold">
                      {entry.title}
                      {entry.subtitle ? (
                        <span className="font-normal text-[#3c434e]">　{entry.subtitle}</span>
                      ) : null}
                    </h3>
                    <BulletList entry={entry} size="0.78em" />
                    <KeywordLine entry={entry} size="0.64em" />
                  </div>
                </div>
              )}
            </Section>
          ))}
        </div>

        <aside className="border-l border-[#e9ecf0] pl-[1em]">
          {model.summary ? (
            <section data-paper-section="summary" aria-label="产品总结">
              <RailHeading title="产品总结" />
              <p className="mt-[0.3em] whitespace-pre-wrap text-[0.72em] leading-relaxed text-[#3c434e]">
                {model.summary}
              </p>
            </section>
          ) : null}
          {rail.map((section) => (
            <section data-paper-section={section.sectionId} key={section.sectionId} aria-label={section.title} className="mt-[0.7em]">
              <RailHeading title={section.title} />
              <ul className="mt-[0.3em] space-y-[0.4em] text-[0.72em] leading-relaxed">
                {section.entries.map((entry) => (
                  <li key={entry.itemId} data-paper-entry={entry.itemId}>
                    <span className="font-semibold">{entry.title}</span>
                    {entry.subtitle ? <span className="text-[#5d6570]"> · {entry.subtitle}</span> : null}
                    {entry.bullets.length > 0 ? (
                      <span className="block text-[#5d6570]">{entry.bullets.join("、")}</span>
                    ) : null}
                    {entry.keywords.length > 0 ? (
                      <span className="mt-[0.15em] block font-mono text-[0.9em] text-[#5d6570]">
                        {entry.keywords.join(" / ")}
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

function ProductCard({ entry }: { entry: RenderEntry }) {
  const metric = entry.bullets.map(firstNumberFragment).find((value) => value !== null) ?? null;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-[0.6em]">
        <h3 className="text-[0.82em] font-semibold">{entry.title}</h3>
        {entry.dateRange ? (
          <span className="shrink-0 text-[0.62em] tabular-nums text-[#5d6570]">
            {entry.dateRange}
          </span>
        ) : null}
      </div>
      {entry.subtitle ? (
        <p className="mt-[0.15em] text-[0.68em] text-[#5d6570]">{entry.subtitle}</p>
      ) : null}
      {metric ? (
        <p className="mt-[0.3em] text-[1.5em] font-semibold leading-none tabular-nums">
          {metric}
        </p>
      ) : null}
      {entry.bullets.length > 0 ? (
        <ul className="mt-[0.3em] space-y-[0.14em]">
          {entry.bullets.map((bullet, index) => (
            <li key={index} className="flex gap-[0.45em] text-[0.7em] leading-relaxed text-[#3c434e]">
              <span aria-hidden="true" className="shrink-0 text-[#5d6570]">
                •
              </span>
              <span className="min-w-0 whitespace-pre-wrap" style={{ overflowWrap: "anywhere" }}>
                {bullet}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <KeywordChips entry={entry} />
    </div>
  );
}

function RailHeading({ title }: { title: string }) {
  return (
    <h2 className="text-[0.68em] font-semibold uppercase tracking-[0.16em] text-[#5d6570]">
      {title}
    </h2>
  );
}
