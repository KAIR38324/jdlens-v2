import type { RenderEntry } from "../../_lib/render/model";
import type { RenderModel } from "../../_lib/render/model";
import { boldNumbers } from "../../_lib/render/lang";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  QuoteBlock,
  RuleHeading,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

const ACCENT = "#2f5fd0";

/**
 * 07 析策（consult-narrative）— 咨询提案风单栏版式。
 * summary 为左侧粗竖线引用块；每个条目最后一条 bullet 视为「结果」，加左侧
 * 强调边并加粗句中数字；条目间留白显著大于其他模板；章节题小字距款加底部
 * 细线；每页页脚「第 X 页 / 共 Y 页」由分页器注入（pageFooter）。
 */
export function ConsultNarrativeTemplate({ model }: { model: RenderModel }) {
  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="pb-[0.2em]">
        <h1 className="text-[1.6em] font-semibold leading-tight tracking-tight">
          <PaperName text={model.fullName} />
        </h1>
        {model.headline ? (
          <p className="mt-[0.25em] text-[0.9em] text-[#3c434e]">{model.headline}</p>
        ) : null}
        {model.contact.length > 0 ? (
          <p className="mt-[0.4em] text-[0.7em] leading-relaxed text-[#5d6570]">
            <PaperContactText text={model.contact.join("　·　")} />
          </p>
        ) : null}
      </header>

      {model.summary ? (
        <QuoteBlock barColor={ACCENT} className="mt-[0.6em]">
          <p className="whitespace-pre-wrap text-[0.86em] leading-relaxed">{model.summary}</p>
        </QuoteBlock>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[1.05em]"
          listClassName="mt-[0.45em] space-y-[0.85em]"
          heading={<RuleHeading title={section.title} size="0.78em" />}
        >
          {(entry) => <ConsultEntry entry={entry} />}
        </Section>
      ))}
    </article>
  );
}

function ConsultEntry({ entry }: { entry: RenderEntry }) {
  const result = entry.bullets.length > 0 ? entry.bullets[entry.bullets.length - 1]! : null;
  const context = result ? entry.bullets.slice(0, -1) : entry.bullets;
  return (
    <div>
      <EntryHeader entry={entry} />
      <BulletList entry={{ ...entry, bullets: context }} />
      {result ? (
        <p
          className="mt-[0.3em] border-l-[0.18em] pl-[0.6em] text-[0.82em] leading-relaxed"
          style={{ borderColor: ACCENT }}
        >
          {boldNumbers(result)}
        </p>
      ) : null}
      <KeywordLine entry={entry} />
    </div>
  );
}
