"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Application, Resume } from "@jdlens/contract-client/generated";
import { computeApplicationReminders } from "@jdlens/domain";
import { getBusinessGateway } from "../_lib/runtime";
import { ContinuePanel } from "../../_components/ContinuePanel";
import { PageSkeleton } from "./PageSkeleton";
import { CollectionHeader } from "./CollectionChrome";
import { WorkIcon } from "./WorkIcon";

/**
 * Workbench overview (F01/F04): real counts from the local gateway only —
 * no fabricated metrics. Renders neutral zero states for first-time users.
 */
export function OverviewPanel() {
  const [stats, setStats] = useState<{
    masters: number;
    variants: number;
    archived: number;
    lastBackupAt: string | null;
    reminderCount: number;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [continueReady, setContinueReady] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const handleContinueSettled = useCallback((successful: boolean) => {
    setContinueReady(true);
    if (!successful) setLoadError("上次任务读取失败");
  }, []);

  useEffect(() => {
    let cancelled = false;
    const gateway = getBusinessGateway();
    void Promise.all([
      gateway.list("resumes"),
      gateway.list("resumeVariants"),
      gateway.getMeta("lastBackupAt"),
      gateway.list("applications"),
    ])
      .then(([resumes, variants, lastBackupAt, applications]) => {
        if (cancelled) return;
        const list = resumes as unknown as Resume[];
        const variantList = variants as unknown as { meta: { archivedAt: string | null } }[];
        setStats({
          masters: list.filter((r) => r.status === "active" && !r.meta.archivedAt).length,
          variants: variantList.filter((v) => !v.meta.archivedAt).length,
          archived:
            list.filter((r) => r.meta.archivedAt).length +
            variantList.filter((v) => v.meta.archivedAt).length,
          lastBackupAt: typeof lastBackupAt === "string" ? lastBackupAt : null,
          reminderCount: computeApplicationReminders(applications as unknown as Application[], new Date().toISOString()).length,
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError("本地统计读取失败");
      });
    return () => {
      cancelled = true;
    };
  }, [retryToken]);

  const loading = !loadError && (!stats || !continueReady);

  return (
    <>
      {loading ? <PageSkeleton kind="overview" /> : null}
      {loadError ? <div className="mx-auto max-w-5xl px-6 py-10"><p className="jd-eyebrow">Overview</p><h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">总览</h1><div className="jd-alert mt-6" data-tone="danger" role="alert"><span className="jd-alert__label">{loadError}</span><p>数据仍在本设备上，未被修改。请重新读取。</p></div><button type="button" className="jd-btn jd-btn--secondary mt-4" onClick={() => { setStats(null); setContinueReady(false); setLoadError(null); setRetryToken((value) => value + 1); }}>重试</button></div> : null}
    <div className="jd-collection jd-entry" hidden={loading || !!loadError}>
      <CollectionHeader title="总览" detail="你的求职工作，从这里继续。" />
      <div className="jd-overview-layout">
      <ContinuePanel variant="overview" onSettled={handleContinueSettled} retryToken={retryToken} reminderCount={stats?.reminderCount ?? 0} />
      <section className="jd-overview-summary" aria-label="简历概况">
        <div className="jd-entry-heading"><div><h2>简历概况</h2><p>保存在这台设备上的资料</p></div></div>
      <dl className="jd-overview-stats">
        {(
          [
            ["母版简历", stats?.masters],
            ["定制版本", stats?.variants],
            ["已归档", stats?.archived],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value === undefined ? "…" : value}
            </dd>
          </div>
        ))}
      </dl>

      <p className="jd-overview-backup">
        {stats ? stats.lastBackupAt
          ? `上次本地备份：${new Date(stats.lastBackupAt).toLocaleString("zh-CN")}`
          : "还没有本地备份。建议完成母版后导出一份备份文件。" : ""}
      </p>

      <Link href="/app/data" className="jd-work-button jd-overview-data"><WorkIcon name="archive" />本地数据与备份 <WorkIcon name="right" /></Link>
      </section>
      </div>
      <section className="jd-overview-links" aria-label="常用入口">
        <h2>常用入口</h2>
        <div className="jd-entry-actions">
          <Link href="/app/resumes" className="jd-work-button"><WorkIcon name="document" />简历资产库</Link>
          <Link href="/app/jds" className="jd-work-button"><WorkIcon name="job" />JD 库</Link>
          <Link href="/app/jds/new" className="jd-work-button"><WorkIcon name="plus" />新建 JD</Link>
        </div>
      </section>
    </div>
    </>
  );
}
