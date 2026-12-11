/**
 * F10 投递管理 E2E（M4）：真实浏览器 + 本地 IndexedDB 种子数据。
 *
 * 覆盖：
 * 1. 四视图共享查询（AC01）：同一份 ApplicationQuery 驱动 表格/看板/日历/统计；
 * 2. 看板拖拽 + 状态事件 + 撤销补偿（AC02）；
 * 3. 看板键盘等价（移动到… 菜单 / Ctrl+←/→）与非法目标拒绝提示；
 * 4. 表格行内状态编辑走同一 changeApplicationStatus 命令路径（AC02）；
 * 5. CAS 冲突：外部改写 revision 后 UI 编辑 → 冲突提示，绝不静默覆盖；
 * 6. 视图配置持久化（筛选/列显隐/活动视图刷新恢复）+ 自定义字段
 *    创建/取值/表格列/筛选/详情 + 删除前影响面报告（AC03/AC04）；
 * 7. 统计口径透出：口径说明 + 样本量 + 小样本提示 + 空态说明（AC05）；
 * 8. 提醒：逾期下一步 → 提醒面板 → 点击打开详情（AC06）。
 *
 * 种子数据：直接写入 jdlens-business-v2（applications + applicationEvents），
 * 行格式与 gateway.toRow 一致（实体字段与 meta 平铺），满足冻结
 * Application/ApplicationEvent schema 的全部必填字段。
 */
import { expect, test, type Page } from "@playwright/test";
import { clickCollectionCommand, watchConsoleErrors } from "./helpers";

// ---------------------------------------------------------------------------
// 种子数据
// ---------------------------------------------------------------------------

const APP_A = "a0000001-0000-4000-8000-000000000001";
const APP_B = "a0000002-0000-4000-8000-000000000002";
const APP_C = "a0000003-0000-4000-8000-000000000003";
const APP_D = "a0000004-0000-4000-8000-000000000004";

type SeedStatus =
  | "saved" | "applied" | "assessment" | "interview" | "offer" | "rejected" | "withdrawn" | "unknown";

interface SeedApp {
  id: string;
  company: string;
  position: string;
  status: SeedStatus;
  appliedAt?: string | null;
  nextStepAt?: string | null;
  nextStepType?: string | null;
  source?: string | null;
  priority?: "low" | "medium" | "high" | "unknown";
  notes?: string;
  tags?: string[];
  customFields?: Record<string, string | number | boolean | null>;
}

function buildApplicationRow(seed: SeedApp, now: string) {
  const eventId = `${seed.id.slice(0, 8)}-1000-4000-8000-0000000000e1`;
  const event = {
    meta: {
      id: eventId,
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    },
    applicationId: seed.id,
    type: "created",
    occurredAt: now,
    title: "创建投递",
    note: "",
    fromStatus: null,
    toStatus: seed.status,
    source: "manual",
  };
  const entity = {
    meta: {
      id: seed.id,
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    },
    company: seed.company,
    position: seed.position,
    location: null,
    salary: null,
    source: seed.source ?? null,
    url: null,
    jdId: null,
    resumeVariantId: null,
    linkedAssetSnapshots: [],
    status: seed.status,
    appliedAt: seed.appliedAt ?? null,
    nextStepAt: seed.nextStepAt ?? null,
    nextStepType: seed.nextStepType ?? null,
    priority: seed.priority ?? "unknown",
    contactName: null,
    contactRole: null,
    contactInfo: null,
    notes: seed.notes ?? "",
    tags: (seed.tags ?? []).slice(0, 100),
    customFields: { ...(seed.customFields ?? {}) },
    events: [event],
  };
  return { appRow: { ...entity, ...entity.meta }, eventRow: { ...event, ...event.meta } };
}

/** 批量写入 applications / applicationEvents（open 回调内轮询，防 Dexie 迁移竞态）。 */
async function seedApplications(page: Page, seeds: SeedApp[]) {
  const now = new Date().toISOString();
  const rows = seeds.map((seed) => buildApplicationRow(seed, now));
  await page.evaluate(async (payload) => {
    const deadline = Date.now() + 15000;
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
          for (const row of payload) {
            apps.put(row.appRow);
            events.put(row.eventRow);
          }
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
      if (Date.now() > deadline) throw new Error("applications/applicationEvents store never appeared");
      await new Promise((r) => setTimeout(r, 100));
    }
  }, rows);
}

