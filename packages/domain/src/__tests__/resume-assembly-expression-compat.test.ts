import { describe, expect, it } from "vitest";
import { validateCurrentSchema } from "@jdlens/contract-client";
import type { ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated/current";
import { applyAssemblyRewrite, assemblyExpressionSafety, prepareAssemblyRewrite, ResumeAssemblyError } from "../resume-assembly.js";
import type { ApplyAssemblyRewriteInput, AssemblyRewriteRequest, AssemblyRewriteResult } from "../resume-assembly.js";

const id = (n: number) => `ec010000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const registered = [
  { direction: { functionCategory: "销售", role: "企业客户经理" }, original: "对接企业客户需求。", suggested: "沟通企业客户需求。" },
  { direction: { functionCategory: "技术", role: "软件工程师" }, original: "使用 TypeScript 维护批处理。", suggested: "用 TypeScript 进行批处理维护。" },
] as const;

function exchange(original: string, suggested: string, direction: AssemblyRewriteRequest["input"]["direction"] = registered[0].direction): ApplyAssemblyRewriteInput {
  const sourceContent: ResumeContent = {
    basics: { fullName: "兼容验证合成人", summary: "事实母版", links: [] },
    targetRoles: ["工程师"],
    work: [
      { itemId: id(1), title: "未选条目一", bullets: ["参与资料整理。"] },
      { itemId: id(2), title: "未选条目二", bullets: ["参与资料整理。"] },
      { itemId: id(3), title: "未选条目三", bullets: ["参与资料整理。"] },
      { itemId: id(4), title: "合成科技公司", subtitle: "软件工程师", startDate: { year: 2023, month: 1 }, bullets: [original], keywords: ["TypeScript"], details: { level: "初级" } },
    ],
    projects: [], education: [], skills: [], certifications: [], awards: [], languages: [], customSections: [],
  };
  const sourcePresentation: ResumePresentation = { templateId: "template-ats", paper: "A4", appearance: {}, sectionOrder: ["work"], hiddenSections: [] };
  const request = prepareAssemblyRewrite({
    sourceContent, sourcePresentation, selectedItems: [{ kind: "item", category: "work", itemId: id(4) }], includeSummary: false,
    validator: validateCurrentSchema, newTargetId: () => id(5),
    request: { mode: "rewrite", provider: { providerId: "kimi", model: "synthetic-model" }, outputLanguage: "zh-CN", promptVersion: "resume-compose/1.0.0", input: {
      assemblyTaskId: id(6), resultId: id(7), inputRevision: 2, snapshotId: id(8),
      source: { resumeId: id(9), sourceResumeVersion: 3, sourceSchemaVersion: "2.0.0" }, direction,
    } },
  });
  const target = request.input.allowedTargets[0]!;
  const result: AssemblyRewriteResult = {
    mode: "rewrite", assemblyTaskId: request.input.assemblyTaskId, resultId: request.input.resultId, inputRevision: request.input.inputRevision, snapshotId: request.input.snapshotId,
    proposals: [{ proposalId: id(10), targetId: target.targetId, mapping: structuredClone(target.mapping), originalText: original, suggestedText: suggested, reason: "保持完整事实关系的方向表达", evidenceLevel: "E2", evidenceRefs: [{ entityType: "resume", entityId: id(9), itemId: id(4), fieldPath: "/work/0/bullets/0", quote: original }] }],
    missingQuestions: [], rejectedE4Count: 0, warnings: [],
  };
  return { sourceContent, sourcePresentation, source: request.input.source, request, result, validator: validateCurrentSchema };
}

function expectValidExchange(input: ApplyAssemblyRewriteInput): void {
  expect(validateCurrentSchema("ResumeComposeRequest", input.request)).toMatchObject({ valid: true });
  expect(validateCurrentSchema("ResumeComposeResult", input.result)).toMatchObject({ valid: true });
}

describe("EC-A01 registered complete expression compatibility", () => {
  it.each(registered)("applies $original → $suggested through the formal 2.1 snapshot", ({ original, suggested, direction }) => {
    const input = exchange(original, suggested, direction);
    const captured = structuredClone({ sourceContent: input.sourceContent, request: input.request, result: input.result });
    expectValidExchange(input);
    const output = applyAssemblyRewrite(input);
    expect(output.content.work).toHaveLength(1);
    expect(output.content.work[0]).toEqual({ ...input.sourceContent.work[3], bullets: [suggested] });
    expect(output.sourceContentSnapshot.work[0]).toEqual(input.sourceContent.work[3]);
    expect(output.selection.items[0]).toEqual({ locator: { kind: "item", category: "work", itemId: id(4) }, sourcePath: "/work/3", snapshotPath: "/work/0", targetPath: "/work/0" });
    expect(output.evidenceTraces).toEqual([{ proposalId: id(10), sourceFieldPath: "/work/3/bullets/0", snapshotFieldPath: "/work/0/bullets/0" }]);
    expect(output.appliedIds).toEqual([id(10)]);
    expect(output.retainedTargetIds).toEqual([]);
    expect(validateCurrentSchema("ResumeContent", output.content).valid).toBe(true);
    expect(input.sourceContent).toEqual(captured.sourceContent);
    expect(input.request).toEqual(captured.request);
    expect(input.result).toEqual(captured.result);
  });

  it.each([
    ["sales amount", registered[0].original, "沟通企业客户需求并创造销售额 100 万元。"],
    ["new responsibility", registered[1].original, "用 TypeScript 进行批处理维护并负责销售。"],
    ["qualification", registered[0].original, "沟通企业客户需求并获得 PMP 资格。"],
    ["hiring guarantee", registered[0].original, "沟通企业客户需求；保证录用。"],
    ["changed subject", registered[0].original, "领导沟通企业客户需求。"],
    ["changed technology", registered[1].original, "用 Python 进行批处理维护。"],
    ["changed object", registered[0].original, "沟通个人客户需求。"],
    ["changed action", registered[1].original, "用 TypeScript 进行批处理开发。"],
    ["number", "对接企业客户需求；响应耗时为 30 分钟。", "沟通企业客户需求；响应耗时为 31 分钟。"],
    ["unit", "对接企业客户需求；响应耗时为 30 分钟。", "沟通企业客户需求；响应耗时为 30 小时。"],
    ["date", "使用 TypeScript 维护批处理；任职时间为 2023 年。", "用 TypeScript 进行批处理维护；任职时间为 2024 年。"],
    ["organization", "对接企业客户需求；任职于合成科技公司。", "沟通企业客户需求；任职于另一家公司。"],
    ["swapped relationships", "使用 TypeScript 维护批处理；对接企业客户需求。", "用 TypeScript 进行客户需求维护；沟通企业批处理。"],
  ])("rejects %s alongside registered wording with valid evidence", (_, original, suggested) => {
    const input = exchange(original!, suggested!);
    const sourceBefore = structuredClone(input.sourceContent);
    expectValidExchange(input);
    let error: unknown;
    try { applyAssemblyRewrite(input); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(ResumeAssemblyError);
    expect(error).toMatchObject({ code: "fact-change" });
    expect(input.sourceContent).toEqual(sourceBefore);
  });

  it.each([
    ["对接企业客户需求？", "沟通企业客户需求。"],
    ["“对接企业客户需求。”", "沟通企业客户需求。"],
    ["如果获得授权；对接企业客户需求。", "沟通企业客户需求；如果获得授权。"],
    ["使用 TypeScript 维护批处理；随后交付。", "随后交付；用 TypeScript 进行批处理维护。"],
  ])("retains quotation, question and dependent order boundaries: %s", (original, suggested) => {
    expect(assemblyExpressionSafety(original, suggested)).toEqual({ safe: false, reason: "unsupported-expression" });
  });
});
