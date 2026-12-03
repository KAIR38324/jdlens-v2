import type { ComponentType, CSSProperties } from "react";
import type { RenderEntry, RenderModel } from "../../_lib/render/model";
import { getTemplate } from "../../_lib/templates";
import { BulletList, PaperContactText, PaperName, Section } from "./primitives";
import styles from "./chinese-resume-templates.module.css";

type Preset = "clean" | "campus" | "chronicle" | "technical" | "impact";
type TemplateProps = { model: RenderModel };

function ChineseResumeTemplate({ model, preset }: TemplateProps & { preset: Preset }) {
  const colors = { "--preset-accent": getTemplate(model.templateId)?.accent } as CSSProperties;

  return (
    <article className={styles.paper} data-chinese-preset={preset} lang="zh-CN" style={colors}>
      <IdentityHeader model={model} dark={preset === "technical"} />
      {model.summary.trim() ? (
        <section data-paper-section="summary" className={styles.section} aria-label="个人总结">
          <h2 className={styles.sectionTitle}>个人总结</h2>
          <p className={styles.summary}>{model.summary}</p>
        </section>
      ) : null}
      {model.sections.map((section) => (
        <Section
          key={section.sectionId}
          section={section}
          className={styles.section}
          listClassName={styles.entryList}
          heading={(
            <h2 className={styles.sectionTitle} data-education={section.sectionId === "education" || undefined}>
              {section.title}
            </h2>
          )}
        >
          {(entry) => (
            <ChineseResumeEntry entry={entry} preset={preset} experience={section.sectionId === "work" || section.sectionId === "projects"} />
          )}
        </Section>
      ))}
    </article>
  );
}

function IdentityHeader({ model, dark }: TemplateProps & { dark: boolean }) {
  return (
    <header data-paper-section="basics" className={styles.header}>
      <div className={styles.identity} data-resume-surface={dark ? "dark" : undefined}>
        <div className={styles.nameBlock}>
          <h1 className={styles.name}><PaperName text={model.fullName} /></h1>
          {model.headline.trim() ? <p className={styles.headline}>{model.headline}</p> : null}
        </div>
        {model.targetRoles.length > 0 ? (
          <p className={styles.intent}>
            <span className={styles.intentLabel}>求职意向</span>{"　"}
            <span>{model.targetRoles.join("、")}</span>
          </p>
        ) : null}
      </div>
      {model.contact.length > 0 ? <p className={styles.contact}><PaperContactText text={model.contact.join(" · ")} /></p> : null}
    </header>
  );
}

function ChineseResumeEntry({ entry, preset, experience }: { entry: RenderEntry; preset: Preset; experience: boolean }) {
  const technical = preset === "technical";
  const highlight = preset === "impact" && experience;
  const shortEntry = !entry.dateRange && entry.bullets.length === 0 && entry.keywords.length === 0;
  const date = entry.dateRange ? <span className={styles.date}>{entry.dateRange}</span> : null;
  const heading = (
    <div className={styles.entryIdentity} data-inline-title={shortEntry || undefined}>
      <h3>{entry.title}</h3>
      {entry.subtitle ? <p>{entry.subtitle}</p> : null}
    </div>
  );
  const keywords = entry.keywords.length > 0 ? (
    <p className={styles.keywords}>
      {technical && experience ? "技术关键词：" : "关键词："}{entry.keywords.join("、")}
    </p>
  ) : null;
  const details = (
    <>
      {technical ? keywords : null}
      <BulletList entry={entry} boldNums={highlight} className={styles.bullets} size="1em" />
      {technical ? null : keywords}
    </>
  );

  if (preset === "chronicle" && date) {
    return (
      <div className={styles.datedEntry}>
        {date}
        <div className={styles.datedBody}>{heading}{details}</div>
      </div>
    );
  }
  return (
    <div className={highlight ? styles.achievement : undefined}>
      <div className={styles.entryHeading}>{heading}{date}</div>
      {details}
    </div>
  );
}

export const CHINESE_RESUME_COMPONENTS = {
  "qingjian-apply": ({ model }) => <ChineseResumeTemplate model={model} preset="clean" />,
  "campus-jade": ({ model }) => <ChineseResumeTemplate model={model} preset="campus" />,
  "career-chronicle": ({ model }) => <ChineseResumeTemplate model={model} preset="chronicle" />,
  "engineering-dossier": ({ model }) => <ChineseResumeTemplate model={model} preset="technical" />,
  "impact-brief": ({ model }) => <ChineseResumeTemplate model={model} preset="impact" />,
} satisfies Record<string, ComponentType<TemplateProps>>;
