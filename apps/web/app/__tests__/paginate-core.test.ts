import { describe, expect, it } from "vitest";
import {
  AUTO_DENSITY,
  evaluateDensity,
  initialDensityState,
  paginate,
  type MeasuredUnit,
} from "../app/_lib/paper/paginate-core";

const block = (id: string, height: number): MeasuredUnit => ({ id, kind: "block", height });
const section = (id: string, headerHeight: number, entryHeights: number[]): MeasuredUnit => ({
  id,
  kind: "section",
  headerHeight,
  height: headerHeight + entryHeights.reduce((s, h) => s + h, 0),
  entries: entryHeights.map((h, i) => ({ id: `${id}-e${i + 1}`, height: h })),
});

/** 收集跨页的全部单元 id（含跨页 section 的去重）。 */
function allUnitIds(result: ReturnType<typeof paginate>): string[] {
  const ids = new Set<string>();
  for (const page of result.pages) {
    for (const cell of page.cells) ids.add(cell.unit.id);
    for (const col of page.columns ?? []) for (const cell of col) ids.add(cell.unit.id);
  }
  return [...ids];
}

describe("paginate 单栏分配", () => {
  it("不把超出剩余空间 1.125px 的整节留在当前页", () => {
    expect(paginate([block("preceding", 75), section("projects", 5, [21.125])], 100).pageCount).toBe(1);
    const r = paginate([block("preceding", 75), section("projects", 5, [21.125])], 100, undefined, { strictFit: true });
    expect(r.pages.map((page) => page.cells.map((cell) => cell.unit.id))).toEqual([["preceding"], ["projects"]]);
    expect(r.issues).toEqual([]);
  });

  it("真正超过整页容量 1.125px 的不可拆块仍然阻断", () => {
    const r = paginate([block("oversized", 101.125)], 100, undefined, { strictFit: true });
    expect(r.issues).toEqual([expect.objectContaining({ type: "overflow", severity: "blocking", fieldPath: "/oversized" })]);
  });

  it("空内容 → 恰好一页且填充率为 0", () => {
    const r = paginate([], 800);
    expect(r.pageCount).toBe(1);
    expect(r.lastPageFill).toBe(0);
    expect(r.issues).toHaveLength(0);
  });

  it("短内容 → 一页；填充率 = 占用/容量", () => {
    const r = paginate([block("header", 100), section("work", 20, [100, 100])], 800);
    expect(r.pageCount).toBe(1);
    expect(r.lastPageFill).toBeCloseTo(320 / 800, 3);
  });

  it("整块放不下时整页下移，块不丢失", () => {
    const units = [block("header", 300), block("big", 600), block("tail", 100)];
    const r = paginate(units, 800);
    expect(r.pageCount).toBe(2);
    expect(r.pages[0]!.cells.map((c) => c.unit.id)).toEqual(["header"]);
    expect(r.pages[1]!.cells.map((c) => c.unit.id)).toEqual(["big", "tail"]);
    expect(allUnitIds(r)).toEqual(["header", "big", "tail"]);
    expect(r.issues).toHaveLength(0);
  });

  it("section 跨页：标题+尽量多条目在本页，剩余续页且带 continued", () => {
    // 容量 400：header(50) + section(标题20 + 5×100) → 本页装 20+100+100+100=320（余 30），剩 2 条到第 2 页
    const r = paginate([block("header", 50), section("work", 20, [100, 100, 100, 100, 100])], 400);
    expect(r.pageCount).toBe(2);
    const p1 = r.pages[0]!.cells[1]!;
    expect(p1.partial).toBe(true);
    expect(p1.entryIds).toEqual(["work-e1", "work-e2", "work-e3"]);
    const p2 = r.pages[1]!.cells[0]!;
    expect(p2.unit.id).toBe("work");
    expect(p2.continued).toBe(true);
    expect(p2.entryIds).toEqual(["work-e4", "work-e5"]);
  });

  it("栏目标题绝不孤立于页尾（剩余容量只够标题时整节翻页）", () => {
    // 容量 300：本页已用 290；section 标题 20 + 条目 100 → 标题也放不下任一条目 → 整节移到第 2 页
    const r = paginate([block("header", 290), section("work", 20, [100])], 300);
    expect(r.pageCount).toBe(2);
    expect(r.pages[1]!.cells[0]!.partial).toBe(false);
    for (const page of r.pages) {
      for (const cell of page.cells) {
        if (cell.partial) expect(cell.entryIds.length).toBeGreaterThan(0);
      }
    }
  });

  it("单条目超过一页 → 单独成页并上报 blocking overflow，条目不丢失", () => {
    const r = paginate([section("work", 20, [1000, 50])], 400);
    expect(r.pageCount).toBe(2);
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0]).toMatchObject({ type: "overflow", severity: "blocking", page: 1 });
    const ids = r.pages.flatMap((p) => p.cells.flatMap((c) => c.entryIds));
    expect(ids).toEqual(["work-e1", "work-e2"]);
  });

  it("长内容多页：全部条目按序出现且仅出现一次", () => {
    const sections = [
      section("work", 20, Array.from({ length: 9 }, () => 90)),
      section("projects", 20, Array.from({ length: 4 }, () => 90)),
    ];
    const r = paginate([block("header", 60), ...sections], 400);
    expect(r.pageCount).toBeGreaterThanOrEqual(3);
    const seen: string[] = [];
    for (const page of r.pages) for (const c of page.cells) seen.push(...c.entryIds);
    expect(seen).toHaveLength(13);
    expect(new Set(seen).size).toBe(13);
  });

  it("A01 反例：标题+首条合计超容量（header 20 + entry 90 > 100）不造空页、不丢首条", () => {
    // 独立复审复现：paginate([section('work', 20, [90])], 100) 曾在空页上反复 newPage
    // 直到守卫结束，返回页中无 work-e1。修复后必须收敛、保留首条并显式阻断。
    const r = paginate([section("work", 20, [90])], 100);
    expect(r.pageCount).toBeLessThanOrEqual(2);
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0]).toMatchObject({ type: "overflow", severity: "blocking" });
    expect(r.issues[0]!.fieldPath).toBe("/work/work-e1");
    const ids = r.pages.flatMap((p) => p.cells.flatMap((c) => c.entryIds));
    expect(ids).toEqual(["work-e1"]);
    // 首条在无标题独立页完整保留（可见、零丢失）
    const entryCell = r.pages.flatMap((p) => p.cells).find((c) => c.entryIds.includes("work-e1"));
    expect(entryCell?.headerless).toBe(true);
    // 标题单独留在前一页（被迫孤行，配合 blocking 提示用户精简条目）
    const headerCell = r.pages.flatMap((p) => p.cells).find((c) => c.unit.id === "work" && c.entryIds.length === 0);
    expect(headerCell).toBeDefined();
  });

  it("A01 反例多条目版：首条拆分展示后，其余条目继续分页且无重复无丢失", () => {
    const r = paginate([block("header", 10), section("work", 20, [90, 30, 30, 30])], 100);
    const ids = r.pages.flatMap((p) => p.cells.flatMap((c) => c.entryIds));
    expect(ids).toEqual(["work-e1", "work-e2", "work-e3", "work-e4"]);
    expect(new Set(ids).size).toBe(4);
    expect(r.issues.some((i) => i.severity === "blocking" && i.fieldPath === "/work/work-e1")).toBe(true);
    // 不允许出现空页（cells 与 columns 均为空的页）
    for (const page of r.pages) {
      expect(page.cells.length > 0 || (page.columns?.some((col) => col.length > 0) ?? false)).toBe(true);
    }
  });

  it("近整页首条接在内容后：部分放置优先，不触发拆分策略，无阻断", () => {
    // 容量 100：本页已用 60；section（20+45+45=110）放不下 → 翻页后
    // 「标题+首条」部分放置（65），剩余一条续页带「（续）」标题——不触发拆分策略
    const r = paginate([block("header", 60), section("work", 20, [45, 45])], 100);
    expect(r.pageCount).toBe(3);
    expect(r.issues).toHaveLength(0);
    expect(r.pages[1]!.cells[0]!.partial).toBe(true);
    expect(r.pages[1]!.cells[0]!.entryIds).toEqual(["work-e1"]);
    expect(r.pages[2]!.cells[0]!.entryIds).toEqual(["work-e2"]);
    expect(r.pages[2]!.cells[0]!.continued).toBe(true);
    const ids = r.pages.flatMap((p) => p.cells.flatMap((c) => c.entryIds));
    expect(ids).toEqual(["work-e1", "work-e2"]);
  });
});

