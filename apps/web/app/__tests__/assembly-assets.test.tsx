// @vitest-environment jsdom
// Real public persistence, with the thumbnail alone mocked. No browser/PDF claim.
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import { createApplication } from "@jdlens/domain";
import type { CustomResume, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
import { ResumesClient } from "../app/resumes/_components/ResumesClient";
import { ToastProvider } from "../app/_components/Toast";
import { ApplicationCreateDialog } from "../app/applications/_components/ApplicationCreateDialog";
import { CustomResumeReference } from "../app/applications/_components/CustomResumeReference";
import { selectApplicationResume } from "../app/applications/_lib/resume-reference";
import { checkedCustomResume } from "../app/resumes/_lib/custom-resume";
import { ApplicationsClient } from "../app/applications/_components/ApplicationsClient";

const navigation = vi.hoisted(() => ({ search: "" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: (url: string) => { navigation.search = url.split("?")[1] ?? ""; }, push: vi.fn() }), useSearchParams: () => new URLSearchParams(navigation.search), usePathname: () => "/app/applications" }));

vi.mock("../app/_components/ResumeThumbnail", () => ({ ResumeThumbnail: () => <div>thumbnail test double</div> }));
const opened: BusinessGateway[] = [];
beforeEach(() => { navigation.search = ""; });
afterEach(() => { cleanup(); opened.splice(0).forEach(db => db.close()); vi.restoreAllMocks(); });
async function setup() {
  const db = createBusinessGateway({ name: `assembly-assets-${crypto.randomUUID()}` }); opened.push(db);
  const source = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
  const custom = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  custom.parentResumeId = source.meta.id;
  const variant: ResumeVariant = { meta: { ...source.meta, id: crypto.randomUUID() }, parentResumeId: source.meta.id, targetJdId: crypto.randomUUID(), name: "独立定向", content: structuredClone(source.content), presentation: structuredClone(source.presentation), generationMeta: { generatedAt: new Date().toISOString(), providerId: "test", model: "test", promptVersion: "test", strategySummary: "", sourceResumeVersion: "1" }, acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "测试", exportHistory: [] };
  await db.create("resumes", source); await db.create("customResumes", custom); await db.create("resumeVariants", variant);
  return { db, source, custom, variant };
}

