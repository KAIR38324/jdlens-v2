import { expect, test, type Page } from "@playwright/test";
import { MOCK_SCENARIO_KEY, seedAiProvider, watchConsoleErrors } from "./helpers";

/**
 * M2 F12 AI 设置端到端：五类 Provider 的保存 / 连接测试 / 默认切换 / 删除
 * 默认流程 / Key 零泄漏。连接测试走 mock server（api-01-success 场景），
 * 场景选择经 localStorage → X-Mock-Scenario 头（与 M1 e2e 相同机制）。
 *
 * 注意：本 spec 由集成方在门禁中运行；功能 agent 不直接执行 Playwright。
 */

const KIMI_KEY = "sk-e2e-kimi-secret-key";

async function selectMockScenario(page: Page, scenario: string) {
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key as string, value as string);
    },
    [MOCK_SCENARIO_KEY, scenario],
  );
}

/** 断言完整 Key 不出现在页面内容、地址栏与 localStorage（F12-AC03）。 */
async function expectKeyZeroLeak(page: Page, key: string) {
  await expect(page.getByText(key)).toHaveCount(0);
  expect(page.url()).not.toContain(key);
  const stored = await page.evaluate(() => JSON.stringify(window.localStorage));
  expect(stored).not.toContain(key);
  const html = await page.content();
  expect(html).not.toContain(key);
}

