import { describe, expect, it } from "vitest";
import type { Resume, ResumeContent } from "@jdlens/contract-client/generated";
import { createSetHiddenCommand } from "../commands.js";
import { analyzeLayout, buildLayoutFlow } from "../layout.js";
import { emptyResumeContent } from "../wizard.js";

const sectionA = "00000000-0000-4000-8000-000000000021";
const sectionB = "00000000-0000-4000-8000-000000000022";

function sample(hiddenSections: string[]) {
  const content = emptyResumeContent();
  content.basics.email = "synthetic@example.invalid";
  const item: ResumeContent["work"][number] = {
    itemId: "00000000-0000-4000-8000-000000000034", title: "短题目", startDate: null,
    endDate: null, current: false, bullets: ["PrivateUnbrokenText".repeat(30)],
  };
  content.customSections = [{ sectionId: sectionA, title: "旧联系记录", items: [item] }, {
    sectionId: sectionB, title: "另一自定义小节", items: [{ ...item, bullets: ["有效正文。"] }],
  }];
  return {
    content,
    presentation: { templateId: "inkline-ats", paper: "A4", appearance: {}, sectionOrder: [sectionA, sectionB], hiddenSections },
  } satisfies Pick<Resume, "content" | "presentation">;
}

describe("legacy resume section visibility", () => {
  it.each([[`custom:${sectionA}`], ["customSections"]])("skips hidden sections in the layout analysis for %s", key => {
    const doc = sample([key]);
    expect(analyzeLayout(sample([]).content, sample([]).presentation).some(issue => issue.fieldPath?.includes(sectionA))).toBe(true);
    expect(analyzeLayout(doc.content, doc.presentation).some(issue => issue.fieldPath?.includes(sectionA))).toBe(false);
  });

  it("restores one custom section from an older whole-group hide and reverses it exactly", () => {
    const doc = sample(["summary", "customSections", `custom:${sectionA}`]);
    const command = createSetHiddenCommand<typeof doc>(sectionA, false);
    const restored = command.apply(doc);
    expect(restored.presentation.hiddenSections).toEqual(["summary", sectionB]);
    expect(restored.content).toEqual(doc.content);
    expect(command.revert(restored)).toEqual(doc);
  });

  it("restores a legacy alias without clearing another hidden section", () => {
    const doc = sample([`custom:${sectionA}`, sectionB]);
    expect(createSetHiddenCommand<typeof doc>(sectionA, false).apply(doc).presentation.hiddenSections).toEqual([sectionB]);
  });

  it("prioritizes existing hidden sections when restoring from a full legacy visibility list", () => {
    const doc = sample(["customSections", ...Array.from({ length: 49 }, (_, i) => `absent-${i}`)]);
    const thirdId = "00000000-0000-4000-8000-000000000023";
    doc.content.customSections!.push({ ...doc.content.customSections![1]!, sectionId: thirdId });
    const command = createSetHiddenCommand<typeof doc>(sectionA, false);
    const restored = command.apply(doc);
    expect(restored.presentation.hiddenSections).toHaveLength(50);
    expect(restored.presentation.hiddenSections).toEqual(expect.arrayContaining([sectionB, thirdId]));
    expect(restored.presentation.hiddenSections).not.toContain("customSections");
    expect(command.revert(restored)).toEqual(doc);
  });

  it("includes fallback custom sections once so proof checks the same content as paper", () => {
    const doc = sample([]);
    const presentation = { ...doc.presentation, sectionOrder: [`custom:${sectionB}`, sectionB, sectionB] };
    const headers = buildLayoutFlow(doc.content, presentation).filter(node => node.kind === "header");
    expect(headers.map(node => node.sectionKey)).toEqual([sectionB, sectionA]);
  });
});
