// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BusinessGateway } from "@jdlens/local-data";
import { ToastProvider } from "../../_components/Toast";
import { MatchWorkspaceClient } from "../[taskId]/_components/MatchWorkspaceClient";

const spies = vi.hoisted(() => ({ report: vi.fn(), rewrite: vi.fn(), commit: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ taskId: "task" }) }));
vi.mock("../../_lib/runtime", () => ({ getBusinessGateway: vi.fn(), getContractClient: vi.fn(), setActiveAiConfigId: vi.fn() }));
vi.mock("../_lib/match-run", async importOriginal => {
  const actual = await importOriginal<typeof import("../_lib/match-run")>();
  return { ...actual, taskFromRow: (row: { payload: unknown }) => row.payload,
    resolveMatchAiAvailability: async () => ({ configId: "fake", invocation: { providerId: "fake", model: "fake" } }),
    runMatchReport: spies.report, runMatchRewrite: spies.rewrite, commitMatchVariant: spies.commit };
});
const fixture = (name: string) => JSON.parse(readFileSync(resolve(process.cwd(), `../../packages/contracts/fixtures/v2/common/${name}.json`), "utf8"));
const baseResume = fixture("zh-tech-resume");
const baseJd = fixture("jd-complete");
const resume = { ...baseResume, meta: { ...baseResume.meta, archivedAt: null, revision: 1 } };
const jd = { ...baseJd, meta: { ...baseJd.meta, archivedAt: null, revision: 1 } };
const report = { score: 80, scoring: { explanation: "历史报告", weights: {}, noHiringProbability: true }, basicFit: [], keywordCoverage: { covered: [], weak: [], missing: [] }, capabilities: [], risks: [], strategies: [], questions: [] };
const proposal = { proposalId: "p", targetField: "/basics/summary", originalText: "原文", suggestedText: "建议", evidenceLevel: "E3", question: "待补充", riskFlags: [], evidenceRefs: [], reason: "理由", jdRequirement: "要求" };
const task = (stage: string) => ({ taskId: "task", stage, resumeId: resume.meta.id, jdId: jd.meta.id, inputRevisions: { resumeRevision: 1, jdRevision: 1 }, report: stage === "report" ? report : null, reportPartial: null, rewritePartial: null, proposals: stage === "review" ? [proposal] : [], decisions: stage === "review" ? [{ proposalId: "p", decision: "accepted" }] : [] });
function setup(stage: string, changedInitially = false) {
  let currentResume = changedInitially ? { ...resume, meta: { ...resume.meta, revision: 2 } } : resume;
  let currentJd = jd;
  const payload = task(stage === "initial" ? "report" : stage);
  if (stage === "initial") payload.report = null;
  const row = { kind: "matchTask", payload };
  const gateway = { getTaskState: async () => row, get: async (collection: string) => collection === "resumes" ? currentResume : currentJd } as unknown as BusinessGateway;
  render(<ToastProvider><MatchWorkspaceClient gateway={gateway} /></ToastProvider>);
  return { changeResume: () => { currentResume = { ...resume, meta: { ...resume.meta, revision: 2 } }; }, changeJd: () => { currentJd = { ...jd, meta: { ...jd.meta, revision: 2 } }; } };
}
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("匹配来源版本", () => {
  it("does not auto-generate a report for an already changed source", async () => {
    setup("initial", true);
    await screen.findByText("来源已修改，请重新创建匹配任务");
    await waitFor(() => expect(spies.report).not.toHaveBeenCalled());
  });
  it("allows rewrite using the freshly checked same-revision entities", async () => {
    spies.rewrite.mockResolvedValueOnce({ completedMeta: null, missingScopes: null, warnings: null, progress: { phase: "complete" } });
    setup("report");
    const button = await screen.findByRole("button", { name: "生成定向改写建议" });
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(button);
    await waitFor(() => expect(spies.rewrite).toHaveBeenCalledOnce());
    expect(spies.rewrite.mock.calls[0]![0].resume.meta.revision).toBe(1);
    expect(spies.rewrite.mock.calls[0]![0].jd.meta.revision).toBe(1);
  });
  it("reopened historical report remains readable but cannot rewrite with a newer source", async () => {
    setup("report", true);
    await screen.findByText("来源已修改，请重新创建匹配任务");
    expect(screen.getByText("历史报告")).toBeTruthy();
    expect((screen.getByRole("button", { name: "生成定向改写建议" }) as HTMLButtonElement).disabled).toBe(true);
    expect(spies.rewrite).not.toHaveBeenCalled();
  });
  it("checks the JD again before rewrite in an already open page", async () => {
    const source = setup("report");
    const button = await screen.findByRole("button", { name: "生成定向改写建议" });
    source.changeJd(); fireEvent.click(button);
    await screen.findByText("来源已修改，请重新创建匹配任务");
    expect(spies.rewrite).not.toHaveBeenCalled();
  });
  it("checks the master again before committing a previously accepted proposal", async () => {
    const source = setup("review");
    const button = await screen.findByRole("button", { name: "生成定向版本" });
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    source.changeResume(); fireEvent.click(button);
    await screen.findByText("来源已修改，请重新创建匹配任务");
    expect(spies.commit).not.toHaveBeenCalled();
    expect(screen.getByText("待补充")).toBeTruthy();
  });
});
