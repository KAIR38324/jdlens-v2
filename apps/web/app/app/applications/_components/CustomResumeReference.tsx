import type { CustomResume } from "@jdlens/contract-client/generated/current";
import { checkedApplication } from "../_lib/resume-reference";
import { ASSEMBLY_CATEGORIES } from "../../resumes/assemble/_lib/assembly-runner";
import { OriginalCard } from "../../resumes/assemble/_components/AssemblyClient";
import { ApplicationResumePaper } from "./ApplicationResumePaper";

export function CustomResumeReference({ application: value, customs }: { application: unknown; customs: readonly CustomResume[] }) {
  const application = checkedApplication(value);
  const live = application.customResumeId ? customs.find(resume => resume.meta.id === application.customResumeId) : undefined;
  const snapshot = application.customResumeSnapshot;
  if (!application.customResumeId && !snapshot) return <p className="text-sm text-ink-soft">自定义简历：未关联</p>;
  const resume = snapshot?.resume;
  return (
    <div className="space-y-2">
      <p className="text-sm">自定义简历：{live ? live.name : <span className="text-[var(--danger)]">已删除</span>}{live?.meta.archivedAt ? "（已归档）" : ""}</p>
      {snapshot && (
        <ApplicationResumePaper
          key={`${application.meta.id}/${snapshot.assetId}/${snapshot.capturedAt}/${snapshot.resume.meta.revision}`}
          snapshot={snapshot}
        />
      )}
      {resume && <details><summary className="cursor-pointer text-sm">查看投递时完整快照：{resume.name}</summary><div className="mt-2 space-y-3 rounded-lg border border-hairline p-3"><p>{resume.name} · {resume.language} · {resume.direction ? `${resume.direction.functionCategory} / ${resume.direction.role}${resume.direction.industry ? ` / ${resume.direction.industry}` : ""}` : "未设置方向"}</p><p className="text-xs text-ink-soft">快照于 {snapshot.capturedAt} 保存，独立于简历的后续编辑</p><p>{resume.content.basics.fullName} · {resume.content.basics.headline} · {resume.content.basics.email} · {resume.content.basics.phone} · {resume.content.basics.location}</p>{resume.content.basics.links?.map((link, i) => <p key={i}>{JSON.stringify(link)}</p>)}<p className="whitespace-pre-wrap">{resume.content.basics.summary}</p>{ASSEMBLY_CATEGORIES.map(category => <section key={category}><h4 className="font-medium">{({ work: "工作经历", projects: "项目经历", education: "教育经历", skills: "技能", certifications: "证书", awards: "奖项", languages: "语言" })[category]}</h4>{(resume.content[category] ?? []).map(item => <article key={item.itemId}><p>{item.title} · {item.subtitle} · {item.startDate ? JSON.stringify(item.startDate) : ""} — {item.current ? "至今" : item.endDate ? JSON.stringify(item.endDate) : ""}</p><OriginalCard item={item} /></article>)}</section>)}{resume.content.customSections?.map(section => <section key={section.sectionId}><h4>{section.title}</h4>{section.items.map(item => <article key={item.itemId}><p>{item.title} · {item.subtitle} · {item.startDate ? JSON.stringify(item.startDate) : ""} — {item.current ? "至今" : item.endDate ? JSON.stringify(item.endDate) : ""}</p><OriginalCard item={item} /></article>)}</section>)}</div></details>}
    </div>
  );
}
