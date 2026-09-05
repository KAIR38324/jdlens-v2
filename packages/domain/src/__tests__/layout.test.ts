import { describe, expect, it } from "vitest";
import type { LayoutIssue, ResumePresentation } from "@jdlens/contract-client/generated";
import {
  analyzeLayout,
  contrastRatio,
  estimateLines,
  summarizeLayoutIssues,
  textUnits,
} from "../layout.js";
import { emptyResumeContent } from "../wizard.js";

let idCounter = 0;
const createId = () => `00000000-0000-4000-8000-${String(idCounter++).padStart(12, "0")}`;

function presentation(overrides: Partial<ResumePresentation> = {}): ResumePresentation {
  return {
    templateId: "ats-minimal",
    paper: "A4",
    appearance: {},
    sectionOrder: ["work", "projects", "education", "skills"],
    hiddenSections: [],
    ...overrides,
  };
}

function makeEntry(title: string, bullets: string[] = []) {
  return { itemId: crypto.randomUUID(), title, bullets };
}

describe("textUnits / estimateLines", () => {
  it("counts CJK chars as 1 and latin chars as 0.5", () => {
    expect(textUnits("前端")).toBe(2);
    expect(textUnits("abcd")).toBe(2);
  });

  it("wraps text into whole lines", () => {
    expect(estimateLines("")).toBe(1);
    expect(estimateLines("前".repeat(28))).toBe(1);
    expect(estimateLines("前".repeat(29))).toBe(2);
  });
});

describe("analyzeLayout", () => {
  it("flags missing contact info", () => {
    const issues = analyzeLayout(
      { ...emptyResumeContent(), basics: { fullName: "张三", summary: "" } },
      presentation(),
      { createId },
    );
    expect(issues.some((i) => i.type === "missing-contact" && i.fieldPath === "/basics")).toBe(true);
  });

  it("does not flag contact when email or phone exists", () => {
    const issues = analyzeLayout(
      { ...emptyResumeContent(), basics: { fullName: "张三", summary: "", email: "a@b.co" } },
      presentation(),
      { createId },
    );
    expect(issues.some((i) => i.type === "missing-contact")).toBe(false);
  });

  it("flags links longer than the threshold", () => {
    const issues = analyzeLayout(
      {
        ...emptyResumeContent(),
        basics: {
          fullName: "张三",
          summary: "",
          email: "a@b.co",
          links: [{ label: "作品集", url: `https://example.com/${"x".repeat(80)}` }],
        },
      },
      presentation(),
      { createId },
    );
    const link = issues.find((i) => i.type === "long-link");
    expect(link?.fieldPath).toBe("/basics/links/0/url");
    expect(link?.severity).toBe("warning");
  });

  it("flags a low-contrast accent colour", () => {
    const issues = analyzeLayout(
      { ...emptyResumeContent(), basics: { fullName: "张三", summary: "", phone: "130" } },
      presentation({ appearance: { accentColor: "#f0f0f0" } }),
      { createId },
    );
    expect(issues.some((i) => i.type === "low-contrast")).toBe(true);
  });

  it("flags an entry that cannot fit one page as blocking overflow", () => {
    const huge = makeEntry("大条目", Array.from({ length: 50 }, () => "前".repeat(28)));
    const issues = analyzeLayout(
      { ...emptyResumeContent(), basics: { fullName: "张三", summary: "", email: "a@b.co" }, work: [huge] },
      presentation(),
      { createId },
    );
    const overflow = issues.find((i) => i.type === "overflow" && i.fieldPath === "/work/0");
    expect(overflow?.severity).toBe("blocking");
  });

  it("flags unbreakable long tokens as blocking overflow", () => {
    const entry = makeEntry("条目", [`参见 ${"x".repeat(100)}`]);
    const issues = analyzeLayout(
      { ...emptyResumeContent(), basics: { fullName: "张三", summary: "", email: "a@b.co" }, work: [entry] },
      presentation(),
      { createId },
    );
    expect(issues.some((i) => i.type === "overflow" && i.severity === "blocking")).toBe(true);
  });

  it("flags items split across a page boundary as split-item warnings", () => {
    // Header(1) + 44 one-line entries fill 45 lines; a 2-line entry starting
    // at line 45 crosses the A4 boundary (46 lines) -> split-item.
    const entries = Array.from({ length: 44 }, (_, i) => makeEntry(`条目${i}`));
    entries.push(makeEntry("跨页条目", ["一行"])); // 2 lines at cursor 45
    const issues = analyzeLayout(
      { ...emptyResumeContent(), basics: { fullName: "张三", summary: "", email: "a@b.co" }, work: entries },
      presentation(),
      { createId },
    );
    expect(issues.some((i) => i.type === "split-item")).toBe(true);
  });

  it("flags a section title orphaned at the last line of a page", () => {
    // Fill work to exactly line 45 (header 1 + 44 one-line entries uses 45
    // lines), so the projects header lands on the final line of page 1.
    const entries = Array.from({ length: 44 }, (_, i) => makeEntry(`条目${i}`));
    const issues = analyzeLayout(
      {
        ...emptyResumeContent(),
        basics: { fullName: "张三", summary: "", email: "a@b.co" },
        work: entries,
        projects: [makeEntry("项目")],
      },
      presentation(),
      { createId },
    );
    const orphan = issues.find((i) => i.type === "orphan");
    expect(orphan?.fieldPath).toBe("/projects");
  });

  it("hidden sections do not participate in pagination", () => {
    const entries = Array.from({ length: 44 }, (_, i) => makeEntry(`条目${i}`));
    const issues = analyzeLayout(
      {
        ...emptyResumeContent(),
        basics: { fullName: "张三", summary: "", email: "a@b.co" },
        work: entries,
        projects: [makeEntry("项目")],
      },
      presentation({ hiddenSections: ["work"] }),
      { createId },
    );
    expect(issues.some((i) => i.type === "orphan")).toBe(false);
  });

  it("produces schema-shaped LayoutIssues", () => {
    const issues: LayoutIssue[] = analyzeLayout(emptyResumeContent(), presentation(), { createId });
    for (const issue of issues) {
      expect(issue.issueId).toMatch(/^00000000-0000-4000-8000-/);
      expect(["warning", "blocking"]).toContain(issue.severity);
    }
  });
});

describe("contrastRatio", () => {
  it("black on white is 21", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });
});

describe("summarizeLayoutIssues（统计口径）", () => {
  it("按 severity 与 type 计数；hasBlocking 仅在存在阻断项时为真", () => {
    const issues = [
      { issueId: "1", type: "missing-contact", severity: "warning", fieldPath: "/basics", message: "a" },
      { issueId: "2", type: "long-link", severity: "warning", fieldPath: "/basics/links/0/url", message: "b" },
      { issueId: "3", type: "overflow", severity: "blocking", fieldPath: "/work/0", message: "c" },
    ] as LayoutIssue[];
    const summary = summarizeLayoutIssues(issues);
    expect(summary.total).toBe(3);
    expect(summary.blocking).toBe(1);
    expect(summary.warnings).toBe(2);
    expect(summary.byType).toEqual({ "missing-contact": 1, "long-link": 1, overflow: 1 });
    expect(summary.hasBlocking).toBe(true);
    expect(summarizeLayoutIssues([])).toEqual({
      total: 0,
      blocking: 0,
      warnings: 0,
      byType: {},
      hasBlocking: false,
    });
  });
});
