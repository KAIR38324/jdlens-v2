// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FileParseResult, ImportTask } from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import { createImportTask, emptyResumeContent, transitionImportTask } from "@jdlens/domain";
import { bindBrowserNetworkEvents, reportApiSuccess, reportApiTransportFailure } from "../app/_lib/network-status";
import { encodeImportTaskState } from "../app/resumes/import/_lib/import-task-state";

const state = vi.hoisted(() => ({
  rows: new Map<string, TaskStateRow>(), parse: vi.fn(), structure: vi.fn(), provider: false,
  beforeSave: null as null | ((stage: string) => void), unbind: () => {}, stamp: 0,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../app/_lib/runtime", () => {
  const gateway = {
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async () => [...state.rows.values()].filter((row) => !["cancelled", "completed", "failed", "committed"].includes(row.status)),
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      if ((state.rows.get(row.id)?.updatedAt ?? null) !== expected) throw new TaskStateConflictError(row.id, expected, state.rows.get(row.id)?.updatedAt ?? null);
      state.beforeSave?.(row.status);
      const stamped = { ...row, updatedAt: new Date(Date.UTC(2026, 9, 8, 0, 0, 0, ++state.stamp)).toISOString() };
      state.rows.set(row.id, stamped);
      return stamped;
    },
    subscribeBroadcast: () => () => {},
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => state.provider ? [{ id: "synthetic", providerId: "kimi", model: "synthetic", baseUrl: null, hasApiKey: true, isDefault: true }] : [] }),
    setActiveAiConfigId: vi.fn(),
    getContractClient: () => ({ parseResumeFile: state.parse, structureResume: state.structure }),
  };
});
import { ImportClient } from "../app/resumes/import/_components/ImportClient";

const PARSE: FileParseResult = {
  mediaType: "application/pdf", sizeBytes: 100, pageCount: 1,
  blocks: [{ blockId: "33333333-3333-4333-8333-333333333333", blockIndex: 0, pageNumber: 1, text: "合成原文必须保留", confidence: 1, warnings: [] }], warnings: [],
};
function savedTask(): ImportTask { return ([...state.rows.values()][0]!.payload as { task: ImportTask }).task; }
function offline() { act(() => window.dispatchEvent(new Event("offline"))); }
function online() { act(() => reportApiSuccess()); }
function button(name: string) { return screen.getByRole("button", { name }) as HTMLButtonElement; }
async function selectFile() {
  await screen.findByRole("button", { name: "选择文件" });
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["%PDF-1.7 synthetic"], "synthetic.pdf", { type: "application/pdf" })] } });
  await screen.findByRole("button", { name: "开始解析" });
  await waitFor(() => expect(savedTask().stage).toBe("selected"));
}
async function parseOnline() { await selectFile(); await waitFor(() => expect(button("开始解析").disabled).toBe(false)); fireEvent.click(button("开始解析")); }
function seedStage(stage: "structuring" | "reviewing") {
  const now = "2026-10-08T00:00:00.000Z";
  let task = createImportTask(now);
  task = transitionImportTask(task, "uploading", { now });
  task = transitionImportTask(task, "extracting", { now, parseResult: PARSE });
  task = transitionImportTask(task, stage, { now, ...(stage === "reviewing" ? { reviewDraft: emptyResumeContent() } : {}) });
  state.rows.set(task.taskId, { id: task.taskId, kind: "importTask", status: stage, updatedAt: now, expiresAt: null, payload: encodeImportTaskState(task, { fileName: "synthetic.pdf", resumeName: "合成母版", resumeId: null }) as Record<string, unknown> });
}
beforeEach(() => {
  state.rows.clear(); state.provider = false; state.stamp = 0; state.beforeSave = null;
  state.parse.mockReset().mockResolvedValue({ data: PARSE });
  state.structure.mockReset().mockResolvedValue({ draft: emptyResumeContent(), fieldEvidence: [], confidence: 1, warnings: [], unclassifiedFragments: [] });
  state.unbind = bindBrowserNetworkEvents(); online();
});
afterEach(() => { cleanup(); state.unbind(); online(); });

