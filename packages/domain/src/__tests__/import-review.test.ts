/**
 * Import review domain rules tests (F03): preflight, stage machine, review
 * model, fragment decisions (no silent loss), verifiable evidence and the
 * commit gate.
 */
import { describe, expect, it } from "vitest";
import type {
  EvidenceRef,
  FileParseResult,
  ResumeContent,
  ResumeStructureResult,
  TextBlock,
} from "@jdlens/contract-client/generated";
import {
  applyFragmentDecision,
  buildReviewModel,
  canTransitionImportStage,
  createImportTask,
  decisionForFragment,
  finalizeImportReview,
  IMPORT_EXTRA_SECTION_TITLE,
  IMPORT_FILE_MAX_BYTES,
  IllegalImportStageTransitionError,
  importReviewToResume,
  preflightImportFileMeta,
  resolveImportEvidence,
  transitionImportTask,
  validateImportCommit,
  type ReviewFragment,
} from "../import-review.js";
import { emptyResumeContent } from "../wizard.js";

const NOW = "2026-08-14T08:00:00.000Z";

function block(overrides: Partial<TextBlock> = {}): TextBlock {
  return {
    blockId: crypto.randomUUID(),
    blockIndex: 0,
    pageNumber: 1,
    text: "张三 后端工程师",
    confidence: 0.98,
    warnings: [],
    ...overrides,
  };
}

function parseResult(blocks: TextBlock[]): FileParseResult {
  return {
    mediaType: "application/pdf",
    sizeBytes: 1024,
    pageCount: 1,
    blocks: blocks as FileParseResult["blocks"],
    warnings: [],
  };
}

function fragment(overrides: Partial<ReviewFragment> = {}): ReviewFragment {
  return {
    fragmentId: crypto.randomUUID(),
    text: "获得校级奖学金",
    sourceBlockIds: [crypto.randomUUID()],
    ...overrides,
  };
}

describe("preflightImportFileMeta（F03 客户端预检）", () => {
  it("接受合法 PDF 与 DOCX", () => {
    expect(
      preflightImportFileMeta({ fileName: "a.pdf", mimeType: "application/pdf", sizeBytes: 100 }),
    ).toEqual({ ok: true });
    expect(
      preflightImportFileMeta({
        fileName: "B.DOCX",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        sizeBytes: IMPORT_FILE_MAX_BYTES, // 边界：恰好 10MB 合法
      }),
    ).toEqual({ ok: true });
  });

  it("拒绝非法扩展名（PARSE_FILE_UNSUPPORTED）", () => {
    const result = preflightImportFileMeta({
      fileName: "a.txt",
      mimeType: "text/plain",
      sizeBytes: 100,
    });
    expect(result).toMatchObject({ ok: false, code: "PARSE_FILE_UNSUPPORTED" });
  });

  it("拒绝伪装 MIME（VALIDATION_UNSUPPORTED_MEDIA_TYPE）", () => {
    const result = preflightImportFileMeta({
      fileName: "a.pdf",
      mimeType: "application/x-msdownload",
      sizeBytes: 100,
    });
    expect(result).toMatchObject({ ok: false, code: "VALIDATION_UNSUPPORTED_MEDIA_TYPE" });
  });

  it("拒绝超限（VALIDATION_PAYLOAD_TOO_LARGE），MIME 为空时容忍（服务端魔数兜底）", () => {
    const oversized = preflightImportFileMeta({
      fileName: "a.pdf",
      mimeType: "application/pdf",
      sizeBytes: IMPORT_FILE_MAX_BYTES + 1,
    });
    expect(oversized).toMatchObject({ ok: false, code: "VALIDATION_PAYLOAD_TOO_LARGE" });
    expect(
      preflightImportFileMeta({ fileName: "a.pdf", mimeType: "", sizeBytes: 100 }),
    ).toEqual({ ok: true });
  });

  it("拒绝空文件", () => {
    expect(
      preflightImportFileMeta({ fileName: "a.pdf", mimeType: "application/pdf", sizeBytes: 0 }),
    ).toMatchObject({ ok: false, code: "PARSE_FILE_UNSUPPORTED" });
  });
});

