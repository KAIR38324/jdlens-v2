import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import type { AssistCandidate } from "../app/resumes/new/_lib/assist";
import {
  adoptableWritingText, compareWritingKeywords, createWritingCommand, snapshotWritingBullet, writingInstruction,
  type WritingJob, type WritingTarget,
} from "../app/resumes/[id]/edit/_lib/writing";

function sample() {
  const resume = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  const entry = resume.content.work[0]!;
  entry.bullets = ["使用 C++ 和 TypeScript 维护批处理。处理 12 个任务。", "用 Node.js 保存记录。"];
  entry.keywords = ["数据核对"];
  const target: WritingTarget = { sectionId: "work", itemId: entry.itemId };
  const snapshot = snapshotWritingBullet(resume, "custom", target, 0)!;
  const { text: _text, ...fact } = snapshot.fact;
  const candidate: AssistCandidate = {
    candidateId: "candidate", text: "用 TypeScript 和 C++ 维护批处理，处理 12 个任务。", evidenceLevel: "E1",
    evidenceRefs: [{ ...fact, quote: "处理 12 个任务", range: null }], rationale: "", warnings: [],
  };
  return { resume, entry, snapshot, candidate, target };
}

describe("editor JD and writing evidence", () => {
  it("matches real language boundaries and only sends terms already in the selected bullet", () => {
    const { resume, entry, snapshot } = sample();
    const job: WritingJob = {
      meta: resume.meta, title: "合成岗位", company: "合成公司", rawText: "合成岗位原文",
      hardSkills: ["C", "C++", "Typescript", "Node", "Node.js", "批处理"], keywords: ["TypeScript", "数据核对", "Kubernetes"],
    };
    const { terms } = compareWritingKeywords(job, entry, 0);
    expect(terms.filter(term => term.current).map(term => term.current)).toEqual(["C++", "TypeScript", "批处理"]);
    expect(terms.filter(term => term.otherBullet >= 0).map(term => term.term)).toEqual(["Node.js"]);
    expect(terms.filter(term => term.alreadyTagged).map(term => term.term)).toEqual(["数据核对"]);
    const instruction = writingInstruction(snapshot, ["C++", "TypeScript", "Node.js", "Kubernetes", job.rawText!]);
    expect(instruction).toContain('["C++","TypeScript"]');
    expect(instruction).not.toMatch(/Node\.js|Kubernetes|合成岗位原文/);
  });

  it("handles old raw-only jobs with a comparison based on the entry's own saved keywords", () => {
    const { resume, entry } = sample();
    const job = { meta: resume.meta, title: "原文岗位", company: "合成公司", rawText: "要求 TypeScript 和数据核对；Node.js 优先。" };
    entry.keywords = ["TypeScript", "数据核对", "Node", "Kubernetes"];
    expect(compareWritingKeywords(job, entry, 0)).toEqual({ raw: true, terms: [
      { term: "TypeScript", current: "TypeScript", otherBullet: -1, alreadyTagged: false },
      { term: "数据核对", current: null, otherBullet: -1, alreadyTagged: true },
    ] });
  });

  it("requires every E1/E2 reference to point to this asset, item, path and exact quote or range", () => {
    const { candidate, snapshot } = sample();
    const evidence = candidate.evidenceRefs[0]!;
    expect(adoptableWritingText(candidate, snapshot)).toBe(candidate.text);
    expect(adoptableWritingText({ ...candidate, evidenceLevel: "E2", evidenceRefs: [{ ...evidence, quote: null, range: { unit: "unicodeCodePoint", start: 3, end: 6 } }] }, snapshot)).toBe(candidate.text);
    for (const wrong of [
      { ...evidence, entityType: "resumeVariant" as const }, { ...evidence, entityId: "a different asset" },
      { ...evidence, itemId: "a different row" }, { ...evidence, fieldPath: "/work/0/bullets/1" },
      { ...evidence, quote: "并不存在的量化成果" },
    ]) expect(adoptableWritingText({ ...candidate, evidenceRefs: [evidence, wrong] }, snapshot)).toBeNull();
    expect(adoptableWritingText({ ...candidate, evidenceLevel: "E3" }, snapshot)).toBeNull();
    expect(adoptableWritingText({ ...candidate, text: "第一条\n第二条" }, snapshot)).toBeNull();
    expect(adoptableWritingText({ ...candidate, text: "字".repeat(4001) }, snapshot)).toBeNull();
  });

  it("resolves a moved entry at apply time and restores the single field on undo", () => {
    const { resume, entry, snapshot, candidate, target } = sample();
    const earlier = { ...structuredClone(entry), itemId: "other-row", bullets: ["另一条经历的事实。"] };
    resume.content.work.unshift(earlier);
    const command = createWritingCommand(resume, snapshot, candidate.text)!;
    expect(command.label).toBe("采用写作建议");
    const updated = command.apply(resume);
    expect(updated.content.work[0]).toEqual(earlier);
    expect(updated.content.work[1]?.bullets).toEqual([candidate.text, entry.bullets[1]]);
    expect(updated.sourceContentSnapshot).toEqual(resume.sourceContentSnapshot);
    expect(command.revert(updated)).toEqual(resume);
    expect(snapshotWritingBullet(resume, "variant", target, 0)?.fact).toMatchObject({ entityType: "resumeVariant", fieldPath: "/work/1/bullets/0" });
  });

  it("refuses stale content or another asset without changing either draft", () => {
    const { resume, entry, snapshot, candidate } = sample();
    expect(createWritingCommand({ ...resume, meta: { ...resume.meta, id: "another asset" } }, snapshot, candidate.text)).toBeNull();
    entry.bullets[1] = "在另一条要点补充了内容。";
    expect(createWritingCommand(resume, snapshot, candidate.text)).toBeNull();
    expect(entry.bullets[0]).toBe(snapshot.fact.text);
    entry.bullets.reverse();
    expect(createWritingCommand(resume, snapshot, candidate.text)).toBeNull();
  });
});
