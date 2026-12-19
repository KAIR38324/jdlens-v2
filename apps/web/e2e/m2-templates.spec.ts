import { getTemplate } from "../app/app/_lib/templates";
import { openEditorDesign } from "./editor-chrome";
import { expect, test, type Page } from "@playwright/test";
import {
  createMasterViaWizard,
  expectNoHorizontalOverflow,
  watchConsoleErrors,
} from "./helpers";

/**
 * F06 模板体系：正式注册、旧 ID 兼容映射与选择器语义。
 *
 * 截图矩阵（十五模板 × 语料 × 灰度 × Letter × 密度）在 rs3-templates.spec.ts；
 * 本规格守护：切换正文不变/可撤销、选择器元信息与中风险如实提示、向导卡片、
 * 纸张全部可用、六个旧 ID 经兼容映射继续正常渲染且不静默改写存储值。
 */

/** 正式模板（与 TEMPLATE-CATALOG.md 一致）。 */
export const ALL_TEMPLATE_IDS = [
  "inkline-ats",
  "classic-balance",
  "han-elegant",
  "stack-ledger",
  "arch-blueprint",
  "lead-vista",
  "consult-narrative",
  "product-case",
  "growth-pulse",
  "sales-compass",
  "campus-origin",
  "scholar-record",
  "global-english",
  "bilingual-twin",
  "portfolio-folio",
  "qingjian-apply",
  "campus-jade",
  "career-chronicle",
  "engineering-dossier",
  "impact-brief",
  "designer-portfolio",
  "designer-portfolio-clay",
] as const;

/** 旧注册表 ID → RS3 正式 ID（与 LEGACY_TEMPLATE_MAP 一致，e2e 侧独立核对）。 */
export const LEGACY_TEMPLATE_MAP: Record<string, string> = {
  "template-ats": "inkline-ats",
  "template-engineering": "stack-ledger",
  "template-consulting": "consult-narrative",
  "template-campus-academic": "campus-origin",
  "template-creative-product": "portfolio-folio",
  "template-international-bilingual": "bilingual-twin",
};

/** 读取简历正文与 presentation 快照（IndexedDB resumes 存根）。 */
async function readResumeRow(page: Page, id: string): Promise<Record<string, unknown> | null> {
  return page.evaluate(async (resumeId) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("resumes", "readonly");
        const request = tx.objectStore("resumes").get(resumeId);
        request.onsuccess = () => resolve((request.result as Record<string, unknown>) ?? null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, id);
}

/** 直灌一个使用旧模板 ID 的母版（兼容映射的 e2e 输入）。 */
async function seedLegacyResume(page: Page, id: string, legacyTemplateId: string) {
  await page.goto("/app");
  await page.evaluate(
    async ({ resumeId, templateId }) => {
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
        name: `旧模板母版-${templateId}`,
        language: "zh-CN",
        targetRoles: ["后端工程师"],
        content: {
          basics: {
            fullName: "旧模板测试用户",
            headline: "后端工程师",
            email: "legacy@example.invalid",
            phone: null,
            location: "上海",
            summary: "用于验证旧模板 ID 兼容映射的中文总结。",
            links: [],
          },
          targetRoles: ["后端工程师"],
          work: [
            {
              itemId: "66666666-6666-4666-8666-000000081001",
              title: "旧版示例科技有限公司",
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
              itemId: "66666666-6666-4666-8666-000000082001",
              title: "示例大学",
              subtitle: "计算机科学",
              startDate: { year: 2019, month: 9 },
              endDate: { year: 2023, month: 6 },
              current: false,
              bullets: [],
              keywords: [],
              details: {},
            },
          ],
          skills: [],
          certifications: [],
          awards: [],
          languages: [],
          customSections: [],
        },
        presentation: {
          templateId,
          paper: "A4",
          appearance: {},
          sectionOrder: ["work", "education"],
          hiddenSections: [],
        },
        completeness: 0.8,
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
    },
    { resumeId: id, templateId: legacyTemplateId },
  );
}

function templateCard(page: Page, templateId: string) {
  return page.getByRole("button", { name: "试穿" + getTemplate(templateId)!.name, exact: true });
}

async function expectSavedTemplate(page: Page, id: string, templateId: string) {
  await expect.poll(async () => (await readResumeRow(page, id))?.["presentation"]).toMatchObject({ templateId });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
}

async function applyTemplate(page: Page, id: string, templateId: string) {
  await openEditorDesign(page, "模板");
  const card = templateCard(page, templateId);
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "应用样式", exact: true }).click();
  await expectSavedTemplate(page, id, templateId);
  await page.getByRole("button", { name: "关闭样式快捷栏" }).click();
}

