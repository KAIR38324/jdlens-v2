// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBusinessGateway, type BusinessGateway, type ProviderConfigMasked } from "@jdlens/local-data";
import { createContractClient } from "@jdlens/contract-client";
import type { API13SuccessResponse, Resume, ResumeComposeRequest } from "@jdlens/contract-client/generated/current";
import { AssemblyClient } from "../app/resumes/assemble/_components/AssemblyClient";

const opened: BusinessGateway[] = [];
afterEach(() => { cleanup(); opened.splice(0).forEach(db => db.close()); vi.restoreAllMocks(); });
const config: ProviderConfigMasked = { id: "13000000-0000-4000-8000-000000000001", providerId: "custom", displayName: "测试配置", model: "test-model", baseUrl: "https://example.com/v1", hasApiKey: true, apiKeyPreview: "••••test", isDefault: true, capabilities: ["json"], lastTestedAt: null, createdAt: "2026-10-12T00:00:00Z", updatedAt: "2026-10-12T00:00:00Z" };
async function setup(transport?: (payload: API13SuccessResponse) => Promise<unknown> | unknown, ranges = false, wrap?: (db: BusinessGateway) => BusinessGateway) {
  const db = createBusinessGateway({ name: `assembly-ai-ui-${crypto.randomUUID()}` }); opened.push(db);
  const source = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume; await db.create("resumes", source);
  const requests: ResumeComposeRequest[] = [];
  const client = createContractClient({ baseUrl: "https://api.example.com", fetchImpl: async (_url, init) => {
    const request = JSON.parse(init!.body as string) as ResumeComposeRequest; requests.push(request);
    const { assemblyTaskId, resultId, snapshotId, inputRevision } = request.input;
    const base = { assemblyTaskId, resultId, snapshotId, inputRevision, warnings: [] };
    const binding = request.mode === "selection-suggestions" ? request.input.availableItems.find(item => item.locator.category === "skills")! : null;
    const payload: API13SuccessResponse = { requestId: new Headers(init!.headers).get("X-Request-Id")!, warnings: [], provider: "custom", model: "test-model", promptVersion: "test-compose", data: request.mode === "selection-suggestions" ? { mode: request.mode, ...base, suggestions: [{ suggestionId: crypto.randomUUID(), locator: binding!.locator, reason: "已有技能证据，可用于目标方向", evidenceRefs: [{ entityType: "resume", entityId: source.meta.id, itemId: binding!.locator.itemId, fieldPath: `${binding!.snapshotPath}/title`, quote: source.content.skills[0]!.title }] }] } : { mode: request.mode, ...base, proposals: request.input.allowedTargets.map(target => ({ proposalId: crypto.randomUUID(), targetId: target.targetId, mapping: target.mapping, originalText: target.originalText, suggestedText: `工作内容：${target.originalText}`, reason: "组织原有表达", evidenceLevel: "E2", evidenceRefs: [{ entityType: "resume", entityId: source.meta.id, itemId: target.mapping.locator.kind === "item" ? target.mapping.locator.itemId : null, fieldPath: target.mapping.snapshotFieldPath, quote: target.originalText }] })), rejectedE4Count: 0, missingQuestions: [] } };
    if (ranges && payload.data.mode === "selection-suggestions") { const ref = payload.data.suggestions[0]!.evidenceRefs[0]!; delete ref.quote; ref.range = { unit: "unicodeCodePoint", start: 0, end: [...source.content.skills[0]!.title].length }; }
    const changed = transport ? await transport(payload) : payload;
    return new Response(JSON.stringify(changed), { headers: { "x-contract-version": "2.1.0", "content-type": "application/json" } });
  } });
  const ai = { listConfigs: async () => [config], capture: () => ({ provider: { providerId: "custom" as const, model: config.model, baseUrl: config.baseUrl! }, client }) };
  render(<AssemblyClient gateway={wrap?.(db) ?? db} sourceId={source.meta.id} ai={ai} />); await screen.findByLabelText("简历名称");
  fireEvent.change(screen.getByLabelText("简历名称"), { target: { value: "可选方向版本" } });
  fireEvent.click(screen.getByText("可选目标方向")); fireEvent.change(screen.getByLabelText("职能大类"), { target: { value: "技术研发" } }); fireEvent.change(screen.getByLabelText("具体岗位"), { target: { value: "工程师" } });
  fireEvent.click(screen.getByText("可选 AI 建议与表达"));
  return { db, source, requests };
}
describe("real assembly component optional AI controls", () => {
  it("expanding and entering direction never requests AI; suggestions are distinct and require explicit adoption", async () => {
    const { db, requests } = await setup(); const work = within(screen.getByRole("group", { name: "工作经历" })).getAllByRole("checkbox")[0] as HTMLInputElement;
    expect(work.checked).toBe(true); expect(requests).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "获取内容建议" })); await screen.findByText("已有技能证据，可用于目标方向"); expect(work.checked).toBe(true); expect(await db.count("customResumes")).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "忽略建议" })); expect(work.checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "获取内容建议" })); await screen.findByText("已有技能证据，可用于目标方向"); expect(screen.getByText(/替换当前勾选/)).toBeTruthy(); fireEvent.click(screen.getByRole("button", { name: "采用选择建议" })); await waitFor(() => expect(work.checked).toBe(false));
    expect((within(screen.getByRole("group", { name: "技能" })).getAllByRole("checkbox")[0] as HTMLInputElement).checked).toBe(true);
  });
  it("direction expression auto-saves without review and shows truthful creation method and result links", async () => {
    const { db, source, requests } = await setup(); const before = await db.get("resumes", source.meta.id);
    fireEvent.click(screen.getByRole("button", { name: "按方向生成并保存" })); await screen.findByText("自定义简历已保存"); expect(requests).toHaveLength(1); expect((await db.list("customResumes"))[0]!.creationMeta.method).toBe("direction-ai"); expect(screen.getByText(/生成方式：方向 AI/)).toBeTruthy(); expect(screen.getByRole("link", { name: "查看" })).toBeTruthy(); expect(screen.getByRole("link", { name: "继续编辑" })).toBeTruthy(); expect(await db.get("resumes", source.meta.id)).toEqual(before);
  });
  it("retains a persistent AI error, exposes explicit AI retry and original entry, never auto-saves facts", async () => {
    const { db, requests } = await setup(() => { throw new TypeError("synthetic offline"); }); fireEvent.click(screen.getByRole("button", { name: "按方向生成并保存" })); await screen.findByRole("alert"); expect(await db.count("customResumes")).toBe(0); expect((screen.getByLabelText("简历名称") as HTMLInputElement).value).toBe("可选方向版本"); expect(screen.getByRole("button", { name: "重试方向生成" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "按原文生成并保存" })); await screen.findByText("自定义简历已保存"); expect(requests).toHaveLength(1); expect((await db.list("customResumes"))[0]!.creationMeta.method).toBe("facts");
  });
  it("allows changing input during generation and prevents late response from restoring old input or Saved", async () => {
    let release!: () => void; let enter!: () => void; const entered = new Promise<void>(r => { enter = r; }); const held = new Promise<void>(r => { release = r; });
    const { db } = await setup(async payload => { enter(); await held; return payload; }); fireEvent.click(screen.getByRole("button", { name: "按方向生成并保存" })); await entered;
    const name = screen.getByLabelText("简历名称") as HTMLInputElement; expect(name.disabled).toBe(false); expect(await screen.findByRole("button", { name: "取消当前生成" })).toBeTruthy(); fireEvent.change(name, { target: { value: "当前新名称" } }); release();
    await waitFor(async () => expect((await db.listTaskStates("assemblyTask"))[0]!.payload.name).toBe("当前新名称")); expect(name.value).toBe("当前新名称"); expect(screen.queryByText("自定义简历已保存")).toBeNull(); expect(await db.count("customResumes")).toBe(0);
  });
  it("shows resolved source card title and range-only original evidence instead of requiring opaque IDs", async () => {
    const { source } = await setup(undefined, true); fireEvent.click(screen.getByRole("button", { name: "获取内容建议" })); await screen.findByText("已有技能证据，可用于目标方向");
    expect(screen.getByText(`母版原文证据：${source.content.skills[0]!.title}`)).toBeTruthy(); expect(screen.getByText(`技能 · ${source.content.skills[0]!.title}`)).toBeTruthy();
  });
  it("explicitly explains optional fields left as original after a valid partial set of rewrites", async () => {
    await setup(payload => { if (payload.data.mode === "rewrite") payload.data.proposals = payload.data.proposals.slice(0, 1); return payload; }); fireEvent.click(screen.getByRole("button", { name: "按方向生成并保存" })); await screen.findByText("自定义简历已保存"); expect(screen.getByText(/未提供表达.*保留原文/)).toBeTruthy();
  });
  it("adopting suggestions cannot overwrite name or direction typed while its draft persistence is pending", async () => {
    let pause = false; let release!: () => void; let enter!: () => void; const held = new Promise<void>(r => { release = r; }); const entered = new Promise<void>(r => { enter = r; });
    await setup(undefined, false, db => new Proxy(db, { get(target, key) { if (key === "configureAssemblyTask") return async (...args: Parameters<BusinessGateway["configureAssemblyTask"]>) => { if (pause) { pause = false; enter(); await held; } return db.configureAssemblyTask(...args); }; const value = Reflect.get(target, key); return typeof value === "function" ? value.bind(target) : value; } }));
    fireEvent.click(screen.getByRole("button", { name: "获取内容建议" })); await screen.findByText("已有技能证据，可用于目标方向"); pause = true; fireEvent.click(screen.getByRole("button", { name: "采用选择建议" })); await entered;
    fireEvent.change(screen.getByLabelText("简历名称"), { target: { value: "采用期间新名称" } }); fireEvent.change(screen.getByLabelText("具体岗位"), { target: { value: "采用期间新岗位" } }); release();
    await screen.findByText("草稿已保存"); expect((screen.getByLabelText("简历名称") as HTMLInputElement).value).toBe("采用期间新名称"); expect((screen.getByLabelText("具体岗位") as HTMLInputElement).value).toBe("采用期间新岗位");
  });
});
