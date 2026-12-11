// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import { buildRenderModel } from "../app/_lib/render/model";

const state = vi.hoisted(() => ({ id: "", gateway: null as BusinessGateway | null, generate: vi.fn(), download: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: state.id }), useSearchParams: () => new URLSearchParams() }));
vi.mock("../app/_lib/runtime", () => ({ getBusinessGateway: () => state.gateway }));
vi.mock("../app/_lib/pdf/export", () => ({ generateResumePdf: state.generate, downloadPdf: state.download }));
import { PreviewClient } from "../app/resumes/[id]/preview/_components/PreviewClient";

const opened: BusinessGateway[] = [];
beforeEach(() => { state.generate.mockReset().mockResolvedValue(new Uint8Array([1, 2])); state.download.mockReset(); });
afterEach(() => { cleanup(); for (const db of opened.splice(0)) db.close(); state.gateway = null; });
async function ready(failRecord = false) {
  const db = createBusinessGateway({ name: `asset-preview-${crypto.randomUUID()}` });
  opened.push(db);
  const asset = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  asset.content.basics.summary = "后续人工编辑的预览正文";
  await db.create("customResumes", asset);
  state.id = asset.meta.id;
  state.gateway = failRecord ? new Proxy(db, { get(target, key) {
    if (key === "update") return () => { throw new Error("synthetic storage failure"); };
    const value = Reflect.get(target, key);
    return typeof value === "function" ? value.bind(target) : value;
  } }) : db;
  render(<PreviewClient />);
  await screen.findByRole("heading", { name: `${asset.name} · 预览` });
  return { db, asset };
}
async function exportFromDialog() {
  fireEvent.click(screen.getByRole("button", { name: "导出 PDF" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: /开始导出|已知晓，继续导出/ }));
}

describe("custom preview asset wiring (PDF generation/download are mocked)", () => {
  it("requires loading a newer asset before generating its PDF and recording the export", async () => {
    const { db, asset } = await ready();
    const winner = (await db.get("customResumes", asset.meta.id))!;
    winner.content.basics.summary = "另一标签保存的新正文";
    await db.update("customResumes", { ...winner, name: "另一标签的新名称" }, winner.meta.revision);
    await exportFromDialog();
    const notice = await screen.findByRole("group", { name: "预览更新" });
    expect(within(notice).getByRole("alert").textContent).toContain("本地稿件已更新");
    expect(state.generate).not.toHaveBeenCalled();
    expect(state.download).not.toHaveBeenCalled();
    expect((await db.get("customResumes", asset.meta.id))?.exportHistory).toEqual([]);

    fireEvent.click(within(notice).getByRole("button", { name: "载入最新稿" }));
    await screen.findByRole("heading", { name: "另一标签的新名称 · 预览" });
    await exportFromDialog();
    await waitFor(() => expect(state.download).toHaveBeenCalledOnce());
    expect(state.generate.mock.calls[0]![0]).toEqual(buildRenderModel(winner.content, winner.presentation));
    await waitFor(async () => expect((await db.get("customResumes", asset.meta.id))?.exportHistory).toHaveLength(1));
    const saved = (await db.get("customResumes", asset.meta.id))!;
    expect(saved.name).toBe("另一标签的新名称");
    expect(saved.sourceContentSnapshot).toEqual(asset.sourceContentSnapshot);
    expect(saved.selection).toEqual(asset.selection);
    expect(await db.list("resumes")).toEqual([]);
    expect(await db.list("resumeVariants")).toEqual([]);
  });

  it("shows downloaded-but-record-failed separately from PDF failure and keeps the asset untouched", async () => {
    const { db, asset } = await ready(true);
    const before = await db.get("customResumes", asset.meta.id);
    await exportFromDialog();
    expect(await screen.findByText(/PDF 已下载，但导出记录保存失败/)).toBeTruthy();
    expect(state.download).toHaveBeenCalledOnce();
    expect(await db.get("customResumes", asset.meta.id)).toEqual(before);
    state.generate.mockRejectedValueOnce(new Error("synthetic PDF failure"));
    await exportFromDialog();
    expect(await screen.findByText("synthetic PDF failure")).toBeTruthy();
    expect(state.download).toHaveBeenCalledOnce();
    expect(await db.get("customResumes", asset.meta.id)).toEqual(before);
  });
});
