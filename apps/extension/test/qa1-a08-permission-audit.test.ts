import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

type Manifest = {
  permissions: string[];
  optional_host_permissions: string[];
  host_permissions?: string[];
  content_scripts?: unknown[];
};
const minimum = (): Manifest => ({
  permissions: ["activeTab", "scripting", "storage", "alarms"],
  optional_host_permissions: ["https://*/*", "http://localhost/*", "http://127.0.0.1/*"],
});

// Execute the real artifact auditor against isolated malformed manifests.
// No dependency on .output or changes to the package's actual build artifacts.
function audit(manifest: Manifest) {
  const root = mkdtempSync(join(tmpdir(), "jdlens-a08-audit-"));
  try {
    mkdirSync(join(root, "scripts"));
    copyFileSync(resolve(import.meta.dirname, "../scripts/audit-build.mjs"), join(root, "scripts/audit-build.mjs"));
    for (const target of ["chrome-mv3", "edge-mv3"]) {
      const output = join(root, ".output", target);
      mkdirSync(join(output, "content-scripts"), { recursive: true });
      writeFileSync(join(output, "manifest.json"), JSON.stringify(manifest));
      for (const file of ["content-scripts/web-handoff.js", "extractor.js", "background.js"]) writeFileSync(join(output, file), "");
    }
    return spawnSync(process.execPath, [join(root, "scripts/audit-build.mjs")], { encoding: "utf8", windowsHide: true });
  } finally {
    expect(dirname(resolve(root))).toBe(resolve(tmpdir()));
    expect(basename(root)).toMatch(/^jdlens-a08-audit-/);
    rmSync(root, { recursive: true, force: true });
  }
}

describe("QA1-A08 artifact permission audit", () => {
  it("accepts exactly the capabilities required for active capture and expiry cleanup", () => {
    expect(audit(minimum()).status).toBe(0);
  });
  it("rejects a manifest missing the real alarm capability required for physical expiry cleanup", () => {
    const manifest = minimum(); manifest.permissions = manifest.permissions.filter((item) => item !== "alarms");
    const result = audit(manifest);
    expect(result.status).toBe(1); expect(result.stderr).toContain("permissions");
  });
  it.each(["tabs", "history"])("rejects unrelated global %s permission even with alarms present", (permission) => {
    const manifest = minimum(); manifest.permissions.push(permission);
    const result = audit(manifest);
    expect(result.status).toBe(1); expect(result.stderr).toContain(`禁止敏感权限 ${permission}`);
  });
  it("rejects static host collection permission", () => {
    const manifest = minimum(); manifest.host_permissions = ["https://*/*"];
    const result = audit(manifest);
    expect(result.status).toBe(1); expect(result.stderr).toContain("不允许静态 host_permissions");
  });
});
