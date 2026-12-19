import { expect, test, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

/**
 * M3 F05 性能预算证据（确定性测量）：
 * - DOM 预览 P95 ≤ 100ms：编辑器内修改字段 → MutationObserver 观测实时预览
 *   提交的时间差（页面内测量，排除 IPC），20 次迭代取 P95。
 * - 复杂双页 PDF 生成 ≤ 250ms：确认导出点击 → download 事件，含本地字体
 *   读取（首次后模块级缓存），5 次迭代。
 *
 * 数字写入 test-results/perf/m3-perf.json；RECORD_EVIDENCE=1 时同步复制到
 * docs/prd-v2/evidence/m3-frontend/perf.json 作为评审证据。
 * 断言为宽松上限（防病理回归），预算达成以记录数字为准。
 */

const RESUME_ID = "88888888-8888-4888-8888-888888888888";
const EVIDENCE_DIR = "../../docs/prd-v2/evidence/m3-frontend";

function percentile95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]!;
}

async function seedComplexResume(page: Page) {
  await page.goto("/app");
  await page.evaluate(async (resumeId) => {
    const now = new Date().toISOString();
    const bullets = Array.from(
      { length: 6 },
      (_, j) =>
        `第 ${j + 1} 条要点：主导超大规模分布式批处理平台的性能优化与稳定性建设，将核心链路耗时从 30 分钟降至 12 分钟，支撑每日千万级任务调度与回放。`,
    );
    const entries = Array.from({ length: 5 }, (_, i) => ({
      itemId: `88888888-8888-4888-8888-88888888888${i}`,
      title: `合成科技集团股份有限责任公司的超长分支机构名称-${i}`,
      subtitle: "高级平台工程师",
      startDate: { year: 2019 + i, month: 1 },
      endDate: i === 4 ? null : { year: 2020 + i, month: 6 },
      current: i === 4,
      bullets,
      keywords: ["TypeScript", "分布式系统", "性能优化"],
      details: {},
    }));
    const entity = {
      meta: {
        id: resumeId,
        schemaVersion: "2.0.0",
        revision: 1,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      },
      name: "E2E 性能合成简历",
      language: "zh-CN",
      targetRoles: ["高级平台工程师"],
      content: {
        basics: {
          fullName: "性能测试用户",
          headline: "高级平台工程师",
          email: "synthetic@example.invalid",
          phone: "13800000000",
          location: "上海",
          summary: "专注超大规模分布式系统的性能与稳定性工程。",
          links: [],
        },
        targetRoles: ["高级平台工程师"],
        work: entries,
        projects: [],
        education: [
          {
            itemId: "88888888-8888-4888-8888-888888888890",
            title: "示例大学",
            subtitle: "计算机科学",
            startDate: { year: 2015, month: 9 },
            endDate: { year: 2019, month: 6 },
            current: false,
            bullets: [],
            keywords: [],
            details: {},
          },
        ],
        skills: [
          {
            itemId: "88888888-8888-4888-8888-888888888891",
            title: "TypeScript / Node.js / 分布式系统",
            bullets: [],
            keywords: [],
            details: {},
          },
        ],
        certifications: [],
        awards: [],
        languages: [],
        customSections: [],
      },
      presentation: {
        templateId: "template-ats",
        paper: "A4",
        appearance: {},
        sectionOrder: ["work", "education", "skills"],
        hiddenSections: [],
      },
      completeness: 0.9,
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
  }, RESUME_ID);
}

test.describe("M3 F05：性能预算测量", () => {
  test("DOM 预览更新 P95（输入 → 预览提交）", async ({ page }) => {
    await seedComplexResume(page);
    await page.goto(`/app/resumes/${RESUME_ID}/edit`);
    const summary = page.getByRole("group", { name: "简历内容编辑" }).getByRole("textbox", { name: "个人总结", exact: true });
    await expect(summary).toBeVisible({ timeout: 20000 });
    const previewRegion = page.getByRole("region", { name: "实时预览滚动区" });
    await expect(previewRegion).toContainText("性能测试用户", { timeout: 20000 });

    // 页面内测量：MutationObserver 观测预览提交，排除测试 IPC。
    const samples: number[] = await page.evaluate(async () => {
      const region = document.querySelector('[aria-label="实时预览滚动区"]');
      const label = [...document.querySelectorAll("label")].find((el) =>
        el.textContent?.trim().startsWith("个人总结"),
      );
      const field = (label?.control ?? null) as HTMLTextAreaElement | HTMLInputElement | null;
      if (!region || !field) throw new Error("preview region or field missing");
      const results: number[] = [];
      for (let i = 0; i < 20; i += 1) {
        const marker = `测量标记${i}-${Math.random().toString(36).slice(2, 8)}`;
        const start = performance.now();
        const elapsed = await new Promise<number>((resolve, reject) => {
          const observer = new MutationObserver(() => {
            if (region.textContent?.includes(marker)) {
              observer.disconnect();
              resolve(performance.now() - start);
            }
          });
          observer.observe(region, { childList: true, subtree: true, characterData: true });
          setTimeout(() => {
            observer.disconnect();
            reject(new Error("preview did not reflect input within 5s"));
          }, 5000);
          // React 受控输入需要 native setter + input 事件
          const proto = field instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, "value")!.set!;
          setter.call(field, marker);
          field.dispatchEvent(new Event("input", { bubbles: true }));
        });
        results.push(elapsed);
      }
      return results;
    });

    const p95 = percentile95(samples);
    console.log(`[perf] dom-preview samples(ms)=${samples.map((v) => v.toFixed(1)).join(",")} p95=${p95.toFixed(1)}`);
    // 硬预算断言（TRD §8.1 常规编辑→预览 ≤100ms，M3-FE-B4 收口）
    expect(p95).toBeLessThanOrEqual(100);
    (globalThis as unknown as { __perfDomP95: number }).__perfDomP95 = p95;
  });

  test("复杂双页 PDF 生成耗时（含字体读取，缓存后）", async ({ page }) => {
    await seedComplexResume(page);
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();

    const samples: number[] = [];
    // 12 次迭代：去首次（字体资产加载）后 warm 样本量 11（M3-FE-B4 样本量收口）。
    // 只断言第一次迭代的真实 download 事件（证明文件链路真实产出）：
    // Chromium 对同一页面约 10 次连续自动下载后开始静默抑制（实测第 11 次
    // download 事件不派发，但应用侧生成与 Blob 触发均已完成），继续逐次等
    // download 会把浏览器节流误判成应用超时。后续迭代以「对话框关闭」为
    // 生成完成信号 —— 生成失败时错误留在对话框内、对话框不会关闭，语义等价。
    for (let i = 0; i < 12; i += 1) {
      await page.getByRole("button", { name: "导出 PDF" }).click();
      const dialog = page.getByRole("dialog");
      const start = Date.now();
      if (i === 0) {
        const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
        await dialog.getByRole("button", { name: /导出$/ }).click();
        await downloadPromise;
      } else {
        await dialog.getByRole("button", { name: /导出$/ }).click();
      }
      // 生成成功才自动关闭对话框；失败则错误展示在对话框内（不会关闭）。
      await expect(dialog).toBeHidden({ timeout: 30000 });
      samples.push(Date.now() - start);
    }
    // 去掉首次（含字体资产加载）后的稳态 P95
    const warm = samples.slice(1);
    const p95 = percentile95(warm);
    console.log(`[perf] pdf-export samples(ms)=${samples.join(",")} warmP95=${p95.toFixed(1)}`);
    // 硬预算断言（TRD §8.1 复杂导出 ≤250ms，M3-FE-B4 收口）
    expect(p95).toBeLessThanOrEqual(250);
    (globalThis as unknown as { __perfPdfP95: number }).__perfPdfP95 = p95;
  });

  test.afterAll(async () => {
    const g = globalThis as unknown as { __perfDomP95?: number; __perfPdfP95?: number };
    const report = {
      measuredAt: new Date().toISOString(),
      environment: "cloud sandbox, headless chromium, production build",
      domPreviewP95Ms: g.__perfDomP95 ?? null,
      pdfExportWarmP95Ms: g.__perfPdfP95 ?? null,
      budgets: { domPreviewP95Ms: 100, complexTwoPagePdfMs: 250 },
    };
    await mkdir("test-results/perf", { recursive: true });
    await writeFile("test-results/perf/m3-perf.json", JSON.stringify(report, null, 2));
    if (process.env.RECORD_EVIDENCE === "1") {
      await mkdir(EVIDENCE_DIR, { recursive: true });
      await writeFile(`${EVIDENCE_DIR}/perf.json`, JSON.stringify(report, null, 2));
    }
  });
});
