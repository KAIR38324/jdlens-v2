import type { RenderEntry, RenderModel, RenderSection } from "../../_lib/render/model";
import { PaperContactText, PaperName, Section, paperColumnAttributes } from "./primitives";
import styles from "./designer-portfolio-template.module.css";

const credentials = new Set(["education", "skills", "certifications", "awards", "languages"]);
const resultFigure = /([+−-]?\d+(?:[,.]\d+)*(?:\s*[→–]\s*[+−-]?\d+(?:[,.]\d+)*)?)(\s*(?:[%％‰]|分钟|小时|毫秒|秒|天|倍|万|亿|个组件|个|人|项|条|页|次|ms\b))/iu;

function Identity({ model, clay }: { model: RenderModel; clay: boolean }) {
  const { portfolio } = model;
  const portfolioIndex = portfolio ? model.contact.indexOf(`${portfolio.label}: ${portfolio.url}`) : -1;
  const contact = model.contact.filter((_, index) => index !== portfolioIndex);
  const roles = model.targetRoles.filter(role => !model.headline.includes(role));

  return (
    <header data-paper-section="basics" className={styles.header}>
      <div className={styles.identity}>
        <div className={styles.nameplate}>
          <h1><PaperName text={model.fullName} /></h1>
          {model.headline && <p className={styles.headline}>{model.headline}</p>}
          {roles.length > 0 && <p className={styles.focus}>{roles.join(" · ")}</p>}
        </div>
        {(portfolio || contact.length > 0) && (
          <div className={styles.contact} data-resume-surface={clay ? "dark" : undefined}>
            <p className={styles.contactLabel}>{portfolio?.label ?? "联系方式"}</p>
            {portfolio && <p className={styles.portfolio}><PaperContactText text={portfolio.url} /></p>}
            <ul className={styles.contactLines}>
              {contact.map((line, index) => <li key={index}><PaperContactText text={line} /></li>)}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}

function DesignerCase({ entry }: { entry: RenderEntry }) {
  const finalLine = entry.bullets.at(-1);
  const figure = finalLine && !finalLine.includes("\n") ? resultFigure.exec(finalLine) : null;
  const paragraphs = figure ? entry.bullets.slice(0, -1) : entry.bullets;

  return (
    <div className={styles.case}>
      <div className={styles.caseIdentity}>
        <h3>{entry.title}</h3>
        {entry.subtitle && <p className={styles.role}>{entry.subtitle}</p>}
        {entry.dateRange && <p className={styles.date}>{entry.dateRange}</p>}
      </div>
      <div className={styles.caseBody}>
        {paragraphs.map((line, index) => <p key={index} data-paper-point="">{line}</p>)}
        {figure && finalLine && (
          <p className={styles.result} data-portfolio-result="true" data-paper-point="">
            {finalLine.slice(0, figure.index)}
            <strong>{figure[1]}</strong><span className={styles.resultUnit}>{figure[2]}</span>
            {finalLine.slice(figure.index + figure[0].length)}
          </p>
        )}
        {entry.keywords.length > 0 && <p className={styles.keywords}>{entry.keywords.join(" · ")}</p>}
      </div>
    </div>
  );
}

function DetailSection({ section }: { section: RenderSection }) {
  const listClassName = [styles.detailList, section.sectionId === "education" ? styles.educationList : ""].join(" ");
  const skills = section.sectionId === "skills";
  return (
    <Section section={section} className={styles.detailSection} listClassName={listClassName}
      heading={<h2 className={styles.detailHeading}>{skills ? "专业技能" : section.title}</h2>}>
      {(entry) => skills && entry.subtitle && !entry.dateRange && !entry.bullets.length && !entry.keywords.length ? (
        <div className={styles.skill}><h3>{entry.title}</h3><p>{entry.subtitle}</p></div>
      ) : (
        <>
          <h3>{entry.title}</h3>
          {(entry.subtitle || entry.dateRange) && (
            <div className={styles.meta}>
              {entry.subtitle && <span>{entry.subtitle}</span>}
              {entry.dateRange && <span className={styles.date}>{entry.dateRange}</span>}
            </div>
          )}
          {entry.bullets.map((line, index) => <p className={styles.detailLine} key={index} data-paper-point="">{line}</p>)}
          {entry.keywords.length > 0 && <p className={styles.keywords}>{entry.keywords.join(" · ")}</p>}
        </>
      )}
    </Section>
  );
}

export function DesignerPortfolioTemplate({ model }: { model: RenderModel }) {
  const clay = model.templateId === "designer-portfolio-clay";
  const projects = model.sections.find(section => section.sectionId === "projects");
  const details = model.sections.filter(section => section.sectionId !== "projects");
  const work = details.filter(section => !credentials.has(section.sectionId));
  const background = details.filter(section => credentials.has(section.sectionId));
  const detail = (section: RenderSection) => <DetailSection key={section.sectionId} section={section} />;

  return (
    <article className={clay ? `${styles.paper} ${styles.clay}` : styles.paper} data-designer-portfolio={clay ? "clay" : "white"} lang="zh-CN">
      <Identity model={model} clay={clay} />
      {model.summary && <section data-paper-section="summary" aria-label="个人总结" className={styles.summary}><p>{model.summary}</p></section>}
      {projects && (
        <Section section={{ ...projects, title: "代表项目" }} className="" listClassName={styles.projectList}
          heading={<h2 className={styles.projectHeading}>代表项目</h2>}>
          {(entry) => <DesignerCase entry={entry} />}
        </Section>
      )}
      {work.length > 0 && background.length > 0 ? (
        <div {...paperColumnAttributes(model)} className={styles.details}>
          <div data-paper-lane="main">{work.map(detail)}</div>
          <div data-paper-lane="sidebar" className={styles.credentials}>{background.map(detail)}</div>
        </div>
      ) : details.map(detail)}
    </article>
  );
}
