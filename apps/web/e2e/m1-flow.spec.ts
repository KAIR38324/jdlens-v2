import { expect, test } from "@playwright/test";
import { emptyEntityCollection } from "@jdlens/domain";
import { DEFAULT_BACKUP_BUDGETS, packBackupPackage } from "@jdlens/local-data";
import { unzipSync } from "fflate";
import { openEditorDesign } from "./editor-chrome";
import {
  MOCK_SCENARIO_KEY,
  createMasterViaWizard,
  dismissDraftDialog,
  expectNoHorizontalOverflow,
  seedAiProvider,
  waitForWizardDraftTaskId,
  watchConsoleErrors,
} from "./helpers";

/**
 * M1 end-to-end flows. Each test runs in a fresh browser context (isolated
 * IndexedDB), so flows that need a master resume drive the real wizard.
 * AI flows select mock-server scenarios via localStorage (X-Mock-Scenario).
 */

test.describe("M1 核心闭环", () => {
  test("1. 无 AI 创建母版（完整向导 → 唯一母版 → 编辑器）", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, { summary: "五年全栈经验，关注可观测性。" });
    // 创建后直接落在真实编辑器
    await expect(page.getByRole("button", { name: /^撤销/ })).toBeVisible();
    await expect(page.getByLabel("简历名称")).toHaveValue("E2E 母版");
    // 完成事务只创建一份母版
    await page.goto("/app/resumes");
    await expect(page.getByRole("list", { name: "简历列表" }).getByRole("listitem")).toHaveCount(1);
    await expect(page.getByText("母版").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(consoleWatch.errors).toEqual([]);
    expect(id).toBeTruthy();
  });

  test("2. 向导中断后恢复全部字段与最后步骤", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("中断恢复母版");
    await page.getByLabel("姓名").fill("张三");
    await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("三年前端经验。");
    await page.getByRole("button", { name: "下一步" }).click();
    // 等到步骤 2：步骤切换本身是一次有效修改，会立即进入持久化队列
    await expect(page.getByText(/第 2 \/ 7 步/)).toBeVisible();

    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/未完成的母版向导草稿/)).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    // 恢复到最后步骤（第 2 步）
    await expect(page.getByText(/第 2 \/ 7 步/)).toBeVisible();
    // 回到第 1 步验证字段完整恢复
    await page.getByRole("button", { name: "1. 目标与基本信息" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("中断恢复母版");
    await expect(page.getByLabel("姓名")).toHaveValue("张三");
    await expect(page.getByRole("textbox", { name: "个人总结", exact: true })).toHaveValue("三年前端经验。");
  });

  test("2b. 输入后立即刷新（无等待），最后修改不丢失", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("姓名").fill("复审即时刷新");
    // 关键：不在刷新前做任何等待 —— 输入与 reload 之间没有保存窗口
    await page.getByLabel("母版名称").fill("复审-即时刷新-不应丢失");
    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("复审-即时刷新-不应丢失");
    await expect(page.getByLabel("姓名")).toHaveValue("复审即时刷新");
  });

  test("2c. 输入后立即站内跳转再返回，最后修改不丢失", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    // 姓名是冻结 Schema 的必填字段（minLength 1）；先填姓名让草稿合法
    await page.getByLabel("姓名").fill("复审跳转");
    await page.getByLabel("母版名称").fill("复审-即时跳转");
    // 不等待保存完成，直接站内导航离开向导（组件卸载 flush）
    await page.goto("/app/resumes");
    await expect(page.getByText(/还没有简历|简历/).first()).toBeVisible();
    await page.goto("/app/resumes/new");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("复审-即时跳转");
    await expect(page.getByLabel("姓名")).toHaveValue("复审跳转");
  });

  test("2d. 输入后立即关闭标签页并重新打开，最后修改不丢失", async ({ context, page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("姓名").fill("复审重开");
    await page.getByLabel("母版名称").fill("复审-关闭重开");
    // 不等待保存完成即关闭标签页（pagehide flush），在同一 context 重新打开
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto("/app/resumes/new");
    const dialog = reopened.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(reopened.getByLabel("母版名称")).toHaveValue("复审-关闭重开");
    await expect(reopened.getByLabel("姓名")).toHaveValue("复审重开");
  });

  test("2e. 两个标签页编辑同一草稿：后写者冲突转为只读，绝不静默覆盖（F-R2-B04）", async ({ context, page }) => {
    // 标签页 A：创建草稿并等待自动保存
    // （姓名仅作为两端写入内容的区分标记——B03 起半填草稿即可持久化，
    // 草稿恢复走本地放松校验，不再要求 fullName 非空）
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("双标签母版");
    await page.getByLabel("姓名").fill("标签页A");
    await expect(page.getByText(/草稿已保存/)).toBeVisible({ timeout: 15000 });
    // 硬门：确认草稿行已提交且对新连接可见（新开的 evaluate 使用新连接）
    await expect
      .poll(async () => {
        return page.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const req = indexedDB.open("jdlens-business-v2");
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          try {
            return await new Promise<number>((resolve) => {
              const tx = db.transaction("taskStates", "readonly");
              const req = tx.objectStore("taskStates").getAll();
              req.onsuccess = () =>
                resolve((req.result as { kind: string }[]).filter((r) => r.kind === "wizardDraft").length);
            });
          } finally {
            db.close();
          }
        });
      }, { timeout: 15000 })
      .toBe(1);

    // 标签页 B：恢复同一草稿并修改姓名
    const tabB = await context.newPage();
    await tabB.goto("/app/resumes/new");
    const dialogB = tabB.getByRole("dialog");
    await expect(dialogB).toBeVisible({ timeout: 15000 });
    await dialogB.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(tabB.getByLabel("母版名称")).toHaveValue("双标签母版");
    await tabB.getByLabel("姓名").fill("标签页B");
    await expect(tabB.getByText(/草稿已保存/)).toBeVisible({ timeout: 15000 });

    // 标签页 A：B 的写入广播到达后转为只读（或下一次保存 CAS 冲突）
    await expect(page.getByText(/草稿已在其他标签页被修改/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("button", { name: "重新载入最新草稿" })).toBeVisible();
    // 只读：编辑区整体进入 inert，A 无法再产生写入（patchDraft 亦为 no-op）
    await expect(page.locator("div[inert]").first()).toBeAttached();

    // A 重新载入后看到 B 的版本，双方的修改都未被覆盖丢失
    await page.getByRole("button", { name: "重新载入最新草稿" }).click();
    const dialogA = page.getByRole("dialog");
    await expect(dialogA).toBeVisible();
    await dialogA.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("双标签母版");
    await expect(page.getByLabel("姓名")).toHaveValue("标签页B");
    await tabB.close();
  });

  test("2f-1. 半填草稿：只填母版名称，立即刷新与关闭重开均可恢复（F-R3-B03）", async ({ context, page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("半填-仅母版名");
    // 零等待立即刷新：输入即入持久化队列，pagehide flush 兜底（同 2b）
    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("半填-仅母版名");
    // 放松校验只放松完成期约束，其余字段仍是空初值，步骤停在第 1 步
    await expect(page.getByLabel("姓名")).toHaveValue("");
    await expect(page.getByText(/第 1 \/ 7 步/)).toBeVisible();

    // 变体：关闭标签页后重开恢复，证明不依赖内存状态
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto("/app/resumes/new");
    const reopenedDialog = reopened.getByRole("dialog");
    await expect(reopenedDialog).toBeVisible();
    await reopenedDialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(reopened.getByLabel("母版名称")).toHaveValue("半填-仅母版名");
    await expect(reopened.getByLabel("姓名")).toHaveValue("");
    await reopened.close();
  });

  test("2f-2. 半填草稿：只填个人总结，立即刷新可恢复", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("半填-仅总结：关注可观测性。");
    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByRole("textbox", { name: "个人总结", exact: true })).toHaveValue("半填-仅总结：关注可观测性。");
    await expect(page.getByLabel("姓名")).toHaveValue("");
    await expect(page.getByText(/第 1 \/ 7 步/)).toBeVisible();
  });

  test("2f-3. 半填草稿：只填邮箱，立即刷新与关闭重开均可恢复", async ({ context, page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("邮箱").fill("e2e@example.com");
    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByLabel("邮箱")).toHaveValue("e2e@example.com");
    await expect(page.getByLabel("姓名")).toHaveValue("");
    await expect(page.getByText(/第 1 \/ 7 步/)).toBeVisible();

    // 变体：关闭标签页后重开恢复，证明不依赖内存状态
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto("/app/resumes/new");
    const reopenedDialog = reopened.getByRole("dialog");
    await expect(reopenedDialog).toBeVisible();
    await reopenedDialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(reopened.getByLabel("邮箱")).toHaveValue("e2e@example.com");
    await reopened.close();
  });

  test("2f-4. 半填草稿：姓名留空、填母版名与邮箱，立即刷新可恢复", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("半填-姓名留空");
    await page.getByLabel("邮箱").fill("e2e@example.com");
    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "继续上次草稿" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("半填-姓名留空");
    await expect(page.getByLabel("邮箱")).toHaveValue("e2e@example.com");
    await expect(page.getByLabel("姓名")).toHaveValue("");
    await expect(page.getByText(/第 1 \/ 7 步/)).toBeVisible();
  });

  test("2g. 双标签完成竞态：无广播降级下 CAS 冲突方只读，后写者完成且全库恰好一条（F-R3-B02）", async ({ context, page }) => {
    // 标签页 A 完全收不到对端广播：BroadcastChannel 置为 undefined 后退化为
    // storage 事件订阅，但对端 B 走 BroadcastChannel、从不写 localStorage，
    // 因此 A 实际收不到任何 taskstate-revision（等效完全无广播降级）。
    // localStorage 本身保持可用，避免影响页面其他功能。
    await page.addInitScript(() => {
      (window as unknown as { BroadcastChannel: unknown }).BroadcastChannel = undefined;
    });
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    // 完整草稿（可通过完成闸门的冻结严格校验）：名称+姓名+一条教育+一条技能
    await page.getByLabel("母版名称").fill("竞态母版");
    await page.getByLabel("姓名").fill("竞态A");
    // Step 2 工作经历、Step 3 项目经历均可留空（同 createMasterViaWizard）
    await page.getByRole("button", { name: "下一步" }).click();
    await page.getByRole("button", { name: "下一步" }).click();
    await page.getByRole("button", { name: "下一步" }).click();
    // Step 4 教育经历（至少一条）
    await page.getByRole("button", { name: "添加教育经历" }).click();
    await page.getByLabel(/学校/).fill("示例大学");
    await page.getByRole("button", { name: "下一步" }).click();
    await page.getByRole("button", { name: "添加技能" }).click();
    await page.getByLabel(/技能或技能组/).fill("TypeScript");
    await page.getByRole("button", { name: "下一步" }).click();
    await page.getByRole("button", { name: "下一步" }).click();
    await expect(page.getByText(/第 7 \/ 7 步/)).toBeVisible();
    // A 停在第 7 步并等最后一次自动保存提交（拿到最新 CAS stamp）
    await expect(page.getByText(/草稿已保存/)).toBeVisible({ timeout: 15000 });

    // 标签页 B：恢复同一草稿（落在第 7 步），回第 1 步改姓名并等保存
    const tabB = await context.newPage();
    await tabB.goto("/app/resumes/new");
    const dialogB = tabB.getByRole("dialog");
    await expect(dialogB).toBeVisible({ timeout: 15000 });
    await dialogB.getByRole("button", { name: "继续上次草稿" }).click();
    await tabB.getByRole("button", { name: "1. 目标与基本信息" }).click();
    await expect(tabB.getByLabel("姓名")).toHaveValue("竞态A");
    await tabB.getByLabel("姓名").fill("竞态B");
    await expect(tabB.getByText(/草稿已保存/)).toBeVisible({ timeout: 15000 });

    // 标签页 A：收不到广播、仍停留在旧 stamp 的第 7 步，点「创建」
    // → 完成事务 CAS 冲突 → 只读 + 冲突提示，绝不写入
    await page.getByRole("button", { name: "创建母版并进入编辑器" }).click();
    // 冲突产生两处 role=alert（内联只读横幅 + “创建已取消”瞬态 toast）；
    // 锁定内联横幅——它携带「重新载入最新草稿」入口
    const conflictAlert = page.getByRole("alert").filter({ hasText: "本页已转为只读" });
    await expect(conflictAlert).toBeVisible({ timeout: 15000 });
    await expect(conflictAlert.getByRole("button", { name: "重新载入最新草稿" })).toBeVisible();
    await expect(page.locator("div[inert]").first()).toBeAttached();
    // 冲突方没有创建任何母版
    await page.goto("/app/resumes");
    await expect(page.getByText("还没有简历")).toBeVisible();

    // 标签页 B：正常完成创建，全库恰好一条母版且为 B 的版本
    await tabB.getByRole("button", { name: "7. 完成" }).click();
    await tabB.getByRole("button", { name: "创建母版并进入编辑器" }).click();
    await tabB.waitForURL(/\/app\/resumes\/[^/]+\/edit/);
    await expect(
      tabB.getByRole("group", { name: "简历内容编辑" }).getByLabel("姓名"),
    ).toHaveValue("竞态B");
    await tabB.goto("/app/resumes");
    await expect(tabB.getByRole("list", { name: "简历列表" }).getByRole("listitem")).toHaveCount(1);
    await expect(tabB.getByText("竞态母版")).toBeVisible();
    await tabB.close();
  });

  test("3. 丢弃草稿后从零开始", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("将被丢弃的草稿");
    await page.getByLabel("姓名").fill("李四");
    await page.waitForTimeout(800);
    await page.reload();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "丢弃草稿，重新开始" }).click();
    await expect(page.getByLabel("母版名称")).toHaveValue("");
    // 再次刷新不再出现草稿提示
    await page.reload();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("4. 编辑 → 去抖自动保存 → 刷新恢复", async ({ page }) => {
    const id = await createMasterViaWizard(page);
    const summary = page.getByRole("group", { name: "简历内容编辑" }).getByRole("textbox", { name: "个人总结", exact: true });
    await summary.click();
    await summary.fill("八年经验，主导过三次大型重构。");
    await summary.blur();
    await expect(page.getByText("已保存").first()).toBeVisible({ timeout: 5000 });
    await page.reload();
    await expect(summary).toHaveValue("八年经验，主导过三次大型重构。");
    expect(page.url()).toContain(`/app/resumes/${id}/edit`);
  });

  test("5. 切换两个模板，正文不变", async ({ page }) => {
    await createMasterViaWizard(page, { summary: "模板切换正文校验文本。" });
    const editor = page.getByRole("group", { name: "简历内容编辑" });
    const summary = editor.getByRole("textbox", { name: "个人总结", exact: true });
    await expect(summary).toHaveValue("模板切换正文校验文本。");
    await openEditorDesign(page, "模板");
    await page.getByRole("button", { name: "试穿技档清单", exact: true }).click();
    await page.getByRole("button", { name: "应用样式", exact: true }).click();
    await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
    await page.getByRole("button", { name: "关闭样式快捷栏", exact: true }).click();
    await expect(page.getByRole("region", { name: "实时预览滚动区" })).toContainText("测试用户");
    // 正文不变
    await expect(summary).toHaveValue("模板切换正文校验文本。");
    await expect(editor.getByLabel("姓名")).toHaveValue("测试用户");
    // 撤销模板切换
    await page.getByRole("button", { name: /^撤销/ }).click();
    await openEditorDesign(page, "模板");
    await expect(page.getByRole("button", { name: "试穿墨线 ATS", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("6. 预览：A4/Letter、缩放、分页与 PDF 导出入口", async ({ page }) => {
    const id = await createMasterViaWizard(page, {
      summary: "可搜索的中文与 English mixed summary，用于预览与打印验证。".repeat(3),
    });
    await page.goto(`/app/resumes/${id}/preview`);
    // 纸张切换（ATS 模板同时支持 A4/Letter）
    await page.getByLabel("纸张").selectOption("Letter");
    await expect(page.locator("style").first()).toBeAttached();
    // 缩放控件
    await page.getByRole("button", { name: "实际大小" }).click();
    await page.getByRole("button", { name: "适宽" }).click();
    // LayoutIssue 面板存在且可操作
    const layoutChecks = page.getByRole("button", { name: "版式检查", exact: true });
    await layoutChecks.click();
    await expect(page.getByRole("complementary", { name: "布局检查", exact: true })).toBeVisible();
    await layoutChecks.click();
    // M3 起 PDF 为浏览器端真实生成：入口打开导出对话框（文件名可编辑），
    // 完整导出与文本可选择断言见 e2e/m3-export.spec.ts。
    await page.getByRole("button", { name: "导出 PDF" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("导出文件名")).toHaveValue(/^测试用户-/);
    await dialog.getByRole("button", { name: "取消" }).click();
    await expectNoHorizontalOverflow(page);
  });

  test("7. 导出备份 → 清除数据 → 检查 → 替换恢复", async ({ page }) => {
    await createMasterViaWizard(page, { name: "备份恢复母版", summary: "备份恢复验证内容。" });
    await page.goto("/app/data");
    // 导出
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "导出备份 ZIP" }).click();
    const download = await downloadPromise;
    const path = await download.path();
    expect(path).toBeTruthy();
    await expect(page.getByText(/上次导出：/).first()).toBeVisible();
    // 清除（等待清除事务完成再离开页面）
    await page.getByRole("button", { name: "清除全部业务数据…" }).click();
    await expect(page.getByRole("button", { name: "永久清除" })).toBeDisabled();
    await page.getByRole("textbox", { name: "请输入“永久清除”以确认" }).fill("永久清除");
    await expect(page.getByRole("button", { name: "永久清除" })).toBeEnabled();
    await page.getByRole("button", { name: "永久清除" }).click();
    await expect(page.getByText(/业务数据已清除/)).toBeVisible();
    await page.goto("/app/resumes");
    await expect(page.getByText(/还没有简历|没有结果/).first()).toBeVisible();
    // 恢复（替换模式）
    await page.goto("/app/data");
    const chooser = page.getByLabel("选择备份 ZIP 文件");
    await chooser.setInputFiles({
      name: "backup.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(await (await import("node:fs/promises")).readFile(path!)),
    });
    // 精确锁定检查结论的 alert 标签（说明文字里也有“检查通过”字样）
    await expect(page.getByRole("status").getByText("检查通过", { exact: true })).toBeVisible({ timeout: 15000 });
    await page.getByRole("radio", { name: /替换/ }).check();
    await page.getByRole("button", { name: "确认恢复" }).click();
    await page.getByRole("button", { name: "开始恢复" }).click();
    await expect(page.getByText(/完整性复核：通过/)).toBeVisible({ timeout: 15000 });
    // 母版回来了
    await page.goto("/app/resumes");
    await expect(page.getByText("备份恢复母版")).toBeVisible();
  });

  test("7b. 大备份检查在 Worker 中执行，主线程心跳不停（B-04）", async ({ page }) => {
    // Budget-compliant but CPU-meaningful backup (~6MB uncompressed across
    // 500 schema-valid resumes — summary is capped at 6000 chars by the
    // frozen schema, so size comes from entity count; varied text keeps the
    // compression ratio under the 100x budget).
    const resumes = Array.from({ length: 500 }, (_, i) =>
      makeBackupResume(`第${i}份：${buildLargeVariedText(10 * 1024)}`),
    );
    const entities = {
      ...emptyEntityCollection(),
      resumes,
    } as unknown as Parameters<typeof packBackupPackage>[0];
    const { bytes } = await packBackupPackage(entities, { appVersion: "2.0.0" });

    // IN-02: corpus is deterministic (seeded PRNG); assert the archive sits
    // inside every budget before upload so the test exercises the happy path
    // rather than tripping a budget guard by accident.
    const packedEntries = unzipSync(bytes);
    const uncompressedTotal = Object.values(packedEntries).reduce((sum, entry) => sum + entry.length, 0);
    expect(bytes.length).toBeLessThanOrEqual(DEFAULT_BACKUP_BUDGETS.maxCompressedBytes);
    expect(Object.keys(packedEntries).length).toBeLessThanOrEqual(DEFAULT_BACKUP_BUDGETS.maxEntries);
    expect(uncompressedTotal).toBeLessThanOrEqual(DEFAULT_BACKUP_BUDGETS.maxTotalUncompressedBytes);
    expect(uncompressedTotal / bytes.length).toBeLessThanOrEqual(DEFAULT_BACKUP_BUDGETS.maxCompressionRatio);

    await page.goto("/app/data");
    // Main-thread heartbeat: a 20ms interval whose counter must keep
    // advancing while the inspection busy indicator is visible.
    await page.evaluate(() => {
      const w = window as unknown as { __ticks: number };
      w.__ticks = 0;
      setInterval(() => {
        w.__ticks += 1;
      }, 20);
    });

    await page.getByLabel("选择备份 ZIP 文件").setInputFiles({
      name: "big-backup.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(bytes),
    });

    // If unzip/SHA-256 ran on the main thread, timers would freeze during the
    // busy window and this predicate would time out.
    const heartbeatKept = await page
      .waitForFunction(
        () => {
          const w = window as unknown as { __ticks: number; __tickBase?: number };
          if (w.__tickBase === undefined) w.__tickBase = w.__ticks;
          const busy = document.body.textContent?.includes("正在检查") ?? false;
          return busy && w.__ticks - w.__tickBase >= 3;
        },
        null,
        { timeout: 15000 },
      )
      .then(() => true)
      .catch(() => false);
    expect(heartbeatKept).toBe(true);

    // 说明文字里也含“检查通过”字样，必须锁定检查结论的 alert 标签
    await expect(page.getByRole("status").getByText("检查通过", { exact: true })).toBeVisible({ timeout: 30000 });
    const mode = await page.evaluate(
      () => (window as unknown as { __backupWorkerMode?: string }).__backupWorkerMode,
    );
    expect(mode).toBe("worker");
  });

  test("8. 资产库：搜索、归档、恢复、删除与会话撤销", async ({ page }) => {
    await createMasterViaWizard(page, { name: "资产库母版", summary: "独特关键词：可观测性布道师。" });
    await page.goto("/app/resumes");
    // 搜索命中正文
    await page.getByLabel("搜索").fill("可观测性布道师");
    await expect(page.getByText("资产库母版")).toBeVisible();
    // 无结果 → 一键清除
    await page.getByLabel("搜索").fill("绝不可能命中的词");
    await expect(page.getByRole("heading", { name: "没有匹配的简历", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "清除搜索与筛选" }).click();
    await expect(page.getByText("资产库母版")).toBeVisible();
    // 归档 → 显示已归档 → 恢复
    const recordActions = page.getByRole("list", { name: "简历列表" }).getByRole("button", { name: /^操作：/ }).first();
    await recordActions.click();
    await page.getByRole("button", { name: "归档" }).first().click();
    await page.getByLabel("显示已归档").check();
    await expect(page.getByText("已归档").first()).toBeVisible();
    await recordActions.click();
    await page.getByRole("button", { name: "恢复" }).first().click();
    await expect(page.getByText("资产库母版")).toBeVisible();
    // 删除（确认）→ 会话内撤销
    await recordActions.click();
    await page.getByRole("button", { name: "删除" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /确认删除/ }).click();
    await expect(page.getByRole("heading", { name: /还没有简历|没有匹配的简历/ })).toBeVisible();
    await page.getByRole("button", { name: "撤销" }).click();
    await expect(page.getByText("资产库母版")).toBeVisible();
  });
});

test.describe("API-02 Mock 与 AI 候选审核", () => {
  test("9. Mock 成功流：候选出现且未经确认不写入；fixture 证据不可解析时 fail-safe（F-R2-B02）", async ({ page }) => {
    // 真实 mock-server SSE 成功流：候选完整出现，但 fixture 证据指向冻结
    // fixture 实体而非本次向导的真实 taskId——按可验证证据语义全部 blocked，
    // 不提供任何写入口径（这正是事实安全边界在真实浏览器中的负向证明）。
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-02-stream-complete"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    // M1 没有 AI 设置界面（F12 随 M2）：直接向 secrets 库预置提供方并重载
    await seedAiProvider(page);
    await page.reload();
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("AI 母版");
    await page.getByLabel("姓名").fill("王五");
    await page.getByRole("button", { name: "让 AI 给出候选" }).first().click();
    await page.getByRole("button", { name: "生成候选" }).click();
    const reviewRegion = page.getByRole("region", { name: /AI 候选审核区/ });
    await expect(reviewRegion.getByText(/AI 候选 · 证据等级/).first()).toBeVisible({ timeout: 15000 });
    // 未经确认不写入草稿
    await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("");
    // fixture 证据引用无法解析到本次 factualContext：无任何采用入口
    await expect(reviewRegion.getByRole("button", { name: "采用", exact: true })).toHaveCount(0);
    await expect(reviewRegion.getByRole("button", { name: "编辑后采用" })).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("");
  });

  test("9a. 注入可解析证据的候选：显式采用后写入（F-R2-B02 正向）", async ({ page }) => {
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await seedAiProvider(page);
    await page.reload();
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("AI 母版");
    await page.getByLabel("姓名").fill("王五");
    await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("我主导订单系统重构，负责核心链路稳定性治理。");
    // 等自动保存落库，拿真实 taskId 作为证据 entityId
    const taskId = await waitForWizardDraftTaskId(page);

    const events = [
      { eventId: "00000001-0000-4000-8000-000000000000", sequence: 0, type: "started", requestId: "11111111-1111-4111-8111-111111111111", capability: "API-02", timestamp: "2026-08-27T08:00:00Z" },
      {
        eventId: "00000002-0000-4000-8000-000000000000", sequence: 1, type: "completed", requestId: "11111111-1111-4111-8111-111111111111", capability: "API-02", timestamp: "2026-08-27T08:00:01Z",
        data: {
          candidates: [
            {
              candidateId: "66666666-6666-4666-8666-666666666669",
              text: "主导订单系统重构，负责核心链路稳定性治理。",
              evidenceRefs: [
                { entityType: "resume", entityId: taskId, itemId: null, fieldPath: "/basics/summary", quote: "订单系统重构", range: null },
              ],
              evidenceLevel: "E1",
              rationale: "基于你已填写的事实提炼。",
              warnings: [],
            },
          ],
          missingQuestions: [],
        },
        provider: "kimi", model: "mock-model", promptVersion: "2.0.0-prompt.1",
        usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
      },
    ];
    await page.route("**/api/v2/ai/resume-fields:assist", async (route) => {
      const requestId = route.request().headers()["x-request-id"]!;
      const sseBody = events.map((event) => `data: ${JSON.stringify({ ...event, requestId })}\n\n`).join("");
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Contract-Version": "2.0.0",
          "X-Request-Id": requestId,
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Expose-Headers": "X-Contract-Version, X-Request-Id",
        },
        body: sseBody,
      });
    });

    await page.getByRole("button", { name: "让 AI 给出候选" }).first().click();
    await page.getByRole("button", { name: "生成候选" }).click();
    const reviewRegion = page.getByRole("region", { name: /AI 候选审核区/ });
    await expect(reviewRegion.getByText(/AI 候选 · 证据等级 E1/)).toBeVisible({ timeout: 15000 });
    // 未经确认不写入草稿（仍是用户原文）
    await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue(
      "我主导订单系统重构，负责核心链路稳定性治理。",
    );
    // 证据可解析 → 采用是显式动作，采用后写入
    await reviewRegion.getByRole("button", { name: "采用", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue(
      "主导订单系统重构，负责核心链路稳定性治理。",
    );
  });

  test("9b. Mock 错误：结构化失败呈现，流程可继续", async ({ page }) => {
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-02-retryable-error"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await seedAiProvider(page);
    await page.reload();
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("AI 错误母版");
    await page.getByLabel("姓名").fill("王五");
    await page.getByRole("button", { name: "让 AI 给出候选" }).first().click();
    await page.getByRole("button", { name: "生成候选" }).click();
    await expect(page.getByText(/生成失败|可以重试|检查 AI 配置/).first()).toBeVisible({ timeout: 15000 });
    // 错误后仍可手工继续（AI 不可用不阻塞流程）
    await expect(page.getByRole("button", { name: "下一步" })).toBeEnabled();
  });

  test("9c. Mock 取消：用户取消后呈现取消态", async ({ page }) => {
    await page.addInitScript(
      ([key]) => window.localStorage.setItem(key as string, "api-02-stream-cancelled"),
      [MOCK_SCENARIO_KEY],
    );
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await seedAiProvider(page);
    await page.reload();
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("AI 取消母版");
    await page.getByLabel("姓名").fill("王五");
    await page.getByRole("button", { name: "让 AI 给出候选" }).first().click();
    await page.getByRole("button", { name: "生成候选" }).click();
    await page.getByRole("button", { name: "取消", exact: true }).click();
    await expect(page.getByText(/已取消/).first()).toBeVisible({ timeout: 15000 });
  });

  test("9d. 事实安全边界：E3 转追问、unknown 禁止写入、missingQuestions 保留（B-02/F-R2-B02）", async ({ page }) => {
    // F-R2-B02：E2 候选必须携带可解析证据——entityId 是本次向导的真实
    // taskId，quote 逐字出现在当前字段文本中。因此先填写字段、等待自动保存，
    // 从 IndexedDB 读出真实 taskId 后再注册路由拦截。
    await page.goto("/app/resumes/new");
    await dismissDraftDialog(page);
    await seedAiProvider(page);
    await page.reload();
    await dismissDraftDialog(page);
    await page.getByLabel("母版名称").fill("边界母版");
    await page.getByLabel("姓名").fill("王五");
    await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("我主导订单系统重构，负责核心链路稳定性治理。");

    // 等待自动保存落库后读取真实 taskId
    const wizardTaskId = await waitForWizardDraftTaskId(page);

    // Inject a legal API-02 SSE stream with E3 / unknown / E2 candidates and
    // missingQuestions via route interception (frozen fixtures stay untouched).
    const events = [
      { eventId: "00000001-0000-4000-8000-000000000000", sequence: 0, type: "started", requestId: "11111111-1111-4111-8111-111111111111", capability: "API-02", timestamp: "2026-08-27T08:00:00Z" },
      {
        eventId: "00000002-0000-4000-8000-000000000000", sequence: 1, type: "completed", requestId: "11111111-1111-4111-8111-111111111111", capability: "API-02", timestamp: "2026-08-27T08:00:01Z",
        data: {
          candidates: [
            {
              candidateId: "66666666-6666-4666-8666-666666666661",
              text: "主导百人团队并创造一亿元营收。",
              evidenceRefs: [],
              evidenceLevel: "E3",
              rationale: "基于有限信息的推断。",
              warnings: [],
            },
            {
              candidateId: "66666666-6666-4666-8666-666666666662",
              text: "证据等级不明的候选文本。",
              evidenceRefs: [],
              evidenceLevel: "unknown",
              rationale: "等级未知。",
              warnings: [],
            },
            {
              candidateId: "66666666-6666-4666-8666-666666666663",
              text: "主导订单系统重构，负责核心链路稳定性治理。",
              evidenceRefs: [
                { entityType: "resume", entityId: wizardTaskId, itemId: null, fieldPath: "/basics/summary", quote: "订单系统重构", range: null },
              ],
              evidenceLevel: "E2",
              rationale: "基于你已填写的事实提炼。",
              warnings: [],
            },
          ],
          missingQuestions: ["团队规模是多少？", "营收数据的出处是什么？"],
        },
        provider: "kimi", model: "mock-model", promptVersion: "2.0.0-prompt.1",
        usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
      },
    ];
    await page.route("**/api/v2/ai/resume-fields:assist", async (route) => {
      const requestId = route.request().headers()["x-request-id"]!;
      const sseBody = events.map((event) => `data: ${JSON.stringify({ ...event, requestId })}\n\n`).join("");
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Contract-Version": "2.0.0",
          "X-Request-Id": requestId,
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Expose-Headers": "X-Contract-Version, X-Request-Id",
        },
        body: sseBody,
      });
    });

    await page.getByRole("button", { name: "让 AI 给出候选" }).first().click();
    await page.getByRole("button", { name: "生成候选" }).click();

    const reviewRegion = page.getByRole("region", { name: /AI 候选审核区/ });
    // missingQuestions 完整展示
    await expect(reviewRegion.getByText("AI 需要向你确认的问题")).toBeVisible({ timeout: 15000 });
    await expect(reviewRegion.getByText("团队规模是多少？")).toBeVisible();
    await expect(reviewRegion.getByText("营收数据的出处是什么？")).toBeVisible();

    // E3：转为追问，无写入口径
    const e3Card = page.locator("li", { hasText: "主导百人团队并创造一亿元营收。" });
    await expect(e3Card.getByText(/推断，仅作追问/)).toBeVisible();
    await expect(e3Card.getByRole("button", { name: "采用", exact: true })).toHaveCount(0);
    await expect(e3Card.getByRole("button", { name: "编辑后采用" })).toHaveCount(0);

    // unknown：fail-safe 禁止写入
    const unknownCard = page.locator("li", { hasText: "证据等级不明的候选文本。" });
    await expect(unknownCard.getByText(/已按安全策略禁止写入/)).toBeVisible();
    await expect(unknownCard.getByRole("button", { name: "采用", exact: true })).toHaveCount(0);
    await expect(unknownCard.getByRole("button", { name: "编辑后采用" })).toHaveCount(0);

    // E2 带证据：可采用，且写入是显式动作
    const e2Card = page.locator("li", { hasText: "主导订单系统重构，负责核心链路稳定性治理。" });
    await e2Card.getByRole("button", { name: "采用", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue("主导订单系统重构，负责核心链路稳定性治理。");
  });

  test("10. IndexedDB 不可用时给出真实限制而非假界面", async ({ context, page }) => {
    await context.addInitScript(() => {
      Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true });
    });
    await page.goto("/app");
    await expect(page.getByText("无法进入工作台")).toBeVisible();
    await expect(page.getByText(/本地存储不可用/)).toBeVisible();
    // 提供真实解决办法与重新检测
    await expect(page.getByRole("button", { name: "重新检测" })).toBeVisible();
    await expect(page.getByRole("link", { name: "返回首页" })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// B-04 heartbeat test helpers
// ---------------------------------------------------------------------------

/**
 * Deterministic varied text (~targetBytes UTF-8) so the zip ratio stays
 * < 100x (IN-02): a seeded mulberry32 PRNG replaces Math.random — the corpus
 * is byte-identical on every run, so the heartbeat test never flakes on an
 * unlucky highly-compressible draw.
 */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildLargeVariedText(targetBytes: number, seed = 20260828): string {
  const random = mulberry32(seed);
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const parts: string[] = [];
  let size = 0;
  let i = 0;
  while (size < targetBytes) {
    let token = "";
    for (let j = 0; j < 11; j += 1) token += alphabet[Math.floor(random() * alphabet.length)];
    const part = `第${i}段：可观测性、分布式追踪、简历正文与项目描述 ${token}。\n`;
    parts.push(part);
    size += part.length * 3; // CJK ≈ 3 bytes UTF-8
    i += 1;
  }
  return parts.join("");
}

/** Minimal contract-valid Resume with a large summary (mirrors local-data test helpers). */
function makeBackupResume(summary: string) {
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 0,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      archivedAt: null,
    },
    name: "心跳测试大备份",
    language: "zh-CN",
    targetRoles: ["后端工程师"],
    content: {
      basics: { fullName: "心跳", summary },
      work: [],
      projects: [],
      education: [],
      skills: [],
    },
    presentation: {
      templateId: "classic",
      paper: "A4",
      appearance: {},
      sectionOrder: [],
      hiddenSections: [],
    },
    completeness: 0,
    warnings: [],
    lastCheckedAt: null,
    status: "active",
  };
}
