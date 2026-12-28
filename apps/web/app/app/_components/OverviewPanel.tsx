"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import type { Application, Resume } from "@jdlens/contract-client/generated";
import { APPLICATION_STATUS_LABELS, computeApplicationReminders } from "@jdlens/domain";
import { getBusinessGateway } from "../_lib/runtime";
import { pageReads, useInitialRead, type InitialRead } from "./NavigationReads";
import { ContinuePanel, continuationFor, type Continuation } from "../../_components/ContinuePanel";
import { PageSkeleton } from "./PageSkeleton";
import { CollectionHeader } from "./CollectionChrome";
import { WorkIcon } from "./WorkIcon";
import { ObjectMark } from "../../_ui/Elements";
import { DeskIllustration } from "../../_ui/DeskIllustration";

const quickLinks = [
  { name: "新建 JD", href: "/app/jds/new", icon: "job", tone: "brand" },
  { name: "岗位匹配", href: "/app/match", icon: "match", tone: "ai" },
  { name: "面试准备", href: "/app/interview", icon: "interview", tone: "info" },
] as const;

type RecentApplication = Pick<Application, "company" | "position" | "status"> & {
  id: string;
  updatedAt: string;
};

function recentApplications(records: Application[]): RecentApplication[] {
  return records.filter(app => !app.meta.archivedAt)
    .sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt))
    .slice(0, 5)
    .map(({ company, position, status, meta }) => ({ company, position, status, id: meta.id, updatedAt: meta.updatedAt }));
}

function RecentApplications({ records }: { records: RecentApplication[] }) {
  return <section className="desk-recent" aria-label="最近投递">
    <div className="desk-section-title">
      <h2>最近投递</h2>
      <Link href="/app/applications" className="jd-work-button">投递管理 <WorkIcon name="right" /></Link>
    </div>
    {records.length ? <ul>
      {records.map(app => <li key={app.id}>
        <Link href={`/app/applications?id=${encodeURIComponent(app.id)}`} className="desk-recent-row">
          <ObjectMark label={app.company} />
          <span className="desk-recent-name" title={app.company}>{app.company}</span>
          <span className="desk-recent-role" title={app.position}>{app.position}</span>
          <span className="desk-status" data-status={app.status}>{APPLICATION_STATUS_LABELS[app.status]}</span>
          <time dateTime={app.updatedAt}>{new Date(app.updatedAt).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}</time>
          <WorkIcon name="right" />
        </Link>
      </li>)}
    </ul> : <div className="desk-recent-empty">
      <DeskIllustration name="applications" />
      <div><h3>还没有投递记录</h3><p>记录目标岗位后，在这里查看最新进展和跟进提醒。</p></div>
      <Link href="/app/applications?create=1" className="jd-btn jd-btn--secondary">去记录 <WorkIcon name="arrow" /></Link>
    </div>}
  </section>;
}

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
    recent: RecentApplication[];
    day: string;
    continuation: Continuation;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reload = useCallback(async (initial?: InitialRead<"/app">) => {
    setLoadError(null);
    try {
      if (initial && "error" in initial) throw initial.error;
      const [resumes, variants, lastBackupAt, applications, drafts] =
        initial && "value" in initial ? initial.value : await pageReads["/app"](getBusinessGateway());
      const list = resumes as unknown as Resume[];
      const variantList = variants as unknown as { meta: { archivedAt: string | null } }[];
      const records = applications as unknown as Application[];
      const now = new Date();
      setStats({
        continuation: continuationFor(drafts.items, list),
        masters: list.filter((r) => r.status === "active" && !r.meta.archivedAt).length,
        variants: variantList.filter((v) => !v.meta.archivedAt).length,
        archived:
          list.filter((r) => r.meta.archivedAt).length +
          variantList.filter((v) => v.meta.archivedAt).length,
        lastBackupAt: typeof lastBackupAt === "string" ? lastBackupAt : null,
        reminderCount: computeApplicationReminders(records, now.toISOString()).length,
        recent: recentApplications(records),
        day: now.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" }),
      });
    } catch {
      setLoadError("本地统计或上次任务读取失败");
    }
  }, []);
  useInitialRead("/app", reload);

  if (loadError) return <div className="jd-collection">
    <CollectionHeader title="总览" />
    <div className="jd-alert" data-tone="danger" role="alert">
      <span className="jd-alert__label">{loadError}</span>
      <p>数据仍在本设备上，未被修改。请重新读取。</p>
    </div>
    <button type="button" className="jd-btn jd-btn--secondary mt-4" onClick={() => void reload()}>重试</button>
  </div>;
  if (!stats) return <PageSkeleton kind="overview" />;

  return (
    <div className="jd-collection jd-entry desk-overview">
      <CollectionHeader title="总览">
        <span className="desk-today"><WorkIcon name="calendar" />{stats.day}</span>
      </CollectionHeader>
      <div className="jd-overview-layout">
        <div className="desk-tasks">
          <ContinuePanel initial={stats.continuation} reminderCount={stats.reminderCount} />
          <section className="jd-overview-links" aria-label="常用入口">
            <h2>常用入口</h2>
            <div>
              {quickLinks.map(({ name, href, icon, tone }) =>
                <Link key={href} href={href} className="jd-tint" data-kind={tone}><WorkIcon name={icon} />
                  {name}<WorkIcon name="right" />
                </Link>)}
            </div>
          </section>
          <RecentApplications records={stats.recent} />
        </div>
        <div className="desk-overview-side">
          <section className="jd-overview-summary" aria-label="简历概况">
            <h2>简历概况</h2>
            <dl className="jd-overview-stats">
              {([
                ["母版简历", stats.masters, "document", "brand"],
                ["定制版本", stats.variants, "copy", "info"],
                ["已归档", stats.archived, "archive", "quiet"],
              ] as const).map(([label, value, icon, tone]) => (
                <div key={label}><dt><ObjectMark icon={icon} tone={tone} />{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            <div className="desk-asset-links">
              <Link href="/app/resumes" className="desk-asset-link">简历资产库 <WorkIcon name="arrow" /></Link>
              <Link href="/app/jds" className="desk-asset-link">JD 库 <WorkIcon name="arrow" /></Link>
            </div>
          </section>
          <section aria-label="本地备份" className="desk-backup-note">
            <div className="desk-section-title"><h2>本地备份</h2><DeskIllustration name="backup" /></div>
            <p className="jd-overview-backup">
              {stats.lastBackupAt
                ? `上次本地备份：${new Date(stats.lastBackupAt).toLocaleString("zh-CN")}`
                : "还没有本地备份。完成母版后，记得导出一份备份文件。"}
            </p>
            <Link href="/app/data" className="jd-work-button jd-overview-data"><WorkIcon name="download" />本地数据与备份 <WorkIcon name="right" /></Link>
          </section>
        </div>
      </div>
    </div>
  );
}
