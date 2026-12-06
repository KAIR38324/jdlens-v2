/**
 * F09 匹配工作区 E2E（M3）：真实浏览器 + mock-server 冻结 fixtures。
 *
 * 覆盖：
 * 1. 主流程：创建任务 → API-07 报告自动生成 → API-08 建议 → 审核采纳 →
 *    生成定向版本 → 变体预览可打开（api-07/08-stream-complete）；
 * 2. 请求纪律：rewrite 请求携带契约必填 immutableFieldPaths 与 Authorization；
 * 3. 取消：stream-cancelled 保持连接，取消后 stage=cancelled 且刷新可恢复；
 * 4. 部分失败：partial-failed 保留草稿建议，显式转入审核后可采纳提交；
 * 5. 缺 Key：不 seed provider 时如实提示，绝不自动发请求；
 * 6. 列表：阶段徽标 + 删除任务记录。
 *
 * 合成数据约定：种子简历使用冻结 fixture 的固定实体/条目 id，使
 * API-08 fixture 的证据引用可在前端真实解析（E2E 事实防线正路径）。
 */
import { expect, test, type Page } from "@playwright/test";
import { MOCK_SCENARIO_KEY, seedAiProvider } from "./helpers";

const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const WORK_ITEM_ID = "33333333-3333-4333-8333-333333333333";
const EDU_ITEM_ID = "55555555-5555-4555-8555-555555555555";
const SKILL_ITEM_ID = "66666666-6666-4666-8666-666666666666";

async function setScenario(page: Page, scenario: string) {
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key as string, value as string),
    [MOCK_SCENARIO_KEY, scenario],
  );
}

/** 运行中切换场景（addInitScript 只影响下次导航，运行中必须直接写）。 */
async function switchScenario(page: Page, scenario: string) {
  await page.evaluate(
    ([key, value]) => window.localStorage.setItem(key as string, value as string),
    [MOCK_SCENARIO_KEY, scenario],
  );
}

/**
 * 把一份与 API-08 fixture 对齐的合成母版简历直接写入业务库（固定 id，
 * 使 fixture 证据引用可解析）。行格式与 gateway.toRow 一致：实体字段与
 * meta 平铺。
 */