describe("paginate 双栏（列嵌套流）", () => {
  it("列内剩余空间不足 1.125px 时将整节移至续页", () => {
    const grid: MeasuredUnit = { id: "grid", kind: "columns", height: 0, columns: [[block("preceding", 75), section("projects", 5, [21.125])], []] };
    const r = paginate([grid], 100, undefined, { strictFit: true });
    expect(r.pages[0]?.columns?.[0]?.map((cell) => cell.unit.id)).toEqual(["preceding"]);
    expect(r.pages[1]?.columns?.[0]?.map((cell) => cell.unit.id)).toEqual(["projects"]);
    expect(r.issues).toEqual([]);
  });
  it("满页的全宽内容之后，两列首项随标题移到有完整空间的下一页", () => {
    const work = section("work", 20, [40, 10]);
    const school: MeasuredUnit = { id: "school", kind: "block", height: 25 };
    const result = paginate([
      { id: "projects", kind: "block", height: 85 },
      { id: "support", kind: "columns", height: 0, columns: [[work], [school]] },
    ], 100);

    expect(result.issues).toEqual([]);
    expect(result.pageCount).toBe(2);
    expect(result.pages[0]?.columns).toBeUndefined();
    expect(result.pages[1]?.columns?.[0]?.[0]).toMatchObject({ entryIds: ["work-e1", "work-e2"], partial: false });
    expect(result.pages[1]?.columns?.[1]?.[0]?.unit.id).toBe("school");
  });

  it("双语镜像把较短栏的完整尾节移到续页，保留全部条目", () => {
    const left = [section("zh-work", 10, [120, 120, 120]), section("zh-languages", 10, [30])];
    const right = [section("en-work", 10, [100, 100, 100, 100, 100]), section("en-languages", 10, [30])];
    const r = paginate([{ id: "twin", kind: "columns", height: 0, columns: [left, right], synchronizeColumns: true }], 300);
    expect(r.pageCount).toBe(3);
    expect(r.pages[2]!.columns?.[0]?.map((c) => c.unit.id)).toContain("zh-languages");
    expect(r.pages[2]!.columns?.[1]?.length).toBeGreaterThan(0);
    expect(r.pages.flatMap((p) => p.columns?.[0] ?? []).flatMap((c) => c.entryIds)).toEqual([
      "zh-work-e1", "zh-work-e2", "zh-work-e3", "zh-languages-e1",
    ]);
  });
  it("首页共享剩余容量，主列溢出时续页延续，短列续页为空", () => {
    const rail = section("skills", 20, [50, 50]);
    const main = section("work", 20, [200, 200, 200, 200]);
    const grid: MeasuredUnit = {
      id: "grid",
      kind: "columns",
      height: 400,
      columns: [[rail], [main]],
    };
    // 容量 500：header 100 → 列首容量 400；rail(120) 一页完；main(20+800) 需 3 页（400→420超? 20+200+200=420>400 首页放20+200+200? 400-20=380 → 20+200=220, +200=420>400 → 首页 20+200）
    const r = paginate([block("header", 100), grid], 500);
    expect(r.pageCount).toBe(3);
    expect(r.pages[0]!.cells[0]!.unit.id).toBe("header");
    expect(r.pages[0]!.columns?.[0]?.[0]?.unit.id).toBe("skills");
    expect(r.pages[0]!.columns?.[1]?.[0]?.unit.id).toBe("work");
    // 续页：rail 空，work 继续且 continued
    expect(r.pages[1]!.columns?.[0]).toEqual([]);
    expect(r.pages[2]!.columns?.[0]).toEqual([]);
    expect(r.pages[1]!.columns?.[1]?.[0]?.continued).toBe(true);
    // work 条目总数不丢
    const ids = r.pages.flatMap((p) => (p.columns?.[1] ?? []).flatMap((c) => c.entryIds));
    expect(ids).toHaveLength(4);
  });

  it("A01 反例双栏版：列内标题+首条合计超列容量时不造空页、不丢首条", () => {
    // 列容量 100：skills 标题 20 + 首条 90 > 100 → 与根流一致的拆分保留策略
    const rail = section("skills", 20, [90]);
    const main = section("work", 20, [40]);
    const grid: MeasuredUnit = {
      id: "grid",
      kind: "columns",
      height: 200,
      columns: [[rail], [main]],
    };
    const r = paginate([grid], 100);
    expect(r.pageCount).toBeLessThanOrEqual(3);
    expect(r.issues.some((i) => i.severity === "blocking" && i.fieldPath === "/grid/skills/skills-e1")).toBe(true);
    const ids = r.pages.flatMap((p) => (p.columns?.[0] ?? []).flatMap((c) => c.entryIds));
    expect(ids).toEqual(["skills-e1"]);
    const entryCell = r.pages.flatMap((p) => p.columns?.[0] ?? []).find((c) => c.entryIds.includes("skills-e1"));
    expect(entryCell?.headerless).toBe(true);
  });
});

