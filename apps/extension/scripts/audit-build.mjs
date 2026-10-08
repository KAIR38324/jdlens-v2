/**
 * 构建产物安全审计（ADR §5 安全不变量的机器复核）：
 * 1. 两个浏览器的 manifest 权限恰为 activeTab/scripting/storage/alarms（顺序无关）；
 * 2. 禁止 history/tabs 等敏感权限与任何静态 host 权限（host_permissions /
 *    静态 content_scripts）；optional_host_permissions 只能是白名单三项；
 * 3. CSP 不含 unsafe-eval / unsafe-inline（script-src）；
 * 4. BG 引用的 CSW 构建产物存在（web-handoff.js），提取器产物存在（extractor.js）。
 * 任一断言失败即非零退出（fail closed）。
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const extRoot = resolve(here, "..");

const EXPECTED_PERMISSIONS = ["activeTab", "scripting", "storage", "alarms"];
const ALLOWED_OPTIONAL_HOSTS = ["https://*/*", "http://localhost/*", "http://127.0.0.1/*"];
const FORBIDDEN_PERMISSIONS = ["history", "tabs", "cookies", "webRequest", "webNavigation", "bookmarks"];

const failures = [];
function assert(condition, message) {
  if (!condition) failures.push(message);
}

function sameSet(actual, expected) {
  return actual.length === expected.length && expected.every((item) => actual.includes(item));
}

for (const browserName of ["chrome-mv3", "edge-mv3"]) {
  const outDir = join(extRoot, ".output", browserName);
  const manifestPath = join(outDir, "manifest.json");
  assert(existsSync(manifestPath), `${browserName}: manifest.json 不存在（先运行构建）`);
  if (!existsSync(manifestPath)) continue;
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

  assert(
    sameSet(manifest.permissions ?? [], EXPECTED_PERMISSIONS),
    `${browserName}: permissions 必须恰为 ${EXPECTED_PERMISSIONS.join("/")}，实际 ${JSON.stringify(manifest.permissions)}`,
  );
  for (const forbidden of FORBIDDEN_PERMISSIONS) {
    assert(
      !(manifest.permissions ?? []).includes(forbidden),
      `${browserName}: 禁止敏感权限 ${forbidden}`,
    );
  }
  assert(
    !("host_permissions" in manifest) || (manifest.host_permissions ?? []).length === 0,
    `${browserName}: 不允许静态 host_permissions`,
  );
  assert(
    sameSet(manifest.optional_host_permissions ?? [], ALLOWED_OPTIONAL_HOSTS),
    `${browserName}: optional_host_permissions 必须恰为白名单，实际 ${JSON.stringify(manifest.optional_host_permissions)}`,
  );
  assert(
    (manifest.content_scripts ?? []).length === 0,
    `${browserName}: 不允许静态 content_scripts（CSW 必须运行时注册）`,
  );

  const csp = manifest.content_security_policy?.extension_pages ?? "";
  assert(!/unsafe-eval/.test(csp), `${browserName}: CSP 禁止 unsafe-eval`);
  if (csp) {
    const scriptSrc = /script-src\s+([^;]+)/.exec(csp)?.[1] ?? "";
    assert(!/unsafe-inline/.test(scriptSrc), `${browserName}: script-src 禁止 unsafe-inline`);
  }

  for (const file of ["content-scripts/web-handoff.js", "extractor.js", "background.js"]) {
    assert(existsSync(join(outDir, file)), `${browserName}: 缺少构建产物 ${file}`);
  }
}

if (failures.length > 0) {
  console.error("[audit-build] FAILED:");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("[audit-build] OK: 权限/CSP/产物断言全部通过（chrome-mv3, edge-mv3）");
