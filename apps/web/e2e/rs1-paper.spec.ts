import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

/**
 * RS1 纸张与排版底座 E2E（真实浏览器，Chromium）。
 *
 * 质量矩阵：空/短简历始终整页、长简历无丢条目且分页自然、A4/Letter 实际
 * 尺寸、英文/中英混排、长链接提示与阻断、空字段、密度切换不丢内容、
 * 页码与纸张数一致、缩放只改观察尺寸。
 *
 * 证据：失败时自动截图；通过的矩阵用例在 test-results/rs1-artifacts 留图。
 */

const RESUME_ID = "99999999-9999-4999-8999-999999999999";

const LONG_BULLETS = [
  "主导电商中台前端架构升级，将首屏 LCP 从 4.2s 降至 1.8s，大促转化率提升 6.3%",
  "设计并落地跨 5 条业务线的设计系统「星衡 UI」，组件复用率达 78%，需求交付周期缩短 30%",
  "带领 6 人小组建立渲染性能基线与回归门禁，线上性能类告警下降 65%",
  "搭建基于 Vite 与 Rspack 的构建体系，冷启动时间由 90s 优化至 12s",
  "推动组件单元测试覆盖率从 12% 提升至 70%，发布回滚率下降 45%",
];

interface SeedOptions {
  paper?: "A4" | "Letter";
  templateId?: string;
  fullName?: string;
  summary?: string;
  email?: string | null;
  phone?: string | null;
  links?: { label: string; url: string }[];
  workCount?: number;
  bullets?: string[];
  /** 仅工作经历（无项目/教育/技能），用于精确控制页填充率的密度用例。 */
  minimal?: boolean;
}

