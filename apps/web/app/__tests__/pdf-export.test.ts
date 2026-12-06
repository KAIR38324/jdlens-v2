/**
 * F05 PDF 引擎单元测试：换行/分页/字体预检/文件装配/文件名安全。
 * 字体资产从磁盘读取（与浏览器 fetch 同一路径的产物），
 * 文本可选择性通过“内容流 hex 可解码回原文”结构性断言，
 * 真实 pdftotext 验证在 E2E 证据中完成。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type {
  ResumeContent,
  ResumePresentation,
} from "@jdlens/contract-client/generated";
import { buildRenderModel } from "../app/_lib/render/model";
import { TEMPLATES } from "../app/_lib/templates";
import {
  findUnsupportedChars,
  loadHanPdfFont,
  loadPdfFonts,
  measureWidth,
  PdfUnsupportedCharsError,
  resetPdfFontCache,
  type PdfFonts,
} from "../app/_lib/pdf/fonts";
import { tokenizeForWrap, wrapText, layoutPdf } from "../app/_lib/pdf/engine";
import { renderModelToPdfBytes } from "../app/_lib/pdf/engine";
import { readGeneratedPdfText } from "../app/_lib/pdf/read-generated-text";
import { buildPdf, createPdfTextEncoding } from "../app/_lib/pdf/writer";
import {
  defaultExportFileName,
  finalizeExportFileName,
  sanitizeFilenamePart,
} from "../app/_lib/pdf/filename";

const FONT_DIR = resolve(__dirname, "../../public/fonts/pdf");

const diskFonts = {
  json: (url: string) => Promise.resolve(JSON.parse(readFileSync(resolve(FONT_DIR, url.split("/").pop()!), "utf8"))),
  bytes: (url: string) => Promise.resolve(new Uint8Array(readFileSync(resolve(FONT_DIR, url.split("/").pop()!)))),
};

async function loadFontsFromDisk(): Promise<PdfFonts> {
  resetPdfFontCache();
  return loadPdfFonts(diskFonts);
}

function loadFixture(name: string): { content: ResumeContent; presentation: ResumePresentation } {
  const raw = JSON.parse(
    readFileSync(
      resolve(__dirname, "../../../../packages/contracts/fixtures/v2/common", name),
      "utf8",
    ),
  ) as { content: ResumeContent; presentation: ResumePresentation };
  return raw;
}

/** Check BMP fixtures without the application proof reader. */
function extractTextFromPdf(bytes: Uint8Array): string {
  const ascii = new TextDecoder("latin1").decode(bytes);
  const parts: string[] = [];
  for (const match of ascii.matchAll(/<([0-9A-Fa-f]+)> Tj/g)) {
    const hex = match[1]!;
    let text = "";
    for (let i = 0; i < hex.length; i += 4) text += String.fromCodePoint(parseInt(hex.slice(i, i + 4), 16));
    parts.push(text);
  }
  return parts.join("\n");
}

