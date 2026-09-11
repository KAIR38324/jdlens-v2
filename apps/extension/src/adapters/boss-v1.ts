import { blockTextOf, makeDraft, textOf, type SiteAdapter } from "./types";

/** BOSS 直聘（zhipin.com）职位详情页适配器：多策略 selector，按已知结构从新到旧。 */
export const bossAdapter: SiteAdapter = {
  id: "boss-v1",
  hosts: /(^|\.)zhipin\.com$/,
  extract({ doc }) {
    const title = textOf(doc, [
      ".job-detail-section .job-title h1",
      ".job-banner .job-title h1",
      ".job-primary .name h1",
      "h1.name",
      "h1",
    ]);
    const company = textOf(doc, [
      ".job-detail-section .sider-company .name",
      ".company-info .name",
      ".job-primary .info-company .name",
      ".sider-company p",
    ]);
    const location = textOf(doc, [
      ".job-detail-section .job-address",
      ".job-primary .text-city",
      ".job-banner .location",
      ".job-detail-top .location",
    ]);
    const rawText = blockTextOf(doc, [
      ".job-detail-section .text",
      ".job-sec-text",
      ".job-detail-section .job-sec .text",
      ".job-detail .detail-content",
      "[class*='job-detail'] [class*='desc']",
    ]);
    return makeDraft("boss-v1", { title, company, location, rawText });
  },
};
