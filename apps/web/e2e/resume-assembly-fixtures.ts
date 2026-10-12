import { randomUUID } from "node:crypto";
import type { Resume, ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated/current";

export const templateIds = ["inkline-ats", "classic-balance", "han-elegant", "stack-ledger", "arch-blueprint", "lead-vista", "consult-narrative", "product-case", "growth-pulse", "sales-compass", "campus-origin", "scholar-record", "global-english", "bilingual-twin", "portfolio-folio"] as const;
export const phrase = "使用 TypeScript 维护批处理。对接企业客户需求。";
export const customSectionId = "13000000-0000-4000-8000-000000000099";
export function card(title: string, subtitle = "", bullets = [phrase]): ResumeContent["work"][number] {
  return { itemId: randomUUID(), title, subtitle, startDate: { year: 2023, month: 1 }, endDate: { year: 2024, month: 6 }, current: false, bullets, keywords: ["TypeScript"], details: {} };
}
export function mixedMaster(long = false): Resume {
  const now = new Date().toISOString();
  const work = [card("建筑设计院", "建筑工程师", ["绘制 12 张施工图。"]), card("建筑现场公司", "现场工程师", ["核对 8 项材料记录。"]), card("校园实验室", "助理", ["整理 6 份实验记录。"]), card("互联网科技", "软件工程师")];
  if (long) {
    work.splice(0, work.length, ...Array.from({ length: 12 }, (_, i) => card(`多页事实 ${i + 1} Atlas Company ${i + 1}`, "工程师 Engineer", Array.from({ length: 5 }, (_, j) => `事实 ${i + 1}-${j + 1}：使用 TypeScript 维护批处理并整理记录。Maintained batch processing and documented validation records.`))));
  }
  const content: ResumeContent = { basics: { fullName: "组装用户 Alex Chen", headline: "工程师 Engineer", email: "assembly@example.invalid", phone: "13800000000", location: "上海 Shanghai", summary: "从建筑工程到软件工程的真实经历。Documented experience in engineering.", links: [] }, targetRoles: ["工程师"], work, projects: [card("工程项目", "开发者", ["将批处理耗时从 40 分钟降至 15 分钟。"])], education: [card("合成大学", "工程学", ["学习工程课程。"])], skills: [card("TypeScript", "", ["TypeScript", "Node.js"])], certifications: [card("隐藏证书", "", ["取得工程证书。"])], awards: [card("校级奖项", "", ["获得校级奖项。"])], languages: [card("英语 English", "", ["可阅读工程资料。Read engineering documents."])], customSections: [{ sectionId: customSectionId, title: "自定义研究", items: [card("研究笔记", "", ["整理 3 份工程研究笔记。Research notes."])] }] };
  const presentation: ResumePresentation = { templateId: "inkline-ats", paper: "A4", appearance: {}, sectionOrder: ["basics", "summary", "work", "projects", "education", "skills", "certifications", "awards", "languages", `custom:${customSectionId}`], hiddenSections: ["certifications", `custom:${customSectionId}`] };
  return { meta: { id: randomUUID(), schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null }, name: "AS 合成建筑互联网母版", language: "zh-CN", targetRoles: ["工程师"], content, presentation, completeness: 0.8, warnings: [], lastCheckedAt: null, status: "active" };
}