describe("pdf 字体资产", () => {
  it("metrics 与 deflated ttf 齐备且自洽", async () => {
    const fonts = await loadFontsFromDisk();
    expect(fonts.regular.metrics.unitsPerEm).toBe(1000);
    expect(fonts.regular.deflatedTtf.length).toBe(fonts.regular.metrics.deflatedLength);
    // 常用汉字与 ASCII 必在子集内
    for (const ch of "林示例优化批处理流程ABCxyz09") {
      expect(fonts.regular.metrics.glyphs[String(ch.codePointAt(0)!)]).toBeDefined();
    }
    // 测量单调：同字号下更长的文本更宽
    const w1 = measureWidth(fonts.regular, "优化", 10);
    const w2 = measureWidth(fonts.regular, "优化流", 10);
    expect(w2).toBeGreaterThan(w1);
  });

  it("预检如实列出子集外字符（罕见扩展区汉字）", async () => {
    const fonts = await loadFontsFromDisk();
    // U+9FFF 之外的 CJK 扩展 B 字符（ surrogate pair ）与罕见字
    const missing = findUnsupportedChars(fonts.regular, "正常文本𠀀𪛖");
    expect(missing.length).toBeGreaterThan(0);
    expect(missing).not.toContain("正");
  });

  it("从每个字体的 ToUnicode 还原补充平面字形", async () => {
    resetPdfFontCache();
    const [regular, bold] = await Promise.all([loadHanPdfFont("regular", diskFonts), loadHanPdfFont("bold", diskFonts)]);
    const encoding = createPdfTextEncoding();
    const first = encoding.encode("林𠅤");
    const second = encoding.encode("𬀩");
    expect(first).toBe("6797d800");
    expect(second).toBe("d801");
    const bytes = buildPdf([{
      widthPt: 200,
      heightPt: 300,
      content: `BT /F1 12 Tf 1 0 0 1 20 200 Tm <${first}> Tj ET\nBT /F2 12 Tf 1 0 0 1 20 180 Tm <${second}> Tj ET`,
    }], [
      { tag: "F1", weight: regular, usedCodepoints: [0x6797, 0x20164] },
      { tag: "F2", weight: bold, usedCodepoints: [0x2c029] },
    ], encoding);
    const ascii = Buffer.from(bytes).toString("latin1");
    expect(ascii).toContain("<d800> <d840dd64>");
    expect(ascii).toContain("<d801> <d870dc29>");
    expect(readGeneratedPdfText(bytes)).toEqual(["林𠅤\n𬀩"]);

    const differentMap = Buffer.from(ascii.replace("<d800> <d840dd64>", "<d800> <d870dc29>"), "latin1");
    expect(readGeneratedPdfText(differentMap)).toEqual(["林𬀩\n𬀩"]);
  });

  it("有补充平面姓名的模型可以独立导出并按汉字换行", async () => {
    resetPdfFontCache();
    const [regular, bold] = await Promise.all([loadHanPdfFont("regular", diskFonts), loadHanPdfFont("bold", diskFonts)]);
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    content.basics.fullName = "林𠮷 Alex Lin";
    content.basics.summary = "逐条核对𬀩和𠀋及原始资料。";
    for (const templateId of ["inkline-ats", "portfolio-folio"] as const) {
      const model = buildRenderModel(content, { ...presentation, templateId });
      const text = readGeneratedPdfText(renderModelToPdfBytes(model, { regular, bold })).join("\n");
      expect(text).toContain("林𠮷 Alex Lin");
      expect(text).toContain("逐条核对𬀩和𠀋及原始资料。");
    }
    expect(tokenizeForWrap("林𠅤Alex")).toEqual(["林", "𠅤", "Alex"]);
    expect(findUnsupportedChars(regular, "𠅤𬀩𠀀")).toEqual(["𠀀"]);
  });

  it("字库全部 2251 个补充平面汉字可在同一 PDF 中按序提取", async () => {
    resetPdfFontCache();
    const [regular, bold] = await Promise.all([loadHanPdfFont("regular", diskFonts), loadHanPdfFont("bold", diskFonts)]);
    const codepoints = Object.keys(regular.metrics.glyphs).map(Number).filter(point => point > 0xffff).sort((a, b) => a - b);
    expect(codepoints).toHaveLength(2251);
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    content.basics.summary = String.fromCodePoint(...codepoints);
    const model = buildRenderModel(content, { ...presentation, templateId: "inkline-ats" });
    const text = readGeneratedPdfText(renderModelToPdfBytes(model, { regular, bold })).join("\n");
    expect([...text].map(char => char.codePointAt(0)!).filter(point => point > 0xffff)).toEqual(codepoints);

    const reservePrivateUse = {
      ...bold,
      metrics: { ...bold.metrics, glyphs: { ...bold.metrics.glyphs, [0xe000]: [1, 1000] as [number, number] } },
    };
    const encoding = createPdfTextEncoding([regular, reservePrivateUse]);
    for (const point of codepoints.slice(0, 2048)) encoding.cidFor(point);
    expect(encoding.cidFor(codepoints[2048]!)).toBe(0xe001);
    expect(encoding.cidFor(0xe000)).toBe(0xe000);
  });
});

