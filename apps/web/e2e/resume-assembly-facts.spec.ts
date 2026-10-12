import { expect, test } from "@playwright/test";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster, customSectionId } from "./resume-assembly-fixtures";
import { artifact, assemblyError, assemblyStatus, cardInLibrary, direction, enterAssembly, facts, rows, saved, seedMaster, selectOnly } from "./resume-assembly-helper";

for (const withDirection of [false, true]) test(`AS-01/04 offline no JD or Key, direction=${withDirection}, zero compose calls`, async ({ page, context }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); const before = await rows(page, "resumes");
  const requests: string[] = []; page.on("request", request => { if (request.url().includes("/api/v2/ai/")) requests.push(request.url()); });
  await enterAssembly(page, master, "  离线事实版本  "); await selectOnly(page, [["工作经历", "互联网科技"], ["项目经历", "工程项目"], ["技能", "TypeScript"]]);
  if (withDirection) await direction(page);
  await context.setOffline(true); const asset = await facts(page);
  expect(asset.name).toBe("离线事实版本"); expect(asset.content).toEqual(asset.sourceContentSnapshot); expect(asset.content.work).toEqual([master.content.work[3]]);
  expect(asset.content.projects).toEqual(master.content.projects); expect(asset.content.skills).toEqual(master.content.skills); expect(asset.content.education).toEqual([]);
  expect(asset.selection.items.find(item => item.locator.category === "work")).toMatchObject({ sourcePath: "/work/3", snapshotPath: "/work/0", targetPath: "/work/0" });
  expect(asset.creationMeta.method).toBe("facts"); expect(asset.direction?.role).toBe(withDirection ? "软件工程师" : undefined);
  expect(requests).toEqual([]); expect(await rows(page, "jds")).toHaveLength(0); expect(await rows(page, "resumes")).toEqual(before);
  await artifact(page, info, "offline-saved"); await context.setOffline(false);
});

test("AS-02 whole-card cross-industry, hidden/custom selection stays visible and source order", async ({ page }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); const before = await rows(page, "resumes"); await enterAssembly(page, master);
  await expect(page.getByRole("group", { name: "证书", exact: true }).getByRole("checkbox")).not.toBeChecked();
  await expect(page.getByRole("group", { name: "自定义研究", exact: true }).getByRole("checkbox")).not.toBeChecked();
  await selectOnly(page, [["工作经历", "互联网科技"], ["工作经历", "建筑设计院"], ["证书", "隐藏证书"], ["自定义研究", "研究笔记"]], true);
  await page.getByRole("group", { name: "工作经历", exact: true }).locator("article").filter({ hasText: "互联网科技" }).locator("summary").click();
  await expect(page.getByRole("group", { name: "工作经历", exact: true })).toContainText(master.content.work[3]!.bullets[0]!);
  const asset = await facts(page); expect(asset.content.work).toEqual([master.content.work[0], master.content.work[3]]); expect(asset.content.basics).toEqual(master.content.basics);
  expect(asset.content.certifications).toEqual(master.content.certifications); expect(asset.content.customSections).toEqual(master.content.customSections);
  expect(asset.presentation.hiddenSections).not.toContain("certifications"); expect(asset.presentation.hiddenSections).not.toContain(`custom:${customSectionId}`);
  await page.getByRole("link", { name: "查看", exact: true }).click(); await expect(page.getByRole("region", { name: "预览滚动区" })).toContainText("隐藏证书"); await expect(page.getByRole("region", { name: "预览滚动区" })).toContainText("研究笔记");
  expect(await rows(page, "resumes")).toEqual(before); await artifact(page, info, "hidden-custom-visible");
});

