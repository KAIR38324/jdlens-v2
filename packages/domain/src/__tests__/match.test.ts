/**
 * F09 MatchTask 领域规则：状态机、审核决定流转、事实防线、变体构建与比较。
 * 全部使用合成数据（不含任何真实简历/JD）。
 */
import { describe, expect, it } from "vitest";
import type {
  ChangeProposal,
  EvidenceRef,
  MatchTask,
  Resume,
  ResumeContent,
} from "@jdlens/contract-client/generated";
import {
  promotePartialProposals,
  immutableFieldPathsForContent,
  buildResumeVariant,
  buildVariantContent,
  canApplyProposal,
  createMatchTask,
  diffResumeContents,
  proposalAdoptability,
  recordMatchDecision,
  transitionMatchTask,
  IllegalMatchTaskTransitionError,
} from "../match.js";

const NOW = "2026-09-04T08:00:00.000Z";
const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const JD_ID = "44444444-4444-4444-8444-444444444444";
const ITEM_ID = "33333333-3333-4333-8333-333333333333";

function syntheticContent(): ResumeContent {
  return {
    basics: {
      fullName: "合成姓名",
      headline: "后端工程师",
      email: "synthetic@example.invalid",
      phone: null,
      location: "上海",
      summary: "专注服务端工程。",
      links: [],
    },
    targetRoles: ["后端工程师"],
    work: [
      {
        itemId: ITEM_ID,
        title: "合成科技有限公司",
        subtitle: "后端工程师",
        startDate: { year: 2023, month: 1 },
        endDate: null,
        current: true,
        bullets: ["将批处理耗时从 30 分钟降至 12 分钟"],
        keywords: ["TypeScript"],
        details: {},
      },
    ],
    projects: [],
    education: [],
    skills: [],
    certifications: [],
    awards: [],
    languages: [],
    customSections: [],
  } as unknown as ResumeContent;
}

function quoteRef(fieldPath: string, quote: string): EvidenceRef {
  return {
    entityType: "resume",
    entityId: RESUME_ID,
    itemId: ITEM_ID,
    fieldPath,
    quote,
    range: null,
  } as EvidenceRef;
}

function makeProposal(overrides: Partial<ChangeProposal> = {}): ChangeProposal {
  return {
    proposalId: "77777777-7777-4777-8777-777777777777",
    targetField: "/work/0/bullets/0",
    originalText: "将批处理耗时从 30 分钟降至 12 分钟",
    suggestedText: "优化批处理流程，将耗时从 30 分钟降至 12 分钟。",
    question: null,
    reason: "突出可量化结果",
    jdRequirement: "性能优化经验",
    evidenceRefs: [quoteRef("/work/0/bullets/0", "将批处理耗时从 30 分钟降至 12 分钟")],
    evidenceLevel: "E2",
    riskFlags: [],
    normalizedOnly: false,
    ...overrides,
  } as ChangeProposal;
}

function makeTask(overrides: Partial<MatchTask> = {}): MatchTask {
  return {
    ...createMatchTask(NOW, {
      resumeId: RESUME_ID,
      jdId: JD_ID,
      inputRevisions: { resumeRevision: 3, jdRevision: 2 },
    }),
    ...overrides,
  };
}

describe("createMatchTask", () => {
  it("初始为 report 阶段，报告/提案/决定均为空，输入 revision 固定", () => {
    const task = makeTask();
    expect(task.stage).toBe("report");
    expect(task.report).toBeNull();
    expect(task.reportPartial).toBeNull();
    expect(task.proposals).toEqual([]);
    expect(task.decisions).toEqual([]);
    expect(task.reviewedChangeIds).toEqual([]);
    expect(task.inputRevisions).toEqual({ resumeRevision: 3, jdRevision: 2 });
    expect(task.expiresAt > NOW).toBe(true);
    expect(task.updatedAt).toBe(NOW);
  });
});

