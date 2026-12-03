import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";

/**
 * M3 F05 收尾 E2E：真实浏览器端 PDF 导出 + 版式门禁。
 *
 * 断言策略：
 * - 文本可选择/可搜索：PDF 内容流为未压缩 ASCII，CID == Unicode 码点，
 *   直接把 <hex> Tj 运行解码回文本（结构性断言）；宿主有 poppler 时再用
 *   pdftotext 独立交叉验证（缺失则跳过，如实标注）。
 * - 页面尺寸：解析 MediaBox（A4 = 595.28×841.89，Letter = 612×792）。
 * - 门禁：blocking → 按钮禁用且不开对话框；warning → 列出原因后可继续。
 *
 * 语料全部为合成数据（测试用户 / synthetic@example.invalid）。
 */

const RESUME_ID = "99999999-9999-4999-8999-999999999999";

interface SeedOverrides {
  paper?: "A4" | "Letter";
  bullets?: string[];
  email?: string | null;
  phone?: string | null;
  links?: { label: string; url: string }[];
}

async function seedResume(page: Page, overrides: SeedOverrides = {}) {
  await page.goto("/app");
  await page.evaluate(
    async ({ resumeId, overrides: opts }) => {
      const now = new Date().toISOString();
      const entity = {
        meta: {
          id: resumeId,
          schemaVersion: "2.0.0",
          revision: 1,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        },
        name: "E2E 导出合成简历",
        language: "zh-CN",
        targetRoles: ["后端工程师"],
        content: {
          basics: {
            fullName: "测试用户",
            headline: "后端工程师",
            email: opts.email === undefined ? "synthetic@example.invalid" : opts.email,
            phone: opts.phone === undefined ? "13800000000" : opts.phone,
            location: "上海",
            summary: "专注服务端工程与性能优化，熟悉大规模分布式系统。",
            links: opts.links ?? [],
          },
          targetRoles: ["后端工程师"],
          work: [
            {
              itemId: "99999999-9999-4999-8999-999999999998",
              title: "合成科技有限公司",
              subtitle: "后端工程师",
              startDate: { year: 2023, month: 1 },
              endDate: null,
              current: true,
              bullets: opts.bullets ?? ["将批处理耗时从 30 分钟降至 12 分钟，支撑每日千万级任务调度"],
              keywords: ["TypeScript"],
              details: {},
            },
          ],
          projects: [],
          education: [
            {
              itemId: "99999999-9999-4999-8999-999999999997",
              title: "示例大学",
              subtitle: "计算机科学",
              startDate: { year: 2019, month: 9 },
              endDate: { year: 2023, month: 6 },
              current: false,
              bullets: [],
              keywords: [],
              details: {},
            },
          ],
          skills: [],
          certifications: [],
          awards: [],
          languages: [],
          customSections: [],
        },
        presentation: {
          templateId: "template-ats",
          paper: opts.paper ?? "A4",
          appearance: {},
          sectionOrder: ["work", "education"],
          hiddenSections: [],
        },
        completeness: 0.8,
        warnings: [],
        lastCheckedAt: null,
        status: "active",
      };
      const row = { ...entity, ...entity.meta };
      const deadline = Date.now() + 15000;
      for (;;) {
        const status = await new Promise<"done" | "retry">((resolve, reject) => {
          const request = indexedDB.open("jdlens-business-v2");
          request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains("resumes")) {
              db.close();
              resolve("retry");
              return;
            }
            const tx = db.transaction("resumes", "readwrite");
            tx.objectStore("resumes").put(row);
            tx.oncomplete = () => {
              db.close();
              resolve("done");
            };
            tx.onerror = () => {
              db.close();
              reject(tx.error);
            };
          };
          request.onerror = () => reject(request.error);
          request.onblocked = () => resolve("retry");
        });
        if (status === "done") return;
        if (Date.now() > deadline) throw new Error("resumes store never appeared");
        await new Promise((r) => setTimeout(r, 100));
      }
    },
    { resumeId: RESUME_ID, overrides },
  );
}

/** 把生成 PDF 的文本运行解码回字符串（CID == 码点，Identity-H）。 */
function extractTextRuns(bytes: Buffer): string {
  const ascii = bytes.toString("latin1");
  const parts: string[] = [];
  for (const match of ascii.matchAll(/<([0-9A-Fa-f]+)> Tj/g)) {
    const hex = match[1]!;
    let text = "";
    for (let i = 0; i < hex.length; i += 4) {
      text += String.fromCodePoint(parseInt(hex.slice(i, i + 4), 16));
    }
    parts.push(text);
  }
  return parts.join("\n");
}

function mediaBox(bytes: Buffer): number[] | null {
  const match = bytes.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  return match ? [parseFloat(match[1]!), parseFloat(match[2]!)] : null;
}

/** 宿主存在 pdftotext 时交叉验证；缺失则返回 null（如实跳过）。必须显式 -enc UTF-8：Xpdf 等实现默认 Latin-1 输出，CJK 会乱码。 */
function pdftotextOrNull(path: string): string | null {
  try {
    return execFileSync("pdftotext", ["-enc", "UTF-8", path, "-"], { encoding: "utf8" });
  } catch {
    return null;
  }
}

