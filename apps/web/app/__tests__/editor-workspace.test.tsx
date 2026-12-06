// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { EditorWorkbench } from "../app/resumes/[id]/edit/_components/EditorWorkbench";
import { buildRenderModel } from "../app/_lib/render/model";
import { DEFAULT_SPLIT, readSplitPreference, SPLIT_STORAGE_KEY } from "../app/resumes/[id]/edit/_components/WorkspaceSeparator";

afterEach(cleanup);
function ready() {
  const draft = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  const runCommand = vi.fn();
  render(<EditorWorkbench id={draft.meta.id} draft={draft} saveState="saved" actions={{ runCommand, editField: vi.fn(), commitField: vi.fn() }} getCommandState={vi.fn()} onRetrySave={vi.fn()} canUndo={false} canRedo={false} onUndo={vi.fn()} onRedo={vi.fn()} conflict={false} onWritingAssist={vi.fn()} />);
  return { draft, runCommand };
}

describe("editor workspace preferences and style candidates", () => {
  it("rejects corrupt and foreign-version preferences, clamps finite ratios and tolerates denied storage", () => {
    const getItem = vi.fn();
    vi.stubGlobal("localStorage", { getItem, setItem: vi.fn() });
    try {
      for (const value of ["{", "null", '{"version":3,"ratio":60}', '{"version":1,"ratio":"70"}', '{"version":1,"ratio":42}']) {
        getItem.mockReturnValue(value); expect(readSplitPreference()).toBe(DEFAULT_SPLIT);
      }
      getItem.mockReturnValue('{"version":2,"ratio":42}'); expect(readSplitPreference()).toBe(42);
      getItem.mockReturnValue('{"version":1,"ratio":999}'); expect(readSplitPreference()).toBe(70);
      getItem.mockReturnValue('{"version":1,"ratio":-99}'); expect(readSplitPreference()).toBe(30);
      getItem.mockImplementation(() => { throw new Error("storage denied"); }); expect(readSplitPreference()).toBe(DEFAULT_SPLIT);
      expect(getItem).toHaveBeenCalledWith(SPLIT_STORAGE_KEY);
    } finally { vi.unstubAllGlobals(); }
  });
  it("resizes with keyboard and resets without executing a business command", () => {
    const { runCommand } = ready();
    const separator = screen.getByRole("separator", { name: "编辑与预览分栏" });
    const before = Number(separator.getAttribute("aria-valuenow"));
    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(Number(separator.getAttribute("aria-valuenow"))).toBeGreaterThan(before);
    fireEvent.click(screen.getByRole("button", { name: "简历操作" }));
    fireEvent.click(screen.getByRole("button", { name: "重置布局" }));
    expect(Number(separator.getAttribute("aria-valuenow"))).toBe(before);
    expect(runCommand).not.toHaveBeenCalled();
  });

  it("previews a template with no command, cancels, then applies one reversible presentation command", () => {
    const { draft, runCommand } = ready();
    expect(screen.queryByRole("complementary", { name: "样式快捷栏" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "排版" }));
    fireEvent.click(screen.getByRole("button", { name: /试穿技档清单/ }));
    expect(screen.getByText(/正在试穿/)).toBeTruthy();
    expect(runCommand).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "取消试穿" }));
    expect(runCommand).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /试穿技档清单/ }));
    fireEvent.click(screen.getByRole("button", { name: "应用样式" }));
    expect(runCommand).toHaveBeenCalledTimes(1);
    const command = runCommand.mock.calls[0]![0];
    const next = command.apply(draft);
    expect(next.presentation.templateId).toBe("stack-ledger");
    expect(next.content).toEqual(draft.content);
    expect(command.revert(next)).toEqual(draft);
  });

  it("carries only bounded local appearance values into the shared render model", () => {
    const { draft } = ready();
    const presentation = { ...draft.presentation, appearance: { fontFamily: "url(https://invalid)", fontSize: 9999, lineHeight: -1, sectionSpacing: 1.3, margin: 18, accentColor: "#24489c" } };
    const model = buildRenderModel(draft.content, presentation);
    expect(model).toHaveProperty("appearance.fontFamily", "template");
    expect(model).toHaveProperty("appearance.fontSize", 16);
    expect(model).toHaveProperty("appearance.lineHeight", 1.3);
    expect(model).toHaveProperty("appearance.sectionSpacing", 1.3);
    expect(model).toHaveProperty("appearance.margin", 18);
    expect(model).toHaveProperty("appearance.accentColor", "#24489c");
  });
});
