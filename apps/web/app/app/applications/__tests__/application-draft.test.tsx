// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Application } from "@jdlens/contract-client/generated";
import type { ApplicationCommandApi } from "../_components/ApplicationsClient";
import { useApplicationDraft } from "../_components/useApplicationDraft";
import { ApplicationDetailPanel } from "../_components/ApplicationDetailPanel";
import { makeApp } from "./stub-gateway";

afterEach(cleanup);

const makeRecord = () => makeApp({ company: "晨星", position: "设计师", status: "applied" }).application;

it("keeps later edits while saving and issues the queued write against the returned revision", async () => {
  const record = makeRecord();
  let finish!: () => void;
  const first = new Promise<void>(resolve => { finish = resolve; });
  const updates = vi.fn<ApplicationCommandApi["updateFields"]>(async (app, patch, saved) => {
    await first;
    saved?.({ ...app, ...patch, meta: { ...app.meta, revision: app.meta.revision + 1 } });
    return true;
  });
  const { result } = renderHook(() => useApplicationDraft(record, { updateFields: updates }));
  act(() => { result.current.edit("company", "远山"); void result.current.save(); });
  act(() => { result.current.edit("position", "交互设计师"); });
  expect(result.current.draft.position).toBe("交互设计师");
  expect(result.current.saving).toBe(true);
  let done!: Promise<boolean>;
  act(() => { done = result.current.save(); });
  expect(updates).toHaveBeenCalledTimes(1);
  await act(async () => { finish(); await done; });
  expect(updates).toHaveBeenCalledTimes(2);
  expect(updates.mock.calls[1]?.[0].meta.revision).toBe(record.meta.revision + 1);
  expect(updates.mock.calls[1]?.[1]).toEqual({ position: "交互设计师" });
  expect(result.current.dirty).toBe(false);
  expect(result.current.saved).toBe(true);
});

it("preserves an edit made after the last blur instead of replacing it with a late response", async () => {
  const record = makeRecord();
  let complete!: (value: boolean) => void;
  const updateFields = vi.fn(() => new Promise<boolean>(resolve => { complete = resolve; }));
  const { result, rerender } = renderHook((app: Application) => useApplicationDraft(app, { updateFields }), { initialProps: record });
  let saved!: Promise<boolean>;
  act(() => { result.current.edit("notes", "第一版"); saved = result.current.save(); });
  act(() => { result.current.edit("notes", "第二版"); });
  await act(async () => { complete(true); await saved; });
  rerender({ ...record, notes: "第一版" });
  expect(result.current.draft.notes).toBe("第二版");
  expect(result.current.dirty).toBe(true);
  expect(updateFields).toHaveBeenCalledTimes(1);
});

it("cancels a pending close when the user starts writing a new event", async () => {
  const close = vi.fn();
  let finish!: (ok: boolean) => void;
  const updateFields = vi.fn(() => new Promise<boolean>(resolve => { finish = resolve; }));
  const api: ApplicationCommandApi = {
    changeStatus: vi.fn(), updateFields, addEvent: vi.fn(), setNextStep: vi.fn(),
    clearNextStep: vi.fn(), setArchived: vi.fn(), requestDelete: vi.fn(), batchChangeStatus: vi.fn(),
    batchAddTag: vi.fn(), batchSetArchived: vi.fn(), requestBatchDelete: vi.fn(),
  };
  render(<ApplicationDetailPanel application={makeRecord()} events={[]} reminders={[]} defs={[]}
    jds={[]} variants={[]} api={api} onClose={close} />);
  const company = screen.getByLabelText("公司");
  fireEvent.change(company, { target: { value: "更正名称" } });
  fireEvent.blur(company);
  expect(updateFields).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "关闭详情" }));
  const event = screen.getByLabelText("事件标题") as HTMLInputElement;
  fireEvent.change(event, { target: { value: "复试前准备" } });
  await act(async () => { finish(true); });
  expect(close).not.toHaveBeenCalled();
  expect(event.value).toBe("复试前准备");
  fireEvent.click(screen.getByRole("button", { name: "关闭详情" }));
  expect(screen.getByRole("dialog", { name: "放弃未保存的内容？" })).toBeTruthy();
});

it("retains invalid and failed drafts until explicit correction and retry", async () => {
  const record = makeRecord();
  const updateFields = vi.fn<ApplicationCommandApi["updateFields"]>()
    .mockRejectedValueOnce(new Error("quota"))
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const { result } = renderHook(() => useApplicationDraft(record, { updateFields }));
  act(() => result.current.edit("company", " "));
  await act(async () => { await result.current.save(); });
  expect(updateFields).not.toHaveBeenCalled();
  expect(result.current.invalid).toBe("company");
  act(() => result.current.edit("company", "星海"));
  await act(async () => { await result.current.save(); });
  expect(result.current.failure).toContain("本地保存失败");
  expect(result.current.draft.company).toBe("星海");
  await act(async () => { await result.current.save(); });
  expect(result.current.failure).toContain("别处更新");
  expect(result.current.draft.company).toBe("星海");
  await act(async () => { await result.current.save(); });
  expect(result.current.failure).toBeNull();
  expect(updateFields.mock.calls[2]?.[1]).toEqual({ company: "星海" });
});