describe("ImportTask 阶段机", () => {
  it("主链路：selected→uploading→extracting→structuring→reviewing→committing→completed", () => {
    let task = createImportTask(NOW);
    expect(task.stage).toBe("selected");
    expect(task.progress).toBe(0);
    task = transitionImportTask(task, "uploading", { now: NOW, progress: 0.1 });
    task = transitionImportTask(task, "extracting", { now: NOW, progress: 0.3 });
    task = transitionImportTask(task, "structuring", { now: NOW, progress: 0.6 });
    task = transitionImportTask(task, "reviewing", { now: NOW, progress: 0.8 });
    task = transitionImportTask(task, "committing", { now: NOW, progress: 0.95 });
    task = transitionImportTask(task, "completed", { now: NOW, progress: 1 });
    expect(task.stage).toBe("completed");
  });

  it("非法跳转抛出且状态不变", () => {
    const task = createImportTask(NOW);
    expect(() => transitionImportTask(task, "reviewing", { now: NOW })).toThrow(
      IllegalImportStageTransitionError,
    );
    expect(canTransitionImportStage("completed", "reviewing")).toBe(false);
    expect(canTransitionImportStage("cancelled", "uploading")).toBe(false);
    expect(canTransitionImportStage("committing", "structuring")).toBe(false);
  });

  it("任意进行中阶段可取消；failed 可重试 uploading/structuring 或转人工归类 reviewing", () => {
    for (const stage of ["selected", "uploading", "extracting", "structuring", "reviewing", "committing"] as const) {
      expect(canTransitionImportStage(stage, "cancelled")).toBe(true);
    }
    expect(canTransitionImportStage("failed", "uploading")).toBe(true);
    expect(canTransitionImportStage("failed", "structuring")).toBe(true);
    expect(canTransitionImportStage("failed", "reviewing")).toBe(true);
    expect(canTransitionImportStage("failed", "cancelled")).toBe(true);
    expect(canTransitionImportStage("failed", "committing")).toBe(false);
    // committing 中断后可回到 reviewing 恢复（事务原子，未提交即未发生）
    expect(canTransitionImportStage("committing", "reviewing")).toBe(true);
  });

  it("failed 转移记录 error；progress 越界抛错", () => {
    let task = transitionImportTask(createImportTask(NOW), "uploading", { now: NOW });
    task = transitionImportTask(task, "failed", {
      now: NOW,
      error: { code: "TIMEOUT", message: "请求超时", retryable: true, details: [] },
    });
    expect(task.error?.code).toBe("TIMEOUT");
    expect(() =>
      transitionImportTask(task, "uploading", { now: NOW, progress: 1.5 }),
    ).toThrow(/progress/);
  });
});

describe("buildReviewModel", () => {
  it("有 AI 结果时使用其 draft 与未归类片段", () => {
    const blocks = [block({ text: "林示例 后端工程师" })];
    const structure: ResumeStructureResult = {
      draft: { ...emptyResumeContent(), basics: { fullName: "林示例", summary: "" } },
      fieldEvidence: [],
      confidence: 0.9,
      warnings: [],
      unclassifiedFragments: [
        { fragmentId: crypto.randomUUID(), text: "碎片", sourceBlockIds: [blocks[0]!.blockId] },
      ],
    };
    const model = buildReviewModel(parseResult(blocks), structure);
    expect(model.draft.basics.fullName).toBe("林示例");
    expect(model.fragments).toHaveLength(1);
    expect(model.fragments[0]!.text).toBe("碎片");
  });

  it("无 AI 时 draft 为空、全部文本块进入待归类片段（原文零丢失）", () => {
    const blocks = [block({ text: "第一块" }), block({ text: "第二块" })];
    const model = buildReviewModel(parseResult(blocks), null);
    expect(model.draft).toEqual(emptyResumeContent());
    expect(model.fragments.map((f) => f.text)).toEqual(["第一块", "第二块"]);
    expect(model.fragments[0]!.fragmentId).toBe(blocks[0]!.blockId);
  });
});

