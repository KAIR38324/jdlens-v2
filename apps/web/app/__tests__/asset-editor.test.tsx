// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import { CommandStack } from "@jdlens/domain";
import { createAddEntryCommand, createRemoveEntryCommand, createAddCustomSectionCommand, createRemoveCustomSectionCommand, createSectionReorderCommand } from "../app/resumes/[id]/edit/_lib/commands-ext";

const state = vi.hoisted(() => ({ id: "", gateway: null as BusinessGateway | null }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: state.id }), usePathname: () => "/app/resumes/test/edit", useRouter: () => ({ push() {} }) }));
vi.mock("../app/_lib/runtime", () => ({ getBusinessGateway: () => state.gateway }));
import { EditorClient } from "../app/resumes/[id]/edit/_components/EditorClient";
import { ToastProvider } from "../app/_components/Toast";

const opened: BusinessGateway[] = [];
afterEach(() => { cleanup(); for (const db of opened.splice(0)) db.close(); state.gateway = null; });
function custom(): CustomResume {
  return JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
}
async function ready(wrapper?: (db: BusinessGateway) => BusinessGateway) {
  const db = createBusinessGateway({ name: `asset-editor-${crypto.randomUUID()}` });
  opened.push(db);
  const asset = custom();
  await db.create("customResumes", asset);
  state.id = asset.meta.id;
  state.gateway = wrapper ? wrapper(db) : db;
  render(<ToastProvider><EditorClient /></ToastProvider>);
  await screen.findByDisplayValue(asset.content.basics.summary!);
  return { db, asset };
}
function summary() { return within(screen.getByRole("group", { name: "简历内容编辑" })).getByLabelText("个人总结") as HTMLTextAreaElement; }
function changeSummary(value: string) {
  const field = summary();
  fireEvent.focus(field); fireEvent.change(field, { target: { value } }); fireEvent.blur(field);
}