/** 外部并发修改：直接 bump revision 并改写 notes（模拟另一会话/窗口）。 */
async function bumpApplicationRevision(page: Page, id: string, note: string) {
  await page.evaluate(
    async ({ id, note }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction("applications", "readwrite");
          const store = tx.objectStore("applications");
          const get = store.get(id);
          get.onsuccess = () => {
            const row = get.result as Record<string, unknown> & { revision: number; meta: { revision: number } };
            const nextRevision = row.revision + 1;
            store.put({
              ...row,
              revision: nextRevision,
              notes: note,
              meta: { ...row.meta, revision: nextRevision },
            });
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    },
    { id, note },
  );
}

async function openApplications(page: Page) {
  await page.goto("/app/applications");
  // 等加载完成（骨架消失，工具栏出现）。
  await expect(page.getByLabel("搜索投递")).toBeVisible({ timeout: 15000 });
}

function viewTab(page: Page, label: string) {
  return page.getByRole("tab", { name: label });
}

const SEED_TODAY = new Date().toISOString().slice(0, 10);

test.describe("F10 投递管理", () => {
  test("长身份保留可见后缀、完整无障碍名称及表格操作", async ({ page }) => {
    const prefix = "星舟全球智能科技股份有限公司华东事业部";
    const position = "高级分布式平台研发工程师";
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: `${prefix}南京团队`, position: `${position}南京方向`, status: "applied" },
      { id: APP_B, company: `${prefix}深圳团队`, position: `${position}深圳方向`, status: "applied" },
      { id: APP_C, company: "短公司", position: "工程师", status: "saved" },
    ]);
    await openApplications(page);
    const table = page.getByRole("table", { name: "投递表格" });
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const city of ["南京", "深圳"]) {
        const company = table.getByRole("button", { name: `${prefix}${city}团队`, exact: true });
        const role = table.getByRole("button", { name: `${position}${city}方向`, exact: true });
        await expect(company.locator("[data-identity-tail]")).toHaveText(`${city}团队`);
        await expect(role.locator("[data-identity-tail]")).toHaveText(`${city}方向`);
        for (const field of [company, role]) {
          const bounds = await field.evaluate((button) => {
            const tail = button.querySelector("[data-identity-tail]")!.getBoundingClientRect();
            const box = button.getBoundingClientRect();
            return { tailRight: tail.right, tailLeft: tail.left, left: box.left, right: box.right };
          });
          expect(bounds.tailRight).toBeLessThanOrEqual(bounds.right + 0.5);
          expect(bounds.tailLeft).toBeGreaterThan(bounds.left);
        }
        await expect(table.getByLabel(`状态：${prefix}${city}团队`)).toBeVisible();
      }
      await expect(table.getByRole("button", { name: "短公司", exact: true }).locator("[data-identity-tail]")).toHaveCount(0);
    }
    const opener = table.getByRole("button", { name: `打开详情：${prefix}南京团队` });
    await opener.focus();
    await page.keyboard.press("Enter");
    const detail = page.getByRole("complementary", { name: `投递详情：${prefix}南京团队` });
    await expect(detail).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
    await page.getByLabel("搜索投递").fill("深圳");
    await expect(table.getByRole("button", { name: `${prefix}深圳团队`, exact: true })).toBeVisible();
    await expect(table.getByRole("button", { name: `${prefix}南京团队`, exact: true })).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = page.getByRole("button", { name: `${prefix}深圳团队 · ${position}深圳方向` });
    await expect(mobile).toBeVisible();
    await mobile.click();
    await expect(page.getByRole("complementary", { name: `投递详情：${prefix}深圳团队` })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(mobile).toBeFocused();
  });
  test("1. 四视图共享查询：筛选后的记录集在 表格/看板/日历/统计 一致", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "合成科技", position: "后端工程师", status: "applied", appliedAt: `${SEED_TODAY}T09:00:00.000Z` },
      { id: APP_B, company: "合成科技", position: "平台工程师", status: "interview", appliedAt: `${SEED_TODAY}T10:00:00.000Z` },
      { id: APP_C, company: "另一家公司", position: "前端工程师", status: "saved", appliedAt: `${SEED_TODAY}T11:00:00.000Z` },
    ]);
    await openApplications(page);

    // 设置共享筛选：搜索「合成」→ 2 条。
    await page.getByLabel("搜索投递").fill("合成");
    await expect(page.getByText("共 2 条", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "打开详情：另一家公司" })).toHaveCount(0);

    // 看板：同一查询。
    await viewTab(page, "表格").press("ArrowRight");
    await expect(viewTab(page, "看板")).toBeFocused();
    await expect(page.getByText("共 2 条 · 拖拽或用 Ctrl+←/→ 移动卡片")).toBeVisible();
    await expect(page.getByLabel("投递卡片：合成科技 后端工程师")).toBeVisible();
    await expect(page.getByLabel("投递卡片：合成科技 平台工程师")).toBeVisible();
    await expect(page.getByLabel(/投递卡片：另一家公司/)).toHaveCount(0);

    // 日历：同一查询（投递日 = 今天，月视图默认覆盖当月）。
    await viewTab(page, "日历").click();
    await expect(page.getByRole("grid", { name: "投递日历" })).toBeVisible();
    await expect(page.getByRole("button", { name: "投递：合成科技 · 后端工程师" })).toBeVisible();
    await expect(page.getByRole("button", { name: "投递：合成科技 · 平台工程师" })).toBeVisible();
    await expect(page.getByRole("button", { name: /另一家公司/ })).toHaveCount(0);

    // 统计：样本量 = 筛选后条数（2）。
    await viewTab(page, "统计").click();
    const funnel = page.getByRole("region", { name: "投递漏斗" });
    await expect(funnel).toBeVisible();
    await expect(funnel.getByText("样本量 2")).toBeVisible();

    // 搜索框在四视图间保持同一查询值。
    await expect(page.getByLabel("搜索投递")).toHaveValue("合成");
    expect(errors).toEqual([]);
  });

  test("2. 看板拖拽：状态变更事件留痕 + 撤销补偿事件", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "拖拽公司", position: "后端工程师", status: "saved" },
    ]);
    await openApplications(page);
    await viewTab(page, "看板").click();

    const card = page.getByLabel("投递卡片：拖拽公司 后端工程师");
    const targetColumn = page.getByRole("region", { name: "看板列：已投递" });
    await expect(card).toBeVisible();
    await expect(targetColumn).toBeVisible();

    // HTML5 DnD：dragstart 携带卡片 id，列 section onDrop 接收。
    await card.dragTo(targetColumn);
    await expect(page.getByRole("status").filter({ hasText: "已更新状态：已投递" })).toBeVisible({
      timeout: 10000,
    });
    await expect(targetColumn.getByLabel("投递卡片：拖拽公司 后端工程师")).toBeVisible();

    // 详情时间线：status_changed 事件（已收藏 → 已投递）。
    await targetColumn.getByRole("button", { name: "拖拽公司", exact: true }).click();
    const detail = page.getByRole("complementary", { name: "投递详情：拖拽公司" });
    await expect(detail).toBeVisible();
    const timeline = detail.getByRole("region", { name: "时间线" });
    await expect(timeline.getByText("已收藏 → 已投递")).toBeVisible();
    await expect(timeline.getByText("状态变更").first()).toBeVisible();
    await detail.getByRole("button", { name: "关闭详情" }).click();

    // 撤销：卡片回到原列，时间线追加补偿事件（审计事件不删除）。
    await page.getByRole("status").filter({ hasText: "已更新状态：已投递" }).getByRole("button", { name: "撤销" }).click();
    await expect(page.getByRole("status").filter({ hasText: "已撤销状态变更" })).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole("region", { name: "看板列：已收藏" }).getByLabel("投递卡片：拖拽公司 后端工程师"),
    ).toBeVisible();
    await page
      .getByRole("region", { name: "看板列：已收藏" })
      .getByRole("button", { name: "拖拽公司", exact: true })
      .click();
    await expect(timeline.getByText("已投递 → 已收藏")).toBeVisible();
    await expect(timeline.getByText("撤销：已收藏 → 已投递")).toBeVisible();
    // 两条状态变更事件都保留（补偿而非删除）。
    await expect(timeline.getByText("状态变更")).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test("3. 看板键盘等价：移动到… 菜单与非法目标拒绝提示", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "键盘公司", position: "后端工程师", status: "saved" },
    ]);
    await openApplications(page);
    await viewTab(page, "看板").click();

    const card = page.getByLabel("投递卡片：键盘公司 后端工程师");
    await expect(card).toBeVisible();

    // 非法/无操作目标：已收藏是最左列，Ctrl+← 无目标列 → 拒绝提示。
    await card.focus();
    await page.keyboard.press("Control+ArrowLeft");
    await expect(page.getByRole("status").filter({ hasText: "左侧没有可移动的列" })).toBeVisible();

    // 键盘可达的 移动到… 菜单：与拖拽同一条命令路径。
    await card.getByRole("button", { name: "移动 键盘公司 到…" }).click();
    await page.getByRole("menuitem", { name: "已投递" }).click();
    await expect(page.getByRole("status").filter({ hasText: "已更新状态：已投递" })).toBeVisible({
      timeout: 10000,
    });
    await expect(
      page.getByRole("region", { name: "看板列：已投递" }).getByLabel("投递卡片：键盘公司 后端工程师"),
    ).toBeVisible();

    // 同一事件语义：详情时间线有 status_changed。
    await page
      .getByRole("region", { name: "看板列：已投递" })
      .getByRole("button", { name: "键盘公司", exact: true })
      .click();
    const timeline = page
      .getByRole("complementary", { name: "投递详情：键盘公司" })
      .getByRole("region", { name: "时间线" });
    await expect(timeline.getByText("已收藏 → 已投递")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("4. 表格行内状态编辑：同一命令路径与事件语义", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "行内编辑公司", position: "后端工程师", status: "applied" },
    ]);
    await openApplications(page);

    // 桌面表格与移动端卡片列表都在 DOM 中（md:hidden），定位需限定在表格内。
    await page.getByRole("table", { name: "投递表格" }).getByLabel("状态：行内编辑公司").selectOption("interview");
    await expect(page.getByRole("status").filter({ hasText: "已更新状态：面试" })).toBeVisible({
      timeout: 10000,
    });

    const openDetail = page.getByRole("button", { name: "打开详情：行内编辑公司" });
    await openDetail.press("Enter");
    const panel = page.getByRole("complementary", { name: "投递详情：行内编辑公司" });
    await expect(panel.getByRole("heading", { name: "行内编辑公司 · 后端工程师", exact: true })).toBeFocused();
    const timeline = panel.getByRole("region", { name: "时间线" });
    await expect(timeline.getByText("已投递 → 面试")).toBeVisible();
    await expect(timeline.getByText("状态变更").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(openDetail).toBeFocused();
    expect(errors).toEqual([]);
  });

  test("5. CAS 冲突：外部改写后 UI 编辑被拒绝，绝不静默覆盖", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "冲突公司", position: "后端工程师", status: "applied" },
    ]);
    await openApplications(page);
    await expect(page.getByRole("button", { name: "打开详情：冲突公司" })).toBeVisible();

    // 页面加载后，另一会话直接改库（revision + 1）。
    await bumpApplicationRevision(page, APP_A, "外部会话的备注");

    // UI 仍持有旧 revision：行内编辑公司名 → 冲突。
    await page.getByRole("button", { name: "冲突公司", exact: true }).click();
    await page.getByLabel("编辑公司").fill("试图覆盖公司");
    await page.getByLabel("编辑公司").press("Enter");
    await expect(
      page.getByRole("alert").filter({ hasText: "操作冲突：这条投递已在别处被修改，请刷新后重试" }),
    ).toBeVisible({ timeout: 10000 });

    // 冲突路径触发 reload：表格恢复为库中真相，未保存的 UI 改动被丢弃。
    await expect(page.getByRole("button", { name: "冲突公司", exact: true })).toBeVisible();
    await expect(page.getByText("试图覆盖公司")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("6. 视图配置持久化 + 自定义字段全链路（创建/取值/筛选/影响面删除）", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "合成科技", position: "后端工程师", status: "applied" },
      { id: APP_B, company: "合成科技", position: "平台工程师", status: "interview" },
      { id: APP_C, company: "另一家公司", position: "前端工程师", status: "saved" },
    ]);
    await openApplications(page);

    // 改筛选 + 隐藏「标签」列 + 切到看板，等去抖保存（600ms）。
    await page.getByLabel("搜索投递").fill("合成");
    await page.getByRole("button", { name: "列设置" }).click();
    await page.getByLabel("显示列：标签").uncheck();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "列设置" })).toHaveCount(0);
    await viewTab(page, "看板").click();
    await page.waitForTimeout(1500);

    // 刷新恢复：活动视图（URL）+ 共享筛选 + 列显隐（ViewConfig 行）。
    await page.reload();
    await expect(page.getByLabel("搜索投递")).toBeVisible({ timeout: 15000 });
    await expect(viewTab(page, "看板")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("搜索投递")).toHaveValue("合成");
    await viewTab(page, "表格").click();
    await expect(page.getByText("共 2 条", { exact: true })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "标签" })).toHaveCount(0);

    // 自定义字段：创建 text 字段「内推人」。
    await clickCollectionCommand(page, "自定义字段", "投递设置");
    const cfDialog = page.getByRole("dialog", { name: "自定义字段" });
    await expect(cfDialog).toBeVisible();
    await cfDialog.getByLabel("名称", { exact: true }).fill("内推人");
    await cfDialog.getByRole("button", { name: "添加" }).click();
    await expect(cfDialog.getByLabel("字段名称：内推人")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "自定义字段" })).toHaveCount(0);

    // 在一条投递上取值（详情面板自定义字段区）。
    await page.getByRole("button", { name: "打开详情：合成科技" }).first().click();
    const detail = page.getByRole("complementary", { name: /投递详情：合成科技/ });
    const cfInput = detail.getByLabel("内推人", { exact: true });
    await cfInput.fill("张三");
    await cfInput.blur();
    await expect(detail.getByLabel("内推人", { exact: true })).toHaveValue("张三");
    await detail.getByRole("button", { name: "关闭详情" }).click();

    // 表格列：启用自定义列后显示取值。
    await page.getByRole("button", { name: "列设置" }).click();
    await page.getByLabel("显示列：内推人").check();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "列设置" })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "内推人" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "张三" })).toBeVisible();

    // 筛选：自定义字段「内推人 包含 张」→ 只剩 1 条。
    await page.getByRole("button", { name: "筛选", exact: true }).click();
    await page.getByLabel("内推人包含").fill("张");
    await expect(page.getByText("共 1 条", { exact: true })).toBeVisible();
    // 清掉自定义筛选，恢复 2 条（合成）。
    await page.getByRole("button", { name: "清除筛选：内推人：张" }).click();
    await expect(page.getByText("共 2 条", { exact: true })).toBeVisible();

    // 删除字段：先给出影响面报告（受影响条数 + 样例值），确认后才剥离。
    await clickCollectionCommand(page, "自定义字段", "投递设置");
    await cfDialog
      .getByRole("listitem")
      .filter({ has: page.getByLabel("字段名称：内推人") })
      .getByRole("button", { name: "删除" })
      .click();
    const confirm = page.getByRole("dialog", { name: "删除字段「内推人」" });
    await expect(confirm).toBeVisible();
    await expect(confirm.getByText(/影响面：1\/3 条投递填写了该字段/)).toBeVisible();
    await expect(confirm.getByText(/样例值：张三/)).toBeVisible();
    await confirm.getByRole("button", { name: "确认删除字段" }).click();
    await expect(page.getByRole("status").filter({ hasText: "已删除字段并清理 1 条投递上的取值" })).toBeVisible({
      timeout: 10000,
    });
    expect(errors).toEqual([]);
  });

  test("7. 统计口径透出：口径说明 + 样本量 + 小样本提示 + 空态说明", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    await page.goto("/app");
    await seedApplications(page, [
      { id: APP_A, company: "统计公司甲", position: "后端工程师", status: "applied", appliedAt: `${SEED_TODAY}T09:00:00.000Z` },
      { id: APP_B, company: "统计公司乙", position: "前端工程师", status: "interview", appliedAt: `${SEED_TODAY}T10:00:00.000Z` },
    ]);
    await openApplications(page);
    await viewTab(page, "统计").click();

    const funnel = page.getByRole("region", { name: "投递漏斗" });
    await expect(funnel).toBeVisible();
    // 口径与样本量透出；2 条 < 小样本阈值 → 不作强结论提示。
    await expect(funnel.getByText("样本量 2")).toBeVisible();
    await expect(funnel.getByText(/漏斗：曾到达该阶段或其后任一阶段的投递数/)).toBeVisible();
    await expect(funnel.getByText("样本量过小，不作强结论。")).toBeVisible();

    // 空集合：如实说明而非编造数字。
    await page.getByLabel("搜索投递").fill("不存在的关键字zzz");
    await expect(funnel.getByText("样本量 0")).toBeVisible();
    await expect(funnel.getByText("当前筛选下没有投递，漏斗为空。")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("8. 提醒：逾期下一步进入提醒面板，点击打开详情", async ({ page }) => {
    const { errors } = watchConsoleErrors(page);
    const overdueDay = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    await page.goto("/app");
    await seedApplications(page, [
      {
        id: APP_D,
        company: "逾期公司",
        position: "后端工程师",
        status: "applied",
        nextStepAt: overdueDay,
        nextStepType: "follow_up",
      },
    ]);
    await openApplications(page);

    // 工具栏提醒徽标计数。
    const remindersButton = page.getByRole("button", { name: /提醒/ });
    await expect(remindersButton).toContainText("1");
    await remindersButton.click();

    const dialog = page.getByRole("dialog", { name: "投递提醒" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("region", { name: "已逾期" })).toBeVisible();
    await dialog.getByRole("button", { name: /已逾期：逾期公司 · 后端工程师/ }).click();

    // 点击提醒 → 详情侧栏打开（提醒面板关闭）。
    await expect(page.getByRole("complementary", { name: "投递详情：逾期公司" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "投递提醒" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