test.describe("M2 F12 AI 设置与运行诊断", () => {
  test("未配置状态如实说明，AI 状态指示链接到设置页", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByRole("link", { name: /AI：未配置/ })).toBeVisible();
    await page.goto("/app/settings");
    // 页首说明文案同样含「未配置 AI」子串，此处精确匹配空态提示条标签
    await expect(page.getByText("未配置 AI", { exact: true })).toBeVisible();
    await expect(page.getByText(/不影响任何手工流程/)).toBeVisible();
  });

  test("保存 Kimi 配置 → 掩码展示 → 连接测试成功 → 能力写回", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    await selectMockScenario(page, "api-01-success");
    await page.goto("/app/settings");

    await page.getByRole("button", { name: "新增配置" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Kimi（月之暗面）" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/模型 ID/).fill("kimi-k2-0711-preview");
    await dialog.getByLabel(/API Key/).fill(KIMI_KEY);
    await dialog.getByRole("button", { name: "保存并测试连接" }).click();

    await expect(dialog.getByText("连接成功")).toBeVisible();
    await expect(dialog.getByText(/延迟 \d+ms/)).toBeVisible();
    await dialog.getByRole("button", { name: "保存", exact: true }).click();

    // 列表只显示掩码与更新时间，完整 Key 不出现在任何位置
    // （对话框关闭前其「已保存 Key」说明同样含掩码 —— 掩码断言限定在列表卡片内，
    //  消除开关对话框的时序竞态；零泄漏断言仍是全页面范围）
    const kimiListItem = page.getByRole("listitem").filter({ hasText: "kimi-k2-0711-preview" });
    await expect(kimiListItem.getByText(/••••/)).toBeVisible();
    await expectKeyZeroLeak(page, KIMI_KEY);
    // 侧栏 AI 状态指示显示默认配置名
    await expect(page.getByRole("link", { name: /AI：Kimi/ })).toBeVisible();
    expect(consoleWatch.errors).toEqual([]);
  });

  test("全局唯一默认：第二个配置设为默认后第一个降级；删除默认需选替代", async ({
    page,
  }) => {
    await selectMockScenario(page, "api-01-success");
    await page.goto("/app/settings");
    await seedAiProvider(page);
    await page.reload();

    // 已有 E2E Mock Provider（默认）；再新建一个 Kimi 配置
    await page.getByRole("button", { name: "新增配置" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Kimi（月之暗面）" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/模型 ID/).fill("kimi-k2-0711-preview");
    await dialog.getByLabel(/API Key/).fill(KIMI_KEY);
    await dialog.getByRole("button", { name: "保存", exact: true }).click();

    // 将 Kimi 设为默认 → Mock Provider 降级
    const kimiCard = page.getByRole("listitem").filter({ hasText: "kimi-k2-0711-preview" });
    await kimiCard.getByRole("button", { name: /^配置操作：/ }).click();
    await kimiCard.getByRole("button", { name: "设为默认" }).click();
    await expect(kimiCard.getByText("默认")).toBeVisible();
    // getByText 为子串匹配：「设为默认」按钮与 toast 也含「默认」，
    // 全局唯一默认的判定目标是徽章本身，故精确匹配
    await expect(page.getByText("默认", { exact: true })).toHaveCount(1);

    // 删除默认（Kimi）：必须选择替代或明确进入未配置
    await kimiCard.getByRole("button", { name: /^配置操作：/ }).click();
    await kimiCard.getByRole("button", { name: "删除" }).click();
    const deleteDialog = page.getByRole("dialog");
    await expect(deleteDialog.getByText(/删除前请选择替代默认/)).toBeVisible();
    await deleteDialog.getByRole("button", { name: "确认删除" }).click();
    await expect(
      deleteDialog.getByText(/请选择替代默认配置，或明确选择进入未配置状态/),
    ).toBeVisible();
    await deleteDialog.getByLabel(/E2E Mock Provider/).check();
    await deleteDialog.getByRole("button", { name: "确认删除" }).click();

    // Mock Provider 重新成为默认，Kimi 消失，Key 零泄漏
    await expect(page.getByText("kimi-k2-0711-preview")).toHaveCount(0);
    await expect(page.getByText("默认", { exact: true })).toHaveCount(1);
    await expectKeyZeroLeak(page, KIMI_KEY);
  });

  test("连接测试失败按冻结错误码给出诊断（api-01-retryable-error → 503）", async ({ page }) => {
    await selectMockScenario(page, "api-01-retryable-error");
    await page.goto("/app/settings");
    await seedAiProvider(page);
    await page.reload();

    await page.getByRole("button", { name: /^配置操作：/ }).click();
    await page.getByRole("button", { name: "连接测试" }).click();
    // 503 → PROVIDER_UNAVAILABLE 或等价 retryable 诊断，且含下一步动作
    // Next App Router 的路由播报器也是 role="alert"（shadow DOM），
    // 按 M1 惯例用内容过滤定位到诊断条
    const alert = page.getByRole("alert").filter({ hasText: /下一步/ });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/下一步/);
    // Key 不出现在错误详情
    await expectKeyZeroLeak(page, "sk-e2e");
  });

  test("非法协议端点在本地阻断，不发出请求", async ({ page }) => {
    await page.goto("/app/settings");
    await page.getByRole("button", { name: "新增配置" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "自定义（OpenAI 兼容端点）" })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/配置名称/).fill("不安全端点");
    await dialog.getByLabel(/Base URL/).fill("http://api.evil.example.com/v1");
    await dialog.getByLabel(/模型 ID/).fill("evil-model");
    await dialog.getByLabel(/API Key/).fill(KIMI_KEY);
    await dialog.getByRole("button", { name: "保存", exact: true }).click();

    await expect(dialog.getByText(/SECURITY_ENDPOINT_BLOCKED/)).toBeVisible();
    await expect(page.getByText("不安全端点")).toHaveCount(0);
    await expectKeyZeroLeak(page, KIMI_KEY);
  });

  test("窄屏配置弹窗保留操作区、字段滚动和键盘返回焦点", async ({ page }) => {
    await page.goto("/app/settings");
    await seedAiProvider(page);
    await page.reload();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: width === 320 ? 670 : 844 });
      const edit = page.getByRole("button", { name: "编辑", exact: true });
      await expect(edit).toBeVisible();
      await edit.focus();
      await edit.click();
      const dialog = page.getByRole("dialog", { name: "编辑配置" });
      await expect(dialog).toBeVisible();
      for (const name of ["取消", "保存并测试连接", "保存"]) {
        const button = dialog.getByRole("button", { name, exact: true });
        const box = await button.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y + box!.height).toBeLessThanOrEqual(width === 320 ? 670 : 844);
      }
      const fields = dialog.locator(".jd-provider-dialog").locator("..");
      if (width === 320) {
        const result = await fields.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
          return { scrollHeight: element.scrollHeight, clientHeight: element.clientHeight, scrollTop: element.scrollTop };
        });
        expect(result.scrollHeight).toBeGreaterThan(result.clientHeight);
        expect(result.scrollTop).toBeGreaterThan(0);
      }
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(edit).toBeFocused();
    }
  });
});