describe("derived asset editor", () => {
  it("saves input typed during an in-flight CAS using the returned revision and keeps leave protection until saved", async () => {
    let release: (() => void) | undefined;
    const writes: string[] = [];
    const { db, asset } = await ready(db => new Proxy(db, { get(target, key) {
      if (key === "update") return async (...args: Parameters<BusinessGateway["update"]>) => {
        writes.push(args[0]);
        if (writes.length === 1) await new Promise<void>(resolve => { release = resolve; });
        return db.update(...args);
      };
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    } }));
    changeSummary("第一笔编辑");
    await waitFor(() => expect(release).toBeTypeOf("function"), { timeout: 3000 });
    changeSummary("保存途中继续输入");
    const leave = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leave);
    expect(leave.defaultPrevented).toBe(true);
    await act(async () => { release!(); });
    await waitFor(async () => {
      const saved = await db.get("customResumes", asset.meta.id);
      expect(saved?.content.basics.summary).toBe("保存途中继续输入");
      expect(saved?.meta.revision).toBe(3);
    }, { timeout: 3000 });
    expect(writes).toEqual(["customResumes", "customResumes"]);
    expect(screen.getByText("已保存")).toBeTruthy();
    expect((await db.get("customResumes", asset.meta.id))?.sourceContentSnapshot).toEqual(asset.sourceContentSnapshot);
    const cleanLeave = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(cleanLeave);
    expect(cleanLeave.defaultPrevented).toBe(false);
  });

  it("keeps a conflicting custom draft as a custom copy, leaves the winner untouched and reloads the stored body", async () => {
    const { db, asset } = await ready();
    const initial = (await db.get("customResumes", asset.meta.id))!;
    await db.update("customResumes", { ...initial, content: { ...initial.content, basics: { ...initial.content.basics, summary: "另一标签的正文" } } }, initial.meta.revision);
    changeSummary("冲突的人工正文");
    await screen.findByRole("dialog");
    expect(summary().value).toBe("冲突的人工正文");
    expect(screen.getByText(/保存失败/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /保留我的副本/ }));
    await waitFor(() => expect(summary().value).toBe("另一标签的正文"));
    const saved = await db.get("customResumes", asset.meta.id);
    expect(saved?.content.basics.summary).toBe("另一标签的正文");
    const copies = await db.list("customResumes");
    const copy = copies.find(item => item.meta.id !== asset.meta.id)!;
    expect(copy.content.basics.summary).toBe("冲突的人工正文");
    expect(copy.sourceContentSnapshot).toEqual(asset.sourceContentSnapshot);
    expect(copy.creationMeta).toEqual(asset.creationMeta);
    expect(copy.resultId).toBe(copy.meta.id);
    expect(await db.list("resumes")).toEqual([]);
    expect(await db.list("resumeVariants")).toEqual([]);
  });

  it("reorders the displayed selected sections rather than the raw basics slot and undo restores the original order", async () => {
    const { db, asset } = await ready();
    const region = within(screen.getByRole("group", { name: "简历内容编辑" }));
    const work = region.getByRole("region", { name: "工作经历" });
    const menu = within(work).getByLabelText("更多「工作经历」操作");
    fireEvent.click(menu);
    fireEvent.click(within(menu.closest("details")!).getByRole("menuitem", { name: "下移" }));
    await waitFor(async () => expect((await db.get("customResumes", asset.meta.id))?.presentation.sectionOrder[0]).toBe("education"), { timeout: 3000 });
    fireEvent.click(screen.getByRole("button", { name: /^撤销/ }));
    await waitFor(async () => expect((await db.get("customResumes", asset.meta.id))?.presentation.sectionOrder).toEqual(asset.presentation.sectionOrder), { timeout: 3000 });
  });

  it("moves fallback sections in sparse declarations and isolates exact undo/redo", () => {
    const asset = custom();
    asset.presentation.sectionOrder = ["basics", "work"];
    const original = structuredClone(asset);
    const stack = new CommandStack<CustomResume>();
    const next = stack.execute(asset, createSectionReorderCommand(1, 0));
    expect(next.presentation.sectionOrder.slice(0, 2)).toEqual(["projects", "work"]);
    expect(next.content).toEqual(original.content);
    expect(next.sourceContentSnapshot).toEqual(original.sourceContentSnapshot);
    const undone = stack.undo(next).resume;
    expect(undone).toEqual(original);
    undone.presentation.sectionOrder.push("caller mutation");
    expect(stack.redo(undone).resume.presentation.sectionOrder.slice(0, 2)).toEqual(["projects", "work"]);
    expect(original.presentation.sectionOrder).toEqual(["basics", "work"]);
  });

  it("entry/custom-section undo retains duplicate IDs and absence, including hidden/order state", () => {
    const asset = custom();
    const stack = new CommandStack<CustomResume>();
    const original = structuredClone(asset);
    const entry = structuredClone(asset.content.work[0]!);
    const next = stack.execute(asset, createAddEntryCommand("work", entry));
    expect(stack.undo(next).resume).toEqual(original);
    const staleEntry = structuredClone(entry);
    asset.content.work[0]!.title = "当前实际条目";
    const beforeRemove = structuredClone(asset);
    const removedEntry = stack.execute(asset, createRemoveEntryCommand("work", 0, staleEntry));
    expect(stack.undo(removedEntry).resume).toEqual(beforeRemove);
    delete asset.content.customSections;
    const section = { sectionId: crypto.randomUUID(), title: "补充", items: [] };
    const added = stack.execute(asset, createAddCustomSectionCommand(section));
    expect(stack.undo(added).resume).toEqual(asset);
    asset.content.customSections = [section];
    asset.presentation.sectionOrder = ["work", section.sectionId, "skills"];
    asset.presentation.hiddenSections = [section.sectionId];
    const removed = stack.execute(asset, createRemoveCustomSectionCommand(section));
    expect(stack.undo(removed).resume).toEqual(asset);
  });
});
