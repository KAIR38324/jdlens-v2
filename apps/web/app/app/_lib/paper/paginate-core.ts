/**
 * RS1 纸张分页核心（纯函数，可确定性测试）。
 *
 * 把「测量得到的块高度序列」分配进固定容量的页面序列，保证：
 * - 普通测量单元整体跨页移动。超页条目可按本页余量在完整要点之间拆开；
 * - 栏目标题绝不孤立于页尾（标题后至少跟一条目，跨页时补「续」标题）；
 * - 单条目超过一页容量时单独成页并上报 blocking 溢出（不裁切，由编辑器拆分）；
 * - 首条单独可容、但标题+首条超过单页容量时：标题单独留在本页、首条在下一页
 *   无标题独立成页（headerless），全部内容可见零丢失，并上报 blocking 禁止导出
 *   （可解释的阻断/完整保留策略，杜绝空页死循环与静默丢条目）；
 * - 双栏模板的列作为嵌套流：首页与根块共享剩余容量，续页独占整页容量。
 *
 * DOM 测量与节点搬运在 PaginatedPaper.tsx；本文件不依赖浏览器 API。
 */

export type Density = "relaxed" | "standard" | "compact";

export interface DensitySpec {
  /** 正文字号缩放（相对模板基准字号）。 */
  fontScale: number;
  /** 页边距缩放。 */
  paddingScale: number;
  /** 继承行高（未被模板局部行高类覆盖的部分）。 */
  lineHeight: number;
}

/**
 * 密度档位初值（DESIGN-TOKENS §3.3；按 RS1 计划为待验证初值，后续以实测修正）。
 * 只调整表现，绝不删减/缩写/改写/隐藏简历事实；紧凑仍装不下 → 立即分页。
 */
export const DENSITY_SPEC: Record<Density, DensitySpec> = {
  relaxed: { fontScale: 1.06, paddingScale: 1.15, lineHeight: 1.7 },
  standard: { fontScale: 1, paddingScale: 1, lineHeight: 1.6 },
  compact: { fontScale: 0.94, paddingScale: 0.92, lineHeight: 1.5 },
};

/** 自动密度阈值（滞回死区）：≤ lowerFill 趋向舒展，≥ upperFill 趋向紧凑。 */
export const AUTO_DENSITY = {
  lowerFill: 0.72,
  upperFill: 0.92,
  /** 同向连续评估次数达到该值才切换，防止单字符跳变。 */
  consecutiveEvaluations: 2,
} as const;

export type UnitKind = "block" | "section" | "columns";

export interface MeasuredEntry {
  id: string;
  /** 整条目高度（px）。 */
  height: number;
}

/** Supplies measured fragments of one entry, or an empty array if no complete point fits. */
type SplitEntry = (id: string, firstPageHeight: number) => MeasuredEntry[];

export interface MeasuredUnit {
  id: string;
  kind: UnitKind;
  /** 整块高度；section=标题+全部条目；columns=列最大高度（信息用）。 */
  height: number;
  /** kind=section：标题部分高度。 */
  headerHeight?: number;
  /** kind=section：已经测量的条目及续片，每个单元整体放置。 */
  entries?: MeasuredEntry[];
  /** kind=columns：每列的单元序列（嵌套 section/block，不允许再嵌 columns）。 */
  columns?: MeasuredUnit[][];
  /** 双语镜像：把可移动的尾部栏目挪至较短栏的续页，避免整栏空白。 */
  synchronizeColumns?: boolean;
  /** @internal 分页过程中标记：该 section 已有条目放在更早的页（续页需补「续」标题）。 */
  continued?: boolean;
}

export interface CellRef {
  unit: MeasuredUnit;
  /** true = 该 section 仅本页部分条目（跨页），需要补「续」标题。 */
  partial: boolean;
  /** partial 时本页包含的条目 id；整块时为全部条目 id 或空。 */
  entryIds: string[];
  /** 放置时计算的占用高度（px）；条目切片后 unit.entries 会变化，以此为准。 */
  placedHeight: number;
  /** true = 该 section 在前页已开始（本页需要「（续）」栏目标题）。 */
  continued?: boolean;
  /** true = 本页切片不渲染栏目标题（首条被迫独立成页时的完整保留策略）。 */
  headerless?: boolean;
}