async function seedResume(page: Page, opts: SeedOptions = {}) {
  await page.goto("/app/resumes");
  // 应用加载后会有一次客户端规范化导航，等其稳定后再写库
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
  await page.evaluate(
    async ({ resumeId, o }) => {
      const now = new Date().toISOString();
      const work = Array.from({ length: o.workCount ?? 1 }, (_, i) =>
        ({
          itemId: `99999999-9999-4999-8999-99999999${String(i + 1).padStart(4, "0")}`,
          title: `高级前端工程师-${i + 1}`,
          subtitle: `杭州星衡网络科技有限公司-${i + 1}`,
          startDate: { year: 2019 + i, month: 1 },
          endDate: null,
          current: true,
          bullets: o.bullets ?? ["负责核心业务模块开发。"],
          keywords: ["React", "TypeScript"],
          details: {},
        }),
      );
      const entity = {
        meta: { id: resumeId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
        name: "RS1 纸张合成简历",
        language: "zh-CN",
        targetRoles: ["高级前端工程师"],
        content: {
          basics: {
            fullName: o.fullName ?? "测试用户",
            headline: "高级前端工程师",
            email: o.email === undefined ? "synthetic@example.invalid" : o.email,
            phone: o.phone === undefined ? "13800000000" : o.phone,
            location: "上海",
            summary: o.summary ?? "专注前端工程与性能优化。",
            links: o.links ?? [],
          },
          targetRoles: ["高级前端工程师"],
          work,
          projects: o.minimal ? [] : [{
            itemId: "99999999-9999-4999-8999-999999999090",
            title: "星衡数据可视化平台",
            subtitle: "公司核心项目",
            startDate: { year: 2020, month: 3 },
            endDate: null,
            current: true,
            bullets: ["低代码报表搭建器，沉淀 60+ 图表组件。"],
            keywords: ["低代码"],
            details: {},
          }],
          education: o.minimal ? [] : [{
            itemId: "99999999-9999-4999-8999-999999999091",
            title: "浙江大学",
            subtitle: "软件工程 · 硕士",
            startDate: { year: 2013, month: 9 },
            endDate: { year: 2016, month: 6 },
            current: false,
            bullets: [],
            keywords: [],
            details: {},
          }],
          skills: o.minimal ? [] : [{
            itemId: "99999999-9999-4999-8999-999999999092",
            title: "前端工程",
            subtitle: "",
            startDate: { year: 2020, month: 1 },
            endDate: null,
            current: true,
            bullets: ["React", "TypeScript", "Next.js"],
            keywords: [],
            details: {},
          }],
          certifications: [],
          awards: [],
          languages: [],
          customSections: [],
        },
        presentation: {
          templateId: o.templateId ?? "template-ats",
          paper: o.paper ?? "A4",
          appearance: {},
          sectionOrder: o.minimal ? ["work"] : ["work", "projects", "education", "skills"],
          hiddenSections: [],
        },
        completeness: 0.8,
        warnings: [],
        lastCheckedAt: now,
        status: "active",
      };
      const deadline = Date.now() + 15000;
      for (;;) {
        const status = await new Promise<"done" | "retry">((resolve, reject) => {
          const open = indexedDB.open("jdlens-business-v2");
          open.onsuccess = () => {
            const db = open.result;
            if (!db.objectStoreNames.contains("resumes")) { db.close(); resolve("retry"); return; }
            // 落库形状与 gateway.toRow 一致：meta 字段扁平到顶层（含主键 id）
            const row = { ...entity, ...entity.meta } as Record<string, unknown>;
            const tx = db.transaction("resumes", "readwrite");
            tx.objectStore("resumes").put(row);
            tx.oncomplete = () => { db.close(); resolve("done"); };
            tx.onerror = () => { db.close(); reject(tx.error); };
          };
          open.onerror = () => reject(open.error);
          open.onblocked = () => resolve("retry");
        });
        if (status === "done") return;
        if (Date.now() > deadline) throw new Error("resumes store never appeared");
        await new Promise((r) => setTimeout(r, 100));
      }
    },
    { resumeId: RESUME_ID, o: opts },
  );
}

/** 纸张物理尺寸（布局事实，transform 缩放不影响 computed style）。 */
async function expectSheetSize(sheet: ReturnType<Page["locator"]>, heightPx: number, widthPx: number) {
  await expect
    .poll(async () => {
      const size = await sheet.evaluate(
        (el, target) => {
          const cs = getComputedStyle(el);
          return (
            Math.abs(parseFloat(cs.height) - target.h) <= 2 &&
            Math.abs(parseFloat(cs.width) - target.w) <= 2
          );
        },
        { h: heightPx, w: widthPx },
      );
      return size;
    })
    .toBe(true);
}

const SHEET_ARTIFACTS = "test-results/rs1-artifacts";

/** 字体加载与自动密度重测结束后才读页数/几何；不改变任何密度或分页预期。 */
async function waitForStablePaper(page: Page) {
  await page.locator(".pp-sheets .resume-page").first().waitFor();
  await page.evaluate(async () => { await document.fonts.ready; });
  let previous = "";
  let changedAt = Date.now();
  await expect.poll(async () => {
    const signature = await page.evaluate(() => JSON.stringify({
      density: document.querySelector(".pp-root")?.getAttribute("data-density"),
      sheets: document.querySelector(".pp-sheets")?.innerHTML,
      fonts: document.fonts.status,
    }));
    if (signature !== previous) { previous = signature; changedAt = Date.now(); }
    return Date.now() - changedAt >= 600;
  }, { timeout: 10000 }).toBe(true);
}

/** 真实浏览器几何断言：每张纸内所有后代盒底部都在内容盒底部之内（可见、未裁切）。
 *  注意不能用 scrollHeight——固定高度 flex 容器（article 为 h-full flex-col）在
 *  Chromium 上 scrollHeight 会报告 flex 前的假想尺寸而虚高，必须读几何事实。 */
async function geometryWithinSheets(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll(".pp-sheets .resume-page"));
    if (sheets.length === 0) return false;
    return sheets.every((sheet) => {
      const inner = sheet.querySelector("article") ?? sheet;
      const top = inner.getBoundingClientRect().top;
      const contentBottom = top + inner.clientHeight;
      let maxBottom = top;
      inner.querySelectorAll("*").forEach((el) => {
        const bottom = el.getBoundingClientRect().bottom;
        if (bottom > maxBottom) maxBottom = bottom;
      });
      return maxBottom <= contentBottom + 1;
    });
  });
}

/** 条目标题真实可见：文字既存在于某页，其包围盒也完全落在该纸张盒内。 */
async function entryVisibleWithinSheets(page: Page, title: string): Promise<boolean> {
  return page.evaluate((t) => {
    const heads = Array.from(document.querySelectorAll(".pp-sheets .resume-page h3"));
    return heads.some((h) => {
      if (!(h.textContent ?? "").includes(t)) return false;
      const hr = h.getBoundingClientRect();
      const sheet = h.closest(".resume-page")!.getBoundingClientRect();
      return hr.top >= sheet.top - 1 && hr.bottom <= sheet.bottom + 1;
    });
  }, title);
}

