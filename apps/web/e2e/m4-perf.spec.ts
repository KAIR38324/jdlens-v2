/**
 * M4 F10 性能预算证据（确定性测量）+ 四视图截图证据。
 *
 * 预算（M4）：1000 条投递本地查询 + 渲染 ≤ 200ms（P95）。
 * 方法：种子 1000 条合法 Application（+ 每行 1 条 created 事件）写入
 * IndexedDB（种子不计入测量）；页面内用 performance.now() 计时 —
 * 从向搜索框派发 input 事件（React 受控输入走 native setter）起，到
 * MutationObserver 观测到「共 N 条」计数变化、并再等两帧（渲染提交）止。
 * 20 次迭代交替两个筛选词（1000 ↔ 100 条结果），取 mean / P95
 * （排序后 ceil(0.95*n)-1 下标）。
 *
 * 结果写入 test-results/perf/m4-perf.json，并同步写入
 * e2e/evidence/m4-frontend/perf.json（写域限制要求证据留在 apps/web 下），
 * 同目录附表格/看板/统计三视图截图。
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { cpus } from "node:os";

const EVIDENCE_DIR = "e2e/evidence/m4-frontend";
const PERF_BUDGET_MS = 200;
const ITERATIONS = 20;

function percentile95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)]!;
}

/** 1000 条合法 Application + 1000 条 created 事件，单事务批量写入。 */
async function seedThousandApplications(page: Page) {
  await page.goto("/app");
  await page.evaluate(async () => {
    const now = new Date().toISOString();
    const statuses = ["applied", "interview", "saved", "assessment"] as const;
    const appRows: Record<string, unknown>[] = [];
    const eventRows: Record<string, unknown>[] = [];
    for (let i = 0; i < 1000; i += 1) {
      const id = `c0000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
      const eventId = `c0000000-1000-4000-8000-${String(i).padStart(12, "0")}`;
      const status = statuses[i % statuses.length]!;
      const event = {
        meta: { id: eventId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
        applicationId: id,
        type: "created",
        occurredAt: now,
        title: "创建投递",
        note: "",
        fromStatus: null,
        toStatus: status,
        source: "manual",
      };
      const entity = {
        meta: { id, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
        company: `E2E-公司-${i % 10}`,
        position: `岗位-${i % 25}`,
        location: null,
        salary: null,
        source: i % 3 === 0 ? "BOSS直聘" : null,
        url: null,
        jdId: null,
        resumeVariantId: null,
        linkedAssetSnapshots: [],
        status,
        appliedAt: now,
        nextStepAt: null,
        nextStepType: null,
        priority: "unknown",
        contactName: null,
        contactRole: null,
        contactInfo: null,
        notes: "",
        tags: [],
        customFields: {},
        events: [event],
      };
      appRows.push({ ...entity, ...entity.meta });
      eventRows.push({ ...event, ...event.meta });
    }
    const deadline = Date.now() + 30000;
    for (;;) {
      const status = await new Promise<"done" | "retry">((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("applications") || !db.objectStoreNames.contains("applicationEvents")) {
            db.close();
            resolve("retry");
            return;
          }
          const tx = db.transaction(["applications", "applicationEvents"], "readwrite");
          const apps = tx.objectStore("applications");
          const events = tx.objectStore("applicationEvents");
          for (const row of appRows) apps.put(row);
          for (const row of eventRows) events.put(row);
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
      if (Date.now() > deadline) throw new Error("applications store never appeared");
      await new Promise((r) => setTimeout(r, 100));
    }
  });
}

test.describe("M4 F10：性能预算测量与视图证据", () => {
  let chromiumVersion = "unknown";
  let samples: number[] = [];

  test("1000 条投递 筛选查询+渲染 P95（页面内测量）", async ({ page }) => {
    chromiumVersion = page.context().browser()?.version() ?? "unknown";
    await seedThousandApplications(page);
    await page.goto("/app/applications");
    const count = page.getByRole("status").filter({ hasText: /^共 1000 条$/ });
    await expect(count).toBeVisible({ timeout: 30000 });

    samples = await count.evaluate(async (countEl, iterations) => {
      const input = document.querySelector<HTMLInputElement>('input[aria-label="搜索投递"]');
      const table = document.querySelector('[role="table"][aria-label="投递表格"]');
      if (!input || !table) {
        throw new Error("search input or table missing");
      }
      const results: number[] = [];
      // 交替："" (1000 条) ↔ "E2E-公司-5" (100 条)。
      const terms = ["E2E-公司-5", ""];
      const expectedCounts = [100, 1000];
      for (let i = 0; i < iterations; i += 1) {
        const term = terms[i % 2]!;
        const expected = `共 ${expectedCounts[i % 2]} 条`;
        const start = performance.now();
        const elapsed = await new Promise<number>((resolve, reject) => {
          const observer = new MutationObserver(() => {
            if (countEl.textContent?.trim() === expected) {
              observer.disconnect();
              // 计数已提交；再等两帧，让虚拟行渲染完成后计时停止。
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve(performance.now() - start)),
              );
            }
          });
          observer.observe(countEl, { childList: true, subtree: true, characterData: true });
          setTimeout(() => {
            observer.disconnect();
            reject(new Error(`filter render did not settle within 10s (iteration ${i})`));
          }, 10000);
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
          setter.call(input, term);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        results.push(elapsed);
      }
      return results;
    }, ITERATIONS);

    const p95 = percentile95(samples);
    const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    console.log(
      `[perf] applications-1000 filter+render samples(ms)=${samples.map((v) => v.toFixed(1)).join(",")} mean=${mean.toFixed(1)} p95=${p95.toFixed(1)}`,
    );
    // 里程碑硬预算：1000 条本地查询+渲染 P95 ≤ 200ms。
    expect(p95).toBeLessThanOrEqual(PERF_BUDGET_MS);
  });

  test("四视图截图证据（表格/看板/统计）", async ({ page }) => {
    await seedThousandApplications(page);
    await page.goto("/app/applications");
    await expect(page.getByText("共 1000 条", { exact: true })).toBeVisible({ timeout: 30000 });
    await mkdir(EVIDENCE_DIR, { recursive: true });
    await page.screenshot({ path: `${EVIDENCE_DIR}/view-table.png`, fullPage: false });

    await page.getByRole("tab", { name: "看板" }).click();
    await expect(page.getByText(/共 1000 条 · 拖拽/)).toBeVisible();
    await page.screenshot({ path: `${EVIDENCE_DIR}/view-board.png`, fullPage: false });

    await page.getByRole("tab", { name: "统计" }).click();
    await expect(page.getByRole("region", { name: "投递漏斗" })).toBeVisible();
    await page.screenshot({ path: `${EVIDENCE_DIR}/view-statistics.png`, fullPage: false });
    const trend = page.getByRole("img", { name: /^近 12 周趋势/ });
    for (const width of [320, 390, 414, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(trend).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `statistics at ${width}px`).toBeLessThanOrEqual(0);
      const weeks = trend.locator(":scope > div");
      await expect(weeks).toHaveCount(12);
      const bars = await weeks.locator(":scope > div").evaluateAll(nodes =>
        nodes.map(node => {
          const { left, right, height } = node.getBoundingClientRect();
          return { left, right, height };
        }),
      );
      expect(bars).toHaveLength(36);
      expect(bars.every(({ left, right }, i) => right > left && (i === 0 || left >= bars[i - 1]!.right)),
        `weekly bars at ${width}px`).toBe(true);
      // The seed puts all applications in the current week, in the first of its three bars.
      expect(bars.at(-3)!.height).toBeGreaterThan(0);
    }
  });

  test.afterAll(async () => {
    const p95 = samples.length > 0 ? percentile95(samples) : null;
    const mean =
      samples.length > 0 ? samples.reduce((sum, value) => sum + value, 0) / samples.length : null;
    const report = {
      measuredAt: new Date().toISOString(),
      milestone: "M4",
      budget: {
        description: "1000 条投递本地查询+渲染 ≤ 200ms（P95）",
        p95Ms: PERF_BUDGET_MS,
      },
      method:
        "页面内测量：performance.now() 起始于向搜索框派发受控 input 事件，终止于 MutationObserver 观测到『共 N 条』计数变化后再等两个 requestAnimationFrame（渲染提交）；20 次迭代交替筛选词（1000 ↔ 100 条结果）；种子写入不计入测量。",
      sampleCount: samples.length,
      samplesMs: samples.map((value) => Number(value.toFixed(2))),
      meanMs: mean === null ? null : Number(mean.toFixed(2)),
      p95Ms: p95 === null ? null : Number(p95.toFixed(2)),
      budgetMet: p95 !== null && p95 <= PERF_BUDGET_MS,
      environment: {
        browser: `chromium ${chromiumVersion}`,
        headless: true,
        cpuCount: cpus().length,
        platform: process.platform,
        build: "next start (production)",
      },
    };
    await mkdir("test-results/perf", { recursive: true });
    await writeFile("test-results/perf/m4-perf.json", JSON.stringify(report, null, 2));
    await mkdir(EVIDENCE_DIR, { recursive: true });
    await writeFile(`${EVIDENCE_DIR}/perf.json`, JSON.stringify(report, null, 2));
  });
});