describe("applyFragmentDecision / finalizeImportReview（F03-AC04 不静默丢失）", () => {
  it("mapped 到文本字段：追加到个人总结", () => {
    const frag = fragment({ text: "熟悉分布式系统" });
    const draft: ResumeContent = {
      ...emptyResumeContent(),
      basics: { fullName: "张三", summary: "后端工程师" },
    };
    const next = applyFragmentDecision(draft, frag, {
      fragmentId: frag.fragmentId,
      disposition: "mapped",
      targetField: "/basics/summary",
    });
    expect(next.basics.summary).toBe("后端工程师\n熟悉分布式系统");
    expect(draft.basics.summary).toBe("后端工程师"); // 不可变
  });

  it("mapped 到条目字段：新增条目且标题取首行", () => {
    const frag = fragment({ text: "示例科技 后端工程师\n主导订单系统重构" });
    const next = applyFragmentDecision(emptyResumeContent(), frag, {
      fragmentId: frag.fragmentId,
      disposition: "mapped",
      targetField: "/work",
    });
    expect(next.work).toHaveLength(1);
    expect(next.work[0]!.title).toBe("示例科技 后端工程师");
    expect(next.work[0]!.bullets).toEqual([frag.text]);
  });

  it("included 进入导入附加信息 custom section；excluded/pending 不改 draft", () => {
    const frag = fragment();
    const included = applyFragmentDecision(emptyResumeContent(), frag, {
      fragmentId: frag.fragmentId,
      disposition: "included",
      targetField: null,
    });
    expect(included.customSections).toHaveLength(1);
    expect(included.customSections![0]!.title).toBe(IMPORT_EXTRA_SECTION_TITLE);
    expect(included.customSections![0]!.items[0]!.bullets).toEqual([frag.text]);

    const excluded = applyFragmentDecision(emptyResumeContent(), frag, {
      fragmentId: frag.fragmentId,
      disposition: "excluded",
      targetField: null,
    });
    expect(excluded).toEqual(emptyResumeContent());
  });

  it("未知 targetField 抛错（绝不静默丢弃）", () => {
    const frag = fragment();
    expect(() =>
      applyFragmentDecision(emptyResumeContent(), frag, {
        fragmentId: frag.fragmentId,
        disposition: "mapped",
        targetField: "/unknown/field",
      }),
    ).toThrow(/Unknown fragment targetField/);
  });

  it("finalize：pending/未记录的片段自动 included，decisions 覆盖全部片段", () => {
    const a = fragment({ text: "A 片段" });
    const b = fragment({ text: "B 片段" });
    const c = fragment({ text: "C 片段" });
    const decisions = [
      { fragmentId: a.fragmentId, disposition: "excluded" as const, targetField: null },
      { fragmentId: b.fragmentId, disposition: "pending" as const, targetField: null },
      // c 完全没有记录
    ];
    const { draft, decisions: final } = finalizeImportReview(
      emptyResumeContent(),
      [a, b, c],
      decisions,
    );
    expect(final).toHaveLength(3);
    expect(decisionForFragment(final, a.fragmentId)?.disposition).toBe("excluded");
    expect(decisionForFragment(final, b.fragmentId)?.disposition).toBe("included");
    expect(decisionForFragment(final, c.fragmentId)?.disposition).toBe("included");
    const extra = draft.customSections?.find((s) => s.title === IMPORT_EXTRA_SECTION_TITLE);
    expect(extra?.items.map((item) => item.bullets[0])).toEqual(["B 片段", "C 片段"]);
  });
});

