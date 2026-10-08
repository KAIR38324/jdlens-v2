import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../../../../", import.meta.url);
const lock = readFileSync(new URL("pnpm-lock.yaml", root), "utf8");
function versions(name: string): string[] {
  // pnpm packages and snapshots share this header; dedupe peer suffixes.
  return [...new Set([...lock.matchAll(new RegExp(`^  ${name}@([^:(]+)(?:\\([^\\n]*)?:`, "gm"))].map((match) => match[1]!))];
}
function atLeast(actual: string, minimum: string) {
  expect(actual).toMatch(/^\d+\.\d+\.\d+$/);
  const a = actual.split(".").map(Number); const b = minimum.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i]! > b[i]!;
  }
  return true;
}

// Floors cover the official production advisory set audited on 2026-10-08.
// Check every resolution, including transitive copies; retain each existing major.
describe("QA1-A10 production security lock floors", () => {
  it.each([
    ["next", 16, "16.3.8"], ["fastify", 5, "5.12.5"], ["ajv", 8, "8.18.0"],
    ["sharp", 0, "0.35.5"], ["source-map-js", 1, "1.2.2"],
    ["undici", 6, "6.28.1"], ["undici", 7, "7.29.1"],
    ["fast-uri", 3, "3.1.8"], ["fast-uri", 4, "4.1.5"],
  ] as const)("%s major %i contains no resolution below %s", (name, major, minimum) => {
    const found = versions(name).filter((version) => Number(version.split(".")[0]) === major);
    expect(found.length).toBeGreaterThan(0);
    for (const version of found) expect(atLeast(version, minimum), `${name}@${version}`).toBe(true);
  });

  it("Web/API installed direct dependencies match the audited lock, without crossing majors", () => {
    for (const [workspace, name, major] of [["web", "next", 16], ["web", "ajv", 8], ["api", "fastify", 5], ["api", "undici", 6]] as const) {
      const installed = JSON.parse(readFileSync(new URL(`apps/${workspace}/node_modules/${name}/package.json`, root), "utf8")) as { version: string };
      expect(Number(installed.version.split(".")[0])).toBe(major);
      expect(versions(name)).toContain(installed.version);
    }
  });
});