/** 写入临时文件（打印一致性证据）；目录不存在时先创建。 */
function writeTemp(path: string, data: Buffer): string {
  mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
  writeFileSync(path, data);
  return path;
}

/** 宿主存在 pdftotext 时返回提取文本，否则 null（如实跳过交叉验证）。必须显式
 *  -enc UTF-8：Xpdf 等实现默认 Latin-1 输出，CJK 会乱码。 */
function pdftotextOrNull(path: string): string | null {
  try {
    return execFileSync("pdftotext", ["-enc", "UTF-8", path, "-"], { encoding: "utf8" });
  } catch {
    return null;
  }
}

test.describe("RS1 纸张与分页", () => {
  test("短简历：恰好一张完整 A4 纸张（高度固定，内容不足也不裁短）", async ({ page }) => {
    await seedResume(page, { summary: "短内容。", workCount: 1 });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(1);
    const sheet = page.locator(".pp-sheets .resume-page").first();
    // 布局事实（不随缩放改变）：纸张物理尺寸 A4 297×210mm @96dpi
    await expectSheetSize(sheet, 1123, 794);
    await expect(page.getByTestId("page-indicator")).toHaveText("第 1 / 1 页");
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/short-single-page.png`, fullPage: false });
  });

  test("空联系方式：整页仍渲染且布局检查给出 missing-contact 提示", async ({ page }) => {
    await seedResume(page, { email: null, phone: null });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(1);
    await page.getByRole("button", { name: "版式检查", exact: true }).click();
    await expect(page.getByText("missing-contact")).toBeVisible();
  });

  test("长简历：真实多页、条目零丢失、页码与纸张数一致、翻页同步", async ({ page }) => {
    await seedResume(page, { workCount: 8, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    const sheets = page.locator(".pp-sheets .resume-page");
    await expect.poll(async () => sheets.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(2);

    // 条目零丢失：全部 8 条标题都出现在某页文本中
    const text = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 8; i++) {
      expect(text).toContain(`高级前端工程师-${i}`);
    }
    // 页码与纸张数一致（杜绝 1/1 却报第 2 页问题）
    const count = await sheets.count();
    await expect(page.getByTestId("page-indicator")).toHaveText(`第 1 / ${count} 页`);
    // 下一页：按钮滚动 + 指示器同步
    await page.getByRole("button", { name: "下一页" }).click();
    await expect(page.getByTestId("page-indicator")).toHaveText(`第 2 / ${count} 页`);
    await page.getByRole("button", { name: "上一页" }).click();
    await expect(page.getByTestId("page-indicator")).toHaveText(`第 1 / ${count} 页`);
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/long-multi-page.png`, fullPage: true });
  });

  test("A4 与 Letter 纸张尺寸正确", async ({ page }) => {
    await seedResume(page, {});
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    const sheet = page.locator(".pp-sheets .resume-page").first();
    await expectSheetSize(sheet, 1123, 794); // A4 297mm @96dpi
    await page.getByLabel("纸张").selectOption("Letter");
    await expectSheetSize(sheet, 1056, 816); // Letter 279.4mm
  });

  test("中英混排与超长链接：提示与阻断、导出门禁一致", async ({ page }) => {
    await seedResume(page, {
      fullName: "林 Test",
      summary: "中文 summary with English mixed content for RS1 排版验证。",
      links: [{ label: "GitHub", url: `https://github.com/${"a".repeat(80)}/repo` }],
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByRole("button", { name: "版式检查", exact: true }).click();
    await expect(page.getByText("long-link")).toBeVisible();
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeEnabled();

    // 单条内容超过整页容量 → 显式阻断；长链接本身应安全折行。
    await seedResume(page, {
      bullets: ["单条超页内容。".repeat(570)],
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeDisabled();
    await expect(page.getByText(/阻断问题待处理/)).toBeVisible();
  });

  test("密度切换：字号与页边距变化但正文一字不丢", async ({ page }) => {
    await seedResume(page, { workCount: 6, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByLabel("密度").selectOption("compact");
    const compactFont = await page.locator(".pp-sheets .resume-page").first().evaluate((el) => el.style.fontSize);
    await page.getByLabel("密度").selectOption("relaxed");
    const relaxedFont = await page.locator(".pp-sheets .resume-page").first().evaluate((el) => el.style.fontSize);
    expect(compactFont).not.toBe(relaxedFont);
    const text = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 6; i++) expect(text).toContain(`高级前端工程师-${i}`);
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/density-relaxed.png`, fullPage: true });
  });

  test("缩放只改观察尺寸：实际大小 vs 适宽，纸张布局盒不变", async ({ page }) => {
    // The wider canvas can now fit a sheet at 100%. Use a genuinely narrow
    // viewport to keep exercising a non-unit fit transform and physical size.
    await page.setViewportSize({ width: 768, height: 1024 });
    await seedResume(page, { workCount: 3 });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByRole("button", { name: "实际大小" }).click();
    const transformActual = await page.locator(".resume-zoom").first().evaluate((el) => getComputedStyle(el).transform);
    expect(transformActual).toContain("matrix(1, 0, 0, 1, 0, 0)");
    await page.getByRole("button", { name: "适宽" }).click();
    // 适宽下 transform 非单位矩阵，但纸张物理尺寸（布局事实）不变
    const transformFit = await page.locator(".resume-zoom").first().evaluate((el) => getComputedStyle(el).transform);
    expect(transformFit).not.toContain("matrix(1, 0, 0, 1, 0, 0)");
    await expectSheetSize(page.locator(".pp-sheets .resume-page").first(), 1123, 794);
  });

  test("编辑器右侧同步真实纸张（非 flow 假纸张）", async ({ page }) => {
    await seedResume(page, { workCount: 8, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/edit`);
    await expect.poll(async () => page.locator(".pp-sheets .resume-page").count(), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
    await expect(page.getByTestId("editor-preview-pages")).toContainText("共");
  });

  test("A01 复审反例：4/5/6/8/10 条经历在 A4/Letter 内全部可见（几何边界断言）", async ({ page }) => {
    // 独立复审复现：旧实现中这些配置的页内文字越过可见纸面（最多 115px），
    // 导出按钮仍启用。此处断言每张纸的所有后代盒底部都在内容盒内（真实可见），
    // 而非仅断言 DOM 中存在文字。
    for (const workCount of [4, 5, 6, 8, 10]) {
      await seedResume(page, { workCount, bullets: LONG_BULLETS });
      await page.goto(`/app/resumes/${RESUME_ID}/preview`);
      const sheets = page.locator(".pp-sheets .resume-page");
      await expect.poll(async () => sheets.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(1);
      // 等自动密度稳定后再断言几何边界
      await expect.poll(async () => geometryWithinSheets(page), { timeout: 10000 }).toBe(true);
      for (let i = 1; i <= workCount; i++) {
        expect(await entryVisibleWithinSheets(page, `高级前端工程师-${i}`)).toBe(true);
      }
      // 无裁切 → 无纵向阻断 → 导出门禁保持可用
      await expect(page.getByRole("button", { name: "导出 PDF" })).toBeEnabled();
    }

    // Letter 纸张同样断言（复审反例覆盖 A4 与 Letter）
    await seedResume(page, { workCount: 6, bullets: LONG_BULLETS, paper: "Letter" });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect.poll(async () => geometryWithinSheets(page), { timeout: 10000 }).toBe(true);
    for (let i = 1; i <= 6; i++) {
      expect(await entryVisibleWithinSheets(page, `高级前端工程师-${i}`)).toBe(true);
    }
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/visible-boundary-letter.png`, fullPage: true });
  });

  test("A01 双栏代表模板（技档清单）跨页输入全部可见，打印/浏览器 PDF 页数与内容一致", async ({ page }) => {
    await seedResume(page, { workCount: 10, bullets: LONG_BULLETS, templateId: "template-engineering" });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await waitForStablePaper(page);
    const sheets = page.locator(".pp-sheets .resume-page");
    await expect.poll(async () => sheets.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
    await expect.poll(async () => geometryWithinSheets(page), { timeout: 10000 }).toBe(true);
    for (let i = 1; i <= 10; i++) {
      expect(await entryVisibleWithinSheets(page, `高级前端工程师-${i}`)).toBe(true);
    }

    // 打印/浏览器 PDF（Chromium print-to-PDF，应用 @media print 与 @page 规则）：
    // 页数必须与屏幕纸张数一致，且文本可搜索（不丢字）。宿主无 pdftotext 时
    // 如实跳过交叉验证（与 m3-export 同一口径）。
    const pdfPath = "test-results/rs1-artifacts/print-parity.pdf";
    const pdf = await page.pdf({ format: "A4", printBackground: true });
    const text = pdftotextOrNull(writeTemp(pdfPath, pdf));
    if (text !== null) {
      const pdfPages = (text.match(/\f/g) ?? []).length;
      const sheetCount = await sheets.count();
      expect(pdfPages).toBe(sheetCount);
      expect(text).toContain("高级前端工程师-10");
    }
  });

  test("A01：单条内容超过一整页时显式阻断并禁用导出（不静默裁切）", async ({ page }) => {
    // 合法 3851 字可折行正文 → 单条高度在所有密度档都超过一页容量 → 分页器单独成页
    // + blocking 上报；纸张上该条可见溢出由最终可见边界校验兜住，导出门禁一致禁用
    await seedResume(page, {
      workCount: 1,
      bullets: [Array.from({ length: 180 }, (_, i) => `第 ${i + 1} 项职责的详细说明与量化结果记录`).join("，")],
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByText(/阻断问题待处理/)).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeDisabled();
  });

  test("A02：静态短简历自动进入舒展（真实浏览器调度，不只纯状态机）", async ({ page }) => {
    await seedResume(page, { workCount: 1, summary: "短内容。", minimal: true });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await waitForStablePaper(page);
    // 字体就绪后连续两次稳定评估 → 进入舒展；文字事实一条不丢
    await expect
      .poll(async () => page.locator(".pp-root").getAttribute("data-density"), { timeout: 10000 })
      .toBe("relaxed");
    const text = await page.locator(".pp-sheets").innerText();
    expect(text).toContain("高级前端工程师-1");
    expect(text).toContain("测试用户");
  });

  test("A02：高填充简历自动进入紧凑", async ({ page }) => {
    // 原 15 条在当前正式字体下的 standard 末页 fill=.2841，是低区。
    // 保留原输入作为负控及全部 15 条正文守恒；随后重新挂载预览验证高区。
    await seedResume(page, {
      workCount: 15,
      minimal: true,
      bullets: LONG_BULLETS,
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await waitForStablePaper(page);
    await expect
      .poll(async () => page.locator(".pp-root").getAttribute("data-density"), { timeout: 10000 })
      .toBe("relaxed");
    const lowFillText = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 15; i++) expect(lowFillText).toContain(`高级前端工程师-${i}`);

    // 主持者按真实 fill=.9501 >= .92 批准校准到 13 条，不改 compact 预期。
    // seedResume 先离开 preview 到库页；再进入时 auto 从初始状态独立评估。
    await seedResume(page, { workCount: 13, minimal: true, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await waitForStablePaper(page);
    await expect
      .poll(async () => page.locator(".pp-root").getAttribute("data-density"), { timeout: 10000 })
      .toBe("compact");
    // 紧凑不减字、不删事实：全部 13 条经历仍在纸张中。
    const text = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 13; i++) expect(text).toContain(`高级前端工程师-${i}`);
  });

  test("A02：死区填充保持稳定不抖动", async ({ page }) => {
    // 主持者按真实 standard 末页 fill=.8169（.72 < fill < .92）批准 12 条。
    await seedResume(page, { workCount: 12, minimal: true, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await waitForStablePaper(page);
    await page.waitForTimeout(3000);
    expect(await page.locator(".pp-root").getAttribute("data-density")).toBe("standard");
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeEnabled();
    const text = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 12; i++) expect(text).toContain(`高级前端工程师-${i}`);
  });

  test("A02：手动密度优先于自动评估，且不丢任何文字", async ({ page }) => {
    await seedResume(page, { workCount: 2, summary: "短内容。", minimal: true });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByLabel("密度").selectOption("compact");
    await page.waitForTimeout(1200);
    expect(await page.locator(".pp-root").getAttribute("data-density")).toBe("compact");
    const text = await page.locator(".pp-sheets").innerText();
    expect(text).toContain("高级前端工程师-1");
    expect(text).toContain("高级前端工程师-2");
  });
});