describe("pdf 换行", () => {
  it("CJK 任意处可断，拉丁词保持完整", async () => {
    const fonts = await loadFontsFromDisk();
    const lines = wrapText("性能优化 performance optimization 提升", { size: 10, bold: false, maxWidth: 120 }, fonts);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toContain("performance");
    // 拉丁词未被从中间拆开
    expect(lines.some((l) => l.includes("performance"))).toBe(true);
  });

  it("超宽不可断词按字符硬切，不丢字符", async () => {
    const fonts = await loadFontsFromDisk();
    const long = "a".repeat(200);
    const lines = wrapText(long, { size: 10, bold: false, maxWidth: 50 }, fonts);
    expect(lines.length).toBeGreaterThan(3);
    expect(lines.join("")).toBe(long);
  });

  it("带标签的超宽链接换到新行后仍逐行适宽，保留全部字符", async () => {
    const fonts = await loadFontsFromDisk();
    const address = `https://portfolio.example.invalid/${"x".repeat(280)}?mode=full#notes`;
    const options = { size: 10, bold: false, maxWidth: 180 };
    const lines = wrapText(`作品： ${address}`, options, fonts);
    expect(lines.join("").replace(/\s/g, "")).toBe(`作品：${address}`);
    for (const line of lines) {
      expect(measureWidth(fonts.regular, line, options.size)).toBeLessThanOrEqual(options.maxWidth);
    }
  });

  it("网址优先在路径、参数和锚点之间折行", async () => {
    const fonts = await loadFontsFromDisk();
    const parts = ["https://portfolio.example.invalid/", "accessibilityDesignSystem/", "fieldInterviewNotes?", "ref=researchSummary&", "mode=expandedDetail#", "layoutNotes"];
    const address = parts.join("");
    expect(tokenizeForWrap(address)).toEqual(parts);
    const size = 10;
    const maxWidth = Math.max(...parts.map(part => measureWidth(fonts.regular, part, size)));
    const lines = wrapText(address, { size, bold: false, maxWidth }, fonts);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toBe(address);
    expect(lines.slice(0, -1).every(line => /[/?&#]$/.test(line))).toBe(true);
  });

  it("混排姓名换行时保留放得下的完整英文姓名", async () => {
    const fonts = await loadFontsFromDisk();
    const size = 16;
    const maxWidth = Math.max(...["林示例 Amelia", "Amelia Chen"].map(text => measureWidth(fonts.bold, text, size)));
    expect(wrapText("林示例 Amelia Chen", { size, bold: true, maxWidth, keepMixedName: true }, fonts)).toEqual(["林示例", "Amelia Chen"]);
    expect(wrapText("林示例 Amelia\tChen", { size, bold: true, maxWidth, keepMixedName: true }, fonts)).toEqual(["林示例", "Amelia Chen"]);
  });

  it("混排姓名分别按中文和英文姓名成组，极窄时完整保留字符", async () => {
    const fonts = await loadFontsFromDisk();
    const size = 18;
    const maxWidth = measureWidth(fonts.bold, "欧阳嘉宁", size) + 0.1;
    const options = { size, bold: true, maxWidth, keepMixedName: true };
    const text = "欧阳嘉宁 Alexandria Carter";
    const lines = wrapText(text, options, fonts);
    expect(lines[0]).toBe("欧阳嘉宁");
    expect(lines.join("").replaceAll(" ", "")).toBe(text.replaceAll(" ", ""));
    const narrow = wrapText(text, { ...options, maxWidth: maxWidth * 0.55 }, fonts);
    expect(narrow[0]).not.toBe("欧阳嘉宁");
    expect(narrow.join("").replaceAll(" ", "")).toBe(text.replaceAll(" ", ""));
  });

  it("空文本与纯空白安全降级", async () => {
    const fonts = await loadFontsFromDisk();
    expect(wrapText("", { size: 10, bold: false, maxWidth: 100 }, fonts)).toEqual([""]);
    expect(tokenizeForWrap("  ")).toEqual([" ", " "]);
  });
});

describe("pdf 布局与装配", () => {
  it("寰文和同衡均服从明确选定的日期写法，并保留已有的日", async () => {
    const { content, presentation } = loadFixture("mixed-resume.json");
    content.work[0]!.startDate = { year: 2021, month: 4, day: 6 };
    content.work[0]!.endDate = null;
    content.work[0]!.current = true;
    const fonts = await loadFontsFromDisk();
    for (const templateId of ["global-english", "bilingual-twin"]) {
      const model = buildRenderModel(content, {
        ...presentation, templateId, appearance: { dateFormat: "chinese" },
      });
      const text = readGeneratedPdfText(renderModelToPdfBytes(model, fonts)).join("\n");
      expect(text).toContain("2021年4月6日 – 至今");
      expect(text).not.toContain("Apr 2021 – Present");
    }
  });

  it("保留百分号转义和国际域名，跳过不可用的链接与点击区域", () => {
    const box = { left: -0.25, top: 30, right: 62, bottom: 42 };
    const uri = "https://作品.example.invalid/档案(2)?tag=%2F#notes";
    const invalid = ["ftp://files.example.invalid/archive", "https://user@files.example.invalid/", "https:///files.example.invalid/"];
    const bytes = buildPdf([{
      widthPt: 200, heightPt: 300, content: "BT <0041> Tj ET",
      links: [
        { uri, ...box },
        ...invalid.map(uri => ({ uri, ...box })),
        { uri, ...box, right: Number.NaN },
        { uri, ...box, left: 200, right: 240 },
      ],
    }], []);
    const ascii = Buffer.from(bytes).toString("latin1");
    const annotations = [...ascii.matchAll(/\/Subtype \/Link \/Rect \[([^\]]+)\][^\r\n]*\/URI <([\da-f]+)>/gi)];
    expect(annotations).toHaveLength(1);
    expect(annotations[0]![1]).toBe("0 258 62 270");
    expect(Buffer.from(annotations[0]![2]!, "hex").toString("ascii"))
      .toBe("https://xn--2qq64k.example.invalid/%E6%A1%A3%E6%A1%88(2)?tag=%2F#notes");
    expect(readGeneratedPdfText(bytes)).toEqual(["A"]);
  });

  it("分栏 PDF 的多页联系方式结束后才开始正文", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    const model = buildRenderModel(content, { ...presentation, templateId: "stack-ledger" });
    const path = "library".repeat(190);
    model.contact = Array.from({ length: 12 }, (_, index) => `作品链接： https://portfolio.example.invalid/${index}/${path}${index === 11 ? "#finalReference" : ""}`);
    const pages = readGeneratedPdfText(renderModelToPdfBytes(model, fonts));
    const contactPage = pages.findIndex(page => page.includes("#finalReference"));
    const summaryPage = pages.findIndex(page => page.includes("个人总结"));
    expect(contactPage).toBeGreaterThan(0);
    expect(summaryPage).toBeGreaterThanOrEqual(contactPage);
    if (summaryPage === contactPage) {
      expect(pages[summaryPage]!.indexOf("个人总结")).toBeGreaterThan(pages[contactPage]!.indexOf("#finalReference"));
    }
  });

  it("全部模板 × A4/Letter 均能生成保留姓名、经历与页面尺寸的矢量 PDF", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    for (const template of TEMPLATES) {
      for (const paper of ["A4", "Letter"] as const) {
        const model = buildRenderModel(content, { ...presentation, templateId: template.id, paper });
        const bytes = renderModelToPdfBytes(model, fonts);
        const text = extractTextFromPdf(bytes);
        expect(text, `${template.id}/${paper} 姓名`).toContain(content.basics.fullName);
        expect(text, `${template.id}/${paper} 工作条目`).toContain(content.work[0]!.title);
        const layout = layoutPdf(model, fonts);
        expect(layout.pages[0]!.widthPt).toBeCloseTo(paper === "A4" ? 595.28 : 612, 0);
        expect(layout.pages[0]!.heightPt).toBeCloseTo(paper === "A4" ? 841.89 : 792, 0);
      }
    }
  });
  it("模板切换改变真实 PDF 几何：ATS 单栏、同衡镜像、作品辑双卡，事实与纸张保留", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    for (const paper of ["A4", "Letter"] as const) {
      const base = buildRenderModel(content, { ...presentation, paper });
      const sample = {
        ...base,
        sections: [
          { sectionId: "work", title: "工作经历", entries: [{
            itemId: "work-1", title: "云帆科技 Cloud Team", subtitle: "技术负责人 Technical Lead",
            bullets: ["负责产品交付。 Designed API contracts and built release workflows for international teams."],
            keywords: ["TypeScript"], dateRange: "2020.01 – 2024.12",
          }] },
          { sectionId: "projects", title: "项目经历", entries: [
            { itemId: "project-1", title: "项目一", subtitle: "产品设计", bullets: ["完成设计系统和交付流程。"], keywords: [] },
            { itemId: "project-2", title: "项目二", subtitle: "架构设计", bullets: ["改善团队协作和用户体验。"], keywords: [] },
          ] },
        ],
      };
      const ats = layoutPdf({ ...sample, templateId: "inkline-ats" }, fonts);
      const twin = layoutPdf({ ...sample, templateId: "bilingual-twin" }, fonts);
      const folio = layoutPdf({ ...sample, templateId: "portfolio-folio" }, fonts);
      expect(twin.pages).not.toEqual(ats.pages);
      expect(folio.pages).not.toEqual(ats.pages);
      expect(twin.pages).not.toEqual(folio.pages);
      expect(twin.pages[0]!.content).toContain(" m "); // bilingual column divider
      expect(folio.pages[0]!.content).toContain(" re "); // vector card outlines

      const positions = (contentStream: string, text: string) => {
        const hex = Array.from(text).map((ch) => ch.codePointAt(0)!.toString(16).padStart(4, "0")).join("");
        const escaped = hex.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const match = contentStream.match(new RegExp(`1 0 0 1 ([\\d.]+) ([\\d.]+) Tm <${escaped}> Tj`));
        expect(match, `missing PDF text run: ${text}`).not.toBeNull();
        return [Number(match![1]), Number(match![2])] as const;
      };
      const [x1, y1] = positions(folio.pages[0]!.content, "项目一");
      const [x2, y2] = positions(folio.pages[0]!.content, "项目二");
      expect(x2 - x1).toBeGreaterThan(100);
      expect(Math.abs(y2 - y1)).toBeLessThan(1);
      const [zhX] = positions(twin.pages[0]!.content, "云帆科技");
      const [enX] = positions(twin.pages[0]!.content, "Cloud Team");
      expect(enX - zhX).toBeGreaterThan(100);
      expect(folio.pages[0]!.widthPt).toBeCloseTo(ats.pages[0]!.widthPt, 1);
      expect(folio.pages[0]!.heightPt).toBeCloseTo(ats.pages[0]!.heightPt, 1);
      const text = extractTextFromPdf(renderModelToPdfBytes({ ...sample, templateId: "portfolio-folio" }, fonts));
      expect(text).toContain("项目一");
      expect(text).toContain("项目二");
      expect(text).toContain("Designed API contracts");
    }
  });
  it("A4/Letter 页面尺寸正确（F05-AC04）", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    for (const paper of ["A4", "Letter"] as const) {
      const model = buildRenderModel(content, { ...presentation, paper });
      const layout = layoutPdf(model, fonts);
      expect(layout.pages.length).toBeGreaterThanOrEqual(1);
      if (paper === "A4") {
        expect(layout.pages[0]!.widthPt).toBeCloseTo(595.28, 1);
        expect(layout.pages[0]!.heightPt).toBeCloseTo(841.89, 1);
      } else {
        expect(layout.pages[0]!.widthPt).toBeCloseTo(612, 0);
        expect(layout.pages[0]!.heightPt).toBeCloseTo(792, 0);
      }
    }
  });

  it("内容流 hex 可解码回原文（文本可选择/可搜索的结构基础）", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    const model = buildRenderModel(content, presentation);
    const bytes = renderModelToPdfBytes(model, fonts);
    const text = extractTextFromPdf(bytes);
    expect(text).toContain(content.basics.fullName);
    expect(text).toContain(content.work[0]!.title);
  });

  it("复杂两页语料分页正确且无裁切（F05-AC05）", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    // 扩成确定性的两页：五段经历 + 长 bullets + 长链接
    const manyWork = Array.from({ length: 5 }, (_, i) => ({
      ...content.work[0]!,
      itemId: `w${i}`,
      title: `高级平台工程师-${i}-某超长公司名称示例科技集团股份有限责任公司的分支机构`,
      bullets: Array.from({ length: 6 }, (_, j) =>
        `第 ${j} 条要点：负责超大规模分布式批处理平台的性能优化与稳定性建设，将耗时从 30 分钟降至 12 分钟，详见 https://example.com/very/long/link/path/segment-${i}-${j}`,
      ),
    }));
    const longContent: ResumeContent = {
      ...content,
      basics: {
        ...content.basics,
        links: [{ label: "作品集", url: "https://example.com/portfolio/with/a/very/long/path/that/keeps/going/and/going" }],
      },
      work: manyWork,
    };
    const model = buildRenderModel(longContent, presentation);
    const layout = layoutPdf(model, fonts);
    expect(layout.pages.length).toBeGreaterThanOrEqual(2);
    const bytes = renderModelToPdfBytes(model, fonts);
    const text = extractTextFromPdf(bytes);
    // 全部五条经历标题均在输出中（无裁切）
    for (let i = 0; i < 5; i += 1) expect(text).toContain(`高级平台工程师-${i}`);
    expect(text).toContain("https://example.com/portfolio");
  });

  it("子集外字符在导出前被预检拦截", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    const bad: ResumeContent = {
      ...content,
      basics: { ...content.basics, fullName: "林示例𠀀" },
    };
    const model = buildRenderModel(bad, presentation);
    expect(() => layoutPdf(model, fonts)).toThrow(PdfUnsupportedCharsError);
    try {
      layoutPdf(model, fonts);
    } catch (error) {
      expect((error as PdfUnsupportedCharsError).chars).toContain("𠀀");
    }
  });

  it("PDF 结构合法且确定性（同输入字节级一致）", async () => {
    const fonts = await loadFontsFromDisk();
    const { content, presentation } = loadFixture("zh-tech-resume.json");
    const model = buildRenderModel(content, presentation);
    const a = renderModelToPdfBytes(model, fonts);
    const b = renderModelToPdfBytes(model, fonts);
    expect(a.length).toBe(b.length);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const ascii = new TextDecoder("latin1").decode(a);
    expect(ascii.startsWith("%PDF-1.7")).toBe(true);
    expect(ascii).toContain("/Identity-H");
    expect(ascii).toContain("/CIDFontType2");
    expect(ascii).toContain("/ToUnicode");
    expect(ascii).toContain("/FlateDecode");
    // 嵌入子集字体的 BaseFont 遵循子集标签惯例：6 个大写字母 + "+"
    const baseFonts = [...ascii.matchAll(/\/BaseFont \/([^\s/]+)/g)].map((m) => m[1]!);
    expect(baseFonts.length).toBeGreaterThan(0);
    for (const name of baseFonts) expect(name).toMatch(/^JDLENS\+/);
    // xref 偏移逐一指向 "N 0 obj"
    const xref = ascii.lastIndexOf("xref\n0 ");
    const table = ascii.slice(xref).split("\n").slice(2);
    for (const line of table) {
      const m = line.match(/^(\d{10}) 00000 n /);
      if (!m) break;
      const at = parseInt(m[1]!, 10);
      expect(ascii.slice(at)).toMatch(/^\d+ 0 obj/);
    }
  });
});

