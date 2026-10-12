import { expect, test } from "@playwright/test";
import type { CustomResume, ResumeComposeRequest } from "@jdlens/contract-client/generated/current";
import { mixedMaster, phrase } from "./resume-assembly-fixtures";
import { artifact, assemblyError, assemblyStatus, direction, enterAssembly, facts, openAi, rows, saved, seedMaster, selectOnly } from "./resume-assembly-helper";
import { actualApi, configureSyntheticAi, composeResult, type Behavior } from "./resume-assembly-provider";

let api: Awaited<ReturnType<typeof actualApi>>;
test.beforeAll(async () => { api = await actualApi(); });
test.afterAll(async () => { await api?.close(); });
test.beforeEach(async () => { api.release(); api.setBehavior("valid"); });

test("AS-05 actual Fastify suggestions show evidence; ignoring does nothing; adoption is explicit", async ({ page }, info) => {
  await configureSyntheticAi(page, api.base); const master = mixedMaster(); await seedMaster(page, master); const source = await rows(page, "resumes"); await enterAssembly(page, master); await selectOnly(page, [["工作经历", "建筑设计院"]]); await direction(page); await openAi(page);
  const checked = () => page.getByRole("group", { name: "工作经历", exact: true }).getByRole("checkbox");
  const response = page.waitForResponse(response => response.url().includes("resumes:compose") && response.request().method() === "POST");
  await page.getByRole("button", { name: "获取内容建议", exact: true }).click(); const received = await response;
  expect(received.status()).toBe(200); expect(received.headers()["x-contract-version"]).toBe("2.1.0"); expect(received.request().headers()["x-mock-scenario"]).toBeUndefined();
  const region = page.getByRole("region", { name: "内容选择建议" }); await expect(region).toContainText("这条真实软件经历"); await expect(region).toContainText(`母版原文证据：${phrase}`);
  await expect(checked().first()).toBeChecked(); await expect(checked().nth(3)).not.toBeChecked(); await region.getByRole("button", { name: "忽略建议", exact: true }).click(); await expect(checked().first()).toBeChecked(); await expect(checked().nth(3)).not.toBeChecked();
  await page.getByRole("button", { name: "获取内容建议", exact: true }).click(); await expect(region).toBeVisible(); await region.getByRole("button", { name: "采用选择建议", exact: true }).click();
  await expect(checked().first()).not.toBeChecked(); await expect(checked().nth(3)).toBeChecked(); expect(await rows(page, "customResumes")).toHaveLength(0); expect(await rows(page, "resumes")).toEqual(source); await artifact(page, info, "explicit-suggestion-adoption");
});