describe("paginate with many near-page-sized entries", () => {
  it.each(["single column", "two columns"] as const)("places every entry in order in %s", (layout) => {
    const main = [
      section("work", 12, Array.from({ length: 90 }, () => 68)),
      section("projects", 12, Array.from({ length: 90 }, () => 68)),
      section("education", 12, Array.from({ length: 45 }, () => 68)),
    ];
    const expected = main.flatMap(unit => unit.entries!.map(entry => entry.id));
    const header = block("basics", 15);
    const sidebar = section("skills", 10, [30]);
    const grid: MeasuredUnit = { id: "grid", kind: "columns", height: 0, columns: [main, [sidebar]] };
    const result = paginate(layout === "single column" ? [header, ...main] : [header, grid], 100);

    expect(result.issues).toEqual([]);
    const entries = result.pages.flatMap(page => layout === "single column" ? page.cells : page.columns?.[0] ?? [])
      .flatMap(cell => cell.entryIds);
    expect(entries).toHaveLength(expected.length);
    expect(entries).toEqual(expected);
    expect(result.pageCount).toBe(expected.length);
  });

  it.each(["single column", "two columns"] as const)("reports a stalled layout in %s", (layout) => {
    const work = section("work", 12, [Number.NaN]);
    const grid: MeasuredUnit = { id: "grid", kind: "columns", height: 0, columns: [[work], []] };

    expect(() => paginate([layout === "single column" ? work : grid], 100)).toThrow("条目高度异常，无法完成分页。");
  });
});

