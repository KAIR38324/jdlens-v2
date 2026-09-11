import { blockTextOf, makeDraft, textOf, type SiteAdapter } from "./types";

/** 拉勾（lagou.com）职位详情页适配器。 */
export const lagouAdapter: SiteAdapter = {
  id: "lagou-v1",
  hosts: /(^|\.)lagou\.com$/,
  extract({ doc }) {
    const title = textOf(doc, [
      ".position-content .job-name .name",
      ".job-name .name",
      ".position-head .job-name",
      ".job-name-wrap .name",
    ]);
    const company = textOf(doc, [
      "#job_company .fl .company",
      ".company-info .company",
      ".job_company .company",
      ".company-name",
    ]);
    const location = textOf(doc, [
      ".position-content .work_addr",
      ".job-request .work_addr",
      ".position-head .work_addr",
      ".job-address",
    ]);
    const rawText = blockTextOf(doc, [
      ".job-detail",
      "#job_detail .job-detail",
      ".position-detail .job-detail",
      ".content .job-detail",
    ]);
    return makeDraft("lagou-v1", { title, company, location, rawText });
  },
};