describe("three-collection asset UI and formal delivery references", () => {
  it("shows all three kinds sharing a mother; custom filter/search and clone preserve its provenance without mother/variant writes", async () => {
    const { db, source, custom, variant } = await setup(); const before = await db.exportEntities();
    render(<ToastProvider><ResumesClient gateway={db} navigationKey="assembly-assets-first" /></ToastProvider>);
    await screen.findByText(custom.name); expect(screen.getByText(variant.name)).toBeTruthy(); expect(screen.getByText(source.name)).toBeTruthy();
    expect(screen.getByRole("link", { name: "新建自定义简历" }).getAttribute("href")).toBe("/app/resumes/assemble");
    fireEvent.click(screen.getByRole("button", { name: `操作：${source.name}` }));
    expect(screen.getByRole("link", { name: "用此母版组装" }).getAttribute("href")).toContain(source.meta.id);
    fireEvent.click(screen.getByRole("button", { name: /^自定义简历/ }));
    expect(screen.queryByText(variant.name)).toBeNull(); expect(screen.queryByText(source.name)).toBeNull();
    fireEvent.change(screen.getByLabelText("搜索"), { target: { value: custom.name } });
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: `操作：${custom.name}` }));
    fireEvent.click(within(screen.getByText(custom.name).closest("li")!).getByRole("button", { name: "复制" }));
    await waitFor(async () => expect(await db.count("customResumes")).toBe(2));
    const copy = checkedCustomResume((await db.list("customResumes")).find(item => item.meta.id !== custom.meta.id));
    expect(copy.resultId).toBe(copy.meta.id); expect(copy.selection).toEqual(custom.selection); expect(copy.sourceContentSnapshot).toEqual(custom.sourceContentSnapshot); expect(copy.creationMeta).toEqual(custom.creationMeta); expect(copy.content).toEqual(custom.content);
    expect(await db.get("resumes", source.meta.id)).toEqual(before.resumes[0]); expect(await db.get("resumeVariants", variant.meta.id)).toEqual(before.resumeVariants[0]);
  });

  it("renames, archives/restores, snapshots deletion impact and undo for Custom without affecting its mother", async () => {
    const { db, source, custom } = await setup(); const stored = checkedCustomResume(await db.get("customResumes", custom.meta.id));
    const made = createApplication({ company: "快照公司", position: "历史岗位" }, new Date().toISOString());
    const app = await selectApplicationResume(db, made.application, "custom", stored.meta.id, new Date().toISOString());
    await db.createApplicationWithEvent(app, made.event); const motherBefore = await db.get("resumes", source.meta.id);
    render(<ToastProvider><ResumesClient gateway={db} /></ToastProvider>); await screen.findByText(custom.name);
    fireEvent.click(screen.getByRole("button", { name: `操作：${custom.name}` }));
    fireEvent.click(within(screen.getByText(custom.name).closest("li")!).getByRole("button", { name: "重命名" }));
    fireEvent.change(screen.getByLabelText(/新名称/), { target: { value: "已命名自定义" } }); fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await screen.findByText("已命名自定义");
    fireEvent.click(screen.getByRole("button", { name: "操作：已命名自定义" }));
    fireEvent.click(within(screen.getByText("已命名自定义").closest("li")!).getByRole("button", { name: "归档" }));
    await waitFor(() => expect(screen.queryByText("已命名自定义")).toBeNull());
    fireEvent.click(screen.getByLabelText("显示已归档")); await screen.findByText("已命名自定义");
    fireEvent.click(screen.getByRole("button", { name: "操作：已命名自定义" }));
    fireEvent.click(within(screen.getByText("已命名自定义").closest("li")!).getByRole("button", { name: "恢复" }));
    await waitFor(async () => expect((await db.get("customResumes", custom.meta.id))?.meta.archivedAt).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "操作：已命名自定义" }));
    fireEvent.click(within(screen.getByText("已命名自定义").closest("li")!).getByRole("button", { name: "删除" }));
    fireEvent.click(await screen.findByRole("button", { name: "保留资产快照后解除关联并删除" }));
    await waitFor(async () => expect(await db.get("customResumes", custom.meta.id)).toBeUndefined());
    const historical = await db.get("applications", app.meta.id); expect(historical?.customResumeId).toBeNull(); expect(historical?.customResumeSnapshot).toMatchObject({ deleted: true, resume: { name: custom.name, content: custom.content } });
    fireEvent.click(screen.getByRole("button", { name: "撤销" }));
    await waitFor(async () => expect(await db.get("customResumes", custom.meta.id)).toBeTruthy());
    await waitFor(async () => expect((await db.get("applications", app.meta.id))?.customResumeId).toBe(custom.meta.id));
    expect(await db.get("resumes", source.meta.id)).toEqual(motherBefore);
  });

  it("makes custom and variant choice exclusive in the dialog, and creates real formal snapshots through the domain helper", async () => {
    const { db, custom, variant } = await setup(); const submit = vi.fn(async (input, customId) => {
      const made = createApplication(input, new Date().toISOString()); const app = await selectApplicationResume(db, made.application, "custom", customId, new Date().toISOString());
      await db.createApplicationWithEvent(app, made.event); return app.meta.id;
    });
    render(<ApplicationCreateDialog open jds={[]} variants={[variant]} customs={[custom]} prefillJdId={null} onClose={() => undefined} onSubmit={submit} />);
    fireEvent.change(screen.getByLabelText(/公司/), { target: { value: "新公司" } }); fireEvent.change(screen.getByLabelText(/职位/), { target: { value: "新岗位" } });
    fireEvent.change(screen.getByLabelText("使用简历变体"), { target: { value: variant.meta.id } }); fireEvent.change(screen.getByLabelText("使用自定义简历"), { target: { value: custom.meta.id } });
    expect((screen.getByLabelText("使用简历变体") as HTMLSelectElement).value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "创建投递" }));
    await waitFor(async () => expect(await db.count("applications")).toBe(1));
    const [app] = await db.list("applications"); expect(app?.customResumeId).toBe(custom.meta.id); expect(app?.resumeVariantId).toBeNull(); expect(app?.customResumeSnapshot).toMatchObject({ resume: { content: custom.content } });
    const switched = await selectApplicationResume(db, app, "variant", variant.meta.id, new Date().toISOString()); expect(switched.customResumeId).toBeNull(); expect(switched.customResumeSnapshot).toBeUndefined(); expect(switched.resumeVariantId).toBe(variant.meta.id);
  });

  it("shows historical complete name/direction/content independently after deletion, and rejects stale/archived custom choice", async () => {
    const { db, custom } = await setup(); const app = await selectApplicationResume(db, createApplication({ company: "历史", position: "历史" }, new Date().toISOString()).application, "custom", custom.meta.id, new Date().toISOString());
    const current = checkedCustomResume(await db.get("customResumes", custom.meta.id)); current.meta.archivedAt = new Date().toISOString(); await db.update("customResumes", current, current.meta.revision);
    await expect(selectApplicationResume(db, app, "custom", custom.meta.id, new Date().toISOString())).rejects.toThrow("archived");
    await db.remove("customResumes", custom.meta.id);
    await expect(selectApplicationResume(db, app, "custom", custom.meta.id, new Date().toISOString())).rejects.toThrow("删除");
    render(<CustomResumeReference application={app} customs={[]} />); expect(screen.getByText("已删除")).toBeTruthy(); fireEvent.click(screen.getByText(/查看投递时完整快照/));
    expect(screen.getAllByText(new RegExp(custom.name)).length).toBeGreaterThan(0); expect(screen.getByText(custom.content.work[0]!.title, { exact: false })).toBeTruthy(); expect(screen.getByText(custom.content.work[0]!.bullets[0]!)).toBeTruthy();
  });

  it("links an existing 2.0 application in the actual client through a 2.1 CAS, then switches back to Variant", async () => {
    const { db, custom, variant } = await setup(); const made = createApplication({ company: "旧投递", position: "既有岗位" }, new Date().toISOString());
    await db.createApplicationWithEvent(made.application, made.event); navigation.search = `view=table&id=${made.application.meta.id}`;
    render(<ToastProvider><ApplicationsClient gateway={db} /></ToastProvider>);
    const selector = await screen.findByLabelText("使用的简历");
    fireEvent.change(selector, { target: { value: `custom:${custom.meta.id}` } });
    await waitFor(async () => expect((await db.get("applications", made.application.meta.id))?.customResumeId).toBe(custom.meta.id));
    const linked = await db.get("applications", made.application.meta.id); expect(linked?.meta.schemaVersion).toBe("2.1.0"); expect(linked?.resumeVariantId).toBeNull(); expect(linked?.customResumeSnapshot).toMatchObject({ resume: { name: custom.name } });
    await waitFor(() => expect((selector as HTMLSelectElement).disabled).toBe(false));
    fireEvent.change(selector, { target: { value: `variant:${variant.meta.id}` } });
    await waitFor(async () => expect((await db.get("applications", made.application.meta.id))?.resumeVariantId).toBe(variant.meta.id));
    expect((await db.get("applications", made.application.meta.id))?.customResumeId).toBeNull(); expect((await db.get("applications", made.application.meta.id))?.customResumeSnapshot).toBeUndefined();
  });
});
