import { blockTextOf, makeDraft, textOf, type SiteAdapter } from "./types";

/** LinkedIn（linkedin.com）职位详情页适配器。 */
export const linkedinAdapter: SiteAdapter = {
  id: "linkedin-v1",
  hosts: /(^|\.)linkedin\.com$/,
  extract({ doc }) {
    const title = textOf(doc, [
      "h1.jobs-unified-top-card__job-title",
      ".jobs-unified-top-card h1",
      "h1.t-24",
      "h1",
    ]);
    const company = textOf(doc, [
      ".jobs-unified-top-card__company-name",
      ".jobs-unified-top-card__subtitle .app-aware-link",
      ".topcard__org-name-link",
    ]);
    const location = textOf(doc, [
      ".jobs-unified-top-card__bullet",
      ".jobs-unified-top-card__subtitle .jobs-unified-top-card__workplace-type",
      ".topcard__flavor--bullet",
    ]);
    const rawText = blockTextOf(doc, [
      ".jobs-description-content__text",
      "article.jobs-description__container",
      ".jobs-box__html-content",
      "#job-details",
      ".description__text",
    ]);
    return makeDraft("linkedin-v1", { title, company, location, rawText });
  },
};
