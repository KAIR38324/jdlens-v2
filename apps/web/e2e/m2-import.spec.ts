import { expect, test, type Page } from "@playwright/test";
import { MOCK_SCENARIO_KEY, seedAiProvider } from "./helpers";

/**
 * F03 PDF/DOCX 导入校对 E2E（M2）。全部走真实 mock-server：
 * localStorage `jdlens.mockScenario` → X-Mock-Scenario 头逐请求选择场景，
 * 因此多阶段场景切换在两次请求之间通过 page.evaluate 完成。
 *
 * 注意：单个 scenario id 只服务其 capability 的路由；API-03 与 API-04
 * 必须分别设置。首个 AI 结构化请求若仍携带 api-03-* 场景会确定性地失败，
 * 本规格利用这一点先走失败态再重试（同时覆盖重试路径），保证无竞态。
 */

const PDF_FILE = {
  name: "resume.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"),
};

async function setScenario(page: Page, scenario: string) {
  await page.evaluate(
    ([key, value]) => window.localStorage.setItem(key as string, value as string),
    [MOCK_SCENARIO_KEY, scenario],
  );
}

async function selectFileAndStart(page: Page) {
  await page.locator('input[type="file"]').setInputFiles(PDF_FILE);
  await page.getByRole("button", { name: "开始解析" }).click();
}

/** 读取 business IndexedDB 中 resumes / taskStates 数量与导入任务状态。 */
async function readBusinessState(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{ resumeCount: number; importTaskStatuses: string[] }>(
        (resolve, reject) => {
          const tx = db.transaction(["resumes", "taskStates"], "readonly");
          const resumesReq = tx.objectStore("resumes").count();
          const tasksReq = tx.objectStore("taskStates").getAll();
          let resumeCount = 0;
          let rows: { kind: string; status: string }[] = [];
          resumesReq.onsuccess = () => {
            resumeCount = resumesReq.result;
          };
          tasksReq.onsuccess = () => {
            rows = tasksReq.result as { kind: string; status: string }[];
          };
          tx.oncomplete = () =>
            resolve({
              resumeCount,
              importTaskStatuses: rows.filter((r) => r.kind === "importTask").map((r) => r.status),
            });
          tx.onerror = () => reject(tx.error);
        },
      );
    } finally {
      db.close();
    }
  });
}

