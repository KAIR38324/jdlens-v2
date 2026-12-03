import type { RenderModel } from "../../_lib/render/model";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  RuleHeading,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

/**
 * 06 领御（lead-vista）— 管理领导力岗位的单栏版式。
 * 页眉下「领导力速览」统计带：从业年限/任职数/项目数/语言数全部由数据实时
 * 计算（model.facts），没有的数据不显示；工作经历 bullets 数字片段自动加粗。
 */
export function LeadVistaTemplate({ model }: { model: RenderModel }) {
  const { facts } = model;
  const stats: Array<{ value: string; label: string }> = [];
  if (facts.workYears !== null) stats.push({ value: String(facts.workYears), label: "年从业" });
  if (facts.workCount > 0) stats.push({ value: String(facts.workCount), label: "段任职" });
  if (facts.projectCount > 0) stats.push({ value: String(facts.projectCount), label: "个项目" });
  if (facts.languageCount > 0) stats.push({ value: String(facts.languageCount), label: "门语言" });

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b-[0.16em] border-[#1b1e23] pb-[0.5em]">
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

      {stats.length > 0 ? (
        <div
          role="group"
          aria-label="领导力速览"
          className="mt-[0.7em] grid grid-cols-4 divide-x divide-[#d9dde3] border-y border-[#d9dde3] py-[0.5em]"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="px-[0.6em] text-center">
              <p className="text-[1.5em] font-semibold leading-none tabular-nums">
                {stat.value}
              </p>
              <p className="mt-[0.3em] text-[0.62em] tracking-[0.14em] text-[#5d6570]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.8em]">
          <RuleHeading title="个人总结" />
          <p className="mt-[0.3em] whitespace-pre-wrap text-[0.84em] leading-relaxed">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className="mt-[0.85em]"
          heading={<RuleHeading title={section.title} />}
        >
          {(entry) => (
            <div>
              <EntryHeader entry={entry} />
              <BulletList entry={entry} boldNums={section.sectionId === "work"} />
              <KeywordLine entry={entry} />
            </div>
          )}
        </Section>
      ))}
    </article>
  );
}