describe("MatchTask 阶段机", () => {
  it("report -> rewrite -> review -> completed 为合法链路", () => {
    let task = makeTask();
    task = transitionMatchTask(task, "rewrite", NOW);
    task = transitionMatchTask(task, "review", NOW);
    task = transitionMatchTask(task, "completed", NOW);
    expect(task.stage).toBe("completed");
  });

  it("report/rewrite/review 均可取消与失败", () => {
    for (const stage of ["report", "rewrite", "review"] as const) {
      const base = makeTask({ stage });
      expect(transitionMatchTask(base, "cancelled", NOW).stage).toBe("cancelled");
      expect(transitionMatchTask(base, "failed", NOW).stage).toBe("failed");
    }
  });

  it("非法转移显式抛错（含终态与 unknown 严格语义）", () => {
    expect(() => transitionMatchTask(makeTask(), "review", NOW)).toThrow(IllegalMatchTaskTransitionError);
    expect(() => transitionMatchTask(makeTask({ stage: "completed" }), "review", NOW)).toThrow(
      IllegalMatchTaskTransitionError,
    );
    expect(() => transitionMatchTask(makeTask({ stage: "unknown" }), "report", NOW)).toThrow(
      IllegalMatchTaskTransitionError,
    );
  });

  it("failed/cancelled 可由用户显式重试（report/rewrite）或转入审核，但不自动发生", () => {
    for (const stage of ["failed", "cancelled"] as const) {
      const base = makeTask({ stage });
      expect(transitionMatchTask(base, "report", NOW).stage).toBe("report");
      expect(transitionMatchTask(base, "rewrite", NOW).stage).toBe("rewrite");
      expect(transitionMatchTask(base, "review", NOW).stage).toBe("review");
      expect(() => transitionMatchTask(base, "completed", NOW)).toThrow(
        IllegalMatchTaskTransitionError,
      );
    }
  });
});

describe("promotePartialProposals：取消/部分失败后草稿显式转入审核", () => {
  it("failed/cancelled 且有草稿建议时可转入审核，去重且按 proposalId 保留", () => {
    const draft = makeProposal();
    const other = makeProposal({ proposalId: "88888888-8888-4888-8888-888888888888" });
    let task = makeTask({
      stage: "failed",
      rewritePartial: { proposals: [draft] },
      proposals: [other],
    } as Partial<MatchTask>);
    task = promotePartialProposals(task, NOW);
    expect(task.stage).toBe("review");
    expect(task.proposals.map((p) => p.proposalId)).toEqual([other.proposalId, draft.proposalId]);
  });

  it("无草稿或阶段不合法时显式抛错", () => {
    expect(() =>
      promotePartialProposals(makeTask({ stage: "failed", rewritePartial: null }), NOW),
    ).toThrow();
    expect(() => promotePartialProposals(makeTask({ stage: "review" }), NOW)).toThrow(
      IllegalMatchTaskTransitionError,
    );
  });
});

describe("审核决定流转", () => {
  const proposal = makeProposal();
  const e3 = makeProposal({
    proposalId: "88888888-8888-4888-8888-888888888888",
    evidenceLevel: "E3",
    suggestedText: null,
    question: "请补充具体量化指标？",
  });

  it("默认 pending；采纳/编辑后采纳/拒绝/恢复原文均可记录并进入 reviewedChangeIds", () => {
    let task = makeTask({ stage: "review", proposals: [proposal] });
    task = recordMatchDecision(task, proposal.proposalId, { decision: "accepted", now: NOW });
    expect(task.decisions[0]?.decision).toBe("accepted");
    expect(task.reviewedChangeIds).toEqual([proposal.proposalId]);

    task = recordMatchDecision(task, proposal.proposalId, { decision: "rejected", now: NOW });
    expect(task.decisions).toHaveLength(1);
    expect(task.decisions[0]?.decision).toBe("rejected");

    task = recordMatchDecision(task, proposal.proposalId, { decision: "restored", now: NOW });
    expect(task.decisions[0]?.decision).toBe("restored");
    expect(task.reviewedChangeIds).toEqual([proposal.proposalId]);
  });

  it("编辑后采纳必须带 editedText", () => {
    const task = makeTask({ stage: "review", proposals: [proposal] });
    expect(() =>
      recordMatchDecision(task, proposal.proposalId, { decision: "accepted-edited", now: NOW }),
    ).toThrow();
    const next = recordMatchDecision(task, proposal.proposalId, {
      decision: "accepted-edited",
      editedText: "用户亲自改写的文本",
      now: NOW,
    });
    expect(next.decisions[0]?.editedText).toBe("用户亲自改写的文本");
  });

  it("E3 只能转待补充问题：不可采纳、不可编辑后采纳，可拒绝", () => {
    let task = makeTask({ stage: "review", proposals: [e3] });
    expect(() =>
      recordMatchDecision(task, e3.proposalId, { decision: "accepted", now: NOW }),
    ).toThrow();
    expect(() =>
      recordMatchDecision(task, e3.proposalId, {
        decision: "accepted-edited",
        editedText: "x",
        now: NOW,
      }),
    ).toThrow();
    task = recordMatchDecision(task, e3.proposalId, { decision: "rejected", now: NOW });
    expect(task.decisions[0]?.decision).toBe("rejected");
  });

  it("未知 proposalId 显式抛错，绝不静默新增", () => {
    const task = makeTask({ stage: "review", proposals: [proposal] });
    expect(() =>
      recordMatchDecision(task, "99999999-9999-4999-8999-999999999999", {
        decision: "accepted",
        now: NOW,
      }),
    ).toThrow();
  });
});

