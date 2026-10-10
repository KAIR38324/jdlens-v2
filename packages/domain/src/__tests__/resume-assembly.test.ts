import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { validateCurrentSchema } from "@jdlens/contract-client";
import type { API13SuccessResponse, ResumeAssemblyItemLocator, ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated/current";
import { assembleResume, applyAssemblyRewrite, prepareAssemblyRewrite, buildCustomResume, assemblyExpressionSafety } from "../resume-assembly.js";
import type { AssemblyRewriteRequest, AssemblyRewriteResult, BuildCustomResumeInput } from "../resume-assembly.js";

const id = (n: number) => `13000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const item = (n: number, title: string, bullets = ["参与项目协作。"]): ResumeContent["work"][number] => ({ itemId: id(n), title, bullets });
function mother(): ResumeContent {
  return {
    basics: { fullName: "合成姓名", email: "synthetic@example.invalid", phone: "010-00000000", summary: "参与建筑与互联网项目。", links: [{ label: "作品", url: "https://example.invalid" }] },
    targetRoles: ["工程师"],
    work: [item(1, "合成建筑公司"), item(2, "合成设计院"), item(3, "合成施工公司"), { ...item(4, "合成互联网公司", ["使用 TypeScript 维护批处理；对接客户需求；将批处理耗时从 30 分钟降至 12 分钟。"]), subtitle: "软件工程师", startDate: { year: 2023, month: 1 }, keywords: ["TypeScript"], details: { level: "初级" } }],
    projects: [item(5, "建筑项目"), item(6, "互联网项目")],
    education: [item(7, "合成大学")], skills: [item(8, "建筑技能"), item(9, "TypeScript")],
    certifications: [item(10, "合成证书")], awards: [item(11, "合成奖项")], languages: [item(12, "中文")],
    customSections: [{ sectionId: id(20), title: "志愿", items: [item(21, "社区协作")] }, { sectionId: id(22), title: "开源", items: [item(21, "开源协作")] }],
  };
}
function presentation(): ResumePresentation {
  return { templateId: "template-ats", paper: "Letter", appearance: { accent: "#333333" }, sectionOrder: ["projects", "work", "work", id(22), "skills", "missing", id(20)], hiddenSections: ["work", "projects", id(22)] };
}
const loc = (category: Exclude<ResumeAssemblyItemLocator["category"], "customSections">, n: number): ResumeAssemblyItemLocator => ({ kind: "item", category, itemId: id(n) });
const selected = [loc("work", 4), loc("projects", 6), loc("skills", 9)];
function assemble(items = selected, includeSummary = false, content = mother()) {
  return assembleResume({ sourceContent: content, sourcePresentation: presentation(), selectedItems: items, includeSummary, validator: validateCurrentSchema });
}
function request(content = mother(), selectedItems = selected, includeSummary = false) {
  let targetId = 30;
  return prepareAssemblyRewrite({
    sourceContent: content, sourcePresentation: presentation(), selectedItems, includeSummary,
    validator: validateCurrentSchema, newTargetId: () => id(targetId++),
    request: { mode: "rewrite", provider: { providerId: "kimi", model: "synthetic-model" }, outputLanguage: "zh-CN", input: { assemblyTaskId: id(40), resultId: id(41), inputRevision: 1, source: { resumeId: id(42), sourceResumeVersion: 3, sourceSchemaVersion: "2.0.0" }, snapshotId: id(43), direction: { functionCategory: "技术", role: "工程师" } } },
  });
}

describe("CCR13 factual assembly", () => {
  it("selects only complete cards, retains basics, removes optional summary, and fixes source3 -> snapshot0", () => {
    const result = assemble();
    expect(result.content.work.map(e => e.itemId)).toEqual([id(4)]);
    expect(result.content.projects.map(e => e.itemId)).toEqual([id(6)]);
    expect(result.content.skills.map(e => e.itemId)).toEqual([id(9)]);
    expect(result.content.education).toEqual([]);
    expect(result.content.basics).toEqual({ ...mother().basics, summary: "" });
    expect(result.selection.items[0]).toEqual({ locator: loc("work", 4), sourcePath: "/work/3", snapshotPath: "/work/0", targetPath: "/work/0" });
  });
  it("preserves mother order rather than checkbox order", () => {
    expect(assemble([loc("work", 4), loc("work", 1)]).content.work.map(e => e.itemId)).toEqual([id(1), id(4)]);
  });
  it("supports all categories and custom section ownership with reused IDs", () => {
    const picks: ResumeAssemblyItemLocator[] = [loc("work", 4), loc("projects", 6), loc("education", 7), loc("skills", 9), loc("certifications", 10), loc("awards", 11), loc("languages", 12), { kind: "item", category: "customSections", sectionId: id(22), itemId: id(21) }];
    const result = assemble(picks, true);
    expect(result.content.customSections).toEqual([mother().customSections![1]]);
    expect(result.selection.items.at(-1)).toEqual({ locator: picks.at(-1), sourcePath: "/customSections/1/items/0", snapshotPath: "/customSections/0/items/0", targetPath: "/customSections/0/items/0" });
    expect(result.content.basics.summary).toBe(mother().basics.summary);
    for (const key of ["work", "projects", "education", "skills", "certifications", "awards", "languages"] as const) expect(result.content[key]).toHaveLength(1);
  });
  it("makes actively selected hidden sections visible and cleans order metadata", () => {
    const result = assemble();
    expect(result.presentation).toEqual({ ...presentation(), sectionOrder: ["projects", "work", "skills"], hiddenSections: [] });
  });
  it("never writes the mother; output content, original snapshot and presentation are independent clones", () => {
    const content = mother(); const before = structuredClone(content); const sourcePresentation = presentation();
    const result = assembleResume({ sourceContent: content, sourcePresentation, selectedItems: selected, includeSummary: true, validator: validateCurrentSchema });
    result.content.work[0]!.bullets[0] = "人工后续编辑合法";
    result.content.basics.links![0]!.label = "新作品";
    result.presentation.appearance.accent = "#000000";
    expect(content).toEqual(before); expect(sourcePresentation).toEqual(presentation());
    expect(result.sourceContentSnapshot.work[0]!.bullets[0]).toBe(before.work[3]!.bullets[0]);
    expect(result.sourceContentSnapshot.basics.links![0]!.label).toBe("作品");
  });
  it("rejects empty, unknown, repeated and ambiguous scoped selections", () => {
    expect(() => assemble([])).toThrow();
    expect(() => assemble([loc("work", 99)])).toThrow();
    expect(() => assemble([loc("work", 4), loc("work", 4)])).toThrow();
    const content = mother(); content.work.push(structuredClone(content.work[3]!));
    expect(() => assemble(selected, false, content)).toThrow();
  });
  it("does not impose legacy global ID uniqueness across unrelated categories or custom sections", () => {
    const content = mother(); content.projects[0]!.itemId = id(4);
    const result = assemble([loc("work", 4), loc("projects", 4), { kind: "item", category: "customSections", sectionId: id(20), itemId: id(21) }, { kind: "item", category: "customSections", sectionId: id(22), itemId: id(21) }], false, content);
    expect(result.selection.items).toHaveLength(4);
  });
});

function exchange(content = mother(), selectedItems = selected, includeSummary = false) {
  const req = request(content, selectedItems, includeSummary);
  const target = req.input.allowedTargets[0]!;
  const result: AssemblyRewriteResult = {
    mode: "rewrite", assemblyTaskId: req.input.assemblyTaskId, resultId: req.input.resultId, inputRevision: req.input.inputRevision, snapshotId: req.input.snapshotId,
    proposals: [{ proposalId: id(50), targetId: target.targetId, mapping: structuredClone(target.mapping), originalText: target.originalText, suggestedText: target.originalText, reason: "原文事实表达", evidenceLevel: "E1", evidenceRefs: [{ entityType: "resume", entityId: id(42), ...(target.mapping.locator.kind === "summary" ? {} : { itemId: target.mapping.locator.itemId }), fieldPath: target.mapping.snapshotFieldPath, quote: target.originalText }] }],
    missingQuestions: [], rejectedE4Count: 0, warnings: [],
  };
  return { sourceContent: content, sourcePresentation: presentation(), source: structuredClone(req.input.source), request: req, result, validator: validateCurrentSchema };
}

describe("CCR13 finite expression safety", () => {
  it("accepts the unchanged frozen rewrite request/response, including its legitimate E2 expression", () => {
    const req = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2.1/rewrite.request.json", import.meta.url), "utf8")) as AssemblyRewriteRequest;
    const response = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2.1/rewrite.response.json", import.meta.url), "utf8")) as API13SuccessResponse;
    expect(validateCurrentSchema("ResumeComposeRequest", req).valid).toBe(true);
    expect(validateCurrentSchema("API13SuccessResponse", response).valid).toBe(true);
    const sourceContent = structuredClone(req.input.snapshot);
    // The frozen request captures mother /work/3 as filtered /work/0. Rebuild
    // only the unselected filler cards locally; leave both frozen inputs intact.
    sourceContent.work = [item(81, "未选建筑"), item(82, "未选施工"), item(83, "未选设计"), structuredClone(req.input.snapshot.work[0]!)];
    const output = applyAssemblyRewrite({ sourceContent, sourcePresentation: presentation(), source: req.input.source, request: req, result: response.data as AssemblyRewriteResult, validator: validateCurrentSchema });
    expect(output.content.work[0]!.bullets[0]).toBe("优化批处理，将耗时从 30 分钟降至 12 分钟。");
    expect(output.evidenceTraces[0]!.sourceFieldPath).toBe("/work/3/bullets/0");
    expect(output.evidenceTraces[0]!.snapshotFieldPath).toBe("/work/0/bullets/0");
  });
  it("the same selected experience supports technical and customer emphasis without invented sales facts", () => {
    const input = exchange();
    const technical = "使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟；对接客户需求。";
    const customer = "对接客户需求；使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟。";
    for (const suggestedText of [technical, customer]) {
      input.result.proposals[0]!.evidenceLevel = "E2";
      input.result.proposals[0]!.suggestedText = suggestedText;
      const output = applyAssemblyRewrite(input);
      expect(output.content.work[0]!.bullets[0]).toBe(suggestedText);
      expect(output.content.work[0]!.title).toBe(input.sourceContent.work[3]!.title);
      expect(output.content.work[0]!.subtitle).toBe("软件工程师");
      expect(output.content.work[0]!.startDate).toEqual({ year: 2023, month: 1 });
      expect(output.evidenceTraces).toEqual([{ proposalId: id(50), snapshotFieldPath: "/work/0/bullets/0", sourceFieldPath: "/work/3/bullets/0" }]);
    }
  });
  it.each([
    ["numeric change", "将批处理耗时从 30 分钟降至 10 分钟"],
    ["unit change", "将批处理耗时从 30 小时降至 12 小时"],
    ["direction change", "将批处理耗时从 30 分钟升至 12 分钟"],
    ["swapped relationship", "将批处理耗时从 12 分钟降至 30 分钟"],
    ["same numbers new metric", "将销售收入从 30 万元降至 12 万元"],
    ["organization change", "在合成建筑公司使用 TypeScript 维护批处理"],
    ["role change", "担任销售经理使用 TypeScript 维护批处理"],
    ["new qualification", "使用 TypeScript 维护批处理并获得 PMP 资格"],
    ["new date", "2024 年使用 TypeScript 维护批处理"],
    ["new numeric performance", "使用 TypeScript 维护批处理并增长 100%"],
    ["preserves all numbers plus invented achievement", "使用 TypeScript 维护批处理并获得销售冠军"],
    ["unselected content", "参与建筑项目施工"],
    ["hiring guarantee", "保证录用并获得 offer"],
  ])("rejects %s even with valid selected evidence", (_, replacement) => {
    const input = exchange();
    // Preserve all original numbers/clauses in the majority of mutations.
    const original = input.result.proposals[0]!.originalText;
    input.result.proposals[0]!.suggestedText = ["numeric change", "unit change", "direction change", "swapped relationship", "same numbers new metric"].includes(_)
      ? original.replace("将批处理耗时从 30 分钟降至 12 分钟", replacement)
      : `${original}；${replacement}`;
    expect(() => applyAssemblyRewrite(input)).toThrow();
  });
  it("does not promote a question into a fact, even with the same characters", () => {
    expect(assemblyExpressionSafety("Certified?", "Certified.").safe).toBe(false);
    expect(assemblyExpressionSafety('“获得资格”', "获得资格").safe).toBe(false);
  });
  it.each([
    "优化批处理，将耗时从 30 小时降至 12 小时。",
    "优化批处理，将耗时从 30 分钟升至 12 分钟。",
    "领导优化批处理，将耗时从 30 分钟降至 12 分钟。",
  ])("keeps the frozen E2 exception narrow: %s", suggested => {
    expect(assemblyExpressionSafety("将批处理耗时从 30 分钟降至 12 分钟。", suggested).safe).toBe(false);
  });
  it("reports the conservative unsupported-synonym boundary", () => {
    expect(assemblyExpressionSafety("对接客户需求。", "沟通客户需求。")).toEqual({ safe: false, reason: "unsupported-expression" });
  });
  it("does not erase word, punctuation or conditional boundaries that change assertions", () => {
    expect(assemblyExpressionSafety("nowhere employed", "now here employed").safe).toBe(false);
    expect(assemblyExpressionSafety("不，只参与项目。", "不只参与项目。").safe).toBe(false);
    expect(assemblyExpressionSafety("如果通过培训；获得证书。", "获得证书；如果通过培训。").safe).toBe(false);
  });
});

describe("CCR13 dynamic identities, target and evidence negatives", () => {
  it.each(["assemblyTaskId", "resultId", "snapshotId", "inputRevision"] as const)("rejects stale %s", key => {
    const input = exchange();
    if (key === "inputRevision") input.result[key]++;
    else input.result[key] = id(99);
    expect(() => applyAssemblyRewrite(input)).toThrow();
  });
  it("rejects stale selected original or captured source revision", () => {
    const input = exchange(); input.request.input.snapshot.work[0]!.bullets[0] = "另一份原文";
    expect(() => applyAssemblyRewrite(input)).toThrow();
    const next = exchange(); next.source.sourceResumeVersion++;
    expect(() => applyAssemblyRewrite(next)).toThrow();
  });
  it("rejects proposal originalText, mapping and unselected target corruption", () => {
    const input = exchange(); input.result.proposals[0]!.originalText += "更改";
    expect(() => applyAssemblyRewrite(input)).toThrow();
    const next = exchange(); next.result.proposals[0]!.mapping.sourceFieldPath = "/work/0/bullets/0";
    expect(() => applyAssemblyRewrite(next)).toThrow();
    const other = exchange(); other.result.proposals[0]!.targetId = id(98);
    expect(() => applyAssemblyRewrite(other)).toThrow();
  });
  it.each(["/work/0/title", "/work/0/startDate/year", "/work/0/details/level", "/work/0/bullets/9", "/work/01/bullets/0", "/__proto__/polluted", "/work/0/constructor/prototype"])("refuses closed target path %s", path => {
    const input = exchange();
    input.request.input.allowedTargets[0]!.mapping.targetFieldPath = path;
    input.result.proposals[0]!.mapping.targetFieldPath = path;
    expect(() => applyAssemblyRewrite(input)).toThrow();
    expect(Object.hasOwn(Object.prototype, "polluted")).toBe(false);
  });
  it("rejects duplicated allowed target paths and factory IDs", () => {
    const input = exchange(); input.request.input.allowedTargets.push(structuredClone(input.request.input.allowedTargets[0]!));
    expect(() => applyAssemblyRewrite(input)).toThrow();
    expect(() => prepareAssemblyRewrite({ sourceContent: mother(), sourcePresentation: presentation(), selectedItems: selected, includeSummary: true, validator: validateCurrentSchema, newTargetId: () => id(30), request: { ...request(), input: request().input } })).toThrow();
  });
  it("rejects duplicate/conflicting proposals and returns no partly applied content", () => {
    const input = exchange(); const before = structuredClone({ request: input.request, sourceContent: input.sourceContent });
    input.result.proposals[0]!.suggestedText = "对接客户需求；使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟。";
    input.result.proposals.push({ ...structuredClone(input.result.proposals[0]!), proposalId: id(51) });
    expect(() => applyAssemblyRewrite(input)).toThrow();
    expect(input.request.input.snapshot).toEqual(before.request.input.snapshot);
    expect(input.sourceContent).toEqual(before.sourceContent);
    // A second distinct target with the same proposal ID also fails.
    const next = exchange(); const target = next.request.input.allowedTargets[1]!;
    next.result.proposals.push({ ...structuredClone(next.result.proposals[0]!), targetId: target.targetId, mapping: target.mapping, originalText: target.originalText, suggestedText: target.originalText, evidenceRefs: [{ entityType: "resume", entityId: id(42), itemId: id(6), fieldPath: "/projects/0/bullets/0", quote: target.originalText }] });
    expect(() => applyAssemblyRewrite(next)).toThrow();
  });
  it.each(["entity", "item", "source-path", "quote", "empty", "range", "both", "none"])("rejects invalid evidence %s", kind => {
    const input = exchange(); const ref = input.result.proposals[0]!.evidenceRefs[0]!;
    if (kind === "entity") ref.entityId = id(99);
    if (kind === "item") ref.itemId = id(99);
    if (kind === "source-path") ref.fieldPath = "/work/3/bullets/0";
    if (kind === "quote") ref.quote = "未选建筑项目";
    if (kind === "empty") ref.quote = "";
    if (kind === "range") { delete ref.quote; ref.range = { start: -1, end: 99, unit: "unicodeCodePoint" }; }
    if (kind === "both") ref.range = { start: 0, end: 2, unit: "unicodeCodePoint" };
    if (kind === "none") { delete ref.quote; delete ref.range; }
    expect(() => applyAssemblyRewrite(input)).toThrow();
  });
  it("does not bind duplicate item IDs in other categories as evidence for this work item", () => {
    const content = mother(); content.projects[1]!.itemId = id(4);
    const input = exchange(); input.sourceContent = content; input.request.input.snapshot.projects[0]!.itemId = id(4); input.request.input.selection.items[1]!.locator.itemId = id(4); input.request.input.allowedTargets[1]!.mapping.locator = { kind: "item", category: "projects", itemId: id(4) };
    input.result.proposals[0]!.evidenceRefs[0] = { entityType: "resume", entityId: id(42), itemId: id(4), fieldPath: "/projects/0/bullets/0", quote: "参与项目协作。" };
    expect(() => applyAssemblyRewrite(input)).toThrow();
  });
  it("accepts Unicode code-point range and checks a supplied quote against that exact range", () => {
    const content = mother(); content.work[3]!.bullets = ["参与🧭客户需求协作。"];
    const input = exchange(content); const ref = input.result.proposals[0]!.evidenceRefs[0]!;
    delete ref.quote; ref.range = { start: 2, end: 3, unit: "unicodeCodePoint" };
    expect(applyAssemblyRewrite(input).appliedIds).toEqual([id(50)]);
    ref.quote = "🧭"; expect(applyAssemblyRewrite(input).appliedIds).toEqual([id(50)]);
  });
  it("rejects E4, a forged normalizedOnly extra and missing evidence despite broad generated intersections", () => {
    const input = exchange();
    input.result.proposals[0] = { ...input.result.proposals[0], evidenceLevel: "E4" } as unknown as AssemblyRewriteResult["proposals"][number];
    expect(() => applyAssemblyRewrite(input)).toThrow();
    const next = exchange(); next.result.proposals[0] = { ...next.result.proposals[0], normalizedOnly: true } as unknown as AssemblyRewriteResult["proposals"][number];
    expect(() => applyAssemblyRewrite(next)).toThrow();
    const noRefs = exchange(); noRefs.result.proposals[0]!.evidenceRefs = [] as unknown as AssemblyRewriteResult["proposals"][number]["evidenceRefs"];
    expect(() => applyAssemblyRewrite(noRefs)).toThrow();
  });
  it("keeps E3 only as questions and gives explicit retained-target notices", () => {
    const input = exchange(); input.result.proposals = [];
    input.result.missingQuestions = [{ questionId: id(60), evidenceLevel: "E3", question: "是否还有直接证据？", locator: loc("work", 4) }];
    const output = applyAssemblyRewrite(input);
    expect(output.content).toEqual(input.request.input.snapshot);
    expect(output.missingQuestions).toEqual(input.result.missingQuestions);
    expect(output.retainedTargetIds).toHaveLength(input.request.input.allowedTargets.length);
    expect(output.warnings.at(-1)!.code).toBe("PARTIAL_RESULT");
    expect(JSON.stringify(output.content)).not.toContain("是否还有直接证据");
  });
  it("scopes questions to selected cards or an included summary without turning them into facts", () => {
    const input = exchange(mother(), selected, true);
    input.result.missingQuestions = [{ questionId: id(60), evidenceLevel: "E3", question: "是否补充个人简介？", locator: { kind: "summary" } }];
    expect(applyAssemblyRewrite(input).missingQuestions).toEqual(input.result.missingQuestions);
    input.result.missingQuestions[0]!.locator = loc("work", 1);
    expect(() => applyAssemblyRewrite(input)).toThrow();
    input.result.missingQuestions[0]!.locator = loc("work", 4);
    input.result.missingQuestions.push(structuredClone(input.result.missingQuestions[0]!));
    expect(() => applyAssemblyRewrite(input)).toThrow();
    const omitted = exchange();
    omitted.result.missingQuestions = [{ questionId: id(60), evidenceLevel: "E3", question: "个人简介？", locator: { kind: "summary" } }];
    expect(() => applyAssemblyRewrite(omitted)).toThrow();
  });
});

describe("CCR13 summary and custom evidence", () => {
  it("opens included summary only with its exact original evidence", () => {
    const input = exchange(mother(), selected, true);
    const output = applyAssemblyRewrite(input);
    expect(output.content.basics.summary).toBe(mother().basics.summary);
    expect(output.evidenceTraces[0]).toEqual({ proposalId: id(50), sourceFieldPath: "/basics/summary", snapshotFieldPath: "/basics/summary" });
    input.result.proposals[0]!.evidenceRefs[0]!.itemId = id(4);
    expect(() => applyAssemblyRewrite(input)).toThrow();
  });
  it("retains included empty original text without inventing nonempty expression targets", () => {
    const content = mother(); content.basics.summary = "";
    const input = exchange(content, [loc("work", 4)], true);
    expect(input.request.input.allowedTargets).toHaveLength(1);
    expect(input.request.input.allowedTargets[0]!.mapping.snapshotFieldPath).toBe("/work/0/bullets/0");
    const output = applyAssemblyRewrite(input);
    expect(output.content.basics.summary).toBe("");
    expect(output.sourceContentSnapshot.basics.summary).toBe("");
    // Frozen 2.1 requires originalText minLength 1 for both targets/proposals.
    input.request.input.allowedTargets[0]!.originalText = "";
    expect(() => applyAssemblyRewrite(input)).toThrow();
    content.work[3]!.bullets = [];
    expect(() => request(content, [loc("work", 4)], true)).toThrow();
    expect(assemble([loc("work", 4)], true, content).content.basics.summary).toBe("");
  });
  it("resolves custom arrays by RFC6901 index and actual legal detail keys, never by sectionId or malformed escapes", () => {
    const content = mother(); const entry = content.customSections![1]!.items[0]!;
    entry.details = { "activity.source-note": "开源协作" };
    const custom: ResumeAssemblyItemLocator = { kind: "item", category: "customSections", sectionId: id(22), itemId: id(21) };
    const input = exchange(content, [custom]);
    const ref = input.result.proposals[0]!.evidenceRefs[0]!;
    ref.fieldPath = "/customSections/0/items/0/details/activity.source-note"; ref.quote = "开源协作";
    const output = applyAssemblyRewrite(input);
    expect(output.content.customSections![0]!.sectionId).toBe(id(22));
    expect(output.evidenceTraces[0]!.sourceFieldPath).toBe("/customSections/1/items/0/details/activity.source-note");
    expect(output.evidenceTraces[0]!.snapshotFieldPath).toBe(ref.fieldPath);
    ref.fieldPath = `/customSections/${id(22)}/items/0/bullets/0`;
    expect(() => applyAssemblyRewrite(input)).toThrow();
    ref.fieldPath = "/customSections/0/items/0/details/activity~2source-note";
    expect(() => applyAssemblyRewrite(input)).toThrow();
  });
  it("rejects ambiguous selected custom owners but tolerates ambiguity outside the selected scope", () => {
    const content = mother(); content.customSections!.push({ sectionId: id(22), title: "另一个开源段落", items: [item(99, "另一个条目")] });
    expect(assemble(selected, false, content).content.work).toHaveLength(1);
    expect(() => assemble([{ kind: "item", category: "customSections", sectionId: id(22), itemId: id(21) }], false, content)).toThrow();
    const duplicate = mother(); duplicate.customSections![1]!.items.push(structuredClone(duplicate.customSections![1]!.items[0]!));
    expect(() => assemble([{ kind: "item", category: "customSections", sectionId: id(22), itemId: id(21) }], false, duplicate)).toThrow();
  });
});

const NOW = "2026-10-10T08:00:00.000Z";
function factsInput(): BuildCustomResumeInput {
  return { sourceContent: mother(), sourcePresentation: presentation(), selectedItems: selected, includeSummary: false, validator: validateCurrentSchema, source: { resumeId: id(42), sourceResumeVersion: 3, sourceSchemaVersion: "2.0.0" }, name: "  合成互联网版本  ", language: "mixed", assemblyTaskId: id(40), resultId: id(41), now: NOW, creationMeta: { method: "facts", generatedAt: NOW, authorizedAt: NOW }, hashSnapshot: value => createHash("sha256").update(value, "utf8").digest("hex") };
}
describe("CCR13 independent CustomResume constructors", () => {
  it("facts creation needs no JD, direction, provider, AI or network", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const result = buildCustomResume(factsInput());
      const asset = result.customResume;
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(asset.name).toBe("合成互联网版本"); expect(asset.meta.id).toBe(asset.resultId);
      expect(asset.meta.schemaVersion).toBe("2.1.0"); expect(asset.sourceResumeVersion).toBe(3);
      expect(asset.creationMeta.method).toBe("facts"); expect(asset).not.toHaveProperty("targetJdId");
      expect(asset.creationMeta).not.toHaveProperty("providerId"); expect(asset).not.toHaveProperty("direction");
      expect(validateCurrentSchema("CustomResume", asset).valid).toBe(true);
      asset.content.work[0]!.bullets[0] = "用户后续人工编辑";
      expect(asset.sourceContentSnapshot.work[0]!.bullets[0]).toBe(mother().work[3]!.bullets[0]);
      expect(validateCurrentSchema("CustomResume", asset).valid).toBe(true);
    } finally { fetchSpy.mockRestore(); }
  });
  it("direction labels alone do not change any original wording", () => {
    const input = factsInput(); input.direction = { functionCategory: "销售", role: "客户经理", industry: "建筑" };
    const asset = buildCustomResume(input).customResume;
    expect(asset.content).toEqual(assemble().content); expect(asset.direction).toEqual(input.direction);
    input.direction.role = "新方向"; expect(asset.direction!.role).toBe("客户经理");
  });
  it("constructs validated AI content and immutable selected-source snapshot independently", () => {
    const rewrite = exchange(); rewrite.result.proposals[0]!.suggestedText = "对接客户需求；使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟。";
    const input = factsInput(); input.direction = rewrite.request.input.direction;
    input.creationMeta = { method: "direction-ai", generatedAt: NOW, authorizedAt: NOW, requestId: id(70), providerId: "kimi", model: "synthetic-model", promptVersion: "resume-compose/1.0.0" };
    input.rewrite = rewrite;
    const asset = buildCustomResume(input).customResume;
    expect(asset.content.work[0]!.bullets[0]).toBe(rewrite.result.proposals[0]!.suggestedText);
    expect(asset.sourceContentSnapshot.work[0]!.bullets[0]).toBe(rewrite.result.proposals[0]!.originalText);
    expect(asset.creationMeta.snapshotHash).toHaveLength(64);
    expect(validateCurrentSchema("CustomResume", asset).valid).toBe(true);
  });
  it("rejects fake AI/facts metadata, empty names and invalid caller-provided hashes", () => {
    const input = factsInput(); input.rewrite = exchange(); expect(() => buildCustomResume(input)).toThrow();
    const empty = factsInput(); empty.name = " "; expect(() => buildCustomResume(empty)).toThrow();
    const hash = factsInput(); hash.hashSnapshot = () => "not-a-hash"; expect(() => buildCustomResume(hash)).toThrow();
  });
});

describe("CCR13 immutable rewrite binding", () => {
  it("only opens existing selected bullet leaves and never titles, dates, details or absent summary", () => {
    // Single selected work card has one bullet; other selected cards are intentionally omitted here.
    const content = mother(); content.projects[1]!.bullets = []; content.skills[1]!.bullets = [];
    const req = request(content);
    expect(req.input.allowedTargets).toHaveLength(1);
    expect(req.input.allowedTargets[0]!.mapping).toEqual({ locator: loc("work", 4), sourceFieldPath: "/work/3/bullets/0", snapshotFieldPath: "/work/0/bullets/0", targetFieldPath: "/work/0/bullets/0" });
    const target = req.input.allowedTargets[0]!;
    const result = { mode: "rewrite" as const, assemblyTaskId: id(40), resultId: id(41), inputRevision: 1, snapshotId: id(43), proposals: [{ proposalId: id(44), targetId: target.targetId, mapping: target.mapping, originalText: target.originalText, suggestedText: "对接客户需求；使用 TypeScript 维护批处理；将批处理耗时从 30 分钟降至 12 分钟。", reason: "突出客户协作", evidenceLevel: "E2" as const, evidenceRefs: [{ entityType: "resume" as const, entityId: id(42), itemId: id(4), fieldPath: "/work/0/bullets/0", quote: target.originalText }] }], missingQuestions: [], rejectedE4Count: 0, warnings: [] };
    const applied = applyAssemblyRewrite({ sourceContent: content, sourcePresentation: presentation(), source: req.input.source, request: req, result, validator: validateCurrentSchema });
    expect(applied.content.work[0]!.bullets[0]).toBe(result.proposals[0]!.suggestedText);
    expect(content.work[3]!.bullets[0]).toBe(target.originalText);
  });
});
