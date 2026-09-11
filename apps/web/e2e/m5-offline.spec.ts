/**
 * F14 离线降级 E2E（M5）：真实浏览器 + production build + mock-server。
 *
 * 覆盖：
 * 1. 在线预热（向导创建母版 seed IndexedDB、遍历工作台页面写入 SW 运行时
 *    缓存）→ context.setOffline(true) → reload → app shell 渲染、侧栏离线
 *    指示可见、已 seed 的简历仍列出；
 * 2. 离线态 /app/jds/new?tab=url：抓取按钮禁用 + 提示可见；
 * 3. setOffline(false) → online 事件 + healthLive 探测成功 → 指示消失、
 *    抓取按钮恢复可用；
 * 4. AI 入口（/app/match）离线下仅断言全局指示器 —— 入口级门禁由对应
 *    feature 代理负责，不在本 spec 中断言。
 *
 * 运行方式：pnpm --filter @jdlens/web run build:e2e && pnpm --filter @jdlens/web run test:e2e
 * （本 spec 由集成方在 M5 集成期运行；交付时不单独执行。）
 */
import { expect, test, type Page } from "@playwright/test";
import { createMasterViaWizard, watchConsoleErrors } from "./helpers";

const OFFLINE_BANNER = "离线：本地功能可用，AI/抓取已暂停";

/** 离线期间浏览器会产生预期的网络错误；过滤后其余 console 错误仍视为失败。 */
function expectNoUnexpectedConsoleErrors(errors: string[]) {
  const unexpected = errors.filter(
    (text) =>
      !/ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED|ERR_CONNECTION|Failed to fetch|Failed to load resource/i.test(
        text,
      ),
  );
  expect(unexpected).toEqual([]);
}

/** 等待 SW 注册完成并控制页面；不支持/未激活时跳过（非 production 构建）。 */
async function requireSwControl(page: Page) {
  const controlled = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return false;
    await navigator.serviceWorker.ready;
    return navigator.serviceWorker.controller !== null;
  });
  test.skip(!controlled, "Service Worker 未激活（需要 production build 的 next start）");
}

test.describe("F14 离线降级", () => {
  test("预热缓存 → 离线重载 → shell/指示器/本地数据 → 恢复在线", async ({ page, context }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);

    // —— 在线预热：seed 业务数据 + 让 SW 缓存各导航页面 ——
    await createMasterViaWizard(page, { name: "离线预热母版" });
    await page.goto("/app/resumes");
    await expect(page.getByText("离线预热母版")).toBeVisible();
    await page.goto("/app/jds/new?tab=url");
    await expect(page.getByRole("button", { name: "抓取" })).toBeVisible();
    await page.goto("/app/match");
    await page.goto("/app");
    await requireSwControl(page);

    // —— ① 离线重载：app shell + 离线指示 + IndexedDB 数据可用 ——
    await context.setOffline(true);
    await page.reload();
    await expect(
      page.getByRole("navigation", { name: "工作台主导航" }),
    ).toBeVisible();
    await expect(page.getByText(OFFLINE_BANNER)).toBeVisible();

    await page.goto("/app/resumes");
    await expect(page.getByText("离线预热母版")).toBeVisible();
    await expect(page.getByText(OFFLINE_BANNER)).toBeVisible();

    // —— ② 离线态 URL 抓取门禁 ——
    await page.goto("/app/jds/new?tab=url");
    await expect(
      page.getByText(/离线期间无法抓取 URL，可改用粘贴正文/),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "抓取" })).toBeDisabled();

    // —— ④ AI 入口（匹配页）离线下仅断言全局指示器 ——
    await page.goto("/app/match");
    await expect(page.getByText(OFFLINE_BANNER)).toBeVisible();

    // —— ③ 恢复在线：online 事件 + healthLive 探测 → 指示消失、门禁解除 ——
    await page.goto("/app/jds/new?tab=url");
    await page.getByLabel(/招聘页面 URL/).fill("https://example.com/jobs/1");
    await context.setOffline(false);
    await expect(page.getByText(OFFLINE_BANNER)).toBeHidden();
    await expect(
      page.getByText(/离线期间无法抓取 URL，可改用粘贴正文/),
    ).toBeHidden();
    await expect(page.getByRole("button", { name: "抓取" })).toBeEnabled();

    expectNoUnexpectedConsoleErrors(consoleWatch.errors);
  });
});
