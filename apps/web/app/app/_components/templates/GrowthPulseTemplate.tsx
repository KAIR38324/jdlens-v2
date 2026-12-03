import type { RenderModel, RenderSection } from "../../_lib/render/model";
import { percentFragment } from "../../_lib/render/lang";
import {
  BulletList,
  EntryHeader,
  KeywordLine,
  Section,
  PaperContactText,
  PaperName,
} from "./primitives";

const ACCENT = "#2f5fd0";

/**
 * 09 增长看板（growth-pulse）— 结果指标开场的单栏版式。
 * 页眉下 KPI 横带：遍历全部工作经历 bullets 提取「数字+%」片段取前 4（带来源
 * 公司）；bullets 数字自动加粗；技能区为三列文本矩阵；章节题 accent 短竖条。
 * 没有任何 % 指标时横带整体隐藏（不虚构数据）。
 */
export function GrowthPulseTemplate({ model }: { model: RenderModel }) {
  const work = model.sections.find((section) => section.sectionId === "work");
  const kpis: Array<{ value: string; source: string }> = [];
  for (const entry of work?.entries ?? []) {
    for (const bullet of entry.bullets) {
      const value = percentFragment(bullet);
      if (value) kpis.push({ value, source: entry.title });
      if (kpis.length >= 4) break;
    }
    if (kpis.length >= 4) break;
  }

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      <header data-paper-section="basics" className="border-b border-[#d9dde3] pb-[0.5em]">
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

      {kpis.length > 0 ? (
        <div
          role="group"
          aria-label="关键增长指标"
          className="mt-[0.65em] grid gap-[0.4em] border-y border-[#d9dde3] py-[0.45em]"
          style={{ gridTemplateColumns: `repeat(${Math.min(kpis.length, 4)}, 1fr)` }}
        >
          {kpis.map((kpi, index) => (
            <div key={`${kpi.value}-${index}`} className="px-[0.5em]">
              <p className="text-[1.35em] font-semibold leading-none tabular-nums" style={{ color: ACCENT }}>
                {kpi.value}
              </p>
              <p
                className="mt-[0.3em] truncate text-[0.6em] tracking-wide text-[#5d6570]"
                title={kpi.source}
              >
                {kpi.source}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {model.summary ? (
        <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.8em]">
          <PulseHeading title="个人总结" />
          <p className="mt-[0.3em] whitespace-pre-wrap text-[0.84em] leading-relaxed">
            {model.summary}
          </p>
        </section>
      ) : null}

      {model.sections.map((section) =>
        section.sectionId === "skills" ? (
          <SkillsMatrix key={section.sectionId} section={section} />
        ) : (
          <Section
            key={section.sectionId}
            section={section}
            className="mt-[0.85em]"
            heading={<PulseHeading title={section.title} />}
          >
            {(entry) => (
              <div>
                <EntryHeader entry={entry} />
                <BulletList entry={entry} boldNums={section.sectionId === "work"} />
                <KeywordLine entry={entry} />
              </div>
            )}
          </Section>
        ),
      )}
    </article>
  );
}

function PulseHeading({ title }: { title: string }) {
  return (
    <h2 className="flex items-center gap-[0.45em] text-[0.82em] font-semibold tracking-[0.14em]">
      <span aria-hidden="true" className="inline-block h-[0.85em] w-[0.16em]" style={{ backgroundColor: ACCENT }} />
      <span>{title}</span>
    </h2>
  );
}

function SkillsMatrix({ section }: { section: RenderSection }) {
  return (
    <section data-paper-section={section.sectionId} aria-label={section.title} className="mt-[0.85em]">
      <PulseHeading title={section.title} />
      <ol className="mt-[0.35em] grid grid-cols-3 gap-x-[1em] gap-y-[0.3em]">
        {section.entries.map((entry) => (
          <li key={entry.itemId} data-paper-entry={entry.itemId} className="break-inside-avoid text-[0.78em] leading-relaxed">
            <span className="font-semibold">{entry.title}</span>
            {entry.subtitle ? <span className="text-[#5d6570]"> · {entry.subtitle}</span> : null}
            {(() => {
              const terms = [...entry.bullets, ...entry.keywords];
              return terms.length > 0 ? (
                <span className="text-[#5d6570]">：{terms.join("、")}</span>
              ) : null;
            })()}
          </li>
        ))}
      </ol>
    </section>
  );
}
