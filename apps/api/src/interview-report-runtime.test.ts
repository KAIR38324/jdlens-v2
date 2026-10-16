import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("API report dependency resolves compiled JavaScript in plain production Node", () => {
  const result = spawnSync(process.execPath, ["--no-experimental-strip-types", "--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { readFileSync } from "node:fs";
    import { interviewReportSupported } from "@jdlens/domain/interview-report";
    assert.match(import.meta.resolve("@jdlens/domain/interview-report"), /dist\\/packages\\/domain\\/src\\/interview-report\\.js$/u);
    const request = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/api-12/success.request.json", "utf8"));
    const report = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/api-12/success.response.json", "utf8")).data;
    assert.equal(interviewReportSupported(report, request.input), true);
    report.strengths = ["你曾在火星科技担任 CTO 十年。"];
    assert.equal(interviewReportSupported(report, request.input), false);
  `], { cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8" });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});
