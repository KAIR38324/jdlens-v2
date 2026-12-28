"use client";

/**
 * F10 统计视图：漏斗 / 12 周趋势 / 渠道转化 / 阶段停留，全部基于当前共享
 * 筛选集合实时计算（computeApplicationStats）。每个区块展示口径说明与样本量；
 * 样本量过小时提示「不作强结论」；空集合展示空数据说明。图表用纯 div/SVG
 * 手绘，并附屏幕阅读器可读的数据表摘要。
 */
import { useMemo } from "react";
import type { Application } from "@jdlens/contract-client/generated";
import { computeApplicationStats } from "@jdlens/domain";
import { ObjectMark, type Tone } from "../../../_ui/Elements";
import type { WorkIconName } from "../../_components/WorkIcon";

/** One set of figures and column labels at every width. On a narrow screen
 * the same row reads vertically, with the source or stage as its heading. */
function Breakdown({ title, columns, rows }: {
  title: string;
  columns: readonly string[];
  rows: { id: string; cells: React.ReactNode[] }[];
}) {
  return (
    <div className="desk-stat-breakdown">
      <table className="w-full text-left" aria-label={title}>
        <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id}>
              <th scope="row">{cells[0]}</th>
              {cells.slice(1).map((value, index) => (
                <td key={columns[index + 1]}>
                  <span className="desk-stat-key" aria-hidden="true" data-label={columns[index + 1]} />
                  <span>{value}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SectionShell({
  title,
  icon,
  tone,
  methodology,
  sampleSize,
  lowSample,
  children,
  emptyText,
  isEmpty,
}: {
  title: string;
  icon: WorkIconName;
  tone: Tone;
  methodology: string;
  sampleSize: number;
  lowSample: boolean;
  isEmpty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="desk-stat">
      <div className="desk-stat-title">
        <h2><ObjectMark icon={icon} tone={tone} />{title}</h2>
        <span className="text-xs text-ink-soft">样本量 {sampleSize}</span>
      </div>
      <p className="mt-1 text-xs text-ink-soft">{methodology}</p>
      {lowSample && !isEmpty ? (
        <p className="jd-alert mt-2 text-xs" data-tone="warning">
          <span className="jd-alert__label">小样本</span> 样本量过小，不作强结论。
        </p>
      ) : null}
      {isEmpty ? (
        <p className="desk-stat-empty">{emptyText}</p>
      ) : (
        <div className="mt-3">{children}</div>
      )}
    </section>
  );
}

export function ApplicationStatsView({ apps, now }: { apps: readonly Application[]; now: string }) {
  const stats = useMemo(() => computeApplicationStats(apps, now), [apps, now]);

  const funnelMax = Math.max(1, ...stats.funnel.stages.map((stage) => stage.count));
  const trendMax = Math.max(
    1,
    ...stats.weeklyTrend.weeks.flatMap((week) => [week.applied, week.interviews, week.offers]),
  );

  return (
    <div className="desk-stats">
      <SectionShell
        title="投递漏斗" icon="filter" tone="brand"
        methodology={stats.funnel.methodology}
        sampleSize={stats.funnel.sampleSize}
        lowSample={stats.funnel.lowSample}
        isEmpty={stats.funnel.sampleSize === 0}
        emptyText="当前筛选下没有投递，漏斗为空。"
      >
        <ul className="space-y-2" aria-label="漏斗条形图">
          {stats.funnel.stages.map((stage, index) => {
            const previous = index > 0 ? stats.funnel.stages[index - 1]!.count : null;
            const conversion = previous !== null && previous > 0 ? Math.round((stage.count / previous) * 100) : null;
            return (
              <li key={stage.status}>
                <div className="flex items-baseline justify-between text-xs">
                  <span>{stage.label}</span>
                  <span className="text-ink-soft">
                    {stage.count} 条{conversion !== null ? ` · 转化 ${conversion}%` : ""}
                  </span>
                </div>
                <div className="desk-stat-progress" role="img" aria-label={`${stage.label} ${stage.count} 条`}>
                  <div
                    className="h-3 rounded-full"
                    style={{ width: `${(stage.count / funnelMax) * 100}%`, backgroundColor: "var(--accent)" }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </SectionShell>

      <SectionShell
        title="12 周趋势" icon="chart" tone="info"
        methodology={stats.weeklyTrend.methodology}
        sampleSize={stats.weeklyTrend.sampleSize}
        lowSample={stats.weeklyTrend.lowSample}
        isEmpty={stats.weeklyTrend.sampleSize === 0}
        emptyText="近 12 周没有投递或事件，趋势为空。"
      >
        <div
          role="img"
          aria-label={`近 12 周趋势：${stats.weeklyTrend.weeks.map((week) => `${week.weekStart} 投递 ${week.applied}、面试 ${week.interviews}、Offer ${week.offers}`).join("；")}`}
          className="desk-stat-bars"
        >
          {stats.weeklyTrend.weeks.map((week) => (
            <div key={week.weekStart} className="flex min-w-0 flex-1 items-end justify-center gap-px" title={week.weekStart}>
              <div className="w-2 rounded-t" style={{ height: `${(week.applied / trendMax) * 100}%`, backgroundColor: "var(--info)" }} />
              <div className="w-2 rounded-t" style={{ height: `${(week.interviews / trendMax) * 100}%`, backgroundColor: "var(--ai)" }} />
              <div className="w-2 rounded-t" style={{ height: `${(week.offers / trendMax) * 100}%`, backgroundColor: "var(--success)" }} />
            </div>
          ))}
        </div>
        <p className="mt-2 flex gap-4 text-xs text-ink-soft">
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: "var(--info)" }} />投递</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: "var(--ai)" }} />面试</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: "var(--success)" }} />Offer</span>
        </p>
        <table className="sr-only">
          <caption>近 12 周投递/面试/Offer 数据表</caption>
          <thead>
            <tr><th>周</th><th>投递</th><th>面试</th><th>Offer</th></tr>
          </thead>
          <tbody>
            {stats.weeklyTrend.weeks.map((week) => (
              <tr key={week.weekStart}>
                <td>{week.weekStart}</td><td>{week.applied}</td><td>{week.interviews}</td><td>{week.offers}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SectionShell>

      <SectionShell
        title="渠道转化" icon="target" tone="ai"
        methodology={stats.channelRates.methodology}
        sampleSize={stats.channelRates.sampleSize}
        lowSample={stats.channelRates.lowSample}
        isEmpty={stats.channelRates.rows.length === 0}
        emptyText="当前筛选下没有投递，渠道转化为空。"
      >
        <Breakdown
          title="渠道转化明细"
          columns={["来源", "总数", "回复率", "面试率", "Offer率"]}
          rows={stats.channelRates.rows.map(row => ({
            id: row.source || "(unset)",
            cells: [
              row.label, row.total,
              `${row.replied}/${row.total}（${row.repliedRate}%）`,
              `${row.interviewed}/${row.total}（${row.interviewRate}%）`,
              <span key="offer">{row.offered}/{row.total}（{row.offerRate}%）{row.lowSample ? <span className="ml-1 text-xs text-[var(--warning)]">小样本</span> : null}</span>,
            ],
          }))}
        />
      </SectionShell>

      <SectionShell
        title="阶段停留" icon="clock" tone="warning"
        methodology={stats.stageDwell.methodology}
        sampleSize={stats.stageDwell.sampleSize}
        lowSample={stats.stageDwell.lowSample}
        isEmpty={stats.stageDwell.rows.length === 0}
        emptyText="当前筛选下没有可计算的阶段停留样本。"
      >
        <Breakdown
          title="阶段停留明细"
          columns={["阶段", "中位停留（天）", "样本"]}
          rows={stats.stageDwell.rows.map(row => ({
            id: row.status,
            cells: [
              <span key="stage">{row.label}{row.ongoing ? <span className="ml-1 text-xs text-ink-soft">（含在途）</span> : null}</span>,
              row.medianDays ?? "—",
              <span key="sample">{row.sampleSize}{row.lowSample ? <span className="ml-1 text-xs text-[var(--warning)]">小样本</span> : null}</span>,
            ],
          }))}
        />
      </SectionShell>
    </div>
  );
}