async function seedMatchResume(page: Page) {
  await page.evaluate(
    async ({ resumeId, workItemId, eduItemId, skillItemId }) => {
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
        name: "E2E 合成母版",
        language: "zh-CN",
        targetRoles: ["后端工程师"],
        content: {
          basics: {
            fullName: "测试用户",
            headline: "后端工程师",
            email: "synthetic@example.invalid",
            phone: null,
            location: "上海",
            summary: "专注服务端工程与性能优化。",
            links: [],
          },
          targetRoles: ["后端工程师"],
          work: [
            {
              itemId: workItemId,
              title: "合成科技有限公司",
              subtitle: "后端工程师",
              startDate: { year: 2023, month: 1 },
              endDate: null,
              current: true,
              bullets: ["将批处理耗时从 30 分钟降至 12 分钟"],
              keywords: ["TypeScript"],
              details: {},
            },
          ],
          projects: [],
          education: [
            {
              itemId: eduItemId,
              title: "示例大学",
              subtitle: "计算机科学",
              startDate: { year: 2019, month: 9 },
              endDate: { year: 2023, month: 6 },
              current: false,
              bullets: ["主修数据结构、操作系统"],
              keywords: [],
              details: {},
            },
          ],
          skills: [
            {
              itemId: skillItemId,
              title: "TypeScript",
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
          sectionOrder: ["work", "projects", "education", "skills"],
          hiddenSections: [],
        },
        completeness: 0.8,
        warnings: [],
        lastCheckedAt: null,
        status: "active",
      };
      const row = { ...entity, ...entity.meta };
      // 与 seedAiProvider 同理：Dexie 两阶段迁移完成前 store 可能不存在，
      // 在 open 回调内检查并轮询，避免竞态。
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
    { resumeId: RESUME_ID, workItemId: WORK_ITEM_ID, eduItemId: EDU_ITEM_ID, skillItemId: SKILL_ITEM_ID },
  );
}

async function createJdViaPaste(page: Page): Promise<void> {
  await page.goto("/app/jds/new?tab=paste");
  await page
    .getByLabel(/岗位正文/)
    .fill("后端工程师 合成招聘公司 负责服务端开发，要求性能优化经验与 TypeScript。");
  await page.getByLabel("岗位标题").fill("后端工程师");
  await page.getByLabel("公司").fill("合成招聘公司");
  await page.getByRole("button", { name: "保存 JD" }).click();
  await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
}

/** 创建任务并进入工作区（列表页选择种子简历与最新 JD）。 */
async function createMatchTask(page: Page) {
  await page.goto("/app/match");
  await page.getByLabel("母版简历").selectOption({ label: "E2E 合成母版" });
  await page.getByLabel("目标 JD").selectOption({ label: "后端工程师 @ 合成招聘公司" });
  await page.getByRole("button", { name: "创建并进入工作区" }).click();
  await page.waitForURL(/\/app\/match\/[^/]+$/);
}

test.describe("F09 匹配工作区", () => {
  test("1. 主流程：报告 → 建议 → 采纳 → 定向版本 → 变体预览", async ({ page }) => {
    await page.goto("/app");
    await seedAiProvider(page);
    await seedMatchResume(page);
    await setScenario(page, "api-07-stream-complete");
    await createJdViaPaste(page);
    await createMatchTask(page);

    // 报告自动生成（进入即开始），fixture 分数与能力落位。
    await expect(page.getByLabel("匹配得分")).toHaveText("82", { timeout: 20000 });
    await expect(page.getByText("性能优化").first()).toBeVisible();
    // 证据可解析徽标（fixture basicFit 证据指向种子简历）。
    await expect(page.getByText("✓ /work/0/bullets/0").first()).toBeVisible();

    // 切换到改写流场景，生成建议。
    await switchScenario(page, "api-08-stream-complete");
    const rewriteRequest = page.waitForRequest(
      (req) => req.url().includes("/api/v2/ai/resumes:rewrite") && req.method() === "POST",
    );
    await page.getByRole("button", { name: "生成定向改写建议" }).click();
    const request = await rewriteRequest;

    // 请求纪律：Authorization 携带 Key；strategy.immutableFieldPaths 契约必填。
    expect(request.headers()["authorization"]).toBe("Bearer sk-e2e");
    const body = request.postDataJSON() as {
      input: { strategy: { immutableFieldPaths: string[] } };
    };
    expect(body.input.strategy.immutableFieldPaths).toContain("/basics/fullName");
    expect(body.input.strategy.immutableFieldPaths).toContain("/work/0/title");

    // 审核队列：提案卡片 + 证据已解析。
    await expect(page.getByText("共 1 条建议")).toBeVisible({ timeout: 20000 });
    await expect(page.getByText("优化批处理流程，将耗时从 30 分钟降至 12 分钟。")).toBeVisible();
    await expect(page.getByText("已采纳 0")).toBeVisible();

    // 采纳 → 比较预览出现真实差异。
    await page.getByRole("button", { name: "采纳", exact: true }).click();
    await expect(page.getByText("已采纳 1")).toBeVisible();
    await page.getByRole("button", { name: "预览与母版的差异" }).click();
    await expect(page.getByText("字段级差异（1）")).toBeVisible();
    await page.getByRole("button", { name: "收起比较" }).click();

    // 提交：单事务生成变体，任务进入 completed。
    await page.getByRole("button", { name: "生成定向版本" }).click();
    await expect(page.getByText("定向版本已生成")).toBeVisible({ timeout: 15000 });

    // 变体预览（同一渲染模型服务母版与变体）。
    await page.getByRole("link", { name: "预览 / 导出定向简历" }).click();
    await page.waitForURL(/\/app\/resumes\/[^/]+\/preview/);
    await expect(page.getByText("优化批处理流程，将耗时从 30 分钟降至 12 分钟。").first()).toBeVisible({
      timeout: 15000,
    });
  });

  test("2. 取消：中断后 stage=cancelled，刷新恢复且不自动重放", async ({ page }) => {
    await page.goto("/app");
    await seedAiProvider(page);
    await seedMatchResume(page);
    await setScenario(page, "api-07-stream-complete");
    await createJdViaPaste(page);
    await createMatchTask(page);
    await expect(page.getByLabel("匹配得分")).toHaveText("82", { timeout: 20000 });

    // rewrite 流挂起（cancelled fixture 只发 started/progress 后保持连接）。
    await switchScenario(page, "api-08-stream-cancelled");
    await page.getByRole("button", { name: "生成定向改写建议" }).click();
    await expect(page.getByText("正在生成定向建议")).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "取消" }).click();

    await expect(page.getByText("任务已取消")).toBeVisible({ timeout: 15000 });
    // 刷新恢复：仍是 cancelled，有显式重试入口，绝不自动续跑。
    await page.reload();
    await expect(page.getByText("任务已取消")).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("button", { name: "重新生成建议" })).toBeVisible();
  });

  test("3. 部分失败：草稿建议保留，显式转入审核后可采纳提交", async ({ page }) => {
    await page.goto("/app");
    await seedAiProvider(page);
    await seedMatchResume(page);
    await setScenario(page, "api-07-stream-complete");
    await createJdViaPaste(page);
    await createMatchTask(page);
    await expect(page.getByLabel("匹配得分")).toHaveText("82", { timeout: 20000 });

    await switchScenario(page, "api-08-stream-partial-failed");
    await page.getByRole("button", { name: "生成定向改写建议" }).click();

    // 诚实失败态：错误码 + 缺失范围说明 + 草稿保留入口。
    await expect(page.getByText(/PROVIDER_UNAVAILABLE/)).toBeVisible({ timeout: 20000 });
    await expect(page.getByText(/缺失范围无法确定/)).toBeVisible();
    const promote = page.getByRole("button", { name: /将 1 条已完成草稿转入审核/ });
    await expect(promote).toBeVisible();

    // partial 绝不自动入队：转入前没有审核队列。
    await expect(page.getByText("共 1 条建议")).toHaveCount(0);
    await promote.click();
    await expect(page.getByText("共 1 条建议")).toBeVisible({ timeout: 15000 });

    // 转入的草稿可正常审核并提交。
    await page.getByRole("button", { name: "采纳", exact: true }).click();
    await expect(page.getByText("已采纳 1")).toBeVisible();
    await page.getByRole("button", { name: "生成定向版本" }).click();
    await expect(page.getByText("定向版本已生成")).toBeVisible({ timeout: 15000 });
  });

  test("4. 缺 Key：如实提示且不发任何 AI 请求", async ({ page }) => {
    await page.goto("/app");
    await seedMatchResume(page);
    await setScenario(page, "api-07-stream-complete");
    await createJdViaPaste(page);

    let aiRequests = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/v2/ai/")) aiRequests += 1;
    });
    await createMatchTask(page);
    await expect(page.getByText("AI 未配置")).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("link", { name: "到设置页配置" })).toBeVisible();
    // 报告区呈现手动开始入口而非自动流。
    await page.waitForTimeout(1500);
    expect(aiRequests).toBe(0);
  });

  test("5. 列表：阶段徽标与删除任务记录", async ({ page }) => {
    await page.goto("/app");
    await seedAiProvider(page);
    await seedMatchResume(page);
    await setScenario(page, "api-07-stream-complete");
    await createJdViaPaste(page);
    await createMatchTask(page);
    await expect(page.getByLabel("匹配得分")).toHaveText("82", { timeout: 20000 });

    await page.goto("/app/match");
    await expect(page.getByRole("link", { name: "E2E 合成母版 × 后端工程师 @ 合成招聘公司" })).toBeVisible();
    await expect(page.getByText("生成报告").first()).toBeVisible();

    await page.getByRole("button", { name: "任务操作：E2E 合成母版 × 后端工程师 @ 合成招聘公司" }).click();
    await page.getByRole("button", { name: "删除", exact: true }).click();
    await page.getByRole("button", { name: "确认删除" }).click();
    await expect(page.getByText("已删除匹配任务记录")).toBeVisible();
    await expect(page.getByText("还没有匹配任务")).toBeVisible();
  });
});
