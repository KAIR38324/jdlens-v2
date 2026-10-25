"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ResumeAsset } from "../../../_lib/resume-asset";
import { getBusinessGateway } from "../../../../_lib/runtime";

export function AssetIdentity({ asset }: { asset?: ResumeAsset }) {
  const parentId = asset && asset.kind !== "master" ? asset.entity.parentResumeId : null;
  const [source, setSource] = useState<{ id: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let alive = true;
    setSource(null);
    if (!parentId) { setLoading(false); return; }
    setLoading(true);
    void getBusinessGateway().get("resumes", parentId).then(master => {
      if (alive) { setSource(master ? { id: master.meta.id, name: master.name } : null); setLoading(false); }
    }).catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [parentId]);
  if (!asset) return <p className="rs2-asset-identity">简历编辑工作台</p>;
  return <p className="rs2-asset-identity" data-testid="asset-identity">
    <strong>{asset.kind === "master" ? "母版" : asset.kind === "variant" ? "定向简历" : "自定义简历"}</strong>
    {asset.kind === "master" ? <span>正在编辑母版</span> : loading ? <span>正在读取来源母版…</span> : source ? <Link href={`/app/resumes/${source.id}/edit`}>来源母版：{source.name}</Link> : <span>{parentId ? "来源母版已删除或不可用，历史快照保留" : "无来源母版"}</span>}
  </p>;
}
