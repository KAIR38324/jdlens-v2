import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lstat, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DOMAIN_RUNTIME_FILES = Object.freeze([
  'dist/packages/domain/src/interview-report.js',
  'dist/packages/domain/src/interview-report-facts.js',
]);

/** Build-time check: the real API ESM subpath must work without TS or source fallbacks. */
export async function verifyDomainRuntime(apiRoot) {
  for (const file of DOMAIN_RUNTIME_FILES) {
    const stat = await lstat(join(apiRoot, 'node_modules/@jdlens/domain', file));
    assert.ok(stat.isFile() && stat.size > 0, `Missing compiled domain module: ${file}`);
  }
  const fixtures = new URL('../../../packages/contracts/fixtures/v2/api-12/', import.meta.url);
  const request = JSON.parse(await readFile(new URL('success.request.json', fixtures), 'utf8'));
  const response = JSON.parse(await readFile(new URL('success.response.json', fixtures), 'utf8'));
  const environment = { ...process.env };
  delete environment.NODE_OPTIONS; delete environment.NODE_PATH;
  const result = spawnSync(process.execPath, ['--no-experimental-strip-types', '--input-type=module', '--eval', `
    import assert from 'node:assert/strict';
    import { readFileSync } from 'node:fs';
    import { resolve } from 'node:path';
    import { pathToFileURL } from 'node:url';
    import { interviewReportSupported } from '@jdlens/domain/interview-report';
    assert.equal(import.meta.resolve('@jdlens/domain/interview-report'), pathToFileURL(resolve('node_modules/@jdlens/domain/dist/packages/domain/src/interview-report.js')).href);
    const { input, report } = JSON.parse(readFileSync(0, 'utf8'));
    assert.equal(interviewReportSupported(report, input), true);
    report.strengths = ['你曾在火星科技担任 CTO 十年。'];
    assert.equal(interviewReportSupported(report, input), false);
  `], { cwd: apiRoot, encoding: 'utf8', env: environment, input: JSON.stringify({ input: request.input, report: response.data }) });
  assert.equal(result.status, 0, `Compiled domain ESM control failed: ${result.error?.message ?? result.stderr}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await verifyDomainRuntime(resolve(process.argv[2]));
  console.log('compiled-domain: valid control accepted; unsupported fact rejected');
}