test("AS-06/07 actual Fastify tech/sales whole expressions auto-save with identical facts and work3 mapping", async ({ page }, info) => {
  await configureSyntheticAi(page, api.base); const master = mixedMaster(); await seedMaster(page, master); const source = await rows(page, "resumes"); const results: CustomResume[] = [];
  for (const category of ["技术研发", "销售 / 客户"]) {
    await enterAssembly(page, master, `${category}方向`); await selectOnly(page, [["工作经历", "互联网科技"]]); await direction(page, category, category === "技术研发" ? "软件工程师" : "客户经理"); await openAi(page);
    const response = page.waitForResponse(response => response.url().includes("resumes:compose") && response.request().method() === "POST"); await page.getByRole("button", { name: "按方向生成并保存", exact: true }).click(); const received = await response;
    expect(received.status()).toBe(200); const request = received.request().postDataJSON() as Extract<ResumeComposeRequest, { mode: "rewrite" }>;
    expect(request.input.snapshot.work).toEqual([master.content.work[3]]); expect(request.input.allowedTargets[0]!.mapping).toMatchObject({ sourceFieldPath: "/work/3/bullets/0", snapshotFieldPath: "/work/0/bullets/0", targetFieldPath: "/work/0/bullets/0" });
    expect(received.request().postData()).not.toContain("sk-assembly"); expect(received.request().headers().authorization).toBe("Bearer sk-assembly-synthetic-only"); expect(received.request().headers()["x-mock-scenario"]).toBeUndefined();
    const result = await saved(page); expect(result.creationMeta.method).toBe("direction-ai"); expect(result.sourceContentSnapshot.work).toEqual([master.content.work[3]]);
    const { bullets: _original, ...original } = master.content.work[3]!; const { bullets: _rewritten, ...rewritten } = result.content.work[0]!; expect(rewritten).toEqual(original);
    expect(result.content.basics.fullName).toBe(master.content.basics.fullName); expect(result.content.basics.email).toBe(master.content.basics.email); expect(result.content.work[0]!.bullets.join("")).toContain("TypeScript");
    expect(page.url()).toContain("/assemble?task="); await page.reload(); expect((await saved(page)).meta.id).toBe(result.meta.id); results.push(result);
  }
  expect(results[0]!.content.work[0]!.bullets).not.toEqual(results[1]!.content.work[0]!.bullets); expect(results[0]!.sourceContentSnapshot).toEqual(results[1]!.sourceContentSnapshot); expect(await rows(page, "resumes")).toEqual(source);
  await info.attach("actual-fastify-requests.json", { body: JSON.stringify(api.requests.filter(request => results.some(result => result.assemblyTaskId === request.input.assemblyTaskId)), null, 2), contentType: "application/json" });
});

for (const behavior of ["fabricated", "wrong-evidence", "out-of-scope"] as Behavior[]) test(`AS-08 actual Fastify ${behavior} rejects entire expression without local writes`, async ({ page }, info) => {
  await configureSyntheticAi(page, api.base); const master = mixedMaster(); await seedMaster(page, master); const source = await rows(page, "resumes"); await enterAssembly(page, master, "拒绝后仍保留"); await selectOnly(page, [["工作经历", "互联网科技"], ["项目经历", "工程项目"]]); await direction(page); await openAi(page); api.setBehavior(behavior);
  const response = page.waitForResponse(response => response.url().includes("resumes:compose") && response.request().method() === "POST"); await page.getByRole("button", { name: "按方向生成并保存", exact: true }).click(); const received = await response;
  expect(received.status()).toBe(502); expect((await received.json()).error.code).toBe("PROVIDER_RESPONSE_INVALID"); await expect(assemblyError(page)).toContainText("PROVIDER_RESPONSE_INVALID");
  expect(await rows(page, "customResumes")).toHaveLength(0); expect(await rows(page, "resumes")).toEqual(source); await expect(page.getByLabel("简历名称", { exact: true })).toHaveValue("拒绝后仍保留"); await expect(page.getByText("自定义简历已保存", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "重试方向生成", exact: true })).toBeVisible(); await artifact(page, info, `rejected-${behavior}`);
});

for (const failure of ["network", "truncated"]) test(`AS-09 HTTP fault fixture ${failure} retains name/selection, explicit retry makes one asset`, async ({ page }, info) => {
  await configureSyntheticAi(page, api.base); const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master, "网络故障可恢复"); await selectOnly(page, [["工作经历", "互联网科技"]]); await direction(page); await openAi(page);
  await page.route("**/api/v2/ai/resumes:compose", async route => { if (failure === "network") await route.abort("connectionfailed"); else await route.fulfill({ status: 200, headers: { "content-type": "application/json", "x-contract-version": "2.1.0" }, body: '{"requestId":"unfinished","data":' }); });
  await page.getByRole("button", { name: "按方向生成并保存", exact: true }).click(); await expect(assemblyError(page)).toBeVisible(); await expect(page.getByRole("button", { name: "重试方向生成", exact: true })).toBeVisible(); expect(await rows(page, "customResumes")).toHaveLength(0);
  await expect(page.getByLabel("简历名称", { exact: true })).toHaveValue("网络故障可恢复"); await expect(page.getByRole("group", { name: "工作经历", exact: true }).getByRole("checkbox").nth(3)).toBeChecked();
  const before = (await rows<{ kind: string; payload: { resultId: string } }>(page, "taskStates")).find(row => row.kind === "assemblyTask")!.payload;
  await artifact(page, info, `${failure}-no-save`); await page.unroute("**/api/v2/ai/resumes:compose"); await page.getByRole("button", { name: "重试方向生成", exact: true }).click(); const asset = await saved(page); expect(asset.meta.id).toBe(before.resultId); expect(await rows(page, "customResumes")).toHaveLength(1);
});

