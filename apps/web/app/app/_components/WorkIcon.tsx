const strokes = {
  overview: "M4 10h6V4H4zM14 4h6v10h-6zM4 14h6v6H4zM14 18h6v2h-6z",
  document: "M7 3.5h7l4 4v13H6v-17zm7 0V8h4M9 12h6m-6 4h6",
  job: "M4 8h16v11H4zM9 8V5h6v3M4 12.5c2.6 1 5.3 1.5 8 1.5s5.4-.5 8-1.5M12 13v2.5",
  match: "M5 5h5v5H5zM14 14h5v5h-5zM8 14v3h2m4-10h2v3m-4 2h.01",
  applications: "M4 5h16v14H4zM9.5 5v14m5-14v14M6.6 9h.35m4.9 2h.35m4.9-2h.35",
  interview: "M19.5 14.5H11L6 18v-3.5H4.5v-9h15zM8 9.5h8m-8 2.5h5",
  settings: "M5 6h7m4 0h3M5 12h3m4 0h7M5 18h9m4 0h1M12 4v4M8 10v4m6 2v4",
  archive: "M4 4.5h16v4H4zM5.5 8.5v11h13v-11M10 12h4",
  help: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-10.2-2.1a2.3 2.3 0 1 1 3.5 1.95c-.9.54-1.3.87-1.3 1.65m0 2.55h.01",
  back: "m10 6-6 6 6 6M4 12h15",
  outline: "M4 5h16v14H4zM9 5v14m3.5-10h4m-4 3h4m-4 3h2.5",
  edit: "m6 14.6 8.7-8.7a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8l-8.7 8.7-4.4 1zm7.6-7.6 3.4 3.4",
  paper: "M6 4h12v16H6zM9 8h6m-6 4h6m-6 4h4",
  layout: "M4 5h16v14H4zM4 9.5h16M10 9.5V19m3.5-6.5h3m-3 3h3",
  proof: "M8 4.5h10v15H6v-11m2-4-2 4h4V4.5m-.5 9 1.8 1.8 3.6-3.7",
  download: "M12 4v10m-3.5-3.5L12 14l3.5-3.5M5 14v5h14v-5",
  undo: "M8.5 6 4 10.5 8.5 15M4 10.5h10a5 5 0 0 1 5 5V18",
  redo: "m15.5 6 4.5 4.5-4.5 4.5m4.5-4.5H10a5 5 0 0 0-5 5V18",
  history: "M5.4 7a8 8 0 1 1-.9 8.5M5 4.5V8h3.5M12 8v4.5l3 1.5",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  close: "m6 6 12 12m0-12L6 18",
  external: "M14 4.5h5.5V10M19 5l-8 8M11 6H5v13h13v-6",
  expand: "M4.5 9V4.5H9m6 0h4.5V9m0 6v4.5H15m-6 0H4.5V15",
  reset: "M5 11a7 7 0 1 1 2.1 6.3M5 6v5h5",
  left: "m14 6-6 6 6 6",
  right: "m10 6 6 6-6 6",
  up: "m6 14 6-6 6 6",
  down: "m6 10 6 6 6-6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  eye: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Zm11.5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  eyeOff: "M3.5 4.5 20.5 20M8 7a9.3 9.3 0 0 1 4-1c5.5 0 9 6 9 6s-1 1.7-2.8 3.2M5.6 8.8C3.9 10.3 3 12 3 12s3.5 6 9 6c1.1 0 2.1-.2 3-.6",
  grip: "M9 6h.01m6 0h.01M9 12h.01m6 0h.01M9 18h.01m6 0h.01",
  search: "M14.9 14.9 19 19m-2.8-8.4a5.6 5.6 0 1 1-11.2 0 5.6 5.6 0 0 1 11.2 0Z",
  filter: "M4.5 5.5h15l-6 6.5v5l-3 1.5V12z",
  upload: "M12 15V5m-3.5 3.5L12 5l3.5 3.5M5 15v4h14v-4",
  copy: "M8 8h11v12H8zM16 8V4H4v12h4",
  trash: "M5 7h14m-9-2V4h4v1m3.5 2-1 13h-9l-1-13m4 3v7m3-7v7",
  list: "M5 5h14v14H5zM5 9.5h14m-14 5h14m-10-5V19",
  calendar: "M4.5 6.5h15v13h-15zm0 4h15M8 4.5v4m8-4v4m-8 5h2m3 0h2m-7 3h2",
  chart: "M5 5v14h14M8.5 15v-3.5m4 3.5V8m4 7v-5",
  bell: "M6 16.5h12l-1.5-2V10a4.5 4.5 0 0 0-9 0v4.5zm4 2.5a2 2 0 0 0 4 0",
} as const;

export type WorkIconName = keyof typeof strokes;

/** Icons are decorative. The owning control supplies its text or accessible name. */
export function WorkIcon({ name }: { name: WorkIconName }) {
  return (
    <svg className="jd-work-icon" viewBox="0 0 24 24" width="20" height="20"
      fill="none" stroke="currentColor" strokeWidth={name === "more" || name === "grip" ? 2.6 : 1.65}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={strokes[name]} />
    </svg>
  );
}