test.describe("F03 文件导入", () => {
  test("1. 合法导入全流程：API-03 解析 + API-04 流式结构化 + 校对提交建档（F03-AC01）", async ({ page }, testInfo) => {
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-03-success"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app");
    await expect(page.getByRole("link", { name: "新建母版简历" })).toBeVisible();
    await page.getByRole("link", { name: "导入文件", exact: true }).click();
    await page.waitForURL("**/app/resumes/import");
    await seedAiProvider(page);
    await page.reload();

    await selectFileAndStart(page);
    // 首个结构化请求仍携带 api-03-success（capability 不匹配 → 确定性失败），
    // 切到流式成功场景后重试（同时覆盖 F03 的重试路径）。
    await expect(page.getByRole("button", { name: "重试 AI 结构化" })).toBeVisible({ timeout: 15000 });
    await setScenario(page, "api-04-stream-complete");
    await page.getByRole("button", { name: "重试 AI 结构化" }).click();

    // completed.data 校验通过后进入校对：AI 草稿填充、原文块展示
    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible({ timeout: 15000 });
    await expect(page.getByLabel(/姓名/)).toHaveValue("林示例");
    const source = page.locator("details").filter({ has: page.getByText("查看原文", { exact: true }) }).first();
    await expect(source).not.toHaveAttribute("open", "");
    await expect(page.getByLabel("解析原文", { exact: true })).toHaveCount(0);
    await page.getByText("查看原文", { exact: true }).click();
    await expect(page.getByText("林示例 后端工程师 TypeScript")).toBeVisible();
    const template = page.getByRole("region", { name: "母版内容" });
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(source).toBeInViewport();
    const sourceBox = (await source.boundingBox())!;
    expect(sourceBox.x + sourceBox.width).toBeLessThan((await template.boundingBox())!.x);
    await page.getByText("查看原文", { exact: true }).click();
    await expect(source).not.toHaveAttribute("open", "");
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await template.evaluate(element => ({ width: element.getBoundingClientRect().width, parentWidth: element.parentElement!.getBoundingClientRect().width, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 }));
      expect(layout.width).toBeGreaterThan(layout.parentWidth * 0.95);
      expect(layout.overflow).toBe(false);
      await page.screenshot({ path: testInfo.outputPath(`import-review-${width}.png`) });
    }

    // 提交建档：单事务创建唯一母版并跳转编辑器
    await page.getByRole("button", { name: "确认并创建母版" }).click();
    await page.waitForURL(/\/app\/resumes\/[^/]+\/edit/, { timeout: 15000 });
    const state = await readBusinessState(page);
    expect(state.resumeCount).toBe(1);
    expect(state.importTaskStatuses).toContain("committed");
  });

  test("2. AI 结构化失败保留原文，可转人工归类（F03 异常路径）", async ({ page }) => {
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-03-success"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app/resumes/import");
    await seedAiProvider(page);
    await page.reload();

    await selectFileAndStart(page);
    await expect(page.getByRole("button", { name: "重试 AI 结构化" })).toBeVisible({ timeout: 15000 });
    await setScenario(page, "api-04-retryable-error");
    await page.getByRole("button", { name: "重试 AI 结构化" }).click();

    // PROVIDER_UNAVAILABLE：错误可见，原文保留
    await expect(page.getByText(/AI 提供方暂时不可用/)).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "进入人工归类（保留原文）" }).click();
    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible();
    await page.getByText("查看原文", { exact: true }).click();
    // 原文按需展开，仍完整保留。
    await expect(
      page.getByLabel("解析原文", { exact: true }).getByText("林示例 后端工程师 TypeScript"),
    ).toBeVisible();
    // 全部原文块进入待归类片段，不静默丢失
    await expect(page.getByText(/待补充内容（1，待处理 1）/)).toBeVisible();
  });

  test("3. 取消导入：不创建实体、任务行 cancelled（F03-AC05）", async ({ page }) => {
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-03-success"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app/resumes/import");
    // 不预置 AI provider：解析后直接进入人工归类
    await selectFileAndStart(page);
    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible({ timeout: 15000 });

    await page.getByRole("button", { name: "取消导入" }).click();
    await page.getByRole("button", { name: "确认取消导入" }).click();
    await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();

    const state = await readBusinessState(page);
    expect(state.resumeCount).toBe(0);
    expect(state.importTaskStatuses).toEqual(["cancelled"]);
  });

  test("4. 错误态互不相同：加密 / 扫描无文本 / 伪装签名（F03-AC06）", async ({ page }) => {
    const cases = [
      { scenario: "api-03-encrypted", copy: /文件已加密，无法读取/ },
      { scenario: "api-03-scanned-no-text", copy: /未检测到可提取文本/ },
      { scenario: "api-03-spoofed-mime", copy: /文件内容与声明的类型不一致/ },
    ] as const;
    for (const { scenario, copy } of cases) {
      await page.addInitScript(
        ([key, value]) => window.localStorage.setItem(key as string, value as string),
        [MOCK_SCENARIO_KEY, scenario],
      );
      await page.goto("/app/resumes/import");
      // 每个用例开始前丢弃可能的未完成任务
      const dialog = page.getByRole("dialog");
      if (await dialog.isVisible().catch(() => false)) {
        await page.getByRole("button", { name: "丢弃任务" }).click();
      }
      await selectFileAndStart(page);
      await expect(page.getByText(copy)).toBeVisible({ timeout: 15000 });
      // 失败态可恢复：重新选择文件回到选择界面，且不创建实体
      await page.getByRole("button", { name: "重新选择文件" }).click();
      await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
      const state = await readBusinessState(page);
      expect(state.resumeCount).toBe(0);
    }
  });

  test("5. 超过 10MB 客户端预检直接拒绝，不发送解析请求（F03-AC06）", async ({ page }) => {
    let parseRequested = false;
    page.on("request", (request) => {
      if (request.url().includes("/api/v2/files/resumes:parse")) parseRequested = true;
    });
    await page.goto("/app/resumes/import");
    const oversized = Buffer.alloc(10 * 1024 * 1024 + 1, 0x20);
    await page.locator('input[type="file"]').setInputFiles({
      name: "big.pdf",
      mimeType: "application/pdf",
      buffer: oversized,
    });
    await expect(page.getByText(/文件超过大小上限/)).toBeVisible();
    await expect(page.getByText(/VALIDATION_PAYLOAD_TOO_LARGE/)).toBeVisible();
    expect(parseRequested).toBe(false);
    const state = await readBusinessState(page);
    expect(state.resumeCount).toBe(0);
  });

  test("6. 刷新恢复：reviewing 阶段从持久化数据恢复，无需原始文件", async ({ page }) => {
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-03-success"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app/resumes/import");
    await selectFileAndStart(page);
    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible({ timeout: 15000 });

    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("resume.pdf");
    await page.getByRole("button", { name: "继续上次导入" }).click();
    // 不再请求解析，直接从 parseResult/reviewDraft 恢复
    await expect(page.getByRole("heading", { name: "完善母版" })).toBeVisible();
    await page.getByText("查看原文", { exact: true }).click();
    // 原文按需展开，仍完整保留。
    await expect(
      page.getByLabel("解析原文", { exact: true }).getByText("林示例 后端工程师 TypeScript"),
    ).toBeVisible();
    await expect(page.getByLabel(/母版名称/)).toHaveValue("resume");
  });
});
