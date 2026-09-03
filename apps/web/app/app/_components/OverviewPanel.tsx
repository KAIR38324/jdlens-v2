"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Resume } from "@jdlens/contract-client/generated";
import { getBusinessGateway } from "../_lib/runtime";
import { ContinuePanel } from "../../_components/ContinuePanel";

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
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const gateway = getBusinessGateway();
    void Promise.all([
      gateway.list("resumes"),
      gateway.list("resumeVariants"),
      gateway.getMeta("lastBackupAt"),
    ])
      .then(([resumes, variants, lastBackupAt]) => {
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
        });
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="jd-eyebrow">Overview</p>
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">总览</h1>

      <div className="mt-6">
        <ContinuePanel />
      </div>

      <dl className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius)] border border-hairline bg-hairline sm:grid-cols-3">
        {(
          [
            ["母版简历", stats?.masters],
            ["定制版本", stats?.variants],
            ["已归档", stats?.archived],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="bg-surface p-5">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold">
              {value === undefined ? "…" : value}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-sm text-ink-soft">
        {stats?.lastBackupAt
          ? `上次本地备份：${new Date(stats.lastBackupAt).toLocaleString("zh-CN")}`
          : "还没有本地备份。建议完成母版后导出一份备份文件。"}
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/app/resumes/new" className="jd-btn jd-btn--primary">
          新建母版简历
        </Link>
        <Link href="/app/resumes" className="jd-btn jd-btn--secondary">
          简历资产库
        </Link>
        <Link href="/app/jds" className="jd-btn jd-btn--secondary">
          JD 库
        </Link>
        <Link href="/app/jds/new" className="jd-btn jd-btn--secondary">
          新建 JD
        </Link>
        <Link href="/app/data" className="jd-btn jd-btn--secondary">
          本地数据与备份
        </Link>
      </div>

      <p className="mt-10 text-xs text-ink-soft">
        投递追踪与面试准备属于后续里程碑（M3+），入口到时会出现在这里；现有数据始终留在本设备。
      </p>
    </div>
  );
}