async function exportAndSave(page: Page, confirmName: RegExp | string): Promise<Buffer> {
  await page.getByRole("button", { name: "导出 PDF" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
  await dialog.getByRole("button", { name: confirmName }).click();
  const download = await downloadPromise;
  await mkdir("test-results/downloads", { recursive: true });
  const path = `test-results/downloads/${download.suggestedFilename()}`;
  await download.saveAs(path);
  return readFile(path);
}

test.describe("M3 F05：浏览器端 PDF 导出与版式门禁", () => {
  test("主流程：A4 导出、文本可提取、字体已嵌入", async ({ page }) => {
    await seedResume(page);
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();

    const bytes = await exportAndSave(page, "开始导出");
    expect(bytes.subarray(0, 8).toString("latin1")).toBe("%PDF-1.7");
    expect(mediaBox(bytes)).toEqual([595.28, 841.89]);
    // 内嵌字体子集（CIDFontType2 + Identity-H）
    const ascii = bytes.toString("latin1");
    expect(ascii).toContain("/CIDFontType2");
    expect(ascii).toContain("/Identity-H");
    expect(ascii).toContain("/FontFile2");
    expect(ascii).not.toContain("fonts.googleapis");

    const text = extractTextRuns(bytes);
    expect(text).toContain("测试用户");
    expect(text).toContain("将批处理耗时从 30 分钟降至 12 分钟");
    expect(text).toContain("工作经历");

    const poppler = await exportAndSavePopplerProbe(bytes);
    if (poppler !== null) {
      expect(poppler).toContain("测试用户");
      expect(poppler).toContain("将批处理耗时从 30 分钟降至 12 分钟");
    }
  });

  test("Letter 纸张导出页面尺寸正确（F05-AC04）", async ({ page }) => {
    await seedResume(page, { paper: "Letter" });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    const bytes = await exportAndSave(page, "开始导出");
    expect(mediaBox(bytes)).toEqual([612, 792]);
  });

  test("阻断问题禁用导出（不可绕过）", async ({ page }) => {
    // 单条正文超过整页容量，必须阻断错误导出；较短长链接现可安全折行。
    await seedResume(page, {
      // 3990 字：符合冻结 bullet <=4000 的约束，仍超过单页容量。
      bullets: ["单条超页内容。".repeat(570)],
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeDisabled();
    await expect(page.getByRole("status")).toContainText("阻断问题待处理");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("警告列出原因后允许继续导出", async ({ page }) => {
    await seedResume(page, { email: null, phone: null });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByRole("button", { name: "导出 PDF" }).click();
    const dialog = page.getByRole("dialog", { name: "导出 PDF" });
    await expect(dialog.getByText("布局检查发现 1 项提示", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("listitem").filter({ hasText: "缺少邮箱和电话" })).toBeVisible();
    const bytes = await (async () => {
      const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
      await dialog.getByRole("button", { name: "已知晓，继续导出" }).click();
      const download = await downloadPromise;
      const path = `test-results/downloads/${download.suggestedFilename()}`;
      await mkdir("test-results/downloads", { recursive: true });
      await download.saveAs(path);
      return readFile(path);
    })();
    expect(bytes.subarray(0, 8).toString("latin1")).toBe("%PDF-1.7");
  });

  test("文件名默认拼接且可编辑", async ({ page }) => {
    await seedResume(page);
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByRole("button", { name: "导出 PDF" }).click();
    const dialog = page.getByRole("dialog");
    const input = dialog.getByLabel("导出文件名");
    // 默认：姓名-目标岗位-日期（母版无公司部分）
    await expect(input).toHaveValue(/^测试用户-后端工程师-\d{8}$/);
    await input.fill("我的投递简历/非法:字符");
    // headless Chromium 对 blob 下载的非 ASCII download 属性回报为
    // "download"（内核怪癖），因此直接记录应用传给 anchor 的文件名。
    await page.evaluate(() => {
      const win = window as unknown as { __downloadNames?: string[] };
      win.__downloadNames = [];
      const original = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
        win.__downloadNames?.push(this.download);
        original.call(this);
      };
    });
    await dialog.getByRole("button", { name: "开始导出" }).click();
    await expect
      .poll(async () =>
        page.evaluate(() => (window as unknown as { __downloadNames?: string[] }).__downloadNames),
      )
      .toEqual(["我的投递简历非法字符.pdf"]);
  });
});

/** 独立交叉验证：pdftotext 可用时返回提取文本，否则 null。 */
async function exportAndSavePopplerProbe(bytes: Buffer): Promise<string | null> {
  const path = "test-results/downloads/poppler-probe.pdf";
  await mkdir("test-results/downloads", { recursive: true });
  await (await import("node:fs/promises")).writeFile(path, bytes);
  return pdftotextOrNull(path);
}
