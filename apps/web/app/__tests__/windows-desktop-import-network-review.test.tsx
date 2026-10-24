// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FileParseResult, ImportTask } from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import { emptyResumeContent } from "@jdlens/domain";
import { bindBrowserNetworkEvents, getNetworkStatus, reportApiSuccess } from "../app/_lib/network-status";

const state = vi.hoisted(() => ({
  rows: new Map<string, TaskStateRow>(), parse: vi.fn(), structure: vi.fn(), stamp: 0,
  unbind: () => {}, onlineHint: true, release: () => {},
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../app/_lib/runtime", () => {
  const gateway = {
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async () => [...state.rows.values()].filter((row) => !["cancelled", "completed", "failed", "committed"].includes(row.status)),
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      const current = state.rows.get(row.id)?.updatedAt ?? null;
      if (current !== expected) throw new TaskStateConflictError(row.id, expected, current);
      const saved = { ...row, updatedAt: new Date(Date.UTC(2026, 9, 16, 1, 0, 0, ++state.stamp)).toISOString() };
      state.rows.set(row.id, saved);
      return saved;
    },
    subscribeBroadcast: () => () => {},
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => [{ id: "synthetic", providerId: "kimi", model: "synthetic", hasApiKey: true, isDefault: true }] }),
    setActiveAiConfigId: vi.fn(),
    getContractClient: () => ({ parseResumeFile: state.parse, structureResume: state.structure }),
  };
});
import { ImportClient } from "../app/resumes/import/_components/ImportClient";

const PARSE: FileParseResult = {
  mediaType: "application/pdf", sizeBytes: 100, pageCount: 1,
  blocks: [{ blockId: "33333333-3333-4333-8333-333333333333", blockIndex: 0, pageNumber: 1, text: "独立本机原文", confidence: 1, warnings: [] }], warnings: [],
};
function setHint(online: boolean) {
  act(() => { state.onlineHint = online; window.dispatchEvent(new Event(online ? "online" : "offline")); });
}
function savedTask(): ImportTask { return ([...state.rows.values()][0]!.payload as { task: ImportTask }).task; }

beforeEach(() => {
  state.rows.clear(); state.stamp = 0; state.onlineHint = true;
  window.jdlensDesktop = { version: 1, protect: async () => ({ ok: true, value: "synthetic-ciphertext" }), unprotect: async () => ({ ok: true, value: "synthetic-key" }) };
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => state.onlineHint);
  state.unbind = bindBrowserNetworkEvents(); act(() => reportApiSuccess());
  state.parse.mockReset().mockImplementation(async () => {
    await new Promise<void>((resolve) => { state.release = resolve; });
    reportApiSuccess();
    return { data: PARSE };
  });
  state.structure.mockReset().mockResolvedValue({ draft: emptyResumeContent(), fieldEvidence: [], confidence: 1, warnings: [], unclassifiedFragments: [] });
});
afterEach(() => {
  cleanup(); state.unbind(); delete window.jdlensDesktop;
  vi.restoreAllMocks(); act(() => reportApiSuccess());
});

describe("independent local parse and external AI transition boundary", () => {
  it.each(["offline before start", "offline while parsing", "reconnected before parse finishes"] as const)(
    "%s retains local output without automatic AI; only an explicit action sends AI", async (scenario) => {
      if (scenario === "offline before start") setHint(false);
      render(<ImportClient />);
      await screen.findByRole("button", { name: "选择文件" });
      fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["%PDF-1.7 synthetic"], "synthetic.pdf", { type: "application/pdf" })] } });
      const start = await screen.findByRole("button", { name: "开始解析" }) as HTMLButtonElement;
      await waitFor(() => expect(savedTask().stage).toBe("selected"));
      expect(start.disabled).toBe(false); expect(state.parse).not.toHaveBeenCalled();
      fireEvent.click(start); await waitFor(() => expect(state.parse).toHaveBeenCalledTimes(1));
      if (scenario !== "offline before start") setHint(false);
      if (scenario === "reconnected before parse finishes") {
        setHint(true); expect(state.structure).not.toHaveBeenCalled();
      }
      await act(async () => { state.release(); });
      await screen.findByRole("heading", { name: "完善母版" });
      // The local request really changed the shared monitor back to online.
      // The external-network hint and an interrupted run still restrict AI.
      expect(getNetworkStatus()).toBe("online");
      expect(savedTask().parseResult).toEqual(PARSE);
      expect(state.structure).not.toHaveBeenCalled();
      const ai = screen.getByRole("button", { name: "使用 AI 重新结构化" }) as HTMLButtonElement;
      if (scenario !== "reconnected before parse finishes") {
        expect(navigator.onLine).toBe(false); expect(ai.disabled).toBe(true);
        fireEvent.click(ai); expect(state.structure).not.toHaveBeenCalled();
        setHint(true);
      }
      expect(ai.disabled).toBe(false);
      expect(state.parse).toHaveBeenCalledTimes(1); expect(state.structure).not.toHaveBeenCalled();
      fireEvent.click(ai); await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
    },
  );
});
