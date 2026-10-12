import { expect, test, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFileSync as _readFileSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * M3 视觉证据矩阵（F05 预览/导出 + F09 工作区入口）：
 * 六类模板 × 中文/英文/混合/长文本 × A4/Letter × 灰度（模拟）× 三档视口。
 *
 * 普通运行写入 git-ignored 的 test-results/visual/；
 * RECORD_EVIDENCE=1 时刷新受评审证据目录 docs/prd-v2/evidence/m3-frontend/。
 *
 * 覆盖策略（维度全覆盖而非笛卡尔积，逐项可核对）：
 * - 模板×语料：6×4=24 张（1280x800），纸张按组合序号交替 A4/Letter；
 * - 三档视口：template-ats/zh、template-consulting/mixed、
 *   template-international-bilingual/en 各 3 张；
 * - 灰度：每模板一张（zh 语料，CSS filter 模拟灰度打印，已如实标注为模拟）；
 * - 导出门禁：警告对话框 1 张 + 阻断禁用态 1 张。
 */

const EVIDENCE_DIR = "../../docs/prd-v2/evidence/m3-frontend";
const OUTPUT_DIR = process.env.RECORD_EVIDENCE === "1" ? EVIDENCE_DIR : "test-results/visual";

const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const TEMPLATES = [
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
] as const;

const FIXTURE_DIR = fileURLToPath(
  new URL("../../../packages/contracts/fixtures/v2/common", import.meta.url),
);

function loadCorpus(name: string): { content: unknown; presentation: unknown } {
  const raw = JSON.parse(
    _readFileSync(resolve(FIXTURE_DIR, name), "utf8"),
  ) as { content: unknown; presentation: unknown };
  return raw;
}

/** F05-AC05 长文本语料：长公司名、长链接、五段经历、两页容量。 */
function longCorpus(): { content: unknown; presentation: unknown } {
  const base = loadCorpus("zh-tech-resume.json");
  const content = base.content as {
    basics: { links: { label: string; url: string }[] };
    work: Record<string, unknown>[];
  };
  const work0 = content.work[0]!;
  content.basics.links = [
    {
      label: "作品集",
      url: "https://example.com/portfolio/with/an/extremely/long/path/that/keeps/going/for/testing",
    },
  ];
  content.work = Array.from({ length: 5 }, (_, i) => ({
    ...work0,
    itemId: `77777777-7777-4777-8777-${String(i + 1).padStart(12, "0")}`,
    title: `某超长公司名称示例科技集团股份有限责任公司的分支机构第${i + 1}事业部`,
    bullets: Array.from(
      { length: 5 },
      (_, j) =>
        `第 ${j + 1} 条：主导超大规模分布式批处理平台的性能优化与稳定性建设，将核心链路耗时从 30 分钟降至 12 分钟，并建立覆盖全链路的观测与回放体系。`,
    ),
  }));
  return base;
}

const CORPORA: { id: string; label: string; load: () => { content: unknown; presentation: unknown } }[] = [
  { id: "zh", label: "中文", load: () => loadCorpus("zh-tech-resume.json") },
  { id: "en", label: "英文", load: () => loadCorpus("en-resume.json") },
  { id: "mixed", label: "混合", load: () => loadCorpus("mixed-resume.json") },
  { id: "long", label: "长文本", load: longCorpus },
];

async function seedPreviewResume(
  page: Page,
  id: string,
  corpus: { content: unknown; presentation: unknown },
  templateId: string,
  paper: "A4" | "Letter",
) {
  await page.goto("/app");
  await page.evaluate(
    async ({ id: resumeId, corpus: data, templateId: tpl, paper: p }) => {
      const now = new Date().toISOString();
      const presentation = {
        ...(data.presentation as Record<string, unknown>),
        templateId: tpl,
        paper: p,
      };
      const entity = {
        meta: {
          id: resumeId,
          schemaVersion: "2.0.0",
          revision: 1,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        },
        name: `视觉证据-${tpl}`,
        language: "zh-CN",
        targetRoles: ["后端工程师"],
        content: data.content,
        presentation,
        completeness: 0.8,
        warnings: [],
        lastCheckedAt: null,
        status: "active",
      };
      const row = { ...entity, ...entity.meta };
      const deadline = Date.now() + 15000;
      for (;;) {
        const status = await new Promise<"done" | "retry">((resolveStore, reject) => {
          const request = indexedDB.open("jdlens-business-v2");
          request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains("resumes")) {
              db.close();
              resolveStore("retry");
              return;
            }
            const tx = db.transaction("resumes", "readwrite");
            tx.objectStore("resumes").put(row);
            tx.oncomplete = () => {
              db.close();
              resolveStore("done");
            };
            tx.onerror = () => {
              db.close();
              reject(tx.error);
            };
          };
          request.onerror = () => reject(request.error);
          request.onblocked = () => resolveStore("retry");
        });
        if (status === "done") return;
        if (Date.now() > deadline) throw new Error("resumes store never appeared");
        await new Promise((r) => setTimeout(r, 100));
      }
    },
    { id, corpus, templateId, paper },
  );
}

async function shot(page: Page, name: string) {
  await mkdir(OUTPUT_DIR, { recursive: true });
  await page.screenshot({ path: `${OUTPUT_DIR}/${name}.png`, fullPage: true });
}