describe("事实防线与可采纳性", () => {
  const content = syntheticContent();

  it("E2 + 可解析 quote 证据 → adoptable", () => {
    expect(proposalAdoptability(makeProposal(), content, RESUME_ID).kind).toBe("adoptable");
  });

  it("E1/E2 无可解析证据 → blocked(no-evidence)，fail-safe", () => {
    const p = makeProposal({ evidenceRefs: [quoteRef("/work/0/bullets/0", "根本不存在的原文")] });
    expect(proposalAdoptability(p, content, RESUME_ID)).toEqual({ kind: "blocked", reason: "no-evidence" });
  });

  it("entityId 不匹配本简历 → 证据不可解析", () => {
    const p = makeProposal({
      evidenceRefs: [quoteRef("/work/0/bullets/0", "将批处理耗时从 30 分钟降至 12 分钟")],
    });
    p.evidenceRefs[0] = { ...p.evidenceRefs[0]!, entityId: JD_ID } as never;
    expect(proposalAdoptability(p, content, RESUME_ID).kind).toBe("blocked");
  });

  it("E3 → question，永远不可落事实", () => {
    const p = makeProposal({ evidenceLevel: "E3", suggestedText: null, question: "补充？" });
    expect(proposalAdoptability(p, content, RESUME_ID).kind).toBe("question");
  });

  it("数字被改写 → blocked(fact-change)，与后端事实防线一致", () => {
    const p = makeProposal({ suggestedText: "将耗时从 30 分钟降至 5 分钟" });
    expect(proposalAdoptability(p, content, RESUME_ID)).toEqual({ kind: "blocked", reason: "fact-change" });
  });

  it("normalizedOnly 且数字保持 → 可采纳；伪标 normalizedOnly 的数字变化 → blocked", () => {
    const ok = makeProposal({
      suggestedText: "将批处理耗时从30分钟降至12分钟",
      normalizedOnly: true,
      riskFlags: ["number-change"],
    });
    expect(proposalAdoptability(ok, content, RESUME_ID).kind).toBe("adoptable");
    const bad = makeProposal({
      suggestedText: "将批处理耗时从 30 分钟降至 8 分钟",
      normalizedOnly: true,
      riskFlags: ["number-change"],
    });
    expect(proposalAdoptability(bad, content, RESUME_ID)).toEqual({ kind: "blocked", reason: "fact-change" });
  });

  it("公司/职位/学校/日期/专名 riskFlag 且非规范化 → blocked", () => {
    const p = makeProposal({
      targetField: "/work/0/title",
      originalText: "合成科技有限公司",
      suggestedText: "合成科技集团",
      riskFlags: ["company-change"],
    });
    expect(proposalAdoptability(p, content, RESUME_ID).kind).toBe("blocked");
  });
});

describe("应用提案到内容", () => {
  const content = syntheticContent();

  it("RFC6901 路径定位字符串叶子并替换；原内容不被修改", () => {
    const p = makeProposal();
    const next = canApplyProposal(content, p, p.suggestedText as string);
    expect(next.ok).toBe(true);
    if (next.ok) {
      expect(next.content.work[0]?.bullets[0]).toBe("优化批处理流程，将耗时从 30 分钟降至 12 分钟。");
      expect(content.work[0]?.bullets[0]).toBe("将批处理耗时从 30 分钟降至 12 分钟");
    }
  });

  it("非字符串目标/越界路径 → 拒绝", () => {
    const p = makeProposal({ targetField: "/work/0/bullets" });
    expect(canApplyProposal(content, p, "x").ok).toBe(false);
    const p2 = makeProposal({ targetField: "/work/99/bullets/0" });
    expect(canApplyProposal(content, p2, "x").ok).toBe(false);
  });
});

