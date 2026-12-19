import { spawn, type ChildProcess } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import type { JD, Resume } from "@jdlens/contract-client/generated";
import { ContractValidator } from "../../api/src/contracts.js";
import { createMasterViaWizard } from "./helpers";
import { jdText, jdTitle, pdfText, syntheticPdf } from "./full-qa-real-import-url-server.js";

const validator = new ContractValidator();
let child: ChildProcess;
let apiBase: string;
let siteBase: string;
const paths = { parse: "/api/v2/files/resumes:parse", structure: "/api/v2/ai/resumes:structure", url: "/api/v2/web/jds:fetch" };

test.beforeAll(async () => {
  const root = resolve(import.meta.dirname, "../../..");
  child = spawn(process.execPath, [resolve(root, "apps/api/node_modules/tsx/dist/cli.mjs"), resolve(import.meta.dirname, "full-qa-real-import-url-server.ts")], {
    cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, FULL_QA_IMPORT_URL_SERVER: "1" },
  });
  const address = await new Promise<{ apiBase: string; siteBase: string }>((done, reject) => {
    let output = ""; let errors = "";
    const timer = setTimeout(() => reject(new Error(`Import URL Fastify readiness: ${errors}`)), 20_000);
    child.stderr!.on("data", (part: Buffer) => { errors += part.toString(); });
    child.stdout!.on("data", (part: Buffer) => {
      output += part.toString(); const match = output.match(/\{"fullQaImportUrl":(\{[^\n]+\})\}/u);
      if (match) { clearTimeout(timer); done(JSON.parse(match[1]!) as { apiBase: string; siteBase: string }); }
    });
    child.once("error", (error) => { clearTimeout(timer); reject(error); });
    child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Import URL server exit ${code}: ${errors}`)); });
  });
  apiBase = address.apiBase; siteBase = address.siteBase;
});
test.afterAll(async () => {
  if (!child || child.exitCode !== null) return;
  const ended = new Promise<void>((done) => child.once("exit", () => done())); child.kill(); await ended;
});

async function prepare(page: Page) {
  await page.addInitScript((base) => { localStorage.setItem("jdlens.apiBaseOverride", base); localStorage.removeItem("jdlens.mockScenario"); }, apiBase);
  await page.goto("/app");
  // Navigation load does not imply React's lazy business database is open.
  await expect(page.getByRole("heading", { name: "总览", exact: true })).toBeVisible();
  await expect(page.locator("#main dl dd").first()).toHaveText(/^\d+$/);
}
async function rows<T>(page: Page, table: string, database = "jdlens-business-v2"): Promise<T[]> {
  let snapshot: T[] | undefined;
  await expect.poll(async () => {
    const result = await page.evaluate(async ({ tableName, dbName }) => {
      // Inspect existence first; a bare open() would create an empty database.
      if (!(await indexedDB.databases()).some((db) => db.name === dbName)) return { state: "database absent" };
      const db = await new Promise<IDBDatabase>((done, reject) => {
        const request = indexedDB.open(dbName);
        // Guard deletion between the existence check and open: never commit a
        // new database/schema, and propagate the aborted open as a failure.
        request.onupgradeneeded = () => { request.transaction!.abort(); request.result.close(); };
        request.onsuccess = () => done(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        if (!db.objectStoreNames.contains(tableName)) return { state: `store absent (installed: ${[...db.objectStoreNames].join(", ")})` };
        const data = await new Promise<unknown[]>((done, reject) => {
          const tx = db.transaction(tableName, "readonly");
          const request = tx.objectStore(tableName).getAll();
          let records: unknown[];
          request.onsuccess = () => { records = request.result; };
          request.onerror = () => reject(request.error);
          tx.oncomplete = () => done(records);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
        return { state: "ready", data };
      } finally { db.close(); }
    }, { tableName: table, dbName: database });
    if (result.state === "ready") snapshot = result.data as T[];
    return result.state;
  }, { message: `Read-only inspection requires initialized ${database}/${table}` }).toBe("ready");
  if (snapshot === undefined) throw new Error(`No read-only snapshot for ${database}/${table}`);
  return snapshot;
}
async function seedProvider(page: Page) {
  await page.evaluate(async () => {
    const record = { id: "full-qa-import-url", providerId: "custom", displayName: "真实导入合成 Provider", baseUrl: "https://synthetic-provider.example.invalid", model: "synthetic-only", apiKey: "sk-full-qa-import-synthetic-only", isDefault: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    const deadline = Date.now() + 15_000;
    for (;;) {
      const done = await new Promise<boolean>((resolveWrite, reject) => {
        const request = indexedDB.open("jdlens-secrets-v2"); request.onerror = () => reject(request.error);
        request.onsuccess = () => { const db = request.result; if (!db.objectStoreNames.contains("providerConfigs")) { db.close(); resolveWrite(false); return; }
          const tx = db.transaction("providerConfigs", "readwrite"); tx.objectStore("providerConfigs").put(record);
          tx.oncomplete = () => { db.close(); resolveWrite(true); }; tx.onerror = () => { db.close(); reject(tx.error); };
        };
      });
      if (done) return; if (Date.now() >= deadline) throw new Error("Secret store did not initialize"); await new Promise((done) => setTimeout(done, 100));
    }
  });
}

function observe(page: Page) {
  const unexpected: string[] = [];
  const pending: Array<Promise<{ path: string; status: number; version: string; data: unknown }>> = [];
  page.on("request", (request) => {
    if (Object.values(paths).includes(new URL(request.url()).pathname) && !request.url().startsWith(`${apiBase}/`)) unexpected.push(request.url());
  });
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (!Object.values(paths).includes(path) || response.request().method() !== "POST") return;
    const work = (async () => {
      expect(response.url()).toBe(`${apiBase}${path}`);
      expect(response.request().headers()["x-mock-scenario"]).toBeUndefined();
      const headers = await response.allHeaders(); expect(headers["x-contract-version"]).toBe("2.0.0");
      if (path !== paths.structure) expect(response.request().headers().authorization).toBeUndefined();
      if (path === paths.url) validator.assert("JdFetchRequest", response.request().postDataJSON());
      if (path === paths.structure) {
        const request = response.request().postDataJSON() as { input: { blocks: Array<{ blockId: string; text: string }> } };
        validator.assert("ResumeStructureRequest", request);
        expect(headers["content-type"]).toContain("text/event-stream"); expect(response.status()).toBe(200);
        const events = (await response.text()).split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as { type: string; sequence: number; requestId: string; eventId: string; data?: { fieldEvidence?: Array<{ itemId: string; quote: string }> } });
        events.forEach((event, index) => { validator.assert("API04StreamEvent", event); expect(event.sequence).toBe(index); });
        expect(events[0]!.type).toBe("started"); expect(events.at(-1)!.type).toBe("completed");
        expect(events.filter((event) => ["failed", "completed", "cancelled"].includes(event.type))).toHaveLength(1);
        expect(new Set(events.map((event) => event.requestId)).size).toBe(1); expect(new Set(events.map((event) => event.eventId)).size).toBe(events.length);
        for (const ref of events.at(-1)!.data!.fieldEvidence!) expect(request.input.blocks.find((block) => block.blockId === ref.itemId)?.text).toContain(ref.quote);
        return { path, status: response.status(), version: headers["x-contract-version"]!, data: events };
      }
      const body = await response.json();
      validator.assert(response.status() === 200 ? path === paths.parse ? "API03SuccessResponse" : "API05SuccessResponse" : "ErrorEnvelope", body);
      return { path, status: response.status(), version: headers["x-contract-version"]!, data: body };
    })();
    pending.push(work); void work.catch(() => undefined);
  });
  return async (expected: Array<[string, number]>, info: TestInfo) => {
    expect(unexpected).toEqual([]); const ledger = await Promise.all(pending);
    expect(ledger.map((entry) => [entry.path, entry.status])).toEqual(expected);
    await info.attach("real-fastify-import-url-ledger.json", { body: JSON.stringify(ledger, null, 2), contentType: "application/json" });
  };
}

test("T04/T05 real PDF evidence review cancels without entities, then edited confirmation creates one persistent master", async ({ page }, info) => {
  await prepare(page); const finish = observe(page); await seedProvider(page);
  await page.goto("/app/resumes/import");
  const file = { name: "full-qa-real.pdf", mimeType: "application/pdf", buffer: await syntheticPdf() };
  const review = async () => {
    await page.locator('input[type="file"]').setInputFiles(file); await page.getByRole("button", { name: "开始解析" }).click();
    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible();
    await page.locator("summary").filter({ hasText: /^查看原文$/ }).click();
    await expect(page.getByLabel("解析原文", { exact: true })).toContainText(pdfText);
    await expect(page.getByLabel(/姓名/)).toHaveValue("Alex Example");
    await expect(page.getByRole("region", { name: "字段出处" })).toContainText("Example University");
    await expect(page.getByRole("region", { name: "待归类片段" })).toContainText("Additional project notes");
    await page.getByRole("region", { name: "待归类片段" }).locator("summary").click();
  };
  await review(); expect(await rows(page, "resumes")).toEqual([]);
  await page.getByRole("button", { name: "取消导入", exact: true }).click();
  await page.getByRole("button", { name: "确认取消导入" }).click();
  await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
  expect(await rows(page, "resumes")).toEqual([]);
  expect((await rows<{ kind: string; status: string }>(page, "taskStates")).filter((task) => task.kind === "importTask").map((task) => task.status)).toEqual(["cancelled"]);
  await page.reload(); await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "发现未完成的导入任务" })).toHaveCount(0);
  await review(); await page.getByLabel(/母版名称/).fill("真实 PDF 人工校对母版"); await page.getByLabel(/姓名/).fill("Alex Reviewed");
  await page.getByRole("region", { name: "待归类片段" }).getByRole("button", { name: "并入附加信息" }).click();
  await page.getByRole("button", { name: "确认并创建母版" }).click(); await page.waitForURL(/\/app\/resumes\/[^/]+\/edit/);
  const saved = await rows<Resume>(page, "resumes"); expect(saved).toHaveLength(1); expect(saved[0]!.content.basics.fullName).toBe("Alex Reviewed");
  expect((saved[0]!.content.customSections ?? []).map((section) => JSON.stringify(section)).join(" ")).toContain("Additional project notes");
  await page.reload(); await expect(page.getByRole("textbox", { name: "姓名" })).toHaveValue("Alex Reviewed");
  expect(await rows<Resume>(page, "resumes")).toEqual(saved);
  await finish([[paths.parse, 200], [paths.structure, 200], [paths.parse, 200], [paths.structure, 200]], info);
});

test("T05 real parseable active-content PDF is classified and leaves an existing resume unchanged", async ({ page }, info) => {
  await prepare(page); await createMasterViaWizard(page, { name: "安全拒绝前的母版" });
  const before = await rows<Resume>(page, "resumes"); const finish = observe(page);
  await page.goto("/app/resumes/import");
  await page.locator('input[type="file"]').setInputFiles({ name: "synthetic-active.pdf", mimeType: "application/pdf", buffer: await syntheticPdf(true) });
  await page.getByRole("button", { name: "开始解析" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "SECURITY_MALICIOUS_DOCUMENT" })).toBeVisible();
  expect(await rows<Resume>(page, "resumes")).toEqual(before);
  await page.getByRole("button", { name: "重新选择文件" }).click(); await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
  await page.reload(); expect(await rows<Resume>(page, "resumes")).toEqual(before);
  await finish([[paths.parse, 422]], info);
});

test("T14 real URL fetch creates raw JD; private redirect is 403 and paste fallback saves without any AI key", async ({ page }, info) => {
  await prepare(page); const finish = observe(page); expect(await rows(page, "providerConfigs", "jdlens-secrets-v2")).toEqual([]);
  await page.goto("/app/jds/new?tab=url"); await page.getByLabel(/招聘页面 URL/).fill(`${siteBase}/job`);
  await page.getByRole("button", { name: "抓取", exact: true }).click(); await expect(page.getByText("确认抓取结果")).toBeVisible();
  expect(await rows(page, "jds")).toEqual([]); await expect(page.getByLabel("岗位标题")).toHaveValue(jdTitle);
  await page.getByLabel("公司", { exact: true }).fill("Synthetic employer"); await page.getByRole("button", { name: "确认并保存" }).click();
  await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/); const before = await rows<JD>(page, "jds"); expect(before).toHaveLength(1); expect(before[0]!.rawText).toBe(jdText);
  await page.reload(); expect(await rows<JD>(page, "jds")).toEqual(before);
  await page.goto("/app/jds/new?tab=url"); await page.getByLabel(/招聘页面 URL/).fill(`${siteBase}/redirect-private`); await page.getByRole("button", { name: "抓取", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "SECURITY_REDIRECT_BLOCKED" })).toBeVisible(); expect(await rows<JD>(page, "jds")).toEqual(before);
  await page.getByRole("button", { name: "改为粘贴正文" }).click(); await page.getByLabel(/岗位正文/).fill("Fallback pasted synthetic JD body");
  await page.getByLabel("岗位标题").fill("人工粘贴兜底岗位"); await page.getByRole("button", { name: "保存 JD" }).click(); await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
  const saved = await rows<JD>(page, "jds"); expect(saved).toHaveLength(2); expect(saved.some((jd) => jd.rawText === "Fallback pasted synthetic JD body")).toBe(true);
  await page.reload(); expect(await rows<JD>(page, "jds")).toEqual(saved); expect(await rows(page, "providerConfigs", "jdlens-secrets-v2")).toEqual([]);
  await finish([[paths.url, 200], [paths.url, 403]], info);
});

test("T24 deleting the last AI config keeps saved local editing, PDF and backup available without AI calls", async ({ page }) => {
  await prepare(page); await seedProvider(page); const id = await createMasterViaWizard(page, { name: "无 AI 本地能力", summary: "删除配置前的摘要" });
  await page.goto("/app/settings");
  const provider = page.getByRole("listitem").filter({ hasText: "真实导入合成 Provider" });
  await provider.getByRole("button", { name: "配置操作：真实导入合成 Provider" }).click();
  await provider.getByRole("button", { name: "删除", exact: true }).click();
  const dialog = page.getByRole("dialog"); await expect(dialog).toContainText("删除后 AI 将进入未配置状态"); await dialog.getByRole("button", { name: "确认删除" }).click();
  await expect(page.getByText("未配置 AI", { exact: true })).toBeVisible(); expect(await rows(page, "providerConfigs", "jdlens-secrets-v2")).toEqual([]);
  const aiRequests: string[] = []; page.on("request", (request) => { if (request.url().includes("/api/v2/ai/")) aiRequests.push(request.url()); });
  await page.goto(`/app/resumes/${id}/edit`); await page.getByRole("textbox", { name: "个人总结" }).fill("删除最后配置后仍可保存的摘要");
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存"); await page.reload(); await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("删除最后配置后仍可保存的摘要");
  await page.goto(`/app/resumes/${id}/preview`); await page.getByRole("button", { name: "导出 PDF" }).click();
  const pdfPending = page.waitForEvent("download"); await page.getByRole("dialog").getByRole("button", { name: /开始导出|已知晓，继续导出/ }).click();
  const pdf = await pdfPending; const bytes = await readFile((await pdf.path())!); expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  const runs = [...bytes.toString("latin1").matchAll(/<([0-9a-fA-F]+)> Tj/gu)].map((match) => {
    const hex = match[1]!; return Array.from({ length: hex.length / 4 }, (_, index) => String.fromCodePoint(parseInt(hex.slice(index * 4, index * 4 + 4), 16))).join("");
  }).join(""); expect(runs).toContain("删除最后配置后仍可保存的摘要");
  await page.goto("/app/data"); const backupPending = page.waitForEvent("download"); await page.getByRole("button", { name: "导出备份 ZIP" }).click();
  const backup = await backupPending; const zip = await readFile((await backup.path())!); expect(zip.subarray(0, 2).toString()).toBe("PK");
  const contents = Object.values(unzipSync(zip)).map((entry) => strFromU8(entry)).join("\n"); expect(contents).toContain(id); expect(contents).toContain("删除最后配置后仍可保存的摘要"); expect(contents).not.toContain("sk-full-qa-import-synthetic-only"); expect(aiRequests).toEqual([]);
});

test("T03 real API-02 provider failure retains wizard fields and manual continuation creates only one master", async ({ page }, info) => {
  await prepare(page); await seedProvider(page); await page.goto("/app/resumes/new");
  await page.getByLabel("母版名称").fill("真实 AI 失败后手工母版"); await page.getByLabel("姓名").fill("合成手工用户");
  await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("故障前已填写的摘要");
  const path = "/api/v2/ai/resume-fields:assist";
  const pending = page.waitForResponse((response) => response.url() === `${apiBase}${path}` && response.request().method() === "POST");
  await page.getByRole("button", { name: "让 AI 给出候选" }).first().click(); await page.getByRole("button", { name: "生成候选" }).click();
  const response = await pending; validator.assert("ResumeFieldAssistRequest", response.request().postDataJSON());
  expect(response.request().headers()["x-mock-scenario"]).toBeUndefined(); expect((await response.allHeaders())["x-contract-version"]).toBe("2.0.0");
  const events = (await response.text()).split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as { type: string; sequence: number; requestId: string; error?: { code: string } });
  events.forEach((event, index) => { validator.assert("API02StreamEvent", event); expect(event.sequence).toBe(index); });
  expect(events[0]!.type).toBe("started"); expect(events.at(-1)!.type).toBe("failed"); expect(events.at(-1)!.error!.code).toBe("PROVIDER_UNAVAILABLE");
  expect(events.filter((event) => ["failed", "completed", "cancelled"].includes(event.type))).toHaveLength(1); expect(new Set(events.map((event) => event.requestId)).size).toBe(1);
  await expect(page.getByText(/生成失败|可以重试|检查 AI 配置/).first()).toBeVisible();
  await expect(page.getByLabel("母版名称")).toHaveValue("真实 AI 失败后手工母版"); await expect(page.getByLabel("姓名")).toHaveValue("合成手工用户"); await expect(page.getByRole("textbox", { name: "个人总结", exact: true })).toHaveValue("故障前已填写的摘要");
  expect(await rows(page, "resumes")).toEqual([]);
  await page.getByRole("button", { name: "下一步" }).click(); await page.getByRole("button", { name: "下一步" }).click(); await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: "添加教育经历" }).click(); await page.getByLabel(/学校/).fill("合成大学"); await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: "添加技能" }).click(); await page.getByLabel(/技能或技能组/).fill("TypeScript"); await page.getByRole("button", { name: "下一步" }).click(); await page.getByRole("button", { name: "下一步" }).click();
  await page.getByRole("button", { name: "创建母版并进入编辑器" }).click(); await page.waitForURL(/\/app\/resumes\/[^/]+\/edit/);
  const saved = await rows<Resume>(page, "resumes"); expect(saved).toHaveLength(1); expect(saved[0]!.content.basics.summary).toBe("故障前已填写的摘要");
  await page.reload(); expect(await rows<Resume>(page, "resumes")).toEqual(saved);
  await info.attach("real-api02-failure-events.json", { body: JSON.stringify(events, null, 2), contentType: "application/json" });
});
