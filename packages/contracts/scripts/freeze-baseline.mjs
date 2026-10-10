import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { approveCurrentRelease } from './release-lifecycle.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const approval = approveCurrentRelease(root, process.argv.slice(2));
console.log(`frozen ${approval.contractVersion}: approved candidate ${approval.approvedCandidateSha256}; formal baseline ${approval.baselineSha256}`);