describe("pdf 文件名", () => {
  it("默认按 姓名-目标岗位-公司-日期 拼接并跳过缺失部分", () => {
    const name = defaultExportFileName({
      fullName: "林示例",
      targetRole: "高级前端工程师",
      company: "示例科技",
      date: new Date(2026, 8, 5),
    });
    expect(name).toBe("林示例-高级前端工程师-示例科技-20260905");
    expect(defaultExportFileName({ fullName: "林示例", date: new Date(2026, 0, 2) })).toBe("林示例-20260102");
    expect(defaultExportFileName({ date: new Date(2026, 0, 2) })).toBe("20260102");
  });

  it("清洗跨平台非法字符且可编辑结果仍安全", () => {
    expect(sanitizeFilenamePart('a/b\\c:d*e?f"g<h>i|j')).toBe("abcdefghij");
    expect(sanitizeFilenamePart("  林 示例  ")).toBe("林 示例");
    expect(sanitizeFilenamePart("name...")).toBe("name");
    expect(finalizeExportFileName("  我的简历.pdf ", "fallback")).toBe("我的简历.pdf");
    expect(finalizeExportFileName("   ", "林示例-20260905")).toBe("林示例-20260905.pdf");
    expect(finalizeExportFileName("..", "fallback")).toBe("fallback.pdf");
  });
});
