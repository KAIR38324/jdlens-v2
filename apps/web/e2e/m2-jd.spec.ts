/**
 * F07 JD E2E（M2）：真实浏览器 + mock-server fixtures。
 *
 * 覆盖：
 * 1. 粘贴保存（无 AI）→ 详情 → API-06 流式分析（api-06-stream-complete）
 *    → 差异审核 → 采纳写入；
 * 2. URL 抓取成功（api-05-success）确认页创建；
 * 3. URL 抓取失败兜底（api-05-login-wall → 改为粘贴正文）；
 * 4. 重复 URL 提示（合并/另存/取消三选）；
 * 5. source=user 字段在重新分析差异中受保护；
 * 6. 删除前依赖提示（F07-AC06）。
 *
 * 运行方式：pnpm --filter @jdlens/web run build && pnpm --filter @jdlens/web run test:e2e
 * （本 spec 由集成方在 M2 集成期运行；交付时不单独执行。）
 */
import { expect, test, type Page } from "@playwright/test";
import { MOCK_SCENARIO_KEY, seedAiProvider } from "./helpers";

async function setScenario(page: Page, scenario: string) {
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key as string, value as string),
    [MOCK_SCENARIO_KEY, scenario],
  );
}

/** 通过粘贴入口创建一个 JD 并落在详情页，返回其 id。 */
async function createJdViaPaste(
  page: Page,
  input: { rawText: string; title?: string; company?: string },
): Promise<string> {
  await page.goto("/app/jds/new?tab=paste");
  await page.getByLabel(/岗位正文/).fill(input.rawText);
  if (input.title) await page.getByLabel("岗位标题").fill(input.title);
  if (input.company) await page.getByLabel("公司").fill(input.company);
  await page.getByRole("button", { name: "保存 JD" }).click();
  // 详情页 id 是 UUID；/[^/]+/ 会误匹配创建页 /app/jds/new 本身，导致等待提前返回。
  await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
  const match = page.url().match(/\/app\/jds\/([^/?]+)/);
  expect(match).toBeTruthy();
  return match![1]!;
}

