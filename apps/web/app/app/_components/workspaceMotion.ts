// The router has a data-ready signal before it hands the destination to React.
// Take the outgoing view only at that boundary. Network and IndexedDB latency
// must never be part of a browser view-transition callback.
const sections = ["", "resumes", "jds", "match", "applications", "interview", "settings", "data", "help"];
const section = (path: string) => sections.indexOf(path.split("/")[2] ?? "");
const isPrimary = (path: string) => section(path) >= 0 && path.split("/").length <= 3;

function canMove() {
  return typeof document !== "undefined" && !document.hidden &&
    typeof matchMedia === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function createWorkspaceMotion() {
  let active: { skip: () => void; commit: (path: string) => void } | null = null;
  let animatedPath = "";
  let settle: Animation[] = [];
  const cancelSettle = () => { settle.forEach(animation => animation.cancel()); settle = []; };

  function present<T>(from: string, to: string, data: T): Promise<T> | T {
    cancelSettle();
    // A development router may intentionally delay suspense commits. Do not
    // hold back interaction for a capture that would time out during HMR.
    if (process.env.NODE_ENV === "development" || !canMove() || !isPrimary(from) || !isPrimary(to) || !document.startViewTransition ||
        window.scrollY > 1 || document.querySelector(".jd-dialog-overlay, .desk-drawer-layer, .jd-picker, .jd-route-preview")) return data;
    const page = document.querySelector<HTMLElement>(".jd-route-surface");
    if (!page || page.offsetHeight > innerHeight * 2 || !page.getClientRects().length) return data;
    active?.skip();
    // Never include the sidebar, mobile navigation or notifications in a page capture.
    return new Promise<T>(deliver => {
      const root = document.documentElement;
      const media = matchMedia("(prefers-reduced-motion: reduce)");
      const controller = new AbortController();
      let complete!: () => void;
      const painted = new Promise<void>(resolve => { complete = resolve; });
      let transition: ViewTransition | undefined;
      let watchdog: ReturnType<typeof setTimeout> | undefined;
      const dispose = () => {
        clearTimeout(watchdog);
        controller.abort();
        if (active === job) {
          active = null;
          animatedPath = "";
          delete root.dataset.jdScene;
        }
      };
      const job = {
        skip() {
          transition?.skipTransition();
          deliver(data);
          complete();
          dispose();
        },
        commit(path: string) {
          if (path !== to) return job.skip();
          clearTimeout(watchdog);
          complete();
        },
      };
      active = job;
      animatedPath = to;
      root.dataset.jdScene = section(to) < section(from) ? "back" : "forward";
      try {
        transition = document.startViewTransition(() => {
          deliver(data);
          return painted;
        });
        // Never leave the document frozen if a route is cancelled, interrupted
        // by another navigation or replaced by a route-level error boundary.
        watchdog = setTimeout(job.skip, 180);
        const options = { signal: controller.signal, capture: true };
        for (const event of ["pointerdown", "keydown", "wheel", "touchstart", "pagehide"]) {
          window.addEventListener(event, job.skip, { ...options, passive: true });
        }
        media.addEventListener("change", job.skip, options);
        transition.ready.catch(() => { if (active === job) job.skip(); });
        transition.finished.then(dispose, dispose);
      } catch {
        job.skip();
      }
    });
  }

  return {
    present,
    cancel() { active?.skip(); cancelSettle(); },
    commit(from: string, to: string) {
      active?.commit(to);
      if (from === to || animatedPath === to || !canMove()) return;
      // Progressive enhancement for engines without a native transition and
      // for detail pages, where full-page capture could include a long paper.
      // Use the real landmarks, never the scroll root. The surface remains
      // opaque and controls remain available throughout the movement.
      const surface = document.querySelector<HTMLElement>(".jd-route-surface");
      if (!surface?.animate || surface.querySelector('[role="dialog"]')) return;
      const header = surface.querySelector<HTMLElement>(".jd-collection-header, .jd-resume-entry__header, .jd-jd-entry__title, .rs2-toolbar__identity, h1");
      const direction = section(to) < section(from) || (section(to) === section(from) && to.length < from.length) ? -1 : 1;
      const landmarks = surface.querySelectorAll<HTMLElement>(
        ".jd-overview-next, .jd-overview-summary, .jd-asset-filters, .jd-collection-toolbar, .jd-collection-tabrow, " +
        ".jd-interview-tabs, .jd-jd-entry > section, .jd-asset-card, .jd-collection-empty, .jd-workflow-card, " +
        ".jd-help .desk-guide-copy, .jd-backup > .grid > section, .jd-application-view-controls, .jd-entry-panel",
      );
      cancelSettle();
      const targets = header ? [header] : [];
      for (const item of landmarks) {
        if (targets.length === 7) break;
        if (targets.some(parent => parent.contains(item)) || item.contains(header)) continue;
        const rect = item.getBoundingClientRect();
        if (rect.width && rect.top < innerHeight && rect.bottom > 0) targets.push(item);
      }
      settle = targets.map((item, index) => item.animate([
        { transform: `translate3d(${direction * (index ? 40 : 26)}px,${index ? 8 : 0}px,0)` },
        { transform: "translateX(" + -2 * direction + "px)", offset: .76 },
        { transform: "none" },
      ], { duration: 410, delay: index * 14, easing: "cubic-bezier(.2,.68,.25,1)", fill: "backwards" }));
    },
  };
}
