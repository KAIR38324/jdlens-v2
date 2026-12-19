/** Shared loading geometry for storage detection and local page reads. */
export type PageSkeletonKind = "overview" | "resumes" | "jds" | "jd-detail" | "match" | "match-task" | "applications" | "interview" | "settings" | "data" | "help" | "wizard" | "import" | "editor" | "preview";

const headings: Record<PageSkeletonKind, [string, string]> = {
  overview: ["Overview", "总览"], resumes: ["Resumes", "简历资产库"], jds: ["Job Descriptions", "JD 库"],
  "jd-detail": ["JD", "岗位详情"], match: ["Match", "匹配工作区"], "match-task": ["Match", "定向改写"],
  applications: ["Applications", "投递管理"], interview: ["Interview", "面试准备"],
  settings: ["AI Settings", "AI 状态与设置"], data: ["Local Data", "本地数据与备份"], help: ["Help", "帮助 / 隐私 / 版本"],
  wizard: ["Resume", "创建母版简历"], import: ["Import", "导入简历"],
  editor: ["Resume Studio", "简历编辑工作台"], preview: ["Preview", "简历预览"],
};

export function pageSkeletonKind(pathname: string): PageSkeletonKind {
  if (/\/resumes\/[^/]+\/edit$/.test(pathname)) return "editor";
  if (/\/resumes\/[^/]+\/preview$/.test(pathname)) return "preview";
  if (pathname.startsWith("/app/resumes/new")) return "wizard";
  if (pathname.startsWith("/app/resumes/import")) return "import";
  if (pathname.startsWith("/app/resumes")) return "resumes";
  if (pathname.startsWith("/app/jds/")) return "jd-detail";
  if (pathname.startsWith("/app/jds")) return "jds";
  if (pathname.startsWith("/app/match/")) return "match-task";
  for (const kind of ["match", "applications", "interview", "settings", "data", "help"] as const) {
    if (pathname.startsWith(`/app/${kind}`)) return kind;
  }
  return "overview";
}

function Blocks({ count = 3 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, index) => <span key={index} className="jd-skeleton h-24 w-full" />)}</>;
}

export function PageSkeleton({ kind, message = "正在读取本地数据…" }: { kind: PageSkeletonKind; message?: string }) {
  const [eyebrow, heading] = headings[kind];
  if (kind === "editor") {
    return (
      <div className="rs2-shell jd-page-loading" aria-busy="true" aria-label={heading}>
        <header className="rs2-toolbar" aria-hidden="true">
          <div className="rs2-toolbar__identity"><span className="jd-skeleton h-7 w-20" /><div><p className="jd-eyebrow">{heading}</p><span className="jd-skeleton mt-1 h-5 w-40" /></div><span className="jd-skeleton h-6 w-16" /></div>
          <div className="rs2-toolbar__actions"><span className="jd-skeleton h-7 w-28" /></div>
        </header>
        <p className="rs2-template-note" role="status">{message}</p>
        <div className="rs2-workspace" data-active-panel="edit" aria-hidden="true">
          <div className="rs2-outline-layer"><div className="rs2-outline"><div className="rs2-outline__header"><span className="jd-skeleton h-6 w-36" /></div><div className="rs2-outline__nav space-y-3"><Blocks count={5} /></div></div></div>
          <div className="rs2-editor-column"><div className="rs2-editor-column__inner space-y-4"><span className="jd-skeleton h-80 w-full" /><Blocks count={2} /></div></div>
          <div className="rs2-preview-column"><div className="rs2-preview-toolbar"><span className="jd-skeleton h-8 w-40" /></div><div className="jd-loading-paper" /></div>
        </div>
      </div>
    );
  }
  if (kind === "preview") {
    return <div className="jd-page-loading jd-preview-loading" aria-busy="true" aria-label={heading}><div className="border-b border-hairline px-6 py-3"><span className="jd-skeleton h-7 w-48" /><p className="sr-only" role="status">{message}</p></div><div className="jd-loading-paper" aria-hidden="true" /></div>;
  }
  if (["overview", "resumes", "jds", "match", "applications", "interview", "settings", "data", "help"].includes(kind)) {
    const columns = kind === "overview" || kind === "resumes" || kind === "data";
    return (
      <div className="jd-page-loading jd-collection" aria-busy="true">
        <header className="jd-collection-header">
          <div>
            <div className="jd-loading-title" aria-hidden="true">{heading}</div>
            <p className="jd-collection-header__detail" role="status">{message}</p>
          </div>
        </header>
        <div className={`grid gap-4 ${columns ? "md:grid-cols-2" : ""}`} aria-hidden="true">
          <Blocks count={kind === "applications" ? 5 : 2} />
        </div>
      </div>
    );
  }
  return (
    <div className={`jd-page-loading mx-auto px-6 py-10 ${kind === "match-task" ? "max-w-6xl" : kind === "jd-detail" ? "max-w-4xl" : kind === "wizard" ? "max-w-3xl" : "max-w-5xl"}`} aria-busy="true">
      <p className="jd-eyebrow">{eyebrow}</p>
      <p aria-hidden="true" className="mt-2 font-display text-3xl font-semibold tracking-tight">{heading}</p>
      <p className="mt-2 text-sm text-ink-soft" role="status">{message}</p>
      <div className="mt-6 flex flex-wrap gap-3" aria-hidden="true"><span className="jd-skeleton h-10 w-56 max-w-full" /><span className="jd-skeleton h-10 w-24" /></div>
      <div className="mt-8 grid gap-4" aria-hidden="true"><Blocks count={2} /></div>
    </div>
  );
}
