import type { RenderEntry, RenderModel } from "../../_lib/render/model";
import {
  formatDateRangeEn,
  sectionTitleEn,
  splitBilingual,
} from "../../_lib/render/lang";
import {
  BulletList,
  KeywordLine,
  RuleHeading,
  PaperContactText,
  PaperName,
} from "./primitives";

/** 进入双栏镜像的阈值：英文内容既要有量（≥40 个非空白字符）也要有成比例。 */
const BILINGUAL_MIN_EN_CHARS = 40;
const BILINGUAL_MIN_RATIO = 0.15;

interface TwinEntry {
  itemId: string;
  zh: RenderEntry;
  en: RenderEntry;
}

interface TwinSection {
  sectionId: string;
  zhTitle: string;
  enTitle: string;
  entries: TwinEntry[];
}

interface TwinPlan {
  bilingual: boolean;
  /** 英文内容占比（诊断/测试用）。 */
  enRatio: number;
  sections: TwinSection[];
}

/** 统计正文（不含页眉）按脚本拆分的字符量，决定镜像或诚实降级。 */
function analyzeModel(model: RenderModel): { enChars: number; totalChars: number; sections: TwinSection[] } {
  let enChars = 0;
  let totalChars = 0;
  const sections: TwinSection[] = model.sections.map((section) => ({
    sectionId: section.sectionId,
    zhTitle: section.title,
    enTitle: sectionTitleEn(section.sectionId, section.title),
    entries: section.entries.map((entry) => {
      const splitField = (value: string) => {
        const parts = splitBilingual(value);
        enChars += parts.en.replace(/\s/g, "").length;
        totalChars += value.replace(/\s/g, "").length;
        return parts;
      };
      const title = splitField(entry.title);
      const subtitle = entry.subtitle ? splitField(entry.subtitle) : null;
      const bullets = entry.bullets.map((bullet) => {
        const parts = splitBilingual(bullet);
        enChars += parts.en.replace(/\s/g, "").length;
        totalChars += bullet.replace(/\s/g, "").length;
        return parts;
      });
      const keywords = entry.keywords.map((keyword) => {
        const parts = splitBilingual(keyword);
        enChars += parts.en.replace(/\s/g, "").length;
        totalChars += keyword.replace(/\s/g, "").length;
        return parts;
      });
      const enDateRange = model.appearance?.dateFormat ? entry.dateRange : formatDateRangeEn(entry) ?? entry.dateRange;
      return {
        itemId: entry.itemId,
        zh: {
          ...entry,
          title: title.zh || entry.title,
          subtitle: subtitle ? subtitle.zh || entry.subtitle : undefined,
          bullets: bullets.map((b) => b.zh || b.en).filter((b) => b.trim().length > 0),
          keywords: keywords.map((k) => k.zh || k.en).filter((k) => k.trim().length > 0),
        },
        en: {
          ...entry,
          title: title.en,
          subtitle: subtitle?.en ?? undefined,
          bullets: bullets.map((b) => b.en).filter((b) => b.trim().length > 0),
          keywords: keywords.map((k) => k.en).filter((k) => k.trim().length > 0),
          dateRange: enDateRange,
        },
      };
    }),
  }));
  return { enChars, totalChars, sections };
}

export function planBilingualTwin(model: RenderModel): TwinPlan {
  const { enChars, totalChars, sections } = analyzeModel(model);
  const bilingual =
    totalChars > 0 &&
    enChars >= BILINGUAL_MIN_EN_CHARS &&
    enChars / totalChars >= BILINGUAL_MIN_RATIO;
  return { bilingual, enRatio: totalChars > 0 ? enChars / totalChars : 0, sections };
}

/**
 * 14 同衡（bilingual-twin）— 中英镜像双栏。
 * 左栏渲染用户内容的中文部分、右栏渲染同一事实的英文部分（仅分区，不翻译、
 * 不编造）；栏间发丝线，全宽双语页眉。内容基本为单一语言时诚实降级为单栏
 * （不制造大片空白栏）。DOM 顺序 = 左栏完整 → 右栏完整（阅读顺序已声明）。
 */
