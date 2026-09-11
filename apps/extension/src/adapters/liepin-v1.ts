import { blockTextOf, makeDraft, textOf, type SiteAdapter } from "./types";

/** 猎聘（liepin.com）职位详情页适配器。 */
export const liepinAdapter: SiteAdapter = {
  id: "liepin-v1",
  hosts: /(^|\.)liepin\.com$/,
  extract({ doc }) {
    const title = textOf(doc, [
      ".job-title-box .job-title h1",
      ".job-title-box h1",
      ".title-info h1",
      ".name-box h1",
      "h1",
    ]);
    const company = textOf(doc, [
      ".job-title-box .company-name",
      ".company-info-top-box .company-name",
      ".title-info .company-name",
      ".comp-name",
    ]);
    const location = textOf(doc, [
      ".job-title-box .job-place",
      ".job-title-box .job-property .dq",
      ".basic-infor .place",
      ".job-address",
    ]);
    const rawText = blockTextOf(doc, [
      ".job-description .content",
      ".job-description .job-intro",
      ".job-detail-main-box .content",
      ".job-detail-content .content-word",
      ".detail-left .content",
    ]);
    return makeDraft("liepin-v1", { title, company, location, rawText });
  },
};
