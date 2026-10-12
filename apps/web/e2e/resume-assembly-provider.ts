import { randomUUID } from "node:crypto";
import { buildApp } from "../../api/src/app.js";
import type { Provider } from "../../api/src/provider.js";
import { defaultRuntimeConfig } from "../../api/src/runtime.js";
import type { ResumeComposeRequest, ResumeComposeResult, ResumeAssemblyProposal } from "@jdlens/contract-client/generated/current";
import { initialized } from "./resume-assembly-helper";
import type { Page } from "@playwright/test";

export type Behavior = "valid" | "fabricated" | "wrong-evidence" | "out-of-scope";
/** Complete dynamic result derived from the actual immutable request. No external IO. */
export function composeResult(request: ResumeComposeRequest, behavior: Behavior = "valid"): ResumeComposeResult {
  const input = request.input;
  const identity = { assemblyTaskId: input.assemblyTaskId, resultId: input.resultId, inputRevision: input.inputRevision, snapshotId: input.snapshotId, warnings: [] };
  if (request.mode === "selection-suggestions") {
    const binding = request.input.availableItems.find(item => item.locator.category === "work" && item.sourcePath === "/work/3")!;
    const item = request.input.snapshot.work[3]!;
    return { ...identity, mode: request.mode, suggestions: [{ suggestionId: randomUUID(), locator: binding.locator, reason: "这条真实软件经历包含工具维护与客户需求证据，可主动采用。", evidenceRefs: [{ entityType: "resume", entityId: input.source.resumeId, itemId: item.itemId, fieldPath: `${binding.snapshotPath}/bullets/0`, quote: item.bullets[0]! }] }] };
  }
  const proposals = request.input.allowedTargets.map<ResumeAssemblyProposal>(target => {
    const sales = input.direction.functionCategory.includes("销售");
    let suggestedText = target.originalText;
    if (target.originalText === "使用 TypeScript 维护批处理。对接企业客户需求。") suggestedText = sales ? "对接企业客户需求。使用 TypeScript 维护批处理。" : "用 TypeScript 进行批处理维护。沟通企业客户需求。";
    return { proposalId: randomUUID(), targetId: target.targetId, mapping: structuredClone(target.mapping), originalText: target.originalText, suggestedText, reason: "调整独立分句表达，保持已有职责与工具事实。", evidenceRefs: [{ entityType: "resume" as const, entityId: input.source.resumeId, itemId: target.mapping.locator.kind === "item" ? target.mapping.locator.itemId : null, fieldPath: target.mapping.snapshotFieldPath, quote: target.originalText }], evidenceLevel: "E2" as const };
  });
  const last = proposals.at(-1)!;
  if (behavior === "fabricated") last.suggestedText += "负责签订销售合同，完成 900 万元营收。";
  if (behavior === "wrong-evidence") last.evidenceRefs[0]!.fieldPath = "/work/3/bullets/0";
  if (behavior === "out-of-scope") last.targetId = randomUUID();
  return { ...identity, mode: request.mode, proposals, missingQuestions: [], rejectedE4Count: 0 };
}

export async function actualApi() {
  let behavior: Behavior = "valid";
  let release: (() => void) | undefined;
  let hold: Promise<void> | undefined;
  const requests: ResumeComposeRequest[] = [];
  const finished: ResumeComposeRequest[] = [];
  const provider: Provider = { async generateJson(call) {
    if (call.apiKey !== "sk-assembly-synthetic-only") throw new Error("Synthetic key required");
    const message = JSON.parse(call.messages.find(message => message.role === "user")!.content) as Pick<ResumeComposeRequest, "mode" | "input">;
    const request = { ...message, provider: call.provider, outputLanguage: "zh-CN" } as ResumeComposeRequest;
    requests.push(structuredClone(request));
    const captured = behavior; const pending = hold;
    if (pending) await pending; // Deliberately ignores abort: production route/client must invalidate late results.
    finished.push(request); return { value: composeResult(request, captured) };
  } };
  const app = buildApp({ provider, runtime: { ...defaultRuntimeConfig, port: 0, corsOrigins: ["http://127.0.0.1:3100"], rateLimitMax: 200 } });
  await app.listen({ host: "127.0.0.1", port: 0 });
  const address = app.server.address(); if (!address || typeof address === "string") throw new Error("Port 0 missing");
  return { app, base: `http://127.0.0.1:${address.port}`, requests, finished, setBehavior(value: Behavior) { behavior = value; }, hold() { hold = new Promise<void>(resolve => { release = resolve; }); }, release() { release?.(); release = undefined; hold = undefined; }, async close() { release?.(); await app.close(); } };
}
export async function configureSyntheticAi(page: Page, base: string) {
  await page.addInitScript(base => { localStorage.setItem("jdlens.apiBaseOverride", base); localStorage.removeItem("jdlens.mockScenario"); }, base);
  await page.goto("/app/settings?section=ai");
  await initialized(page, "jdlens-secrets-v2", "providerConfigs");
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open("jdlens-secrets-v2"); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try { await new Promise<void>((resolve, reject) => { const now = new Date().toISOString(); const tx = db.transaction("providerConfigs", "readwrite"); tx.objectStore("providerConfigs").put({ id: "assembly-test-provider", providerId: "custom", displayName: "AS 合成 Provider", baseUrl: "https://provider.example.invalid", model: "assembly-synthetic", apiKey: "sk-assembly-synthetic-only", isDefault: true, createdAt: now, updatedAt: now }); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); } finally { db.close(); }
  });
}
