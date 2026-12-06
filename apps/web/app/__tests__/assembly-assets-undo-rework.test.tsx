// @vitest-environment jsdom
// R1: two real public gateway connections; only the visual thumbnail is mocked.
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import { createApplication } from "@jdlens/domain";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { ResumesClient } from "../app/resumes/_components/ResumesClient";
import { ToastProvider } from "../app/_components/Toast";
import { checkedApplication, selectApplicationResume } from "../app/applications/_lib/resume-reference";

vi.mock("../app/_components/ResumeThumbnail", () => ({ ResumeThumbnail: () => <div>R1 thumbnail test double</div> }));
const opened: BusinessGateway[] = [];
afterEach(() => { cleanup(); opened.splice(0).forEach(gateway => gateway.close()); vi.restoreAllMocks(); });

async function setup() {
  const name = `assembly-undo-r1-${crypto.randomUUID()}`;
  const gateway = createBusinessGateway({ name }); const peer = createBusinessGateway({ name }); opened.push(gateway, peer);
  const source = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
  const custom = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  custom.parentResumeId = source.meta.id;
  await gateway.create("resumes", source); await gateway.create("customResumes", custom);
  const created = createApplication({ company: "R1 删除前公司", position: "R1 岗位", notes: "R1 删除前备注" }, new Date().toISOString());
  const app = await selectApplicationResume(gateway, created.application, "custom", custom.meta.id, new Date().toISOString());
  await gateway.createApplicationWithEvent(app, created.event);
  const before = checkedApplication(await peer.get("applications", app.meta.id));
  render(<ToastProvider><ResumesClient gateway={gateway} /></ToastProvider>);
  await screen.findByText(custom.name);
  fireEvent.click(screen.getByRole("button", { name: `操作：${custom.name}` }));
  fireEvent.click(within(screen.getByText(custom.name).closest("li")!).getByRole("button", { name: "删除" }));
  fireEvent.click(await screen.findByRole("button", { name: "保留资产快照后解除关联并删除" }));
  await waitFor(async () => expect(await peer.get("customResumes", custom.meta.id)).toBeUndefined());
  const detached = checkedApplication(await peer.get("applications", app.meta.id));
  expect(detached.meta.revision).toBe(before.meta.revision + 1); expect(detached.customResumeId).toBeNull();
  return { gateway, peer, custom, before, detached };
}

describe("R1 registered deletion undo regression", () => {
  it("preserves the entire peer-saved application and new live linkage after deletion, with a visible partial-undo conflict", async () => {
    const { gateway, peer, custom, before, detached } = await setup();
    const alternate = structuredClone(custom); alternate.meta.id = crypto.randomUUID(); alternate.resultId = alternate.meta.id; alternate.name = "R1 并发新关联";
    await peer.create("customResumes", alternate);
    const next = await selectApplicationResume(peer, detached, "custom", alternate.meta.id, new Date().toISOString());
    next.company = "R1 并发新公司必须保持"; next.notes = "R1 并发新备注必须保持";
    next.position = "R1 并发新岗位"; next.priority = "high"; next.tags = ["R1 新标签"]; next.customFields = { r1: "并发字段" };
    const saved = await peer.update("applications", next, detached.meta.revision);
    expect(saved.status).toBe("ok");
    const peerSaved = checkedApplication(await peer.get("applications", before.meta.id));
    expect(peerSaved.meta.revision).toBe(detached.meta.revision + 1);
    fireEvent.click(await screen.findByRole("button", { name: "撤销" }));
    await waitFor(async () => expect(await gateway.get("customResumes", custom.meta.id)).toBeTruthy());
    // Wait for the undo's reload after either its unsafe write or conflict.
    await screen.findByText(custom.name);
    const after = checkedApplication(await peer.get("applications", before.meta.id));
    console.info("R1 concurrent phases", JSON.stringify({ before, detached, peerSaved, after }));
    expect(after).toEqual(peerSaved);
    expect(screen.getByRole("alert").textContent).toMatch(/撤销.*(冲突|已修改)/);
    expect(screen.getByRole("alert").textContent).toContain("已恢复");
    expect(screen.getByRole("alert").textContent).toContain("手动重新关联");
  });

  it("still restores the asset and original relation when no dependent changed after detach", async () => {
    const { peer, custom, before, detached } = await setup();
    fireEvent.click(await screen.findByRole("button", { name: "撤销" }));
    await waitFor(async () => expect((await peer.get("applications", before.meta.id))?.customResumeId).toBe(custom.meta.id));
    const after = checkedApplication(await peer.get("applications", before.meta.id));
    console.info("R1 normal phases", JSON.stringify({ before, detached, after }));
    expect(after.meta.revision).toBe(detached.meta.revision + 1);
    expect({ ...after, meta: before.meta }).toEqual(before);
    expect(await peer.get("customResumes", custom.meta.id)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
