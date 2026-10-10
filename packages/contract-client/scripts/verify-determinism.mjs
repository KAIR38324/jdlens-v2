/**
 * Determinism verification for the contract generation chain.
 *
 * Runs scripts/generate.mjs TWICE and asserts:
 *  1. both runs produce byte-identical output under src/generated/
 *     (same file set, same bytes — compared via Buffer.equals, not hashes);
 *  2. after the second run, `git diff` for src/generated/ is empty, i.e. the
 *     committed artifacts already match what generate produces, so a full
 *     `pnpm run check` cannot dirty the worktree.
 *
 * The git check compares against HEAD (staged + unstaged); it therefore
 * requires the generated artifacts to be committed. Exits non-zero on any
 * mismatch and prints the differing files.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(PACKAGE_ROOT, "..", "..");
const OUT_DIR = path.join(PACKAGE_ROOT, "src", "generated");

function runGenerate() {
  execFileSync(process.execPath, [path.join(PACKAGE_ROOT, "scripts", "generate.mjs")], {
    cwd: PACKAGE_ROOT,
    stdio: "inherit",
  });
}

/** Recursively snapshots a directory into Map<relativePosixPath, Buffer>. */
function snapshot(dir) {
  const files = new Map();
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const rel = path.relative(OUT_DIR, full).split(path.sep).join("/");
        files.set(rel, fs.readFileSync(full));
      }
    }
  };
  walk(dir);
  return files;
}

function main() {
  // Refuse missing/dirty/untracked artifacts before generation can repair them.
  execFileSync(process.execPath, [path.join(PACKAGE_ROOT, "scripts", "check-drift.mjs")], { cwd: PACKAGE_ROOT, stdio: "inherit" });
  assertCommitted();
  console.log("[check:determinism] generate run 1/2 …");
  runGenerate();
  assertCommitted();
  const first = snapshot(OUT_DIR);

  console.log("[check:determinism] generate run 2/2 …");
  runGenerate();
  assertCommitted();
  const second = snapshot(OUT_DIR);

  const problems = [];
  for (const name of [...first.keys()].sort()) {
    if (!second.has(name)) {
      problems.push(`REMOVED-BY-RERUN ${name}`);
    } else if (!first.get(name).equals(second.get(name))) {
      problems.push(`NONDETERMINISTIC ${name}`);
    }
  }
  for (const name of [...second.keys()].sort()) {
    if (!first.has(name)) {
      problems.push(`ADDED-BY-RERUN ${name}`);
    }
  }

  if (problems.length > 0) {
    console.error("[check:determinism] generation is NOT deterministic:");
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`[check:determinism] OK — ${second.size} files byte-identical across two runs.`);

  const diff = execFileSync(
    "git",
    ["diff", "HEAD", "--stat", "--", "packages/contract-client/src/generated"],
    { cwd: REPO_ROOT, encoding: "utf8" },
  ).trim();
  if (diff.length > 0) {
    console.error("[check:determinism] git diff for src/generated is NOT empty after rerun:");
    console.error(diff);
    console.error("Commit the regenerated artifacts; do not hand-edit timestamps.");
    process.exit(1);
  }
  console.log("[check:determinism] OK — git diff for src/generated is empty after rerun.");
}

function assertCommitted() {
  const status = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", "packages/contract-client/src/generated"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  if (status) throw new Error("generated artifacts must be committed and clean before and after each run:\n" + status);
}

main();