test.describe("M3 视觉证据矩阵", () => {
  test("十五模板 × 四档语料 × A4/Letter（1280x800）", async ({ page }) => {
    test.setTimeout(600000);
    await page.setViewportSize({ width: 1280, height: 800 });
    let combo = 0;
    for (const templateId of TEMPLATES) {
      for (const corpus of CORPORA) {
        const paper = combo % 2 === 0 ? "A4" : "Letter";
        combo += 1;
        const id = `77777777-7777-4777-8777-${String(combo).padStart(12, "0")}`;
        await seedPreviewResume(page, id, corpus.load(), templateId, paper);
        await page.goto(`/app/resumes/${id}/preview`);
        await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
        await shot(page, `m3-preview-${templateId}-${corpus.id}-${paper.toLowerCase()}-1280x800`);
      }
    }
  });

  test("三档视口（代表组合）", async ({ page }) => {
    test.setTimeout(180000);
    const combos: { templateId: string; corpusId: string }[] = [
      { templateId: "inkline-ats", corpusId: "zh" },
      { templateId: "consult-narrative", corpusId: "mixed" },
      { templateId: "bilingual-twin", corpusId: "en" },
    ];
    let index = 100;
    for (const combo of combos) {
      const corpus = CORPORA.find((c) => c.id === combo.corpusId)!;
      const id = `77777777-7777-4777-8777-${String(index).padStart(12, "0")}`;
      index += 1;
      await seedPreviewResume(page, id, corpus.load(), combo.templateId, "A4");
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/app/resumes/${id}/preview`);
        await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
        await shot(page, `m3-preview-${combo.templateId}-${combo.corpusId}-${viewport.name}`);
      }
    }
  });

  test("灰度模拟（每模板，打印可读性走查）", async ({ page }) => {
    test.setTimeout(360000);
    await page.setViewportSize({ width: 1280, height: 800 });
    let index = 200;
    for (const templateId of TEMPLATES) {
      const id = `77777777-7777-4777-8777-${String(index).padStart(12, "0")}`;
      index += 1;
      await seedPreviewResume(page, id, CORPORA[0]!.load(), templateId, "A4");
      await page.goto(`/app/resumes/${id}/preview`);
      await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
      // 模拟灰度打印（如实标注：CSS filter 模拟，非真实打印机光栅化）
      await page.addStyleTag({
        content: ".resume-page { filter: grayscale(1) !important; }",
      });
      await shot(page, `m3-preview-${templateId}-zh-grayscale-simulated-1280x800`);
    }
  });

  test("导出门禁：警告对话框与阻断禁用态", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    // 警告：缺联系方式
    await seedPreviewResume(
      page,
      "77777777-7777-4777-8777-000000000301",
      loadCorpus("zh-tech-resume.json"),
      "template-ats",
      "A4",
    );
    await page.evaluate(async (id) => {
      const db = await new Promise<IDBDatabase>((resolveDb, reject) => {
        const req = indexedDB.open("jdlens-business-v2");
        req.onsuccess = () => resolveDb(req.result);
        req.onerror = () => reject(req.error);
      });
      const tx = db.transaction("resumes", "readwrite");
      const row = await new Promise<Record<string, unknown>>((resolveRow, reject) => {
        const get = tx.objectStore("resumes").get(id);
        get.onsuccess = () => resolveRow(get.result as Record<string, unknown>);
        get.onerror = () => reject(get.error);
      });
      const content = row["content"] as { basics: Record<string, unknown> };
      content.basics.email = null;
      content.basics.phone = null;
      await new Promise<void>((resolvePut, reject) => {
        const tx2 = db.transaction("resumes", "readwrite");
        tx2.objectStore("resumes").put(row);
        tx2.oncomplete = () => resolvePut();
        tx2.onerror = () => reject(tx2.error);
      });
      db.close();
    }, "77777777-7777-4777-8777-000000000301");
    await page.goto("/app/resumes/77777777-7777-4777-8777-000000000301/preview");
    await page.getByRole("button", { name: "导出 PDF" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await shot(page, "m3-export-dialog-warning-1280x800");
    await page.getByRole("button", { name: "取消" }).click();

    // 阻断：单条正文超过整页容量；长 URL 已由模板安全换行。
    const blocking = loadCorpus("zh-tech-resume.json");
    (blocking.content as { work: { bullets: string[] }[] }).work[0]!.bullets = [
      // 合法 3990 字单条正文，继续验证整页溢出阻断。
      "单条超页内容。".repeat(570),
    ];
    await seedPreviewResume(
      page,
      "77777777-7777-4777-8777-000000000302",
      blocking,
      "template-ats",
      "A4",
    );
    await page.goto("/app/resumes/77777777-7777-4777-8777-000000000302/preview");
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeDisabled();
    await shot(page, "m3-export-blocked-1280x800");
  });
});

test.afterAll(async () => {
  if (process.env.RECORD_EVIDENCE !== "1") return;
  // 证据清单（如实说明灰度为模拟），含逐文件条目供评审核对
  const files: { path: string; bytes: number; sha256: string }[] = [];
  const entries = (await readdir(EVIDENCE_DIR)).filter((name) => name !== "MANIFEST.json").sort();
  for (const name of entries) {
    const data = await readFile(resolve(EVIDENCE_DIR, name));
    files.push({ path: name, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") });
  }
  const manifest = {
    generatedAt: new Date().toISOString(),
    notes: [
      "灰度截图为 CSS filter grayscale(1) 模拟，真实打印机灰度光栅化列为人工走查项。",
      "PDF 渲染页 PNG 由 pdftoppm 从真实导出文件生成（见 pdf-*.png 与脚本记录）。",
      "perf.json 为性能预算测量（同目录）。",
      "M3-FE-B3 披露：en-resume/mixed-resume 冻结 fixture 正文实为中文，en/mixed 维度验证的是语言元数据与渲染路径而非英文语料；契约冻结不可改 fixture，真英文语料矩阵随契约演进解决。",
    ],
    files,
  };
  await writeFile(`${EVIDENCE_DIR}/MANIFEST.json`, JSON.stringify(manifest, null, 2));
});