describe("resolveImportEvidence（可验证证据，F03-AC03）", () => {
  const sourceBlock = block({ text: "将批处理耗时从 30 分钟降至 12 分钟" });
  const blocks = [sourceBlock];

  function ref(overrides: Partial<EvidenceRef> = {}): EvidenceRef {
    return {
      entityType: "sourceText",
      entityId: crypto.randomUUID(),
      itemId: sourceBlock.blockId,
      fieldPath: "/work/0/bullets/0",
      quote: "批处理耗时",
      range: null,
      ...overrides,
    } as EvidenceRef;
  }

  it("quote 逐字命中 → resolved，返回块与摘录", () => {
    const result = resolveImportEvidence(ref(), blocks);
    expect(result).toMatchObject({
      resolved: true,
      blockId: sourceBlock.blockId,
      excerpt: "批处理耗时",
    });
  });

  it("range 合法切片 → resolved（按 unicode code point）", () => {
    const result = resolveImportEvidence(
      ref({ quote: null, range: { start: 1, end: 6, unit: "unicodeCodePoint" } }),
      blocks,
    );
    expect(result).toMatchObject({ resolved: true, excerpt: "批处理耗时" });
  });

  it("quote 未命中 / range 越界 / 空壳引用 / unknown 类型 → 如实 unresolved", () => {
    expect(resolveImportEvidence(ref({ quote: "不存在的内容" }), blocks)).toMatchObject({
      resolved: false,
    });
    expect(
      resolveImportEvidence(
        ref({ quote: null, range: { start: 0, end: 9999, unit: "unicodeCodePoint" } }),
        blocks,
      ),
    ).toMatchObject({ resolved: false });
    expect(resolveImportEvidence(ref({ quote: "", range: null }), blocks)).toMatchObject({
      resolved: false,
    });
    expect(resolveImportEvidence(ref({ entityType: "unknown" }), blocks)).toMatchObject({
      resolved: false,
      reason: "证据类型未知，无法解析",
    });
    expect(resolveImportEvidence(ref({ itemId: crypto.randomUUID() }), blocks)).toMatchObject({
      resolved: false,
      reason: "证据指向的原文块不存在",
    });
  });

  it("range 未指定唯一块时无法解析", () => {
    expect(
      resolveImportEvidence(
        ref({ itemId: null, quote: null, range: { start: 0, end: 2, unit: "unicodeCodePoint" } }),
        blocks,
      ),
    ).toMatchObject({ resolved: false });
  });

  it("无 itemId 的 quote 在任意块中命中即可解析", () => {
    const result = resolveImportEvidence(ref({ itemId: null }), blocks);
    expect(result).toMatchObject({ resolved: true, blockId: sourceBlock.blockId });
  });
});

describe("commit 门槛与 Resume 映射（F03-AC01）", () => {
  it("validateImportCommit 复用向导阻塞校验（姓名/教育/技能/日期冲突）", () => {
    expect(validateImportCommit(emptyResumeContent()).length).toBeGreaterThan(0);
    const ok: ResumeContent = {
      ...emptyResumeContent(),
      basics: { fullName: "张三", summary: "" },
      education: [
        {
          itemId: crypto.randomUUID(),
          title: "某大学",
          subtitle: "计算机",
          startDate: { year: 2019 },
          endDate: { year: 2023 },
          current: false,
          bullets: [],
          keywords: [],
          details: {},
        },
      ],
      skills: [
        {
          itemId: crypto.randomUUID(),
          title: "TypeScript",
          subtitle: "",
          startDate: null,
          endDate: null,
          current: false,
          bullets: [],
          keywords: [],
          details: {},
        },
      ],
    };
    expect(validateImportCommit(ok)).toEqual([]);
    const conflict: ResumeContent = {
      ...ok,
      work: [
        {
          itemId: crypto.randomUUID(),
          title: "某公司",
          subtitle: "工程师",
          startDate: { year: 2024 },
          endDate: { year: 2020 },
          current: false,
          bullets: ["做过"],
          keywords: [],
          details: {},
        },
      ],
    };
    expect(validateImportCommit(conflict).some((i) => i.code === "date-conflict")).toBe(true);
  });

  it("importReviewToResume 生成唯一母版（含完整度与默认 sectionOrder）", () => {
    const draft: ResumeContent = {
      ...emptyResumeContent(),
      basics: { fullName: "张三", summary: "摘要" },
    };
    const resume = importReviewToResume({
      draft,
      name: "导入母版",
      now: NOW,
      templateId: "template-ats",
    });
    expect(resume.name).toBe("导入母版");
    expect(resume.status).toBe("active");
    expect(resume.meta.revision).toBe(0);
    expect(resume.completeness).toBeGreaterThan(0);
    expect(resume.presentation.sectionOrder[0]).toBe("work");
    expect(resume.content.basics.fullName).toBe("张三");
  });
});
