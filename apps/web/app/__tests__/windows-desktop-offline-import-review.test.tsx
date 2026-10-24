// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FileParseResult, ImportTask } from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import { bindBrowserNetworkEvents, reportApiSuccess } from "../app/_lib/network-status";

const state = vi.hoisted(() => ({
  rows: new Map<string, TaskStateRow>(), parse: vi.fn(), structure: vi.fn(), stamp: 0,
  unbind: () => {},
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../app/_lib/runtime", () => {
  const gateway = {
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async () => [...state.rows.values()].filter((row) => !["cancelled", "completed", "failed", "committed"].includes(row.status)),
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      if ((state.rows.get(row.id)?.updatedAt ?? null) !== expected) throw new TaskStateConflictError(row.id, expected, state.rows.get(row.id)?.updatedAt ?? null);
      const stamped = { ...row, updatedAt: new Date(Date.UTC(2026, 9, 16, 0, 0, 0, ++state.stamp)).toISOString() };
      state.rows.set(row.id, stamped);
      return stamped;
    },
    subscribeBroadcast: () => () => {},
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => [] }),
    setActiveAiConfigId: vi.fn(),
    getContractClient: () => ({ parseResumeFile: state.parse, structureResume: state.structure }),
  };
});
import { ImportClient } from "../app/resumes/import/_components/ImportClient";

const PARSE: FileParseResult = {
  mediaType: "application/pdf", sizeBytes: 100, pageCount: 1,
  blocks: [{ blockId: "33333333-3333-4333-8333-333333333333", blockIndex: 0, pageNumber: 1, text: "离线桌面合成原文", confidence: 1, warnings: [] }], warnings: [],
};
function savedTask(): ImportTask { return ([...state.rows.values()][0]!.payload as { task: ImportTask }).task; }

beforeEach(() => {
  state.rows.clear(); state.stamp = 0;
  state.parse.mockReset().mockResolvedValue({ data: PARSE });
  state.structure.mockReset();
  window.jdlensDesktop = { version: 1, protect: async () => ({ ok: true, value: "synthetic-ciphertext" }), unprotect: async () => ({ ok: true, value: "synthetic-key" }) };
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  state.unbind = bindBrowserNetworkEvents();
  act(() => window.dispatchEvent(new Event("offline")));
});
afterEach(() => {
  cleanup(); state.unbind(); delete window.jdlensDesktop;
  vi.restoreAllMocks(); act(() => reportApiSuccess());
});

describe("independent R10-A05 desktop offline PDF import", () => {
  it("valid desktop bridge permits explicit local parsing while browser is offline, without AI", async () => {
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["%PDF-1.7 synthetic"], "synthetic.pdf", { type: "application/pdf" })] } });
    const start = await screen.findByRole("button", { name: "开始解析" }) as HTMLButtonElement;
    await waitFor(() => expect(savedTask().stage).toBe("selected"));
    expect(navigator.onLine).toBe(false);
    expect(window.jdlensDesktop).toMatchObject({ version: 1 });
    expect(start.disabled).toBe(false);
    expect(state.parse).not.toHaveBeenCalled();
    fireEvent.click(start);
    await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(1);
    expect(state.parse.mock.calls[0]![0].file.name).toBe("synthetic.pdf");
    expect(state.structure).not.toHaveBeenCalled();
    expect(savedTask().parseResult).toEqual(PARSE);
  });
});