test.describe("F06 模板体系：切换与选择器", () => {
  test("正式模板逐一切换：正文不变、可预览、可撤销", async ({ page }) => {
    test.setTimeout(240_000);
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, {
      name: "F06 模板矩阵母版",
      fullName: "模板测试用户",
      summary: "用于验证模板切换的中文总结。English mixed summary for bilingual templates.",
    });
    await page.goto(`/app/resumes/${id}/edit`);
    await expect(page.getByLabel("简历名称")).toBeVisible();

    const rowBefore = await readResumeRow(page, id);
    const contentBefore = JSON.stringify(rowBefore?.["content"]);

    const preview = page.getByRole("region", { name: "实时预览滚动区" });
    // 初始模板即列表首项 inkline-ats：先切到另一模板，保证循环第一步的
    // 「撤销后不等于当前值」断言有可回退的不同值
    let previous = "classic-balance";
    await applyTemplate(page, id, previous);
    // 关键正文字段：任何模板下都必须完整呈现（正文不变的可观察证据）
    const fragments = ["模板测试用户", "示例大学", "TypeScript"];

    for (const templateId of ALL_TEMPLATE_IDS) {
      await applyTemplate(page, id, templateId);
      for (const fragment of fragments) {
        await expect(preview, `${templateId} 下应呈现「${fragment}」`).toContainText(fragment);
      }
      // 撤销一步：模板选择回退，正文仍不变（命令模型 createTemplateCommand）
      await page.getByRole("button", { name: /^撤销/ }).click();
      await expectSavedTemplate(page, id, previous);
      expect(JSON.stringify((await readResumeRow(page, id))?.["content"])).toBe(contentBefore);
      await page.getByRole("button", { name: /^重做/ }).click();
      await expectSavedTemplate(page, id, templateId);
      previous = templateId;
    }

    // 全部切换后，IndexedDB 中的正文与初始快照逐字节一致
    const rowAfter = await readResumeRow(page, id);
    expect(JSON.stringify(rowAfter?.["content"])).toBe(contentBefore);
    expect(consoleWatch.errors).toEqual([]);
  });

  test("选择器如实展示场景/语言/栏数/密度/纸张/ATS 风险", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, { name: "F06 选择器母版" });
    await page.goto(`/app/resumes/${id}/edit`);

    await page.getByText("版式说明", { exact: true }).click();
    const meta = page.getByTestId("template-meta");
    await expect(meta).toBeVisible();
    await expect(meta).toContainText("ATS 极简");
    await expect(meta).toContainText("单栏");
    await expect(meta).toContainText("中英混合");
    await expect(meta).toContainText("推荐中密度");
    await expect(meta).toContainText("A4/Letter");
    await expect(meta).toContainText("ATS 低风险");

    // bilingual-twin：atsRisk=medium，选择器与提示条必须如实警示
    await applyTemplate(page, id, "bilingual-twin");
    await page.getByText("ATS 提示", { exact: true }).click();
    await expect(meta).toBeVisible();
    await expect(meta).toContainText("国际双语");
    await expect(meta).toContainText("双栏");
    await expect(meta).toContainText("ATS 风险中等");
    await expect(page.getByText("ATS 提示")).toBeVisible();

    // portfolio-folio：同为中风险
    await applyTemplate(page, id, "portfolio-folio");
    await page.getByText("ATS 提示", { exact: true }).click();
    await expect(meta).toBeVisible();
    await expect(meta).toContainText("产品创意");
    await expect(meta).toContainText("ATS 风险中等");

    // 低风险模板无警示条
    await applyTemplate(page, id, "stack-ledger");
    await page.getByText("版式说明", { exact: true }).click();
    await expect(meta).toBeVisible();
    await expect(meta).toContainText("技术研发");
    await expect(page.getByText("ATS 提示", { exact: true })).toHaveCount(0);
    expect(consoleWatch.errors).toEqual([]);
  });

  test("向导展示全部模板以及两款作品集式简历的实时纸张", async ({ page }) => {
    await page.goto("/app/resumes/new");
    const radios = page.locator('input[name="wizard-template"]');
    await expect(radios).toHaveCount(ALL_TEMPLATE_IDS.length);
    expect(await radios.evaluateAll(inputs => inputs.map(input => (input as HTMLInputElement).value))).toEqual([...ALL_TEMPLATE_IDS]);
    await expect(page.getByText("同衡", { exact: true }).first()).toBeVisible();
    // 中风险卡片含如实警示
    await expect(
      page.getByText("该模板版式较自由（双栏或视觉化）", { exact: false }).first(),
    ).toBeVisible();
    for (const [name, variant] of [["作品集式简历（白底）", "white"], ["作品集式简历（陶土配色）", "clay"]] as const) {
      await page.getByRole("radio", { name: new RegExp(name) }).check();
      const paper = page.getByRole("region", { name: "简历纸张" }).locator(`.pp-sheets [data-designer-portfolio="${variant}"]`).first();
      await expect(paper.getByRole("heading", { name: "林晓" })).toHaveCSS("font-family", /JDLens Noto Serif SC/);
      await expect(paper.locator("[data-portfolio-result]").first()).toContainText("14 → 8");
    }
  });

  test("正式模板 A4/Letter 全部可用（纸张选择器无禁用项）", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    test.setTimeout(180_000);
    const id = await createMasterViaWizard(page, { name: "F06 纸张母版" });
    await page.goto(`/app/resumes/${id}/edit`);

    const paperA4 = page.locator('select[aria-label="纸张"] option[value="A4"]');
    const paperLetter = page.locator('select[aria-label="纸张"] option[value="Letter"]');

    for (const templateId of ALL_TEMPLATE_IDS) {
      await openEditorDesign(page, "模板");
      const card = templateCard(page, templateId);
      await card.click();
      await expect(card).toHaveAttribute("aria-pressed", "true");
      await openEditorDesign(page, "样式");
      await expect(paperA4, `${templateId} 不应禁用 A4`).toBeEnabled();
      await expect(paperLetter, `${templateId} 不应禁用 Letter`).toBeEnabled();
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("六个旧模板 ID 经兼容映射继续渲染，存储值不被静默改写", async ({ page }) => {
    test.setTimeout(180_000);
    const consoleWatch = watchConsoleErrors(page);
    let index = 0;
    for (const [legacyId, officialId] of Object.entries(LEGACY_TEMPLATE_MAP)) {
      index += 1;
      const id = `66666666-6666-4666-8666-${String(index).padStart(12, "0")}`;
      await seedLegacyResume(page, id, legacyId);

      // 只读预览：内容完整渲染（不崩溃、不丢内容）
      await page.goto(`/app/resumes/${id}/preview`);
      await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
      const previewRegion = page.getByRole("region", { name: "预览滚动区" });
      await expect(previewRegion).toContainText("旧模板测试用户");
      await expect(previewRegion).toContainText("旧版示例科技有限公司");
      await expect(previewRegion).toContainText("将批处理耗时从 30 分钟降至 12 分钟");

      // 编辑器：选择器显示映射后的正式模板名；存储仍是旧 ID（保守、可撤销）
      await page.goto(`/app/resumes/${id}/edit`);
      await openEditorDesign(page, "模板");
      await expect(templateCard(page, officialId)).toHaveAttribute("aria-pressed", "true");
      const row = await readResumeRow(page, id);
      expect(row?.["presentation"] && (row["presentation"] as Record<string, unknown>)["templateId"]).toBe(legacyId);
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("旧模板预览无横向溢出", async ({ page }) => {
    const id = "66666666-6666-4666-8666-000000000099";
    await seedLegacyResume(page, id, "template-engineering");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