describe("QA1-A07 文件导入网络门禁与显式恢复", () => {
  it.each(["offline", "unreachable"])("%s 保留选择文件、禁用解析，联网后不自动上传，仅显式点击发送", async (status) => {
    render(<ImportClient />);
    await selectFile();
    if (status === "offline") offline(); else act(() => reportApiTransportFailure());
    expect(button("开始解析").disabled).toBe(true);
    fireEvent.click(button("开始解析"));
    expect(state.parse).not.toHaveBeenCalled();
    expect(savedTask().stage).toBe("selected");
    online();
    expect(button("开始解析").disabled).toBe(false);
    expect(state.parse).not.toHaveBeenCalled();
    fireEvent.click(button("开始解析"));
    await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(1);
    expect(state.parse.mock.calls[0]![0].file.name).toBe("synthetic.pdf");
  });

  it("解析失败后的重试离线禁用，保留 File 并要求联网显式重试", async () => {
    state.parse.mockRejectedValueOnce(new Error("synthetic transport failure"));
    render(<ImportClient />); await parseOnline();
    await screen.findByRole("region", { name: "导入失败" });
    offline(); expect(button("重试解析").disabled).toBe(true);
    fireEvent.click(button("重试解析")); expect(state.parse).toHaveBeenCalledTimes(1);
    online(); expect(state.parse).toHaveBeenCalledTimes(1);
    fireEvent.click(button("重试解析")); await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(2);
  });

  it("点击解析后在阶段保存期间断网，实际调用前守卫阻止请求", async () => {
    state.beforeSave = (stage) => { if (stage === "uploading") offline(); };
    render(<ImportClient />); await parseOnline();
    await screen.findByRole("region", { name: "导入失败" });
    expect(state.parse).not.toHaveBeenCalled();
    expect(savedTask().stage).toBe("failed");
    state.beforeSave = null; online(); expect(state.parse).not.toHaveBeenCalled();
    fireEvent.click(button("重试解析")); await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(1);
  });

  it("AI 失败后离线禁用重试，人工归类仍保留原文和编辑能力", async () => {
    state.provider = true; state.structure.mockRejectedValueOnce(new Error("synthetic AI failure"));
    render(<ImportClient />); await parseOnline();
    await screen.findByRole("region", { name: "导入失败" });
    offline(); expect(button("重试 AI 结构化").disabled).toBe(true);
    fireEvent.click(button("重试 AI 结构化")); expect(state.structure).toHaveBeenCalledTimes(1);
    fireEvent.click(button("进入人工归类（保留原文）"));
    await screen.findByRole("heading", { name: "完善母版" });
    expect(savedTask().parseResult).toEqual(PARSE);
    online(); expect(state.structure).toHaveBeenCalledTimes(1);
  });

  it("API03 返回后断网不自动调用 AI；原文进入人工归类，联网仅显式结构化", async () => {
    state.provider = true;
    state.parse.mockImplementationOnce(async () => { offline(); return { data: PARSE }; });
    render(<ImportClient />); await parseOnline();
    await screen.findByRole("heading", { name: "完善母版" });
    expect(savedTask().parseResult).toEqual(PARSE);
    expect(button("使用 AI 重新结构化").disabled).toBe(true);
    expect(state.structure).not.toHaveBeenCalled();
    online(); expect(state.structure).not.toHaveBeenCalled();
    fireEvent.click(button("使用 AI 重新结构化"));
    await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
  });

  it.each(["structuring", "reviewing"] as const)("恢复 %s 时离线禁用 AI，人工归类与草稿编辑仍保存", async (stage) => {
    state.provider = true; seedStage(stage); offline(); render(<ImportClient />);
    fireEvent.click(await screen.findByRole("button", { name: "继续上次导入" }));
    if (stage === "structuring") {
      expect(button("重试 AI 结构化").disabled).toBe(true);
      fireEvent.click(button("进入人工归类"));
    }
    await screen.findByRole("heading", { name: "完善母版" });
    expect(button("使用 AI 重新结构化").disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "离线合成姓名" } });
    await waitFor(() => expect(savedTask().reviewDraft?.basics.fullName).toBe("离线合成姓名"));
    expect(savedTask().parseResult).toEqual(PARSE);
    expect(state.parse).not.toHaveBeenCalled(); expect(state.structure).not.toHaveBeenCalled();
    online(); expect(state.structure).not.toHaveBeenCalled();
  });

  it("结构化阶段保存期间断网，停止请求并保留原文待显式重试", async () => {
    state.provider = true; seedStage("reviewing");
    state.beforeSave = (stage) => { if (stage === "structuring") offline(); };
    render(<ImportClient />);
    fireEvent.click(await screen.findByRole("button", { name: "继续上次导入" }));
    fireEvent.click(await screen.findByRole("button", { name: "使用 AI 重新结构化" }));
    await screen.findByText("AI 结构化被中断");
    expect(savedTask().parseResult).toEqual(PARSE); expect(state.structure).not.toHaveBeenCalled();
    state.beforeSave = null; online(); expect(state.structure).not.toHaveBeenCalled();
    fireEvent.click(button("重试 AI 结构化"));
    await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(savedTask().stage).toBe("reviewing"));
  });

  it("校对稿重新结构化时断网，转回人工归类不覆盖此前本地修改", async () => {
    state.provider = true; seedStage("reviewing");
    render(<ImportClient />);
    fireEvent.click(await screen.findByRole("button", { name: "继续上次导入" }));
    fireEvent.change(await screen.findByLabelText(/姓名/), { target: { value: "已保存合成修改" } });
    await waitFor(() => expect(savedTask().reviewDraft?.basics.fullName).toBe("已保存合成修改"));
    state.beforeSave = (stage) => { if (stage === "structuring") offline(); };
    fireEvent.click(button("使用 AI 重新结构化"));
    await screen.findByText("AI 结构化被中断");
    fireEvent.click(button("进入人工归类"));
    await waitFor(() => expect(savedTask().stage).toBe("reviewing"));
    expect(savedTask().reviewDraft?.basics.fullName).toBe("已保存合成修改");
    expect(savedTask().parseResult).toEqual(PARSE); expect(state.structure).not.toHaveBeenCalled();
  });
});
