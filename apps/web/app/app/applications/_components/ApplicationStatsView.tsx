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

function SectionShell({
  title,
  methodology,
  sampleSize,
  lowSample,
  children,
  emptyText,
  isEmpty,
}: {
  title: string;
  methodology: string;
  sampleSize: number;
  lowSample: boolean;
  isEmpty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="rounded-[var(--radius)] border border-hairline bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-xs text-ink-soft">样本量 {sampleSize}</span>
      </div>
      <p className="mt-1 text-xs text-ink-soft">{methodology}</p>
      {lowSample && !isEmpty ? (
        <p className="jd-alert mt-2 text-xs" data-tone="warning">
          <span className="jd-alert__label">小样本</span> 样本量过小，不作强结论。
        </p>
      ) : null}
      {isEmpty ? (
        <p className="mt-3 rounded-[var(--radius)] border border-dashed border-hairline px-4 py-3 text-sm text-ink-soft">{emptyText}</p>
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
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <SectionShell
        title="投递漏斗"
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
                <div className="mt-0.5 h-3 rounded bg-[var(--paper)]" role="img" aria-label={`${stage.label} ${stage.count} 条`}>
                  <div
                    className="h-3 rounded"
                    style={{ width: `${(stage.count / funnelMax) * 100}%`, backgroundColor: "var(--accent)" }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </SectionShell>

      <SectionShell
        title="12 周趋势"
        methodology={stats.weeklyTrend.methodology}
        sampleSize={stats.weeklyTrend.sampleSize}
        lowSample={stats.weeklyTrend.lowSample}
        isEmpty={stats.weeklyTrend.sampleSize === 0}
        emptyText="近 12 周没有投递或事件，趋势为空。"
      >
        <div
          role="img"
          aria-label={`近 12 周趋势：${stats.weeklyTrend.weeks.map((week) => `${week.weekStart} 投递 ${week.applied}、面试 ${week.interviews}、Offer ${week.offers}`).join("；")}`}
          className="flex h-32 gap-1"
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
          <span><span className="mr-1 inline-block h-2 w-2" style={{ backgroundColor: "var(--info)" }} />投递</span>
          <span><span className="mr-1 inline-block h-2 w-2" style={{ backgroundColor: "var(--ai)" }} />面试</span>
          <span><span className="mr-1 inline-block h-2 w-2" style={{ backgroundColor: "var(--success)" }} />Offer</span>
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
        title="渠道转化"
        methodology={stats.channelRates.methodology}
        sampleSize={stats.channelRates.sampleSize}
        lowSample={stats.channelRates.lowSample}
        isEmpty={stats.channelRates.rows.length === 0}
        emptyText="当前筛选下没有投递，渠道转化为空。"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs text-ink-soft">
                <th className="py-1 pr-2">来源</th>
                <th className="py-1 pr-2">总数</th>
                <th className="py-1 pr-2">回复率</th>
                <th className="py-1 pr-2">面试率</th>
                <th className="py-1">Offer率</th>
              </tr>
            </thead>
            <tbody>
              {stats.channelRates.rows.map((row) => (
                <tr key={row.source || "(unset)"} className="border-b border-hairline">
                  <td className="py-1 pr-2">{row.label}</td>
                  <td className="py-1 pr-2">{row.total}</td>
                  <td className="py-1 pr-2">
                    {row.replied}/{row.total}（{row.repliedRate}%）
                  </td>
                  <td className="py-1 pr-2">
                    {row.interviewed}/{row.total}（{row.interviewRate}%）
                  </td>
                  <td className="py-1">
                    {row.offered}/{row.total}（{row.offerRate}%）{row.lowSample ? <span className="ml-1 text-xs text-[var(--warning)]">小样本</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionShell>

      <SectionShell
        title="阶段停留"
        methodology={stats.stageDwell.methodology}
        sampleSize={stats.stageDwell.sampleSize}
        lowSample={stats.stageDwell.lowSample}
        isEmpty={stats.stageDwell.rows.length === 0}
        emptyText="当前筛选下没有可计算的阶段停留样本。"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs text-ink-soft">
                <th className="py-1 pr-2">阶段</th>
                <th className="py-1 pr-2">中位停留（天）</th>
                <th className="py-1">样本</th>
              </tr>
            </thead>
            <tbody>
              {stats.stageDwell.rows.map((row) => (
                <tr key={row.status} className="border-b border-hairline">
                  <td className="py-1 pr-2">{row.label}{row.ongoing ? <span className="ml-1 text-xs text-ink-soft">（含在途）</span> : null}</td>
                  <td className="py-1 pr-2">{row.medianDays ?? "—"}</td>
                  <td className="py-1">
                    {row.sampleSize}{row.lowSample ? <span className="ml-1 text-xs text-[var(--warning)]">小样本</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionShell>
    </div>
  );
}
