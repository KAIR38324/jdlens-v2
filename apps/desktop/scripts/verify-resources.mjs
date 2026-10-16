import { verifyRuntime } from '../dist/resources.mjs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const version=JSON.parse(await readFile(new URL('../../../package.json',import.meta.url),'utf8')).version;
await verifyRuntime(resolve(process.argv[2]??'resources/runtime'),version,true);
console.log('All runtime resource hashes verified.');