test("AS-03/10 independent same-name assets, edits and master update preserve snapshots", async ({ page }) => {
  const master = mixedMaster(); await seedMaster(page, master); const before = await rows(page, "resumes");
  await enterAssembly(page, master, "同名版本"); const first = await facts(page); await enterAssembly(page, master, "同名版本"); const second = await facts(page);
  expect(second.meta.id).not.toBe(first.meta.id); expect(second.assemblyTaskId).not.toBe(first.assemblyTaskId);
  await page.getByRole("link", { name: "继续编辑", exact: true }).click(); await page.getByRole("textbox", { name: "简历名称", exact: true }).fill("独立编辑后的版本");
  await expect.poll(async () => (await rows<CustomResume>(page, "customResumes")).find(asset => asset.meta.id === second.meta.id)?.name).toBe("独立编辑后的版本");
  const editedSummary = "我在第二份独立版本中补充的人工正文。";
  await page.getByRole("textbox", { name: "个人总结", exact: true }).fill(editedSummary); await page.getByRole("textbox", { name: "个人总结", exact: true }).blur();
  await expect.poll(async () => (await rows<CustomResume>(page, "customResumes")).find(asset => asset.meta.id === second.meta.id)?.content.basics.summary).toBe(editedSummary);
  expect((await rows<CustomResume>(page, "customResumes")).find(asset => asset.meta.id === first.meta.id)!.content).toEqual(first.content); expect(await rows(page, "resumes")).toEqual(before);
  await page.goto(`/app/resumes/${master.meta.id}/edit`); await page.getByRole("textbox", { name: "简历名称", exact: true }).fill("更新后的母版");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]!.meta.revision).toBeGreaterThan(1);
  for (const asset of await rows<CustomResume>(page, "customResumes")) { expect(asset.sourceResumeVersion).toBe(1); expect(asset.sourceContentSnapshot).toEqual(first.sourceContentSnapshot); }
  const current = await rows<CustomResume>(page, "customResumes"); expect(current.find(asset => asset.meta.id === first.meta.id)!.content).toEqual(first.content); expect(current.find(asset => asset.meta.id === second.meta.id)!.content.basics.summary).toBe(editedSummary);
});

test("AS-10 double activation and completed-task refresh create one stable result", async ({ page }) => {
  const master = mixedMaster(); await seedMaster(page, master); const url = await enterAssembly(page, master);
  await page.getByRole("button", { name: "按原文生成并保存", exact: true }).dblclick(); const asset = await saved(page);
  await page.reload(); const recovered = await saved(page); expect(recovered.meta.id).toBe(asset.meta.id); expect(page.url()).toBe(url);
  expect(await rows(page, "customResumes")).toHaveLength(1);
  const tasks = await rows<{ kind: string; payload: { taskId: string; resultId: string; stage: string; commit?: { entityId: string } } }>(page, "taskStates");
  expect(tasks.find(row => row.kind === "assemblyTask")!.payload).toMatchObject({ taskId: asset.assemblyTaskId, resultId: asset.meta.id, stage: "completed" });
});

test("AS-11 native IndexedDB post-asset quota fault rolls back asset/index/task and retry preserves ID", async ({ page }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); const url = await enterAssembly(page, master);
  await expect(assemblyStatus(page)).toHaveText("草稿已保存");
  const draft = (await rows<{ kind: string; payload: { resultId: string } }>(page, "taskStates")).find(row => row.kind === "assemblyTask")!.payload;
  await page.evaluate(() => {
    const scope = window as Window & { assemblyRestorePut?: typeof IDBObjectStore.prototype.put; assemblyRestoreAdd?: typeof IDBObjectStore.prototype.add; assemblyAssetWrites?: number };
    scope.assemblyAssetWrites = 0; scope.assemblyRestorePut = IDBObjectStore.prototype.put; scope.assemblyRestoreAdd = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function(...args: Parameters<IDBObjectStore["add"]>) { const request = scope.assemblyRestoreAdd!.apply(this, args); if (this.name === "customResumes") request.addEventListener("success", () => { scope.assemblyAssetWrites!++; }); return request; };
    IDBObjectStore.prototype.put = function(...args: Parameters<IDBObjectStore["put"]>) {
      if (this.name === "searchDocuments" && scope.assemblyAssetWrites! > 0) throw new DOMException("AS injected post-asset quota", "QuotaExceededError");
      return scope.assemblyRestorePut!.apply(this, args);
    };
  });
  await page.getByRole("button", { name: "按原文生成并保存", exact: true }).click();
  await expect(assemblyError(page)).toContainText("AS injected post-asset quota"); await expect(page.getByRole("button", { name: "重试保存已验证草稿", exact: true })).toBeVisible(); await expect(page.getByText("自定义简历已保存", { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => (window as Window & { assemblyAssetWrites?: number }).assemblyAssetWrites)).toBe(1);
  expect(await rows(page, "customResumes")).toHaveLength(0); expect((await rows<{ entityKey: string }>(page, "searchDocuments")).filter(row => row.entityKey.includes(draft.resultId))).toHaveLength(0);
  const failed = (await rows<{ kind: string; payload: { stage: string; validatedResult: unknown; commit?: unknown } }>(page, "taskStates")).find(row => row.kind === "assemblyTask")!.payload;
  expect(failed.stage).toBe("saving"); expect(failed.validatedResult).toBeTruthy(); expect(failed.commit).toBeUndefined(); await artifact(page, info, "quota-retryable-draft");
  await page.evaluate(() => { const scope = window as Window & { assemblyRestorePut?: typeof IDBObjectStore.prototype.put; assemblyRestoreAdd?: typeof IDBObjectStore.prototype.add }; IDBObjectStore.prototype.put = scope.assemblyRestorePut!; IDBObjectStore.prototype.add = scope.assemblyRestoreAdd!; });
  await page.reload(); expect(page.url()).toBe(url); await page.getByRole("button", { name: "重试保存已验证草稿", exact: true }).click(); const asset = await saved(page); expect(asset.meta.id).toBe(draft.resultId);
  expect(await rows(page, "customResumes")).toHaveLength(1); expect((await rows<{ entityKey: string }>(page, "searchDocuments")).filter(row => row.entityKey.includes(draft.resultId))).toHaveLength(1);
});

