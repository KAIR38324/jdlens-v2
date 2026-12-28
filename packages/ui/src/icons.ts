/** Original JDLens pictograms on a 24-unit grid. Solid areas use even-odd cutouts.
 * No DOM, fonts, remote sprites or business records are needed to render a glyph. */
export interface Glyph {
  solid?: string;
  tint?: string;
  stroke?: string;
}
const solid = (path: string, tint?: string): Glyph => ({ solid: path, tint });
const line = (path: string, tint?: string): Glyph => ({ stroke: path, tint });

export const glyphs = {
  // Destinations. A silhouette identifies the object at sidebar and phone sizes.
  overview: solid("M2 10.8Q2 9.6 3 8.7L10 2.9Q12 1.2 14 2.9L21 8.7Q22 9.6 22 10.8V18.5Q22 21.5 19 21.5H15V15.6Q15 14 13.4 14H10.6Q9 14 9 15.6V21.5H5Q2 21.5 2 18.5Z", "M10.5 15.5h3v6h-3z"),
  document: solid("M5.5 2h13Q21 2 21 4.5v15q0 2.5-2.5 2.5h-13Q3 22 3 19.5v-15Q3 2 5.5 2ZM9.5 5a2.2 2.2 0 1 0 .01 0ZM6 13h7v-.5c0-3.5-7-3.5-7 0Zm8-6h4V5.5h-4Zm0 3h4V8.5h-4Zm-8 7h12v-1.6H6Zm0 3h8v-1.5H6Z"),
  job: solid("M5 6h2V5q0-3 3-3h4q3 0 3 3v1h2q3 0 3 3v2l-8 2v-1h-4v1l-8-2V9q0-3 3-3Zm4 0h6V5q0-1-1-1h-4q-1 0-1 1ZM2 13l8 2v1.5h4V15l8-2v5q0 3-3 3H5q-3 0-3-3Z"),
  match: solid("M8.2 4a8 8 0 0 0 0 16q1.2 0 2.1-.3C6.2 15.5 6.2 8.5 10.3 4.3Q9.4 4 8.2 4ZM12 5.2a8.1 8.1 0 0 0 0 13.6 8.1 8.1 0 0 0 0-13.6Z", "M13.7 4.3a8 8 0 1 1 0 15.4c4.1-4.2 4.1-11.2 0-15.4Z"),
  applications: solid("M2 5q0-2 2-2h16q2 0 2 2v2H2Zm0 4h5.5v9q0 2-2 2H4q-2 0-2-2Zm7.25 0h5.5v5q0 2-2 2h-1.5q-2 0-2-2Z", "M16.5 9H22v11q0 2-2 2h-1.5q-2 0-2-2Z"),
  interview: solid("M6 3h9q4 0 4 4v5q0 4-4 4H9l-4.5 3.3q-.9.6-.9-.6v-3.5Q1.5 14 1.5 12V7q0-4 4.5-4Zm-.5 4v1.8h9.6V7Zm0 3.6v1.8h6.2v-1.8Z", "M20.4 7.5q2.1.9 2.1 3v5q0 1.8-1.6 3v2.9q0 1-.9.5L16 19h-6l2.4-1.7H15q5.4 0 5.4-5.3Z"),
  settings: solid("M10 2h4l.9 2.5 2 .9L19.4 4 22 7.8 20.2 10v4l1.8 2.2-2.6 3.8-2.5-1.4-2 .9L14 22h-4l-.9-2.5-2-.9L4.6 20 2 16.2 3.8 14v-4L2 7.8 4.6 4l2.5 1.4 2-.9ZM12 7.7a4.3 4.3 0 1 0 .01 0Z"),
  archive: solid("M4 3h16q2 0 2 2v3H2V5q0-2 2-2Zm-.5 7h17v8q0 3-3 3h-11q-3 0-3-3Zm5 4.7h7v-2h-7Z"),
  help: solid("M12 1.8a10.2 10.2 0 1 1-.01 0ZM8.2 9h2.3c0-2.4 3.6-2.2 3.6-.3 0 1.7-3.1 1.8-3.1 5h2.2c.1-1.9 3.2-2.2 3.2-5 0-4.7-8.1-4.9-8.2.3ZM12 15.4a1.35 1.35 0 1 0 .01 0Z"),
  // Objects and work states.
  paper: solid("M4 4.5Q4 2 6.5 2H13v5q0 2 2 2h5v10.5q0 2.5-2.5 2.5h-11Q4 22 4 19.5ZM7.5 13.5h9v-1.8h-9Zm0 4h6.5v-1.8H7.5Z", "M14.5 2 20 7.5h-5.5Z"),
  folder: solid("M2 9h20v9q0 2.5-2.5 2.5h-15Q2 20.5 2 18Z", "M2 7.4V5.5Q2 3 4.5 3H10l2.5 2.5h7Q22 5.5 22 7.4Z"),
  proof: solid("M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM7 6v2h10V6Zm.4 8.5 3.7 3.7 6.6-7-1.5-1.4-5.1 5.3L9 13Z"),
  outline: solid("M2 5q0-2 2-2h4v18H4q-2 0-2-2Zm8-2h10q2 0 2 2v14q0 2-2 2H10Zm2.5 4v1.8H19V7Zm0 4v1.8H19V11Zm0 4v1.8H17V15Z"),
  layout: solid("M2 6q0-3 3-3h14q3 0 3 3v2H2Zm0 4h8v11H5q-3 0-3-3Z", "M12 10h10v8q0 3-3 3h-7Z"),
  list: solid("M4 3h16q2 0 2 2v3H2V5q0-2 2-2ZM2 10h6v4H2Zm8 0h12v4H10Zm-8 6h6v5H4q-2 0-2-2Zm8 0h12v3q0 2-2 2H10Z"),
  calendar: solid("M7 1.5q1 0 1 1V4h8V2.5a1 1 0 0 1 2 0V4h1q3 0 3 3v1H2V7q0-3 3-3h1V2.5q0-1 1-1ZM2 10h20v9q0 3-3 3H5q-3 0-3-3Zm4 2.5v2.1h2.5v-2.1Zm5 0v2.1h2.5v-2.1Zm5 0v2.1h2.5v-2.1ZM6 17v2.1h2.5V17Zm5 0v2.1h2.5V17Z"),
  chart: solid("M3 13q0-1 1-1h3q1 0 1 1v8H3Zm6.5-6q0-1 1-1h3q1 0 1 1v14h-5Z", "M16 4q0-1 1-1h3q1 0 1 1v17h-5Z"),
  bell: solid("M12 1.5q1.7 0 1.7 2C20 5 18 12 21 15.4q1.5 2.5-1.4 2.5H4.4q-2.9 0-1.4-2.5C6 12 4 5 10.3 3.5q0-2 1.7-2ZM9 19.5h6a3 3 0 0 1-6 0Z"),
  clock: solid("M12 2a10 10 0 1 0 .01 0ZM11 6v6.6l4.8 3.1 1.1-1.7-3.9-2.5V6Z"),
  device: solid("M4 3h16q2 0 2 2v12H2V5q0-2 2-2Zm1 2.5v9h14v-9ZM9 18.5h6l2 2.5H7Z"),
  edit: solid("m3.6 15.7 12-12 4.7 4.7-12 12L2 22Zm13.1-13.1 1-1q1.2-1 2.4.2l2.1 2.1q1.2 1.2.2 2.4l-1 1Z"),
  filter: solid("M3 4h18q1.6 0 .7 1.5L15 13v5l-6 3v-8L2.3 5.5Q1.4 4 3 4Z"),
  trash: solid("M4 8h16l-1.2 12q-.2 2-2 2H7.2q-1.8 0-2-2ZM8 11l.5 8h1.8l-.5-8Zm6.2 0-.5 8h1.8l.5-8ZM2 4h6l1-2h6l1 2h6v2H2Z"),
  copy: solid("M9 7h10q2 0 2 2v11q0 2-2 2H9q-2 0-2-2V9q0-2 2-2Z", "M3 4q0-2 2-2h10q2 0 2 2v1.3H9q-3.7 0-3.7 3.7v9H5q-2 0-2-2Z"),
  person: solid("M12 2a5 5 0 1 0 .01 0ZM3 21c0-10 18-10 18 0Z"),
  book: solid("M11 5Q7 2 2 3v16q5-1 9 2ZM13 5q4-3 9-2v16q-5-1-9 2Z"),
  lock: solid("M7 9V7a5 5 0 0 1 10 0v2h1.5q2 0 2 2v9q0 2-2 2h-13q-2 0-2-2v-9q0-2 2-2Zm2 0h6V7a3 3 0 0 0-6 0Zm2 7v2h2v-2a2 2 0 1 0-2 0Z"),
  shield: solid("M12 1.5 21 5v6c0 6-4.6 9.6-9 11.5C7.6 20.6 3 17 3 11V5ZM7 12l3.7 3.7 6.8-7.1L16 7.2l-5.3 5.6-2.2-2.2Z"),
  flag: solid("M4 2h2v1c5-4 8 4 15 0v11c-7 4-10-4-15 0v8H4Z"),
  star: solid("m12 1.5 3.1 6.8 7.4.9-5.4 5.2 1.4 7.3-6.5-3.6-6.5 3.6 1.4-7.3L1.5 9.2l7.4-.9Z"),
  ai: solid("M10 3c1.7 6 3 7.3 9 9-6 1.7-7.3 3-9 9-1.7-6-3-7.3-9-9 6-1.7 7.3-3 9-9ZM19 1l1.2 3.2L23 5.5l-2.8 1L19 10l-1.3-3.5-3-1 3-1.3Z"),
  info: solid("M12 2a10 10 0 1 0 .01 0Zm0 4a1.4 1.4 0 1 0 .01 0ZM11 10v7.5h2V10Z"),
  warning: solid("M10 3c1-1.6 3-1.6 4 0l9 15q1.6 3-2 3H3q-3.6 0-2-3Zm1 5v6h2V8Zm1 8a1.2 1.2 0 1 0 .01 0Z"),
  success: solid("M12 2a10 10 0 1 0 .01 0ZM6.3 12.5l4.3 4.3 7.6-8L16.7 7.4l-6.1 6.4-2.8-2.8Z"),
  send: solid("M2 3 23 12 2 21l2-7.6 10-1.4-10-1.4Z"),
  play: solid("M5 4q0-3 3-1l13 8q1.5 1 0 2L8 21q-3 2-3-1Z"),
  pause: solid("M5 4h5v16H5Zm9 0h5v16h-5Z"),
  stop: solid("M4 7q0-3 3-3h10q3 0 3 3v10q0 3-3 3H7q-3 0-3-3Z"),
  // Controls. Small strokes keep the center and direction legible.
  sidebar: line("M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2Zm4 0v17M14 9l3 3-3 3", "M3 4h6v16H3z"),
  collapse: line("M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2Zm4 0v17M17 9l-3 3 3 3", "M3 4h6v16H3z"),
  density: line("M4 6h16M4 12h16M4 18h16"),
  sliders: line("M3 6h3m5 0h10M3 12h10m5 0h3M3 18h6m5 0h7M8 4v4m8 2v4m-5 2v4"),
  search: line("M10.5 3a7.5 7.5 0 1 0 .01 0M16 16l5 5"),
  target: line("M20.6 10.5a8.8 8.8 0 1 1-7-7M16 12a4 4 0 1 1-4-4m0 4 9-9m-4 0v4h4"),
  arrow: line("M3.5 12h17M14 5.5l6.5 6.5-6.5 6.5"),
  back: line("M20.5 12h-17M10 5.5 3.5 12l6.5 6.5"),
  left: line("m15 6-6 6 6 6"),
  right: line("m9 6 6 6-6 6"),
  up: line("m6 15 6-6 6 6"),
  down: line("m6 9 6 6 6-6"),
  plus: line("M4 12h16M12 4v16"),
  minus: line("M4 12h16"),
  close: line("m5.5 5.5 13 13m0-13-13 13"),
  check: line("m4 12 5 5 11-11"),
  more: solid("M5 10.1a1.9 1.9 0 1 0 .01 0Zm7 0a1.9 1.9 0 1 0 .01 0Zm7 0a1.9 1.9 0 1 0 .01 0Z"),
  grip: solid("M9 3a1.65 1.65 0 1 0 .01 0Zm6 0a1.65 1.65 0 1 0 .01 0ZM9 10a1.65 1.65 0 1 0 .01 0Zm6 0a1.65 1.65 0 1 0 .01 0ZM9 17a1.65 1.65 0 1 0 .01 0Zm6 0a1.65 1.65 0 1 0 .01 0Z"),
  download: line("M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"),
  upload: line("M12 15V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4"),
  undo: line("M9 5 3 11l6 6m-6-6h11q7 0 7 7v1"),
  redo: line("m15 5 6 6-6 6m6-6H10q-7 0-7 7v1"),
  history: line("M3 5v5h5m-5 0a9 9 0 1 1 1 7m8-10v5l3 2"),
  reset: line("M3 4v6h6m-6 0a9 9 0 1 1 1 7"),
  external: line("M14 3h7v7m0-7L11 13m-2-8H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-4"),
  expand: line("M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"),
  eye: line("M1.5 12q10.5-16 21 0-10.5 16-21 0ZM12 8.8a3.2 3.2 0 1 0 .01 0"),
  eyeOff: line("M3 3l18 18M9 5q7-2 13 7l-2.5 3.2M5.5 7Q3 9 1.5 12q6 9 15 6M9 10q-2 5 5 5"),
  sort: line("M7 20V4L3 8m4-4 4 4m6-4v16l-4-4m4 4 4-4"),
  move: line("M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4"),
  link: line("m9.5 7.5 3-3a5 5 0 1 1 7 7l-3 3m-2 2-3 3a5 5 0 1 1-7-7l3-3M8.5 15.5l7-7"),
  offline: line("M3 3l18 18M2 8q1.5-1.6 3.4-2.3M10 4Q17 3 22 8M5.5 12q2-2.2 4.5-2.6M9 16q3-3 6 0M12 20h.01"),
} as const satisfies Record<string, Glyph>;

export type IconName = keyof typeof glyphs;