describe("buildVariantContent：采纳事务的纯计算", () => {
  it("采纳写建议、编辑后采纳写用户文本、拒绝/待审/恢复原文保持原文；被防线拦截的提案跳过并上报", () => {
    const content = syntheticContent();
    const accept = makeProposal();
    const edited = makeProposal({
      proposalId: "88888888-8888-4888-8888-888888888888",
      targetField: "/basics/summary",
      originalText: "专注服务端工程。",
      suggestedText: "AI 建议文本",
    });
    const rejected = makeProposal({
      proposalId: "99999999-9999-4999-8999-999999999999",
      targetField: "/basics/headline",
      originalText: "后端工程师",
      suggestedText: "全栈工程师",
    });
    let task = makeTask({
      stage: "review",
      proposals: [accept, edited, rejected],
    });
    task = recordMatchDecision(task, accept.proposalId, { decision: "accepted", now: NOW });
    task = recordMatchDecision(task, edited.proposalId, {
      decision: "accepted-edited",
      editedText: "用户定稿的总结。",
      now: NOW,
    });
    task = recordMatchDecision(task, rejected.proposalId, { decision: "rejected", now: NOW });

    const result = buildVariantContent(content, task);
    expect(result.content.work[0]?.bullets[0]).toBe("优化批处理流程，将耗时从 30 分钟降至 12 分钟。");
    expect(result.content.basics.summary).toBe("用户定稿的总结。");
    expect(result.content.basics.headline).toBe("后端工程师");
    expect(result.appliedIds.sort()).toEqual([accept.proposalId, edited.proposalId].sort());
    expect(result.skippedIds).toEqual([]);
    expect(result.skipped).toEqual([]);
    // 来源内容零写入
    expect(content.basics.summary).toBe("专注服务端工程。");
  });

  it("被拦截的已采纳提案逐条带原因上报：数字改写/无证据/无建议文本/路径不可定位", () => {
    const content = syntheticContent();
    const numberChanged = makeProposal({
      proposalId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      suggestedText: "将批处理耗时从 30 分钟降至 5 分钟",
    });
    const noEvidence = makeProposal({
      proposalId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      evidenceRefs: [quoteRef("/work/0/bullets/0", "根本不存在的原文")],
    });
    const noSuggestion = makeProposal({
      proposalId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      suggestedText: null,
    });
    const badPath = makeProposal({
      proposalId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      targetField: "/work/99/bullets/0",
    });
    let task = makeTask({
      stage: "review",
      proposals: [numberChanged, noEvidence, noSuggestion, badPath],
    });
    for (const proposal of task.proposals) {
      task = recordMatchDecision(task, proposal.proposalId, { decision: "accepted", now: NOW });
    }

    const result = buildVariantContent(content, task);
    expect(result.appliedIds).toEqual([]);
    expect(result.skippedIds.sort()).toEqual(
      [numberChanged, noEvidence, noSuggestion, badPath].map((p) => p.proposalId).sort(),
    );
    const reasonOf = (id: string) => result.skipped.find((s) => s.proposalId === id)?.reason;
    expect(reasonOf(numberChanged.proposalId)).toBe("fact-change");
    expect(reasonOf(noEvidence.proposalId)).toBe("no-evidence");
    expect(reasonOf(noSuggestion.proposalId)).toBe("no-suggestion");
    expect(reasonOf(badPath.proposalId)).toBe("path-unresolvable");
    // 全部被拦截：内容与母版完全一致
    expect(result.content).toEqual(content);
  });
});