export interface PageSlice {
  /** 根层块（页眉/总结/单栏 section）。 */
  cells: CellRef[];
  /** 双栏单元在本页的各列切片（与 cells 并存时列渲染在根块之后）。 */
  columns?: CellRef[][];
  fill: number;
}

export interface PaginationIssue {
  type: "overflow";
  severity: "blocking";
  /** 所在页码（1 起）。 */
  page: number;
  fieldPath: string;
  message: string;
}

export interface PaginationResult {
  pages: PageSlice[];
  pageCount: number;
  issues: PaginationIssue[];
  /** 末页填充率（单页文档即该页填充率），自动密度评估输入。 */
  lastPageFill: number;
}

const STALLED_LAYOUT = "条目高度异常，无法完成分页。";
const DEFAULT_FIT_SLACK_PX = 2;

/**
 * 入口：units=模板根 article 的顶层单元；capacityPx=版心高度（页高 − 上下页边距）。
 * 正常分配保留既有的亚像素容差；最终 DOM 检查发现可重排的溢出时，调用方可用
 * strictFit 在同一实测容量下重排。真实不可容纳内容仍阻断，不放宽最终边界检查。
 */
export function paginate(rootUnits: MeasuredUnit[], capacityPx: number, splitEntry?: SplitEntry, options?: { strictFit?: boolean }): PaginationResult {
  const slack = options?.strictFit ? 0 : DEFAULT_FIT_SLACK_PX;
  const issues: PaginationIssue[] = [];
  const cells: CellRef[][] = [[]];
  const columns: Array<CellRef[][] | undefined> = [undefined];
  const used: number[] = [0];
  let cur = 0;

  const ensure = (idx: number) => {
    while (cells.length <= idx) {
      cells.push([]);
      columns.push(undefined);
      used.push(0);
    }
  };
  const newPage = () => {
    ensure(cur + 1);
    cur++;
  };

  const place = (pageIdx: number, cell: CellRef) => {
    ensure(pageIdx);
    cells[pageIdx]!.push(cell);
    used[pageIdx] = (used[pageIdx] ?? 0) + cell.placedHeight;
  };

  const queue = rootUnits.slice();
  while (queue.length) {
    const unit = queue[0]!;

    /* —— 双栏单元：列嵌套流，首页共享本页剩余容量，续页整页 —— */
    if (unit.kind === "columns") {
      // 镜像网格在 Chromium 中有亚像素取整；留 3px 安全余量，避免
      // 实际 grid 盒比纯高度和多出约 1px 而触及固定纸张下沿。
      const columnCapacity = capacityPx - (unit.synchronizeColumns ? 3 : 0);
      const firstCap = Math.max(0, columnCapacity - (used[cur] ?? 0));
      const capacities = [firstCap, columnCapacity];
      const colPages = (unit.columns ?? []).map((col) =>
        distributeSequence(col, capacities, issues, unit.id, cur + 1, splitEntry, slack),
      );
      const span = Math.max(1, ...colPages.map((p) => p.length));
      if (unit.synchronizeColumns && span > 1) {
        for (const pages of colPages) {
          while (pages.length < span) {
            const previous = pages[pages.length - 1]!;
            // 仅搬移完整尾块，保留前页已有正文；移动的是布局引用，不会删改事实。
            if (previous.length < 2) break;
            const tail = previous.pop()!;
            pages.push([tail]);
          }
          // 极短的末页会让双语镜像变成一侧仅有一行；把紧邻的完整栏目
          // 顺序移到末页，使续页有可读的正文，同时保留前页的内容。
          if (pages.length === span) {
            const last = pages[span - 1]!;
            const previous = pages[span - 2]!;
            while (sumCells(last) < capacityPx * 0.25 && previous.length > 1) {
              const candidate = previous[previous.length - 1]!;
              if (candidate.partial || sumCells(last) + candidate.placedHeight > capacityPx + slack) break;
              last.unshift(previous.pop()!);
            }
          }
        }
      }
      for (let i = 0; i < span; i++) {
        ensure(cur + i);
        const colCells = colPages.map((p) => p[i] ?? []);
        if (colCells.some(list => list.length > 0)) columns[cur + i] = colCells;
        used[cur + i] = (used[cur + i] ?? 0) + colCells.reduce((max, list) => Math.max(max, sumCells(list)), 0);
      }
      cur = cur + span - 1;
      queue.shift();
      continue;
    }

    /* —— section：整块 → 标题+尽量多条目 → 翻页/超大条目兜底 —— */
    if (unit.kind === "section" && unit.entries && unit.entries.length > 0) {
      const remaining = capacityPx - (used[cur] ?? 0);
      if (unit.height <= remaining + slack) {
        place(cur, { unit, partial: false, entryIds: unit.entries.map((e) => e.id), placedHeight: unit.height, continued: unit.continued });
        queue.shift();
        continue;
      }
      const header = unit.headerHeight ?? 0;
      if (header <= remaining + slack) {
        const { entryIds, placedHeight, remainingEntries } = fitSectionEntries(unit.entries, header, remaining, splitEntry, slack);
        if (entryIds.length > 0) {
          place(cur, { unit, partial: true, entryIds, placedHeight, continued: unit.continued });
          unit.entries = remainingEntries;
          unit.continued = true;
          unit.height = header + unit.entries.reduce((s, e) => s + e.height, 0);
          continue;
        }
      }
      if ((cells[cur]!.length > 0) || columns[cur]) {
        newPage();
        continue;
      }
      // 空页仍放不下第一条目 → 超页条目单独成页（不裁切，上报阻断）
      const first = unit.entries[0];
      if (first && first.height > capacityPx + slack) {
        issues.push({
          type: "overflow",
          severity: "blocking",
          page: cur + 1,
          fieldPath: `/${unit.id}/${first.id}`,
          message: "单条内容超过一整页，请在编辑器中拆分该条目",
        });
        place(cur, { unit, partial: true, entryIds: [first.id], placedHeight: first.height, continued: unit.continued });
        unit.entries = unit.entries.slice(1);
        unit.continued = true;
        unit.height = (unit.headerHeight ?? 0) + unit.entries.reduce((s, e) => s + e.height, 0);
        if (unit.entries.length === 0) queue.shift();
        continue;
      }
      // 首条单独可容、但标题+首条超过单页容量：无法同页安全放置（继续翻页只会
      // 造空页死循环）。完整保留策略：标题单独留在本页，首条在下一页无标题
      // 独立成页；内容全部可见、零丢失，blocking 禁止错误导出。
      if (first && (unit.headerHeight ?? 0) + first.height > capacityPx + slack) {
        issues.push({
          type: "overflow",
          severity: "blocking",
          page: cur + 1,
          fieldPath: `/${unit.id}/${first.id}`,
          message: "栏目标题与首条合计超过单页容量，已拆分展示；请精简或拆分该条目",
        });
        place(cur, { unit, partial: true, entryIds: [], placedHeight: unit.headerHeight ?? 0, continued: unit.continued });
        newPage();
        place(cur, { unit, partial: true, entryIds: [first.id], placedHeight: first.height, headerless: true, continued: true });
        unit.entries = unit.entries.slice(1);
        unit.continued = true;
        unit.height = (unit.headerHeight ?? 0) + unit.entries.reduce((s, e) => s + e.height, 0);
        if (unit.entries.length === 0) queue.shift();
        continue;
      }
      // On an empty page a valid first entry either fits or reaches an
      // overflow branch above. Another empty page cannot change the result.
      throw new Error(STALLED_LAYOUT);
    }

    /* —— 纯块 / 空 section —— */
    const remaining = capacityPx - (used[cur] ?? 0);
    if (unit.height <= remaining + slack) {
      place(cur, { unit, partial: false, entryIds: [], placedHeight: unit.height });
      queue.shift();
      continue;
    }
    if ((cells[cur]!.length > 0) || columns[cur]) {
      newPage();
      continue;
    }
    // 空页也放不下的整块：照常放置保证可见，上报阻断（打印/PDF 由导出侧再查）
    issues.push({
      type: "overflow",
      severity: "blocking",
      page: cur + 1,
      fieldPath: `/${unit.id}`,
      message: "该内容块高度超过一整页，请精简或拆分",
    });
    place(cur, { unit, partial: false, entryIds: [], placedHeight: unit.height });
    queue.shift();
  }

  const pages: PageSlice[] = cells.map((list, i) => ({
    cells: list,
    columns: columns[i],
    fill: Math.min(1, (used[i] ?? 0) / capacityPx),
  }));
  return {
    pages,
    pageCount: pages.length,
    issues,
    lastPageFill: pages[pages.length - 1]?.fill ?? 0,
  };
}

