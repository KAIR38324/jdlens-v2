import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import type { JD, Resume, ResumeVariant } from "@jdlens/contract-client/generated";
import { createApplication } from "@jdlens/domain";

test("QA1-A04: persisted JD/resume history, active links and missing references stay distinct after refresh", async ({ page }) => {
  const now = "2026-10-08T08:00:00.000Z";
  const jd = JSON.parse(readFileSync(resolve("../../packages/contracts/fixtures/v2/common/jd-complete.json"), "utf8")) as JD;
  const resume = JSON.parse(readFileSync(resolve("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json"), "utf8")) as Resume;
  const variant: ResumeVariant = {
    meta: { ...resume.meta, id: "44444444-4444-4444-8444-444444444444" },
    parentResumeId: resume.meta.id, targetJdId: jd.meta.id, name: "合成现存定向简历",
    content: resume.content, presentation: resume.presentation,
    generationMeta: { generatedAt: now, providerId: "kimi", model: "synthetic", promptVersion: "test", strategySummary: "", sourceResumeVersion: "1" },
    acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "v1", exportHistory: [],
  };
  const missingId = "55555555-5555-4555-8555-555555555555";
  const unlinked = createApplication({ company: "合成从未关联", position: "工程师" }, now);
  const active = createApplication({ company: "合成有效引用", position: "工程师", jdId: jd.meta.id, resumeVariantId: variant.meta.id }, now);
  const history = createApplication({ company: "合成删除历史", position: "工程师" }, now);
  history.application.linkedAssetSnapshots = [
    { assetType: "jd", assetId: missingId, deleted: true, title: "已删岗位", company: "已删公司", capturedAt: now },
    { assetType: "resumeVariant", assetId: missingId, deleted: true, title: "已删定向简历", company: null, capturedAt: now },
  ];
  const missing = createApplication({ company: "合成缺失引用", position: "工程师", jdId: missingId, resumeVariantId: missingId }, now);
  missing.application.linkedAssetSnapshots = [];
  const apps = [unlinked, active, history, missing];
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递")).toBeVisible();
  await page.evaluate(async (seed) => {
    const db = await new Promise<IDBDatabase>((resolveDb, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolveDb(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolveTx, reject) => {
        const tx = db.transaction(["applications", "applicationEvents", "jds", "resumes", "resumeVariants"], "readwrite");
        for (const item of seed.apps) {
          tx.objectStore("applications").put({ ...item.application, ...item.application.meta });
          tx.objectStore("applicationEvents").put({ ...item.event, ...item.event.meta });
        }
        tx.objectStore("jds").put({ ...seed.jd, ...seed.jd.meta });
        tx.objectStore("resumes").put({ ...seed.resume, ...seed.resume.meta });
        tx.objectStore("resumeVariants").put({ ...seed.variant, ...seed.variant.meta });
        tx.oncomplete = () => resolveTx();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, { apps, jd, resume, variant });
  await page.reload();

  for (const [item, expected] of [
    [unlinked, ["JD：未关联", "简历变体：未关联"]],
    [active, [`JD：${jd.title} @ ${jd.company}`, `简历变体：${variant.name}`]],
    [history, ["JD：已删除（快照：已删岗位 @ 已删公司）", "简历变体：已删除（快照：已删定向简历）"]],
    [missing, ["JD：已删除", "简历变体：已删除"]],
  ] as const) {
    await page.getByRole("button", { name: `打开详情：${item.application.company}` }).click();
    const detail = page.getByRole("complementary", { name: `投递详情：${item.application.company}` });
    const assets = detail.getByRole("region", { name: "关联资产" });
    for (const text of expected) await expect(assets.getByText(text, { exact: true })).toBeVisible();
    if (item === active) {
      await expect(assets.getByRole("link")).toHaveCount(2);
      await expect(assets.getByRole("link", { name: "查看 JD", exact: true })).toHaveAttribute("href", `/app/jds/${jd.meta.id}`);
      await expect(assets.getByRole("link", { name: "查看定向稿", exact: true })).toHaveAttribute(
        "href", `/app/resumes/${variant.meta.id}/preview?fromApplication=${active.application.meta.id}&fromView=table`,
      );
    } else {
      await expect(assets.getByRole("link")).toHaveCount(0);
    }
    await detail.getByRole("button", { name: "关闭详情" }).click();
  }
  await page.getByRole("button", { name: "打开详情：合成删除历史" }).click();
  await expect(page).toHaveURL(new RegExp(`id=${history.application.meta.id}`));
  await page.reload();
  const restored = page.getByRole("complementary", { name: "投递详情：合成删除历史" });
  await expect(restored.getByRole("region", { name: "关联资产" }).getByRole("link")).toHaveCount(0);
  await expect(restored.getByText("JD：已删除（快照：已删岗位 @ 已删公司）", { exact: true })).toBeVisible();
  await expect(restored.getByText("简历变体：已删除（快照：已删定向简历）", { exact: true })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
