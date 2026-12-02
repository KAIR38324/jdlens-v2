/**
 * Hand-written sample resume for the product and empty wizard previews.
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
  content.basics.headline = "高级前端工程师 · 企业应用方向";
  content.basics.email = "linxiao@example.com";
  content.basics.phone = "138 0000 0000（示例）";
  content.basics.location = "上海";
  content.basics.links = [{ label: "作品集", url: "https://portfolio.example.invalid/lin" }];
  content.basics.summary =
    "六年前端开发经验，专注订单、财务与企业协作系统。熟悉从需求梳理、交互实现到测试发布的完整流程，关注复杂状态、可访问性与长期维护。希望在产品与工程协作中，把业务规则变成清晰可靠的使用体验。";
  content.targetRoles = ["高级前端工程师"];
  content.work.push({
    itemId: "sample-work-1",
    title: "北辰科技（虚构）",
    subtitle: "高级前端工程师",
    startDate: { year: 2023, month: 4 },
    endDate: { year: 2026, month: 8 },
    bullets: [
      "负责订单中心与售后工作台，梳理订单状态、权限和异常路径，维护 React 与 TypeScript 组件。",
      "与产品、设计和后端协作拆分业务模块，为查询、审核与批量操作建立一致的交互规范。",
      "补充组件测试与端到端用例，完善错误监控、灰度发布和回滚检查，记录关键变更的验证步骤。",
      "处理查询竞态、重复提交与失效会话，约定请求取消和状态回收方式，让异常后的下一步操作清楚可见。",
    ],
  });
  content.work.push({
    itemId: "sample-work-2",
    title: "青禾软件（虚构）",
    subtitle: "前端工程师",
    startDate: { year: 2020, month: 7 },
    endDate: { year: 2023, month: 3 },
    bullets: [
      "开发财务对账与费用审批模块，处理长表格、筛选状态和表单校验，支持业务人员日常核对。",
      "整理通用表单和数据展示组件，协同后端定义接口边界，为遗留流程补充测试与使用说明。",
      "跟随财务同事核对业务流程，将金额精度、审批退回和跨期查询整理为验收场景，参与需求评审与交付演示。",
    ],
  });
  content.projects.push({
    itemId: "sample-project-1",
    title: "订单流程排查工具",
    subtitle: "前端负责人",
    startDate: { year: 2024, month: 3 },
    endDate: { year: 2024, month: 11 },
    bullets: [
      "将订单事件与状态关系整理为可检索的时间线，提供异常节点定位和原始记录查看。",
      "设计空态、加载与错误反馈，并为键盘操作、长文本和边界状态编写测试用例。",
      "14 → 8 分钟　模拟排查中，定位异常节点的用时中位数。",
    ],
  });
  content.projects.push({
    itemId: "sample-project-2",
    title: "团队组件文档站",
    subtitle: "开发与维护",
    startDate: { year: 2022, month: 5 },
    endDate: { year: 2023, month: 2 },
    bullets: [
      "整理表单、筛选器和通知组件的使用示例，记录交互约定、可访问名称与常见错误处理。",
      "28 个组件　完成参数说明、可复现示例和升级指引。",
    ],
  });
  content.education.push({
    itemId: "sample-edu-1",
    title: "海川大学（虚构）",
    subtitle: "软件工程 · 本科",
    startDate: { year: 2016, month: 9 },
    endDate: { year: 2020, month: 6 },
    bullets: ["学习数据结构、数据库、软件工程与人机交互，毕业项目为校园事务协作系统。"],
  });
  content.skills.push(
    { itemId: "sample-skill-1", title: "前端开发", subtitle: "TypeScript · React · HTML / CSS", bullets: [] },
    { itemId: "sample-skill-2", title: "工程与质量", subtitle: "组件设计 · Vitest · Playwright · 可访问性", bullets: [] },
    { itemId: "sample-skill-3", title: "协作与交付", subtitle: "需求拆解 · 接口协作 · Git · 技术文档", bullets: [] },
  );
  content.languages = [{
    itemId: "sample-language-1",
    title: "英语",
    subtitle: "技术文档阅读与书面沟通",
    bullets: ["阅读框架文档、版本说明与问题讨论，能够整理英文复现步骤，并结合示例验证技术方案。"],
  }];
  return content;
}

export const SAMPLE_PRESENTATION: Pick<
  ResumePresentation,
  "templateId" | "paper" | "sectionOrder" | "hiddenSections"
> = {
  templateId: "inkline-ats",
  paper: "A4",
  sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"],
  hiddenSections: [],
};

export const SAMPLE_PRESENTATION_ENGINEERING: typeof SAMPLE_PRESENTATION = {
  ...SAMPLE_PRESENTATION,
  templateId: "stack-ledger",
};
