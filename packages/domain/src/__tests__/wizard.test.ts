import { describe, expect, it } from "vitest";
import { validateSchema } from "@jdlens/contract-client";
import {
  WIZARD_STEPS,
  blockingWizardIssues,
  computeCompleteness,
  createWizardDraft,
  emptyResumeContent,
  isCampusFirstStructure,
  validateWizardContent,
  wizardDraftToResume,
} from "../wizard.js";
import type { ResumeContent } from "@jdlens/contract-client/generated";

const NOW = "2026-08-26T08:00:00.000Z";

function makeEntry(overrides: Record<string, unknown> = {}) {
  return {
    itemId: crypto.randomUUID(),
    title: "条目",
    bullets: [],
    ...overrides,
  };
}

function contentWith(overrides: Partial<ResumeContent>): ResumeContent {
  return { ...emptyResumeContent(), ...overrides };
}

describe("createWizardDraft", () => {
  it("produces a draft at step 0 with a 30-day expiry", () => {
    const draft = createWizardDraft(NOW, { masterResumeName: "我的母版" });
    expect(draft.currentStep).toBe(0);
    expect(draft.masterResumeName).toBe("我的母版");
    expect(Date.parse(draft.expiresAt) - Date.parse(NOW)).toBe(30 * 24 * 60 * 60 * 1000);
  });

  it("has seven steps in fixed order", () => {
    expect(WIZARD_STEPS.map((s) => s.id)).toEqual([
      "basics",
      "work",
      "projects",
      "education",
      "skills",
      "extra",
      "finish",
    ]);
  });
});

describe("validateWizardContent", () => {
  it("flags missing fullName, education and skills as required", () => {
    const issues = validateWizardContent(emptyResumeContent());
    const codes = issues.map((i) => `${i.fieldPath}:${i.code}`);
    expect(codes).toContain("/basics/fullName:required");
    expect(codes).toContain("/education:required");
    expect(codes).toContain("/skills:required");
  });

  it("does not require work entries (F02-AC04 campus-first)", () => {
    const content = contentWith({
      basics: { fullName: "张三", summary: "" },
      education: [makeEntry({ title: "某某大学" })],
      skills: [makeEntry({ title: "TypeScript" })],
    });
    expect(validateWizardContent(content)).toEqual([]);
    expect(isCampusFirstStructure(content)).toBe(true);
  });

  it("flags endDate earlier than startDate as a date conflict", () => {
    const content = contentWith({
      work: [
        makeEntry({
          startDate: { year: 2024, month: 6 },
          endDate: { year: 2023, month: 1 },
        }),
      ],
    });
    const issue = validateWizardContent(content).find((i) => i.code === "date-conflict");
    expect(issue?.fieldPath).toBe("/work/0/endDate");
  });

  it("ignores endDate when the entry is current", () => {
    const content = contentWith({
      work: [makeEntry({ startDate: { year: 2024 }, endDate: { year: 2020 }, current: true })],
    });
    expect(validateWizardContent(content).filter((i) => i.code === "date-conflict")).toEqual([]);
  });

  it("flags duplicate skills case-insensitively", () => {
    const content = contentWith({
      skills: [makeEntry({ title: "TypeScript" }), makeEntry({ title: " typescript " })],
    });
    const issue = validateWizardContent(content).find((i) => i.code === "duplicate");
    expect(issue?.fieldPath).toBe("/skills/1/title");
  });

  it("flags entries with no content at all", () => {
    const content = contentWith({
      work: [makeEntry({ title: "  ", subtitle: "", bullets: ["", "  "] })],
    });
    const issue = validateWizardContent(content).find((i) => i.code === "empty-entry");
    expect(issue?.fieldPath).toBe("/work/0/title");
  });

  it("blockingWizardIssues keeps only required and date conflicts", () => {
    const content = contentWith({
      work: [makeEntry({ title: "", bullets: [] })], // empty-entry: non-blocking
      skills: [makeEntry({ title: "A" }), makeEntry({ title: "a" })], // duplicate: non-blocking
    });
    const blocking = blockingWizardIssues(content);
    expect(blocking.every((i) => i.code === "required" || i.code === "date-conflict")).toBe(true);
    expect(blocking.some((i) => i.fieldPath === "/basics/fullName")).toBe(true);
  });
});

describe("computeCompleteness", () => {
  it("is 0 for an empty draft and grows with content", () => {
    expect(computeCompleteness(emptyResumeContent())).toBe(0);
    const full = contentWith({
      basics: { fullName: "张三", summary: "简介", email: "a@b.co" },
      work: [makeEntry()],
      projects: [makeEntry()],
      education: [makeEntry()],
      skills: [makeEntry()],
      awards: [makeEntry()],
    });
    expect(computeCompleteness(full)).toBe(1);
  });

  it("campus-first structure reaches full score without work", () => {
    const campus = contentWith({
      basics: { fullName: "李四", summary: "应届", phone: "130" },
      projects: [makeEntry()],
      education: [makeEntry()],
      skills: [makeEntry()],
      certifications: [makeEntry()],
    });
    expect(computeCompleteness(campus)).toBe(1);
  });
});

describe("wizardDraftToResume", () => {
  it("produces a frozen-schema-valid Resume", () => {
    const draft = createWizardDraft(NOW, {
      masterResumeName: "我的母版",
      templateId: "ats-minimal",
    });
    draft.content = contentWith({
      basics: { fullName: "张三", summary: "简介" },
      education: [makeEntry({ title: "某某大学" })],
      skills: [makeEntry({ title: "TypeScript" })],
    });
    const resume = wizardDraftToResume({ draft, now: NOW });
    const result = validateSchema("Resume", resume);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(resume.name).toBe("我的母版");
    expect(resume.presentation.templateId).toBe("ats-minimal");
    expect(resume.status).toBe("active");
    expect(resume.presentation.sectionOrder).toContain("work");
  });

  it("keeps custom section ids in sectionOrder", () => {
    const draft = createWizardDraft(NOW, { masterResumeName: "母版", templateId: "t" });
    draft.content = contentWith({
      basics: { fullName: "张三", summary: "" },
      customSections: [
        { sectionId: crypto.randomUUID(), title: "开源", items: [makeEntry()] },
      ],
    });
    const resume = wizardDraftToResume({ draft, now: NOW });
    expect(resume.presentation.sectionOrder).toContain(draft.content.customSections?.[0]?.sectionId);
  });
});
