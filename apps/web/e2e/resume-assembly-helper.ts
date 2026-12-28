import { expect, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { validateVersionedSchema } from "@jdlens/contract-client";

export const dbName = "jdlens-business-v2";
// The workspace owns the single main landmark. Check only the assembly's
// direct live regions, never a toast, a nested preview, or another workflow.
const assembly = (page: Page) => page.getByRole("main").locator(".jd-assembly");
export const assemblyStatus = (page: Page) => assembly(page).locator(":scope > p[role='status']");
export const assemblyError = (page: Page) => assembly(page).locator(":scope > div[role='alert']");
/** Observe existence first; a readonly probe must never create the business DB. */
export async function initialized(page: Page, name = dbName, store = "customResumes") {
  await expect.poll(() => page.evaluate(async ({ name, store }) => {
    if (!(await indexedDB.databases()).some(db => db.name === name)) return false;
    return new Promise<boolean>((resolve, reject) => {
      const open = indexedDB.open(name);
      open.onupgradeneeded = () => { open.transaction?.abort(); reject(new Error("Readonly initialization probe would create a database")); };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => { const found = open.result.objectStoreNames.contains(store); open.result.close(); resolve(found); };
    });
  }, { name, store })).toBe(true);
}
export async function rows<T>(page: Page, store: string): Promise<T[]> {
  await initialized(page, dbName, store);
  return page.evaluate(async ({ name, store }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open(name); req.onupgradeneeded = () => { req.transaction?.abort(); reject(new Error("Read cannot create DB")); }; req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try { return await new Promise<unknown[]>((resolve, reject) => { const tx = db.transaction(store, "readonly"); const req = tx.objectStore(store).getAll(); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); } finally { db.close(); }
  }, { name: dbName, store }) as Promise<T[]>;
}
export async function holdResumeWrites(page: Page) {
  await page.evaluate(() => {
    void navigator.locks.request("jdlens-business-v2:history-cutover", () => new Promise<void>(resolve => {
      Reflect.set(window, "releaseResumeWriteLock", resolve);
    }));
  });
  await expect.poll(() => page.evaluate(() => typeof Reflect.get(window, "releaseResumeWriteLock"))).toBe("function");
  return () => page.evaluate(() => Reflect.get(window, "releaseResumeWriteLock")?.());
}
/** Explicit synthetic setup only. User operations themselves use rendered controls. */
export async function seedMaster(page: Page, master: Resume) {
  expect(validateVersionedSchema(master.meta.schemaVersion, "Resume", master), "Synthetic master must satisfy its frozen schema before seed").toMatchObject({ valid: true });
  await page.goto("/app/resumes"); await initialized(page);
  await page.evaluate(async ({ name, master }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open(name); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try { await new Promise<void>((resolve, reject) => { const tx = db.transaction("resumes", "readwrite"); tx.objectStore("resumes").put({ ...master, ...master.meta }); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); } finally { db.close(); }
  }, { name: dbName, master });
  await page.reload(); await expect(page.getByRole("heading", { name: master.name })).toBeVisible();
}
export async function enterAssembly(page: Page, master: Resume, name = "AS 独立简历") {
  await page.goto("/app/resumes");
  await page.getByRole("link", { name: "新建自定义简历", exact: true }).click();
  await expect(page.getByRole("heading", { name: "组装自定义简历" })).toBeVisible();
  await page.getByLabel("简历名称", { exact: true }).fill(name);
  await page.getByRole("combobox", { name: /^来源母版/ }).selectOption(master.meta.id);
  await expect(page.getByRole("group", { name: "工作经历", exact: true }).getByText(master.content.work[0]!.title, { exact: true })).toBeVisible();
  return page.url();
}
export async function selectOnly(page: Page, selections: Array<[string, string]>, summary = false) {
  const groups = page.locator("fieldset[aria-label]");
  for (let i = 0; i < await groups.count(); i++) await groups.nth(i).getByRole("button", { name: "清空", exact: true }).click();
  await page.getByRole("checkbox", { name: /^包含原文摘要/ }).setChecked(summary);
  for (const [category, title] of selections) await page.getByRole("group", { name: category, exact: true }).locator("article").filter({ has: page.getByText(title, { exact: true }) }).getByRole("checkbox").check();
}
export async function direction(page: Page, category = "技术研发", role = "软件工程师") {
  const details = page.locator("details").filter({ has: page.locator("summary").filter({ hasText: /^可选目标方向$/ }) });
  if (await details.getAttribute("open") === null) await details.locator("summary").click();
  await page.getByLabel("职能大类", { exact: true }).fill(category); await page.getByLabel("具体岗位", { exact: true }).fill(role);
}
export async function openAi(page: Page) {
  const summary = page.locator("summary").filter({ hasText: /^可选 AI 建议与表达$/ });
  if (await summary.locator("..").getAttribute("open") === null) await summary.click();
}
export async function saved(page: Page): Promise<CustomResume> {
  await expect(assemblyStatus(page)).toHaveText("自定义简历已保存");
  const id = new URL(await page.getByRole("link", { name: "查看", exact: true }).getAttribute("href") ?? "", page.url()).pathname.split("/")[3]!;
  const asset = (await rows<CustomResume>(page, "customResumes")).find(row => row.meta.id === id); expect(asset).toBeTruthy(); return asset!;
}
export async function facts(page: Page) { await page.getByRole("button", { name: "按原文生成并保存", exact: true }).click(); return saved(page); }
export function cardInLibrary(page: Page, name: string) { return page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) }); }
export async function artifact(page: Page, info: TestInfo, name: string) { const path = info.outputPath(`${name}.png`); await page.screenshot({ path, fullPage: true }); await info.attach(name, { path, contentType: "image/png" }); }
export async function exportPdf(page: Page, info: TestInfo, name: string): Promise<Buffer> {
  await page.getByRole("button", { name: "导出 PDF", exact: true }).click(); const dialog = page.getByRole("dialog"); await expect(dialog).toBeVisible();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: /导出$/ }).click();
  const [file] = await Promise.all([download, expect(dialog).toBeHidden({ timeout: 20_000 })]);
  const path = info.outputPath(`${name}.pdf`); await file.saveAs(path); await info.attach(name, { path, contentType: "application/pdf" }); return readFile(path);
}
export function pdfText(bytes: Buffer) { return [...bytes.toString("latin1").matchAll(/<([0-9A-Fa-f]+)> Tj/g)].map(match => match[1]!.match(/.{4}/g)!.map(hex => String.fromCodePoint(parseInt(hex, 16))).join("")).join("\n"); }
