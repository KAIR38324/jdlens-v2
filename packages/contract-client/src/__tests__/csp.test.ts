import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { afterAll, beforeAll, expect, it } from "vitest";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const runner = fileURLToPath(new URL("./fixtures/csp-runner.mjs", import.meta.url));
let directory: string;
let moduleFile: string;

beforeAll(() => {
  directory = mkdtempSync(path.join(os.tmpdir(), "jdlens-csp-validation-"));
  moduleFile = path.join(directory, "browser-validators.mjs");
  buildSync({
    stdin: { contents: [
      'export * from "./packages/contract-client/src/index.ts";',
      'export * from "./packages/contract-client/src/markdown.ts";',
      'export * from "./apps/web/app/app/resumes/new/_lib/wizard-form-state.ts";',
      'export * from "./apps/web/app/app/resumes/import/_lib/import-task-state.ts";',
    ].join("\n"), resolveDir: repo },
    bundle: true, platform: "browser", format: "esm", outfile: moduleFile,
    logLevel: "silent",
  });
});

afterAll(() => { if (directory) rmSync(directory, { recursive: true, force: true }); });

it.each(["legacy", "current", "wizard", "import", "markdown"])("validates %s through the real browser entry with string code generation forbidden", (scenario) => {
  const output = execFileSync(process.execPath, [
    "--disallow-code-generation-from-strings", runner, moduleFile, repo, scenario,
  ], { encoding: "utf8" });
  expect(JSON.parse(output)).toEqual({ scenario, passed: true });
});