describe("overlong entries use the space remaining on a sheet", () => {
  it.each(["single column", "two columns"] as const)("starts after the existing content in %s", layout => {
    const work = section("work", 15, [30, 420, 10]);
    const grid: MeasuredUnit = { id: "grid", kind: "columns", height: 0, columns: [[work], [block("aside", 20)]] };
    const budgets: number[] = [];
    const result = paginate([block("header", 55), layout === "single column" ? work : grid], 200, (id: string, space: number) => {
      if (id !== "work-e2") return [];
      budgets.push(space);
      return [
        { id: "work-start", height: 90 },
        { id: "work-middle", height: 175 },
        { id: "work-end", height: 75 },
      ];
    });

    const entries = result.pages.map(page => (layout === "single column" ? page.cells : page.columns?.[0] ?? [])
      .flatMap(cell => cell.entryIds));
    expect(budgets).toEqual([100]);
    expect(result.issues).toEqual([]);
    expect(entries).toEqual([["work-e1", "work-start"], ["work-middle"], ["work-end", "work-e3"]]);
  });

  it("retries on the next sheet when the first whole point does not fit", () => {
    const work = section("work", 20, [125, 15]);
    const budgets: number[] = [];
    const result = paginate([block("header", 73), work], 100, (id: string, space: number) => {
      if (id !== "work-e1") return [];
      budgets.push(space);
      return space < 70 ? [] : [{ id: "work-start", height: 70 }, { id: "work-end", height: 55 }];
    });

    expect(budgets).toEqual([7, 80]);
    expect(result.issues).toEqual([]);
    expect(result.pages.map(page => page.cells.flatMap(cell => cell.entryIds))).toEqual([
      [], ["work-start"], ["work-end", "work-e2"],
    ]);
  });
});

describe("evaluateDensity 自动密度状态机", () => {
  it("死区内维持现状并清零候选", () => {
    const s = evaluateDensity(initialDensityState, AUTO_DENSITY.lowerFill + 0.05);
    expect(s.density).toBe("standard");
    expect(s.candidate).toBeNull();
  });

  it("一次低填充评估不切换，连续两次切换到舒展", () => {
    let s = evaluateDensity(initialDensityState, 0.5);
    expect(s.density).toBe("standard");
    expect(s.candidate).toBe("relaxed");
    s = evaluateDensity(s, 0.5);
    expect(s.density).toBe("relaxed");
  });

  it("切换后再次同向评估保持稳定（滞回）", () => {
    let s = evaluateDensity(initialDensityState, 0.5);
    s = evaluateDensity(s, 0.5);
    expect(s.density).toBe("relaxed");
    s = evaluateDensity(s, 0.5);
    expect(s.density).toBe("relaxed");
    expect(s.streak).toBe(0);
  });

  it("候选方向变化时重新计数", () => {
    let s = evaluateDensity(initialDensityState, 0.5);
    s = evaluateDensity(s, 0.95);
    expect(s.density).toBe("standard");
    expect(s.candidate).toBe("compact");
    expect(s.streak).toBe(1);
  });

  it("紧凑方向：连续两次高填充切换到紧凑", () => {
    let s = evaluateDensity(initialDensityState, 0.98);
    s = evaluateDensity(s, 0.98);
    expect(s.density).toBe("compact");
  });
});
