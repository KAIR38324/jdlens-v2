// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { AssemblyClient } from "../app/resumes/assemble/_components/AssemblyClient";
import { StrictMode } from "react";

const opened: BusinessGateway[] = [];
afterEach(() => { cleanup(); opened.splice(0).forEach(db => db.close()); vi.restoreAllMocks(); });
async function ready(wrap?: (db: BusinessGateway) => BusinessGateway) {
  const db = createBusinessGateway({ name: `assembly-ui-${crypto.randomUUID()}` }); opened.push(db);
  const source = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
  source.presentation.hiddenSections = ["projects"];
  source.content.projects = [{ ...structuredClone(source.content.work[0]!), itemId: crypto.randomUUID(), title: "项目原文", subtitle: "完整项目经历" }];
  await db.create("resumes", source);
  render(<AssemblyClient gateway={wrap?.(db) ?? db} sourceId={source.meta.id} />);
  await screen.findByLabelText("简历名称");
  return { db, source };
}

describe("first-screen factual assembly component", () => {
  it("shows original card groups and hidden opt-in, saves originals with a complete optional direction and no AI", async () => {
    const fetch = vi.spyOn(globalThis, "fetch"); const { db, source } = await ready();
    fireEvent.change(screen.getByLabelText("简历名称"), { target: { value: "客户方向" } });
    const group = screen.getByRole("group", { name: "项目经历" });
    const hidden = within(group).getAllByRole("checkbox")[0]!; expect((hidden as HTMLInputElement).checked).toBe(false); fireEvent.click(hidden);
    fireEvent.click(screen.getByText("可选目标方向"));
    fireEvent.change(screen.getByLabelText("职能大类"), { target: { value: "销售 / 客户" } });
    fireEvent.change(screen.getByLabelText("具体岗位"), { target: { value: "客户经理" } });
    fireEvent.click(screen.getByRole("button", { name: "按原文生成并保存" }));
    await screen.findByText("自定义简历已保存");
    const [asset] = await db.list("customResumes"); expect(asset?.content.projects[0]).toEqual(source.content.projects[0]); expect(asset?.direction?.role).toBe("客户经理"); expect(asset?.presentation.hiddenSections).toEqual([]); expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "继续编辑" })).toBeTruthy(); expect(screen.getByRole("link", { name: "导出 PDF" })).toBeTruthy();
  });

  it("keeps a failed draft visible with navigation protection; retries persistence and recovers the same task", async () => {
    let fail = false; const { db } = await ready(db => new Proxy(db, { get(target, key) {
      if (key === "configureAssemblyTask") return (...args: Parameters<BusinessGateway["configureAssemblyTask"]>) => fail ? Promise.reject(new Error("synthetic quota")) : db.configureAssemblyTask(...args);
      const value = Reflect.get(target, key); return typeof value === "function" ? value.bind(target) : value;
    } }));
    fail = true; fireEvent.change(screen.getByLabelText("简历名称"), { target: { value: "留在内存" } });
    await screen.findByText(/synthetic quota/); const leave = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(leave); expect(leave.defaultPrevented).toBe(true);
    fail = false; fireEvent.click(screen.getByRole("button", { name: "重试保存草稿" }));
    await waitFor(async () => expect((await db.listTaskStates("assemblyTask"))[0]?.payload.name).toBe("留在内存"));
    const id = (await db.listTaskStates("assemblyTask"))[0]!.id; cleanup(); render(<AssemblyClient gateway={db} taskId={id} />);
    expect((await screen.findByLabelText("简历名称") as HTMLInputElement).value).toBe("留在内存");
  });

  it("keeps partial direction in UI only and allows empty selection drafts; only selected non-basics is required to generate", async () => {
    const { db } = await ready(); fireEvent.click(screen.getByText("可选目标方向")); fireEvent.change(screen.getByLabelText("具体岗位"), { target: { value: "未填职能" } });
    await waitFor(async () => expect((await db.listTaskStates("assemblyTask"))[0]?.payload.direction).toBeUndefined());
    for (const group of screen.getAllByRole("group")) { const button = within(group).queryByRole("button", { name: "清空" }); if (button) fireEvent.click(button); }
    await waitFor(async () => expect((await db.listTaskStates("assemblyTask"))[0]?.payload.selection).toMatchObject({ items: [] }));
    fireEvent.change(screen.getByLabelText("简历名称"), { target: { value: "仅技能" } });
    fireEvent.click(within(screen.getByRole("group", { name: "技能" })).getAllByRole("checkbox")[0]!);
    fireEvent.click(screen.getByRole("button", { name: "按原文生成并保存" })); await screen.findByText("自定义简历已保存");
    const [asset] = await db.list("customResumes"); expect(asset?.content.work).toHaveLength(0); expect(asset?.content.education).toHaveLength(0); expect(asset?.content.skills).toHaveLength(1); expect(asset?.direction).toBeUndefined();
  });

  it("creates one stable draft in Strict Mode and provides mother creation/import when no active source exists", async () => {
    const db = createBusinessGateway({ name: `assembly-strict-${crypto.randomUUID()}` }); opened.push(db);
    render(<StrictMode><AssemblyClient gateway={db} /></StrictMode>);
    await screen.findByLabelText("简历名称"); await screen.findByRole("link", { name: "新建母版" });
    expect(screen.getByRole("link", { name: "导入文件" })).toBeTruthy(); expect(await db.listTaskStates("assemblyTask")).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("简历名称"), { target: { value: "空来源草稿" } });
    await waitFor(async () => expect((await db.listTaskStates("assemblyTask"))[0]?.payload.name).toBe("空来源草稿"));
  });
});
