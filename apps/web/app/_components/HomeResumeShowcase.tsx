import { ResumePaper } from "../app/_components/ResumePaper";
import type { RenderModel } from "../app/_lib/render/model";

/** Landing-only presentation. The shared renderer and business data are untouched. */
export function HomeResumeShowcase({ model }: { model: RenderModel }) {
  return (
    <section className="home-showcase" aria-labelledby="preview-heading">
      <div className="home-showcase-label">
        <h2 id="preview-heading" className="jd-eyebrow">真实产品预览</h2>
        <span>墨线 ATS · A4</span>
      </div>
      <figure>
        <div className="home-paper-frame" aria-hidden="true">
          <div className="home-paper-zoom">
            <ResumePaper model={model} mode="flow" />
          </div>
        </div>
        <figcaption className="home-sample-caption">
          虚构人物与机构，仅用于展示。示例不写入你的简历库。
        </figcaption>
      </figure>
      <details className="home-sample-reading">
        <summary>阅读示例全文</summary>
        <div className="home-sample-text">
          <h3>{model.fullName} · {model.headline}</h3>
          <p>{model.contact.join(" · ")}</p>
          <h4>职业摘要</h4>
          <p>{model.summary}</p>
          {model.sections.map((section) => (
            <section key={section.sectionId} aria-label={section.title}>
              <h4>{section.title}</h4>
              {section.entries.map((entry) => (
                <div key={entry.itemId}>
                  <h5>{entry.title}{entry.subtitle ? ` · ${entry.subtitle}` : ""}</h5>
                  {entry.dateRange ? <p className="home-sample-date">{entry.dateRange}</p> : null}
                  {entry.bullets.length > 0 ? <ul>{entry.bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul> : null}
                </div>
              ))}
            </section>
          ))}
        </div>
      </details>
    </section>
  );
}