function sumCells(list: CellRef[]): number {
  return list.reduce((sum, c) => sum + c.placedHeight, 0);
}

function fitSectionEntries(entries: MeasuredEntry[], header: number, room: number, splitEntry: SplitEntry | undefined, slack: number) {
  const entryIds: string[] = [];
  let placedHeight = header;
  for (const [index, entry] of entries.entries()) {
    const available = room - placedHeight;
    if (entry.height <= available + slack) {
      entryIds.push(entry.id);
      placedHeight += entry.height;
      continue;
    }
    const [first, ...later] = splitEntry?.(entry.id, available) ?? [];
    if (!first || later.length === 0) break;
    return {
      entryIds: [...entryIds, first.id],
      placedHeight: placedHeight + first.height,
      remainingEntries: [...later, ...entries.slice(index + 1)],
    };
  }
  return { entryIds, placedHeight, remainingEntries: entries.slice(entryIds.length) };
}

/**
 * 列内序列分配：capacities 为容量序列（[首页剩余容量, 整页容量]），
 * 返回每页 CellRef 列表；页数超过 capacities 时按最后一档延展。
 */
function distributeSequence(
  units: MeasuredUnit[],
  capacities: number[],
  issues: PaginationIssue[],
  pathPrefix: string,
  startPage: number,
  splitEntry: SplitEntry | undefined,
  slack: number,
): CellRef[][] {
  const pages: CellRef[][] = [[]];
  const used: number[] = [0];
  let cur = 0;
  const cap = (idx: number) => capacities[Math.min(idx, capacities.length - 1)] as number;

  const queue = units.slice();
  while (queue.length) {
    const unit = queue[0]!;
    const capacity = cap(cur);
    const page = pages[cur]!;
    // The first column page may share space with preceding full-width content.
    const canRetryOnNextPage = page.length > 0 || capacity < cap(cur + 1);

    if (unit.kind === "section" && unit.entries && unit.entries.length > 0) {
      const remaining = capacity - (used[cur] ?? 0);
      if (unit.height <= remaining + slack) {
        pages[cur]!.push({ unit, partial: false, entryIds: unit.entries.map((e) => e.id), placedHeight: unit.height, continued: unit.continued });
        used[cur] = (used[cur] ?? 0) + unit.height;
        queue.shift();
        continue;
      }
      const header = unit.headerHeight ?? 0;
      if (header <= remaining + slack) {
        const { entryIds, placedHeight, remainingEntries } = fitSectionEntries(unit.entries, header, remaining, splitEntry, slack);
        if (entryIds.length > 0) {
          pages[cur]!.push({ unit, partial: true, entryIds, placedHeight, continued: unit.continued });
          used[cur] = (used[cur] ?? 0) + placedHeight;
          unit.entries = remainingEntries;
          unit.continued = true;
          unit.height = header + unit.entries.reduce((s, e) => s + e.height, 0);
          continue;
        }
      }
      if (canRetryOnNextPage) {
        pages.push([]);
        used.push(0);
        cur++;
        continue;
      }
      const first = unit.entries[0];
      if (first && first.height > capacity + slack) {
        issues.push({
          type: "overflow",
          severity: "blocking",
          page: startPage + cur,
          fieldPath: `/${pathPrefix}/${unit.id}/${first.id}`,
          message: "单条内容超过一整页，请在编辑器中拆分该条目",
        });
        pages[cur]!.push({ unit, partial: true, entryIds: [first.id], placedHeight: first.height, continued: unit.continued });
        used[cur]! += first.height;
        unit.entries = unit.entries.slice(1);
        unit.continued = true;
        unit.height = (unit.headerHeight ?? 0) + unit.entries.reduce((s, e) => s + e.height, 0);
        if (unit.entries.length === 0) queue.shift();
        continue;
      }
      // 与根流一致：首条单独可容、但标题+首条超过本页容量 → 标题单独留本页、
      // 首条下一页无标题独立成页，blocking 阻断导出（不造空页、不丢条目）。
      if (first && (unit.headerHeight ?? 0) + first.height > capacity + slack) {
        issues.push({
          type: "overflow",
          severity: "blocking",
          page: startPage + cur,
          fieldPath: `/${pathPrefix}/${unit.id}/${first.id}`,
          message: "栏目标题与首条合计超过单页容量，已拆分展示；请精简或拆分该条目",
        });
        pages[cur]!.push({ unit, partial: true, entryIds: [], placedHeight: unit.headerHeight ?? 0, continued: unit.continued });
        used[cur]! += unit.headerHeight ?? 0;
        pages.push([]);
        used.push(0);
        cur++;
        pages[cur]!.push({ unit, partial: true, entryIds: [first.id], placedHeight: first.height, headerless: true, continued: true });
        used[cur]! += first.height;
        unit.entries = unit.entries.slice(1);
        unit.continued = true;
        unit.height = (unit.headerHeight ?? 0) + unit.entries.reduce((s, e) => s + e.height, 0);
        if (unit.entries.length === 0) queue.shift();
        continue;
      }
      throw new Error(STALLED_LAYOUT);
    }

    const remaining = capacity - (used[cur] ?? 0);
    if (unit.height <= remaining + slack) {
      pages[cur]!.push({ unit, partial: false, entryIds: [], placedHeight: unit.height });
      used[cur]! += unit.height;
      queue.shift();
      continue;
    }
    if (canRetryOnNextPage) {
      pages.push([]);
      used.push(0);
      cur++;
      continue;
    }
    issues.push({
      type: "overflow",
      severity: "blocking",
      page: startPage + cur,
      fieldPath: `/${pathPrefix}/${unit.id}`,
      message: "该内容块高度超过一整页，请精简或拆分",
    });
    pages[cur]!.push({ unit, partial: false, entryIds: [], placedHeight: unit.height });
    used[cur]! += unit.height;
    queue.shift();
  }
  return pages;
}

