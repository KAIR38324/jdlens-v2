"use client";

import { createContext, use, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { createWorkspaceMotion } from "./workspaceMotion";
import type { BusinessGateway } from "@jdlens/local-data";
import type { ResumeVariant } from "@jdlens/contract-client/generated";
import { getBusinessGateway, getSecretsGateway } from "../_lib/runtime";
import { loadResumableDrafts } from "../resumes/new/_lib/draft-storage";

// Only the initial reads for the destination. Actions and retries always read
// fresh data through the same functions. Never preload records on hover.
export const pageReads = {
  "/app": (db: BusinessGateway) => Promise.all([
    db.list("resumes"), db.list("resumeVariants"), db.getMeta("lastBackupAt"),
    db.list("applications"), loadResumableDrafts(db),
  ]),
  "/app/resumes": async (db: BusinessGateway) => {
    const [resumes, variants, customs, tasks] = await Promise.all([
      db.list("resumes"), db.list("resumeVariants"), db.list("customResumes"),
      db.listTaskStates?.("assemblyTask") ?? Promise.resolve([]),
    ]);
    const ids = new Set((variants as unknown as ResumeVariant[]).map(variant => variant.targetJdId));
    const titles = await Promise.all([...ids].map(async id => {
      const jd = await db.get("jds", id);
      return [id, typeof jd?.title === "string" ? jd.title : "（JD已删除）"] as const;
    }));
    return { resumes, variants, customs, tasks, titles };
  },
  "/app/jds": (db: BusinessGateway) => db.list("jds"),
  "/app/match": (db: BusinessGateway) => Promise.all([
    db.list("resumes"), db.list("jds"), db.listTaskStates("matchTask"),
  ]),
  "/app/applications": (db: BusinessGateway) => Promise.all([
    db.list("applications"), db.list("applicationEvents"), db.list("jds"),
    db.list("resumeVariants"), db.list("viewConfigs"), db.list("customResumes"), db.list("resumes"),
  ]),
  "/app/interview": (db: BusinessGateway) => Promise.all([
    db.list("jds"), db.list("resumes"), db.list("applications"), db.list("questions"),
    db.list("selfIntroDrafts"), db.list("mockInterviewSessions"), db.listTaskStates("aiTask"),
  ]),
  "/app/settings": () => getSecretsGateway().listMasked(),
  "/app/data": (db: BusinessGateway) => db.getMeta("lastBackupAt"),
};

type Path = keyof typeof pageReads;
type PageData<P extends Path> = Awaited<ReturnType<typeof pageReads[P]>>;
type Read<T> = { value: T } | { error: unknown };
const Prepared = createContext<((path: Path) => Read<unknown> | undefined) | null>(null);

function prepare(path: Path): Promise<Read<unknown>> {
  // Keep the committed surface while local data is being read. A deadline
  // here would briefly replace it with a skeleton on a busy device. Slow
  // reads get the shell's progress hint and can be superseded by a new link.
  return Promise.resolve()
    .then(() => pageReads[path](getBusinessGateway()) as Promise<unknown>)
    .then(value => ({ value }), error => ({ error }));
}

// A transition can render more than once. Share only the in-flight request,
// never a result from a previously committed screen.
function createVisit(current: string) {
  const requests = new Map<Path, Promise<Read<unknown>>>();
  const motion = createWorkspaceMotion();
  return {
    invalidate: () => { requests.clear(); motion.cancel(); },
    request(path: string) {
      if (path === current || !Object.hasOwn(pageReads, path)) return null;
      const key = path as Path;
      const pending: Promise<Read<unknown>> = requests.get(key) ?? prepare(key).then(read =>
        requests.get(key) === pending ? motion.present(current, key, read) : read,
      );
      requests.set(key, pending);
      return pending;
    },
    commit(path: string) {
      motion.commit(current, path);
      current = path;
      requests.clear();
    },
  };
}

/** Suspend above the page so React can keep the previous screen visible. */
export function NavigationReads({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [visit] = useState(() => createVisit(path));
  const request = visit.request(path);
  const read = request ? use(request) : undefined;
  useLayoutEffect(() => { visit.commit(path); }, [visit, path]);
  useLayoutEffect(() => {
    // Clicking back to the still-visible page can cancel a transition without
    // a pathname commit. Start each new navigation with fresh local reads.
    const onLink = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a[href]") &&
          !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) visit.invalidate();
    };
    document.addEventListener("click", onLink, true);
    window.addEventListener("popstate", visit.invalidate, true);
    return () => {
      visit.invalidate();
      document.removeEventListener("click", onLink, true);
      window.removeEventListener("popstate", visit.invalidate, true);
    };
  }, [visit]);

  // Only the destination can consume the result, once. Do not retain a
  // second copy of the initial records in context after local edits.
  let available = read;
  function take(destination: Path) {
    if (destination !== path) return;
    const result = available;
    available = undefined;
    return result;
  }
  return <Prepared value={read ? take : null}>{children}</Prepared>;
}

export type InitialRead<P extends Path> = Read<PageData<P>>;

/** A resolved handoff must populate the screen before the first paint. */
export function useInitialRead<P extends Path>(path: P, load: (read?: InitialRead<P>) => void) {
  const take = useContext(Prepared);
  const [onMount] = useState(() => take);
  useLayoutEffect(() => { load(onMount?.(path) as InitialRead<P> | undefined); }, [onMount, path, load]);
}