test("AS-12 draft refresh and guarded navigation retain exact source and selection", async ({ page }) => {
  const master = mixedMaster(); await seedMaster(page, master); const url = await enterAssembly(page, master, "可恢复草稿"); await selectOnly(page, [["工作经历", "互联网科技"]]); await direction(page);
  await expect(assemblyStatus(page)).toHaveText("草稿已保存"); await page.reload();
  await expect(page.getByLabel("简历名称", { exact: true })).toHaveValue("可恢复草稿"); await expect(page.getByRole("group", { name: "工作经历", exact: true }).getByRole("checkbox").nth(3)).toBeChecked();
  await expect(page.getByRole("group", { name: "工作经历", exact: true }).getByRole("checkbox").first()).not.toBeChecked();
  await page.locator("summary").filter({ hasText: /^可选目标方向$/ }).click(); await page.getByLabel("具体岗位", { exact: true }).fill("");
  const dialog = page.waitForEvent("dialog"); const leaving = page.getByRole("link", { name: "返回简历库", exact: true }).first().click(); const confirmation = await dialog; expect(confirmation.message()).toMatch(/尚未|草稿/); await confirmation.dismiss(); await leaving; expect(page.url()).toBe(url);
  const backDialog = page.waitForEvent("dialog"); const traversal = page.evaluate(() => history.back()); const backConfirmation = await backDialog; expect(backConfirmation.message()).toMatch(/尚未|保存/); await backConfirmation.dismiss(); await traversal; expect(page.url()).toBe(url);
  await page.getByLabel("具体岗位", { exact: true }).fill("软件工程师"); const asset = await facts(page); expect(asset.content.work).toEqual([master.content.work[3]]);
});

test("AS-14 source updated choice, archive exclusion, dependent deletion explicitly cancellable", async ({ page, context }) => {
  const master = mixedMaster(); await seedMaster(page, master); const url = await enterAssembly(page, master); await selectOnly(page, [["工作经历", "互联网科技"]]);
  const other = await context.newPage(); await other.goto(`/app/resumes/${master.meta.id}/edit`); await other.getByRole("textbox", { name: "简历名称", exact: true }).fill("已更新事实母版");
  await expect.poll(async () => (await rows<Resume>(other, "resumes"))[0]!.meta.revision).toBeGreaterThan(1); await page.reload();
  await expect(page.getByRole("button", { name: "继续原快照", exact: true })).toBeVisible(); await page.getByRole("button", { name: "继续原快照", exact: true }).click(); const asset = await facts(page); expect(asset.sourceResumeVersion).toBe(1);
  await other.goto("/app/resumes"); await cardInLibrary(other, "已更新事实母版").getByRole("button", { name: "删除", exact: true }).click();
  const deletion = other.getByRole("dialog"); await expect(deletion).toContainText(`自定义简历（${asset.meta.id.slice(0, 8)}`); await expect(deletion.getByRole("button", { name: /一并删除关联实体/ })).toBeVisible();
  await deletion.getByRole("button", { name: "取消", exact: true }).click(); expect(await rows(page, "resumes")).toHaveLength(1); expect(await rows(page, "customResumes")).toHaveLength(1);
  await cardInLibrary(other, "已更新事实母版").getByRole("button", { name: "归档", exact: true }).click(); await expect.poll(async () => (await rows<Resume>(other, "resumes"))[0]!.meta.archivedAt).not.toBeNull();
  await page.goto(url); await saved(page); expect((await rows<CustomResume>(page, "customResumes"))[0]!.content).toEqual(asset.content);
  await page.goto("/app/resumes"); await page.getByRole("link", { name: "新建自定义简历", exact: true }).click();
  await expect(page.getByRole("combobox", { name: /^来源母版/ }).locator(`option[value="${master.meta.id}"]`)).toHaveCount(0);
  await other.close();
});