describe("buildResumeVariant：新变体的完整契约形状", () => {
  it("母版/变体关系、生成元数据、采纳摘要与来源版本全部落位", () => {
    const proposal = makeProposal();
    let task = makeTask({ stage: "review", proposals: [proposal] });
    task = recordMatchDecision(task, proposal.proposalId, { decision: "accepted", now: NOW });

    const resume = {
      meta: { id: RESUME_ID, schemaVersion: "2.0.0", revision: 3, createdAt: NOW, updatedAt: NOW, archivedAt: null },
      name: "合成母版",
      content: syntheticContent(),
      presentation: {
        templateId: "template-ats",
        paper: "A4",
        appearance: {},
        sectionOrder: ["work"],
        hiddenSections: [],
      },
    } as unknown as Resume;

    const { variant, skippedIds, skipped } = buildResumeVariant({
      now: NOW,
      resume,
      jd: { meta: { id: JD_ID }, title: "高级后端工程师", company: "合成招聘方" } as never,
      task,
      provider: { providerId: "kimi", model: "synthetic-model", parameters: {} },
      promptVersion: "match-v1",
      strategySummary: "强调性能优化证据",
    });

    expect(skippedIds).toEqual([]);
    expect(skipped).toEqual([]);
    expect(variant.parentResumeId).toBe(RESUME_ID);
    expect(variant.targetJdId).toBe(JD_ID);
    expect(variant.generationMeta.providerId).toBe("kimi");
    expect(variant.generationMeta.promptVersion).toBe("match-v1");
    expect(variant.generationMeta.sourceResumeVersion).toBe("3");
    expect(variant.generationMeta.strategySummary).toBe("强调性能优化证据");
    expect(variant.acceptedChangeIds).toEqual([proposal.proposalId]);
    expect(variant.rejectedChangeIds).toEqual([]);
    expect(variant.exportHistory).toEqual([]);
    expect(variant.versionLabel.length).toBeGreaterThan(0);
    expect(variant.name).toContain("高级后端工程师");
    expect(variant.meta.revision).toBe(0); // 网关落库时 stamp 为 1
    // 采纳的建议已落入变体内容
    expect(variant.content.work[0]?.bullets[0]).toContain("优化批处理流程");
    // 来源简历零写入
    expect(resume.content.work[0]?.bullets[0]).toBe("将批处理耗时从 30 分钟降至 12 分钟");
  });

  it("被防线拦截的已采纳提案：变体保持原文，skippedIds 与原因透出", () => {
    const adoptable = makeProposal();
    const blocked = makeProposal({
      proposalId: "99999999-9999-4999-8999-999999999999",
      suggestedText: "将批处理耗时从 30 分钟降至 5 分钟",
    });
    let task = makeTask({ stage: "review", proposals: [adoptable, blocked] });
    task = recordMatchDecision(task, adoptable.proposalId, { decision: "accepted", now: NOW });
    task = recordMatchDecision(task, blocked.proposalId, { decision: "accepted", now: NOW });

    const resume = {
      meta: { id: RESUME_ID, schemaVersion: "2.0.0", revision: 3, createdAt: NOW, updatedAt: NOW, archivedAt: null },
      name: "合成母版",
      content: syntheticContent(),
      presentation: {
        templateId: "template-ats",
        paper: "A4",
        appearance: {},
        sectionOrder: ["work"],
        hiddenSections: [],
      },
    } as unknown as Resume;

    const result = buildResumeVariant({
      now: NOW,
      resume,
      jd: { meta: { id: JD_ID }, title: "高级后端工程师", company: "合成招聘方" } as never,
      task,
      provider: { providerId: "kimi", model: "synthetic-model", parameters: {} },
      promptVersion: "match-v1",
      strategySummary: "强调性能优化证据",
    });

    expect(result.skippedIds).toEqual([blocked.proposalId]);
    expect(result.skipped).toEqual([{ proposalId: blocked.proposalId, reason: "fact-change" }]);
    // 只有通过防线的提案落入变体与 acceptedChangeIds
    expect(result.appliedIds).toEqual([adoptable.proposalId]);
    expect(result.variant.acceptedChangeIds).toEqual([adoptable.proposalId]);
  });
});

describe("immutableFieldPathsForContent：声明给 provider 的默认保护", () => {
  it("覆盖姓名、公司/职位、学校与日期路径，排序确定", () => {
    const paths = immutableFieldPathsForContent(syntheticContent());
    expect(paths).toContain("/basics/fullName");
    expect(paths).toContain("/work/0/title");
    expect(paths).toContain("/work/0/subtitle");
    expect(paths).toContain("/work/0/startDate");
    expect(paths).toContain("/work/0/endDate");
    expect(paths).toEqual([...paths].sort());
  });

  it("空简历至少包含姓名保护", () => {
    const empty = { ...syntheticContent(), work: [] } as ResumeContent;
    expect(immutableFieldPathsForContent(empty)).toEqual(["/basics/fullName"]);
  });
});

describe("diffResumeContents：变体与母版比较", () => {
  it("字段级差异：before/after 与路径精确", () => {
    const master = syntheticContent();
    const variant = syntheticContent();
    (variant.work[0] as { bullets: string[] }).bullets[0] = "改写后的 bullet";
    const diffs = diffResumeContents(master, variant);
    expect(diffs).toEqual([
      { fieldPath: "/work/0/bullets/0", before: "将批处理耗时从 30 分钟降至 12 分钟", after: "改写后的 bullet" },
    ]);
  });

  it("无差异返回空数组", () => {
    expect(diffResumeContents(syntheticContent(), syntheticContent())).toEqual([]);
  });
});