for (const action of ["cancel", "direction", "selection", "source"] as const) test(`AS-09/13 actual delayed Provider ${action} invalidates late result and explicit facts recovers`, async ({ page }, info) => {
  await configureSyntheticAi(page, api.base); const master = mixedMaster(); await seedMaster(page, master); const alternate = mixedMaster(); alternate.name = "AS 第二事实母版"; alternate.content.work[3]!.title = "另一个互联网机构"; await seedMaster(page, alternate); const sources = await rows(page, "resumes");
  await enterAssembly(page, master, "迟到响应不得保存"); await selectOnly(page, [["工作经历", "互联网科技"]]); await direction(page); await openAi(page);
  const count = api.requests.length, completed = api.finished.length; api.hold(); await page.getByRole("button", { name: "按方向生成并保存", exact: true }).click(); await expect.poll(() => api.requests.length).toBe(count + 1);
  if (action === "cancel") await page.getByRole("button", { name: "取消当前生成", exact: true }).click();
  if (action === "direction") await page.getByLabel("具体岗位", { exact: true }).fill("当前的新岗位");
  if (action === "selection") await page.getByRole("group", { name: "工作经历", exact: true }).getByRole("checkbox").first().check();
  if (action === "source") { await page.getByRole("combobox", { name: /^来源母版/ }).selectOption(alternate.meta.id); await expect(page.getByRole("group", { name: "工作经历", exact: true })).toContainText("另一个互联网机构"); }
  api.release(); await expect.poll(() => api.finished.length).toBe(completed + 1); await expect(assemblyStatus(page)).not.toContainText("尚未保存");
  expect(await rows(page, "customResumes")).toHaveLength(0); await expect(page.getByText("自定义简历已保存", { exact: true })).toHaveCount(0); await expect(page.getByLabel("简历名称", { exact: true })).toHaveValue("迟到响应不得保存");
  await artifact(page, info, `late-${action}-zero-write`); const asset = await facts(page); expect(asset.creationMeta.method).toBe("facts"); expect(asset.content).toEqual(asset.sourceContentSnapshot);
  expect(asset.parentResumeId).toBe(action === "source" ? alternate.meta.id : master.meta.id); expect(await rows(page, "resumes")).toEqual(sources); expect(api.requests.length).toBe(count + 1);
});

test("AS-08 client HTTP fixture rejects valid-schema wrong evidence even if server is bypassed", async ({ page }) => {
  await configureSyntheticAi(page, api.base); const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master); await selectOnly(page, [["工作经历", "互联网科技"]]); await direction(page); await openAi(page);
  await page.route("**/api/v2/ai/resumes:compose", async route => { const request = route.request().postDataJSON() as ResumeComposeRequest; await route.fulfill({ status: 200, headers: { "content-type": "application/json", "x-contract-version": "2.1.0" }, json: { requestId: route.request().headers()["x-request-id"], data: composeResult(request, "wrong-evidence"), warnings: [], provider: request.provider.providerId, model: request.provider.model, promptVersion: "resume-compose/1.0.0" } }); });
  await page.getByRole("button", { name: "按方向生成并保存", exact: true }).click(); await expect(assemblyError(page)).toBeVisible(); await expect(page.getByRole("button", { name: "重试方向生成", exact: true })).toBeVisible(); expect(await rows(page, "customResumes")).toHaveLength(0);
});
