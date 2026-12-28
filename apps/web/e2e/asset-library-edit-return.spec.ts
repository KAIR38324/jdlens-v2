import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { validateVersionedSchema } from "@jdlens/contract-client";
import type { CustomResume, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
import { initialized } from "./resume-assembly-helper";

const root = "../../packages/contracts/fixtures";
const masterFixture = JSON.parse(readFileSync(`${root}/v2/common/zh-tech-resume.json`, "utf8")) as Resume;
const customFixture = JSON.parse(readFileSync(`${root}/v2.1/custom-facts.json`, "utf8")) as CustomResume;
const key = (kind: string, i: number) => `${kind.repeat(8)}-${kind.repeat(4)}-4${kind.repeat(3)}-8${kind.repeat(3)}-${String(i + 1).padStart(12, "0")}`;
const date = (i: number) => new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString();

for (const [width, height, kind, filter] of [[1440, 900, "master", "母版"], [390, 844, "variant", "定向简历"], [768, 1024, "custom", "自定义简历"]] as const) {
  test(`asset edit return preserves search, type, position and identity for ${kind} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const masters: Resume[] = Array.from({ length: 12 }, (_, i) => ({ ...structuredClone(masterFixture), meta: { ...masterFixture.meta, id: key("a", i), revision: 1, createdAt: date(i), updatedAt: date(i), archivedAt: null }, name: `后端工程师 母版 ${String(i + 1).padStart(2, "0")}` }));
    const variants: ResumeVariant[] = masters.map((master, i) => ({ meta: { ...master.meta, id: key("b", i) }, parentResumeId: master.meta.id, targetJdId: key("c", 0), name: `后端工程师 定向稿 ${String(i + 1).padStart(2, "0")}`, content: structuredClone(master.content), presentation: structuredClone(master.presentation), generationMeta: { generatedAt: "2026-09-01T08:00:00.000Z", providerId: "test", model: "synthetic", promptVersion: "test", strategySummary: "", sourceResumeVersion: "1" }, acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "v1", exportHistory: [] }));
    const customs = masters.map((master, i) => { const value = structuredClone(customFixture); value.meta = { ...value.meta, id: key("d", i), revision: 1, createdAt: date(i), updatedAt: date(i), archivedAt: null }; value.resultId = value.meta.id; value.parentResumeId = master.meta.id; value.name = `后端工程师 自定义稿 ${String(i + 1).padStart(2, "0")}`; return value; });
    for (const value of [...masters, ...variants, ...customs]) expect(validateVersionedSchema(value.meta.schemaVersion, "resultId" in value ? "CustomResume" : "parentResumeId" in value ? "ResumeVariant" : "Resume", value).valid).toBe(true);
    await page.goto("/app/resumes"); await initialized(page);
    await page.evaluate(async data => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
      try { await new Promise<void>((resolve, reject) => { const tx = db.transaction(["resumes", "resumeVariants", "customResumes"], "readwrite"); for (const [collection, values] of Object.entries(data)) for (const entity of values) tx.objectStore(collection).put({ ...entity, ...entity.meta }); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); } finally { db.close(); }
    }, { resumes: masters, resumeVariants: variants, customResumes: customs });
    await page.reload();
    const asset = kind === "master" ? masters[0]! : kind === "variant" ? variants[0]! : customs[0]!;
    const type = page.getByRole("navigation", { name: "简历资产类型" }).getByRole("button", { name: new RegExp(`^${filter}`) });
    await type.click();
    const search = page.getByRole("searchbox", { name: "搜索" });
    await search.fill("后端工程师");
    await expect(page.locator(".jd-collection-result")).toHaveText("共 12 份");
    const card = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: asset.name, exact: true }) });
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator(".resume-page").first()).toBeVisible();
    const edit = card.getByRole("link", { name: "编辑", exact: true });
    await edit.focus();
    const top = await page.evaluate(() => window.scrollY);
    await edit.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/app/resumes/${asset.meta.id}/edit$`));
    await expect(page.getByRole("textbox", { name: "简历名称" })).toHaveValue(asset.name);
    if (kind === "master") {
      let confirmations = 0;
      page.once("dialog", async dialog => { if (dialog.type() === "confirm") confirmations++; await dialog.dismiss(); });
      await page.getByRole("textbox", { name: "个人总结" }).fill("尚未保存的合成修改");
      await page.getByRole("link", { name: "返回资产库" }).click();
      expect(confirmations).toBe(1);
      await expect(page).toHaveURL(new RegExp(`/app/resumes/${asset.meta.id}/edit$`));
      await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("尚未保存的合成修改");
      await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
    }
    await page.getByRole("link", { name: "返回资产库" }).click();
    await expect(search).toHaveValue("后端工程师");
    await expect(type).toHaveAttribute("aria-pressed", "true");
    await expect(edit).toBeFocused();
    await expect.poll(() => page.evaluate(expected => Math.abs(window.scrollY - expected), top)).toBeLessThanOrEqual(2);
    await edit.press("Enter");
    await expect(page.getByRole("textbox", { name: "简历名称" })).toHaveValue(asset.name);
    await page.goBack();
    await expect(search).toHaveValue("后端工程师");
    await expect(type).toHaveAttribute("aria-pressed", "true");
    await expect(edit).toBeFocused();
    await expect.poll(() => page.evaluate(expected => Math.abs(window.scrollY - expected), top)).toBeLessThanOrEqual(2);
  });
}