/* ——— 自动密度状态机（纯函数） ——— */

export interface AutoDensityState {
  density: Density;
  candidate: Density | null;
  streak: number;
}

export const initialDensityState: AutoDensityState = {
  density: "standard",
  candidate: null,
  streak: 0,
};

/**
 * 评估一步：给定末页填充率与当前状态，返回新状态。
 * ratio ≤ lowerFill → relaxed 候选；≥ upperFill → compact 候选；死区内维持现状。
 * 连续 consecutiveEvaluations 次同向候选才切换；切换后清零。
 */
export function evaluateDensity(state: AutoDensityState, ratio: number): AutoDensityState {
  let candidate: Density | null = null;
  if (ratio <= AUTO_DENSITY.lowerFill) candidate = "relaxed";
  else if (ratio >= AUTO_DENSITY.upperFill) candidate = "compact";

  if (candidate === null || candidate === state.density) {
    return { density: state.density, candidate: null, streak: 0 };
  }
  if (candidate === state.candidate) {
    const streak = state.streak + 1;
    if (streak >= AUTO_DENSITY.consecutiveEvaluations) {
      return { density: candidate, candidate: null, streak: 0 };
    }
    return { density: state.density, candidate, streak };
  }
  return { density: state.density, candidate, streak: 1 };
}