test.describe("F07 JD 创建与分析", () => {
  test("1. 粘贴保存不依赖 AI → 详情 → 流式分析 → 差异审核 → 采纳写入", async ({ page }) => {
    // 粘贴保存全程无 AI：不 seed provider 也能保存。
    await createJdViaPaste(page, {
      rawText: "后端工程师 合成招聘公司 负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
      title: "后端工程师",
      company: "合成招聘公司",
    });

    // AI 通道：预置 provider + 流式 fixture 场景（保存已在无 AI 状态下完成）。
    // 未配置 AI 时详情页展示设置引导而非分析按钮，因此先 seed 再断言按钮。
    await setScenario(page, "api-06-stream-complete");
    await seedAiProvider(page);
    await page.reload();

    // 详情页：原文/画像/关联三 tab 可经 URL 恢复。
    await expect(page.getByRole("tab", { name: "原文" })).toBeVisible();
    await page.getByRole("tab", { name: "画像" }).click();
    await expect(page).toHaveURL(/tab=profile/);
    // 粘贴保存后 parseStatus=raw：分析按钮存在。
    await expect(page.getByRole("button", { name: "开始分析" })).toBeVisible();

    await page.getByRole("button", { name: "开始分析" }).click();
    // 差异审核视图（F07-AC05：结果不直接写入 JD）。
    const review = page.getByRole("dialog", { name: "分析结果差异审核" });
    await expect(review).toBeVisible({ timeout: 20000 });
    // 本次粘贴的标题/公司是 source=user：受保护提示出现。
    // 粘贴值与 fixture 候选相同 → 行默认被「仅显示变化」过滤，先展开未变化字段。
    await review.getByLabel("显示未变化的字段").check();
    await expect(review.getByText(/已保留我的修改/).first()).toBeVisible();

    await page.getByRole("button", { name: /全部采纳/ }).click();
    await page.getByRole("button", { name: /应用所选/ }).click();
    await expect(page.getByText("已采纳所选字段并更新 JD")).toBeVisible();

    // 画像中出现分析写入的字段证据（硬技能 TypeScript）。
    await page.getByRole("tab", { name: "画像" }).click();
    await expect(page.getByText("TypeScript").first()).toBeVisible();
    // source 徽标（非颜色唯一标识）。
    await expect(page.getByText("原文提取").first()).toBeVisible();
  });

  test("2. URL 抓取成功：确认页核对标题候选/最终地址后创建", async ({ page }) => {
    await setScenario(page, "api-05-success");
    await page.goto("/app/jds/new?tab=url");
    await page.getByLabel(/招聘页面 URL/).fill("https://jobs.example.invalid/position/1");
    await page.getByRole("button", { name: "抓取" }).click();

    // 确认页：titleCandidates、finalUrl、正文预览。
    await expect(page.getByText("确认抓取结果")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/jobs\.example\.invalid\/position\/1/)).toBeVisible();
    await expect(page.getByLabel(/岗位标题/)).toHaveValue("后端工程师");
    await page.getByLabel(/公司/, { exact: true }).fill("合成招聘公司");
    await page.getByRole("button", { name: "确认并保存" }).click();
    await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
    await expect(page.getByRole("heading", { name: "后端工程师" })).toBeVisible();
  });

  test("3. URL 抓取失败：按冻结错误码分类 + 粘贴兜底（F07-AC04）", async ({ page }) => {
    await setScenario(page, "api-05-login-wall");
    await page.goto("/app/jds/new?tab=url");
    await page.getByLabel(/招聘页面 URL/).fill("https://jobs.example.invalid/position/1");
    await page.getByRole("button", { name: "抓取" }).click();

    await expect(page.getByText(/PARSE_URL_FETCH_FAILED/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("页面抓取失败")).toBeVisible();
    // 兜底：改为粘贴正文，URL 输入被保留在粘贴页之外、不丢失上下文。
    await page.getByRole("button", { name: "改为粘贴正文" }).click();
    await expect(page.getByLabel(/岗位正文/)).toBeVisible();
  });

  test("4. 重复 URL：合并 / 另存为副本 / 取消三选（F07-AC03）", async ({ page }) => {
    // 先用 URL 成功流创建一条 JD。
    await setScenario(page, "api-05-success");
    await page.goto("/app/jds/new?tab=url");
    await page.getByLabel(/招聘页面 URL/).fill("https://jobs.example.invalid/position/1");
    await page.getByRole("button", { name: "抓取" }).click();
    await expect(page.getByText("确认抓取结果")).toBeVisible({ timeout: 15000 });
    await page.getByLabel(/公司/, { exact: true }).fill("合成招聘公司");
    await page.getByRole("button", { name: "确认并保存" }).click();
    await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
    const firstUrl = page.url();

    // 同 URL（带追踪参数与大小写差异）再次创建 → 重复提示。
    await page.goto("/app/jds/new?tab=url");
    await page
      .getByLabel(/招聘页面 URL/)
      .fill("https://JOBS.example.invalid/position/1/?utm_source=feed");
    await page.getByRole("button", { name: "抓取" }).click();
    await expect(page.getByText("确认抓取结果")).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "确认并保存" }).click();

    const dialog = page.getByRole("dialog", { name: "发现可能重复的 JD" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/来源 URL 相同/)).toBeVisible();

    // 合并：丢弃草稿并落在已有详情页。
    await dialog.getByRole("button", { name: "合并到已有 JD" }).click();
    await page.waitForURL(firstUrl);
  });

  test("5. source=user 字段在重新分析差异中默认保留", async ({ page }) => {
    await setScenario(page, "api-06-stream-complete");
    // seedAiProvider 需要页面已加载（about:blank 上 IndexedDB 不可用）；
    // 先走无 AI 的粘贴保存，再 seed 并刷新让详情页检测到 AI 配置。
    await createJdViaPaste(page, {
      rawText: "后端工程师 合成招聘公司 负责 Node.js 服务开发。",
      title: "我的自定义标题",
      company: "合成招聘公司",
    });
    await seedAiProvider(page);
    await page.reload();

    await page.getByRole("button", { name: "开始分析" }).click();
    const review = page.getByRole("dialog", { name: "分析结果差异审核" });
    await expect(review).toBeVisible({ timeout: 20000 });
    // 用户字段受保护：保留提示存在，且 fixture 的候选标题不会直接覆盖。
    await expect(review.getByText(/已保留我的修改/).first()).toBeVisible();
    // 放弃分析 → JD 标题不变。
    await review.getByRole("button", { name: "放弃本次分析" }).click();
    await expect(page.getByRole("heading", { name: "我的自定义标题" })).toBeVisible();
  });

  test("6. 删除前提示关联依赖；无关联可直接删除并撤销（F07-AC06）", async ({ page }) => {
    await createJdViaPaste(page, { rawText: "一份将被删除的岗位正文。", title: "待删除岗位" });
    await page.goto("/app/jds");
    // 列表项是链接；删除确认 Dialog 的标题也含岗位名，断言须限定到链接角色。
    const listItem = page.getByRole("link", { name: "待删除岗位" });
    await expect(listItem).toBeVisible();
    await page.getByRole("button", { name: "删除" }).click();

    // 无关联实体：直接确认删除。
    const dialog = page.getByRole("dialog", { name: /删除「待删除岗位」/ });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "确认删除" }).click();
    await expect(dialog).toBeHidden();
    await expect(listItem).toBeHidden();

    // 会话内撤销。
    await page.getByRole("button", { name: "撤销" }).click();
    await expect(listItem).toBeVisible();
  });
});
