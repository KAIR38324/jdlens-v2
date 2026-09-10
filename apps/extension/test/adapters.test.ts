/**
 * 站点适配器测试：全合成 HTML fixture（test/fixtures/dom/），
 * 绝不使用真实用户页面（PRD F08 测试约束）。
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { extractFromDocument, pickAdapter } from "../src/adapters/registry";
import { extractGeneric } from "../src/adapters/generic";

const here = dirname(fileURLToPath(import.meta.url));

function loadDoc(name: string): Document {
  const html = readFileSync(join(here, "fixtures/dom", name), "utf8");
  return new JSDOM(html).window.document;
}

function extract(name: string, url: string, selectionText = "") {
  return extractFromDocument({ doc: loadDoc(name), url, selectionText });
}

describe("站点适配器（正常结构）", () => {
  it("boss-v1 提取 zhipin.com 职位页", () => {
    const result = extract("boss-normal.html", "https://www.zhipin.com/job_detail/abc.html");
    expect(result?.via).toBe("boss-v1");
    expect(result?.draft.title).toBe("高级前端工程师");
    expect(result?.draft.company).toBe("某科技公司");
    expect(result?.draft.location).toContain("上海");
    expect(result?.draft.rawText).toContain("岗位职责");
    expect(result?.draft.sourceType).toBe("site-adapter");
  });

  it("liepin-v1 提取 liepin.com 职位页", () => {
    const result = extract("liepin-normal.html", "https://www.liepin.com/job/123.shtml");
    expect(result?.via).toBe("liepin-v1");
    expect(result?.draft.title).toBe("资深测试开发工程师");
    expect(result?.draft.company).toBe("某互联网公司");
    expect(result?.draft.location).toContain("杭州");
    expect(result?.draft.rawText).toContain("自动化测试");
  });

  it("lagou-v1 提取 lagou.com 职位页", () => {
    const result = extract("lagou-normal.html", "https://www.lagou.com/jobs/456.html");
    expect(result?.via).toBe("lagou-v1");
    expect(result?.draft.title).toBe("Java 后端工程师");
    expect(result?.draft.company).toBe("某电子商务公司");
    expect(result?.draft.location).toContain("广州");
    expect(result?.draft.rawText).toContain("高并发");
  });

  it("linkedin-v1 提取 linkedin.com 职位页", () => {
    const result = extract("linkedin-normal.html", "https://www.linkedin.com/jobs/view/789");
    expect(result?.via).toBe("linkedin-v1");
    expect(result?.draft.title).toBe("Senior Software Engineer");
    expect(result?.draft.company).toBe("Example Global Tech");
    expect(result?.draft.location).toContain("Singapore");
    expect(result?.draft.rawText).toContain("distributed services");
  });
});

describe("站点适配器（结构变化变体，回退策略仍命中）", () => {
  it("boss-v1 旧版结构", () => {
    const result = extract("boss-variant.html", "https://www.zhipin.com/job_detail/def.html");
    expect(result?.via).toBe("boss-v1");
    expect(result?.draft.title).toBe("前端开发工程师（急招）");
    expect(result?.draft.company).toBe("示例网络有限公司");
    expect(result?.draft.location).toBe("北京");
    expect(result?.draft.rawText).toContain("组件化");
  });

  it("liepin-v1 旧版结构", () => {
    const result = extract("liepin-variant.html", "https://www.liepin.com/job/999.shtml");
    expect(result?.via).toBe("liepin-v1");
    expect(result?.draft.title).toBe("高级产品经理（企业服务方向）");
    expect(result?.draft.company).toBe("示例软件股份公司");
    expect(result?.draft.location).toBe("深圳");
  });

  it("lagou-v1 旧版结构", () => {
    const result = extract("lagou-variant.html", "https://www.lagou.com/jobs/111.html");
    expect(result?.via).toBe("lagou-v1");
    expect(result?.draft.title).toBe("高级运维工程师");
    expect(result?.draft.company).toBe("某云计算服务商");
    expect(result?.draft.location).toBe("成都");
  });

  it("linkedin-v1 旧版结构", () => {
    const result = extract("linkedin-variant.html", "https://www.linkedin.com/jobs/view/222");
    expect(result?.via).toBe("linkedin-v1");
    expect(result?.draft.title).toBe("Data Analyst");
    expect(result?.draft.company).toBe("Example Analytics Ltd");
    expect(result?.draft.location).toContain("London");
  });
});

describe("适配器路由与兜底", () => {
  it("host 路由命中子域名", () => {
    expect(pickAdapter("m.zhipin.com")?.id).toBe("boss-v1");
    expect(pickAdapter("www.liepin.com")?.id).toBe("liepin-v1");
    expect(pickAdapter("www.lagou.com")?.id).toBe("lagou-v1");
    expect(pickAdapter("uk.linkedin.com")?.id).toBe("linkedin-v1");
  });

  it("相似域名不误命中", () => {
    expect(pickAdapter("zhipin.com.evil.example")).toBeNull();
    expect(pickAdapter("notlagou.com")).toBeNull();
  });

  it("未知站点 + 用户选中文本 → selected-text 兜底", () => {
    const result = extract("boss-normal.html", "https://jobs.example.com/post/1", "用户选中的一段职位描述文本");
    expect(result?.via).toBe("generic");
    expect(result?.draft.sourceType).toBe("selected-text");
    expect(result?.draft.rawText).toBe("用户选中的一段职位描述文本");
    expect(result?.draft.adapterId).toBeNull();
  });

  it("未知站点 + 无选中 → reader-mode 兜底（最大正文块）", () => {
    const result = extract("boss-normal.html", "https://jobs.example.com/post/2");
    expect(result?.via).toBe("generic");
    expect(result?.draft.sourceType).toBe("reader-mode");
    expect(result?.draft.rawText.length).toBeGreaterThan(50);
  });

  it("站点适配器失败时回退到通用兜底而非报错", () => {
    // linkedin 适配器作用于该 host，但页面是 BOSS 结构 → 适配器返回 null → generic。
    const result = extract("boss-normal.html", "https://www.linkedin.com/jobs/view/333");
    expect(result?.via).toBe("generic");
    expect(result?.draft.rawText).toContain("岗位职责");
  });

  it("空白页面无法兜底 → null（popup 进入手工补录）", () => {
    const doc = new JSDOM("<html><head><title>x</title></head><body><p>hi</p></body></html>").window.document;
    expect(extractGeneric({ doc, url: "https://a.b/c", selectionText: "" })).toBeNull();
    expect(extractFromDocument({ doc, url: "https://a.b/c", selectionText: "" })).toBeNull();
  });

  it("正文不足最小长度的站点页回退 generic 而非产生空 draft", () => {
    const doc = new JSDOM(
      "<html><body><div class='job-detail-section'><div class='job-title'><h1>岗位</h1></div></div></body></html>",
    ).window.document;
    const result = extractFromDocument({ doc, url: "https://www.zhipin.com/x", selectionText: "" });
    expect(result === null || result.via === "generic").toBe(true);
  });
});