for (const action of ["archive", "delete"] as const) test(`AS-14 active source ${action} blocks commit and retains captured draft`, async ({ page, context }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); const url = await enterAssembly(page, master); await selectOnly(page, [["工作经历", "互联网科技"]]);
  const other = await context.newPage(); await other.goto("/app/resumes"); await cardInLibrary(other, master.name).getByRole("button", { name: action === "archive" ? "归档" : "删除", exact: true }).click();
  if (action === "delete") await other.getByRole("dialog").getByRole("button", { name: "确认删除", exact: true }).click();
  await expect.poll(async () => action === "delete" ? (await rows<Resume>(other, "resumes")).length === 0 : (await rows<Resume>(other, "resumes"))[0]!.meta.archivedAt !== null).toBe(true);
  await page.reload(); expect(page.url()).toBe(url); await page.getByRole("button", { name: "按原文生成并保存", exact: true }).click(); await expect(assemblyError(page)).toContainText(action === "delete" ? "删除" : "归档");
  expect(await rows(page, "customResumes")).toHaveLength(0); await expect(page.getByLabel("简历名称", { exact: true })).toHaveValue("AS 独立简历"); await artifact(page, info, `source-${action}-retains-draft`); await other.close();
});

test("AS-03/14 custom library search rename clone archive restore delete undo keeps independent identity", async ({ page }) => {
  const master = mixedMaster(); await seedMaster(page, master); const source = await rows(page, "resumes"); await enterAssembly(page, master); const first = await facts(page);
  await page.goto("/app/resumes"); await cardInLibrary(page, first.name).getByRole("button", { name: "重命名", exact: true }).click(); const rename = page.getByRole("dialog", { name: "重命名" }); await rename.getByLabel(/^新名称/).fill("可搜索独立版本"); await rename.getByRole("button", { name: "保存", exact: true }).click();
  await expect(cardInLibrary(page, "可搜索独立版本")).toBeVisible(); await cardInLibrary(page, "可搜索独立版本").getByRole("button", { name: "复制", exact: true }).click(); await expect.poll(async () => (await rows(page, "customResumes")).length).toBe(2);
  const clone = (await rows<CustomResume>(page, "customResumes")).find(asset => asset.meta.id !== first.meta.id)!; expect(clone.content).toEqual(first.content); expect(clone.meta.id).not.toBe(first.meta.id);
  await cardInLibrary(page, clone.name).getByRole("button", { name: "归档", exact: true }).click(); await expect(cardInLibrary(page, clone.name)).toHaveCount(0); await page.getByRole("checkbox", { name: "显示已归档", exact: true }).check(); await cardInLibrary(page, clone.name).getByRole("button", { name: "恢复", exact: true }).click();
  await expect.poll(async () => (await rows<CustomResume>(page, "customResumes")).find(asset => asset.meta.id === clone.meta.id)!.meta.archivedAt).toBeNull();
  await cardInLibrary(page, clone.name).getByRole("button", { name: "删除", exact: true }).click(); await page.getByRole("dialog").getByRole("button", { name: "确认删除", exact: true }).click(); await expect.poll(async () => (await rows(page, "customResumes")).length).toBe(1);
  await page.getByRole("button", { name: "撤销", exact: true }).click(); await expect.poll(async () => (await rows(page, "customResumes")).length).toBe(2); expect(await rows(page, "resumes")).toEqual(source);
  await page.getByRole("searchbox").fill("可搜索独立版本"); await expect(cardInLibrary(page, "可搜索独立版本")).toBeVisible();
});

test("AS-15 real two-tab custom editor CAS never silently overwrites winner", async ({ page, context }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master); const asset = await facts(page);
  await page.getByRole("link", { name: "继续编辑", exact: true }).click(); const other = await context.newPage(); await other.goto(page.url()); await expect(other.getByRole("textbox", { name: "简历名称", exact: true })).toHaveValue(asset.name);
  await page.getByRole("textbox", { name: "简历名称", exact: true }).fill("第一标签胜出"); await expect.poll(async () => (await rows<CustomResume>(page, "customResumes"))[0]!.name).toBe("第一标签胜出");
  await other.getByRole("textbox", { name: "简历名称", exact: true }).fill("第二标签旧稿"); await expect(other.getByRole("dialog", { name: "保存冲突" })).toBeVisible();
  expect((await rows<CustomResume>(other, "customResumes"))[0]!.name).toBe("第一标签胜出"); await artifact(other, info, "cas-conflict"); await other.close();
});