export function BilingualTwinTemplate({ model }: { model: RenderModel }) {
  const plan = planBilingualTwin(model);
  const nameParts = splitBilingual(model.fullName);
  const headlineParts = splitBilingual(model.headline);
  const summaryParts = splitBilingual(model.summary);
  const enSummary = summaryParts.en;
  const zhSummary = summaryParts.zh || (enSummary ? "" : model.summary);

  const header = (
    <header data-paper-section="basics" className="border-b border-[#1b1e23] pb-[0.5em] text-center">
      <h1 className="text-[1.55em] font-semibold leading-tight tracking-tight">
        <PaperName text={[nameParts.zh || model.fullName, nameParts.en].filter(Boolean).join(" · ")} />
      </h1>
      {[headlineParts.zh, headlineParts.en].filter(Boolean).length > 0 ? (
        <p className="mt-[0.25em] text-[0.88em] text-[#3c434e]">
          {[headlineParts.zh, headlineParts.en].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {model.contact.length > 0 ? (
        <p className="mt-[0.4em] text-[0.68em] leading-relaxed text-[#5d6570]">
          <PaperContactText text={model.contact.join("　·　")} />
        </p>
      ) : null}
    </header>
  );

  if (!plan.bilingual) {
    // 诚实降级：单一语言内容渲染为同衡单栏版式（保留模板身份，不造空栏）。
    return (
      <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
        {header}
        {model.summary ? (
          <section data-paper-section="summary" aria-label="个人总结" className="mt-[0.8em]">
            <RuleHeading title="个人总结" />
            <p className="mt-[0.3em] whitespace-pre-wrap text-[0.84em] leading-relaxed">
              {model.summary}
            </p>
          </section>
        ) : null}
        {model.sections.map((section) => (
          <TwinSectionBlock key={section.sectionId} sectionId={section.sectionId} title={section.title} entries={section.entries} />
        ))}
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col" style={{ color: "#1b1e23" }}>
      {header}
      <div data-synchronize-columns="true" className="mt-[0.6em] grid grid-cols-2 gap-[1.2em]">
        <div className="border-r border-[#d9dde3] pr-[1.2em]">
          {zhSummary ? (
            <section data-paper-section="summary" aria-label="个人总结">
              <RuleHeading title="个人总结" size="0.78em" />
              <p className="mt-[0.3em] whitespace-pre-wrap text-[0.82em] leading-relaxed">
                {zhSummary}
              </p>
            </section>
          ) : null}
          {plan.sections.map((section) => (
            <TwinSectionBlock
              key={section.sectionId}
              sectionId={section.sectionId}
              title={section.zhTitle}
              entries={section.entries.map((entry) => entry.zh)}
            />
          ))}
        </div>
        <div>
          {enSummary ? (
            <section data-paper-section="summary" aria-label="Summary">
              <RuleHeading title="Summary" size="0.78em" />
              <p className="mt-[0.3em] whitespace-pre-wrap text-[0.82em] leading-relaxed">
                {enSummary}
              </p>
            </section>
          ) : null}
          {plan.sections.map((section) => (
            <TwinSectionBlock
              key={section.sectionId}
              sectionId={section.sectionId}
              title={section.enTitle}
              entries={section.entries.map((entry) => entry.en)}
              empty={section.entries.every((entry) => isEmptyEntry(entry.en))}
            />
          ))}
        </div>
      </div>
    </article>
  );
}

function isEmptyEntry(entry: RenderEntry): boolean {
  return (
    entry.title.trim().length === 0 &&
    !entry.subtitle &&
    entry.bullets.length === 0 &&
    entry.keywords.length === 0
  );
}

function TwinSectionBlock({
  sectionId,
  title,
  entries,
  empty = false,
}: {
  sectionId: string;
  title: string;
  entries: RenderEntry[];
  empty?: boolean;
}) {
  if (empty || entries.length === 0) return null;
  return (
    <section data-paper-section={sectionId} aria-label={title} className="mt-[0.6em] first:mt-0">
      <RuleHeading title={title} size="0.78em" />
      <ol className="mt-[0.3em] space-y-[0.35em]">
        {entries.map((entry) => (
          <li key={entry.itemId} data-paper-entry={entry.itemId} className="break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-x-[1em]">
              {entry.title || entry.subtitle ? (
                <h3 className="text-[0.84em] font-semibold">
                  {entry.title}
                  {entry.subtitle ? (
                    <span className="font-normal text-[#3c434e]">
                      {entry.title ? "　" : ""}
                      {entry.subtitle}
                    </span>
                  ) : null}
                </h3>
              ) : null}
              {entry.dateRange ? (
                <span className="text-[0.68em] tabular-nums text-[#5d6570]">
                  {entry.dateRange}
                </span>
              ) : null}
            </div>
            <BulletList entry={entry} size="0.8em" />
            <KeywordLine entry={entry} size="0.66em" />
          </li>
        ))}
      </ol>
    </section>
  );
}
