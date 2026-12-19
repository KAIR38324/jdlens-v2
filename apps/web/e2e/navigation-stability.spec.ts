import { expect, test, type Page } from "@playwright/test";

type SurfaceSample = {
  frames: number;
  minimumOpacity: number;
  visible: boolean;
  shellPreserved: boolean;
  placeholderFrames: number;
  missingHeadingFrames: number;
};

type SamplingWindow = Window & {
  navigationSample?: Promise<SurfaceSample>;
  finishNavigationSample?: () => void;
};

async function expectStableNavigation(page: Page, path: string, navigate: () => Promise<unknown>) {
  // Observe rendered frames, including the navigation commit, rather than checking
  // only the final appearance after a transition has already finished.
  await page.evaluate(() => {
    const shell = document.querySelector(".jd-app-sidebar");
    const main = document.querySelector("#main");
    const surface = document.querySelector(".jd-route-surface");
    if (!shell || !main || !surface) throw new Error("Workspace shell is missing");
    let finishedAt: number | undefined;
    (window as SamplingWindow).finishNavigationSample = () => { finishedAt = performance.now(); };
    (window as SamplingWindow).navigationSample = new Promise<SurfaceSample>((resolve) => {
      const result = {
        frames: 0, minimumOpacity: 1, visible: true, shellPreserved: true,
        placeholderFrames: 0, missingHeadingFrames: 0,
      };
      const sample = () => {
        const style = getComputedStyle(surface);
        result.frames++;
        result.minimumOpacity = Math.min(result.minimumOpacity, Number(style.opacity));
        result.visible &&= style.visibility === "visible" && style.display !== "none";
        result.shellPreserved &&= shell.isConnected && main.isConnected && surface.isConnected;
        if (surface.querySelector(".jd-page-loading") ||
            /正在读取本机(配置|备份记录)/.test(surface.textContent ?? "")) result.placeholderFrames++;
        if (!surface.querySelector("h1")?.getClientRects().length) result.missingHeadingFrames++;
        if (finishedAt === undefined || performance.now() - finishedAt < 200 || result.frames < 2) requestAnimationFrame(sample);
        else resolve(result);
      };
      requestAnimationFrame(sample);
    });
  });
  await navigate();
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
  await expect(page.locator(".jd-page-loading")).toHaveCount(0);
  await page.evaluate(() => (window as SamplingWindow).finishNavigationSample?.());
  const sample = await page.evaluate(() => (window as SamplingWindow).navigationSample);
  expect(sample, "Client navigation must preserve the sampling document").toBeDefined();
  expect(sample!.frames).toBeGreaterThan(1);
  expect(sample!.shellPreserved, `Shared shell was replaced on ${path}`).toBe(true);
  expect(sample!.visible, `Content surface was hidden on ${path}`).toBe(true);
  expect(sample!.minimumOpacity, `Content surface dimmed on ${path}`).toBe(1);
  expect(sample!.placeholderFrames, `Fast read flashed a placeholder on ${path}`).toBe(0);
  expect(sample!.missingHeadingFrames, `Content disappeared on ${path}`).toBe(0);
}

test("mobile overview shortcuts and rapid tab changes keep the last destination", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app");
  const shortcut = page.getByRole("link", { name: "简历资产库", exact: true });
  await expect(shortcut).toBeVisible();
  await expectStableNavigation(page, "/app/resumes", () => shortcut.click());
  await expectStableNavigation(page, "/app/applications", () => page.evaluate(() => {
    for (const path of ["jds", "match", "interview", "applications"]) {
      document.querySelector<HTMLAnchorElement>(`.jd-app-sidebar a[href="/app/${path}"]`)!.click();
    }
  }));
  await expect(page.getByRole("heading", { name: "投递管理" })).toBeVisible();
  await expect(page.locator('.jd-app-sidebar [aria-current="page"]')).toHaveText("投递");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`sidebar navigation keeps the workspace visible (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/app");
    await expect(page.locator(".jd-page-loading")).toHaveCount(0);
    await expect(page.locator("main h1").first()).toBeVisible();

    const routes = [
      "/app/resumes", "/app/jds", "/app/match", "/app/applications",
      "/app/interview", "/app/settings", "/app/data", "/app/help", "/app",
    ];
    for (const path of [...routes, ...routes]) {
      await expectStableNavigation(page, path, () =>
        page.locator(`.jd-app-sidebar a.jd-nav-link[href="${path}"]`).click());
    }
    await expectStableNavigation(page, "/app/help", () => page.goBack());
    await expectStableNavigation(page, "/app", () => page.goForward());
  });
}
