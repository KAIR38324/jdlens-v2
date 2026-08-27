/**
 * Hand-written sample resume used ONLY by the landing page product preview.
 * It is rendered through the exact same buildRenderModel + ResumePaper path
 * as real user data, so what visitors see is what the editor produces (F01:
 * 真实产品预览). Clearly labelled as a sample; no fabricated marketing
 * numbers, logos or testimonials.
 */
import { emptyResumeContent } from "@jdlens/domain";
import type { ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated";

export function sampleResumeContent(): ResumeContent {
  const content = emptyResumeContent();
  content.basics.fullName = "林晓";
  content.basics.headline = "前端工程师 · 交易系统方向";
  content.basics.email = "linxiao@example.com";
  content.basics.phone = "138****0000";
  content.basics.location = "上海";
  content.basics.summary =
    "五年前端开发经验，负责过订单与清结算系统的前端架构。关注可观测性与灰度发布，习惯把每一次上线当作一次可回滚的校对。";
  content.work.push({
    itemId: "sample-work-1",
    title: "某科技公司",
    subtitle: "高级前端工程师",
    startDate: { year: 2022, month: 4 },
    bullets: [
      "主导订单中心前端重构，首屏渲染时间下降 38%",
      "建立组件快照与契约测试，回归缺陷数连续三个季度下降",
    ],
  });
  content.work.push({
    itemId: "sample-work-2",
    title: "某互联网公司",
    subtitle: "前端工程师",
    startDate: { year: 2020, month: 7 },
    endDate: { year: 2022, month: 3 },
    bullets: ["负责清结算后台的日常需求与稳定性治理"],
  });
  content.projects.push({
    itemId: "sample-project-1",
    title: "订单状态机可视化工具",
    subtitle: "独立开发者",
    bullets: ["开源项目，被三个团队用于排查线上状态流转问题"],
  });
  content.education.push({
    itemId: "sample-edu-1",
    title: "某大学",
    subtitle: "软件工程 · 本科",
    startDate: { year: 2016, month: 9 },
    endDate: { year: 2020, month: 6 },
    bullets: [],
  });
  content.skills.push(
    { itemId: "sample-skill-1", title: "TypeScript / React", subtitle: "熟练", bullets: [] },
    { itemId: "sample-skill-2", title: "前端可观测性", subtitle: "熟练", bullets: [] },
  );
  return content;
}

export const SAMPLE_PRESENTATION: Pick<
  ResumePresentation,
  "templateId" | "paper" | "sectionOrder" | "hiddenSections"
> = {
  templateId: "template-ats",
  paper: "A4",
  sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"],
  hiddenSections: [],
};

export const SAMPLE_PRESENTATION_ENGINEERING: typeof SAMPLE_PRESENTATION = {
  ...SAMPLE_PRESENTATION,
  templateId: "template-engineering",
};
