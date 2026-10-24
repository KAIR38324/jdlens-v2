import { readFileSync, writeFileSync } from 'node:fs';
import { buildMarkdownSchemas, LOCAL_IMPORT_VERSION, sha256 } from './source.mjs';

const schemas = buildMarkdownSchemas();
for (const [title, schema] of Object.entries(schemas)) writeFileSync(new URL(`${title}.schema.json`, import.meta.url), `${JSON.stringify(schema, null, 2)}\n`);
const paths = ['source.mjs', 'generate.mjs', ...Object.keys(schemas).map(title => `${title}.schema.json`)];
writeFileSync(new URL('manifest.json', import.meta.url), `${JSON.stringify({ version: LOCAL_IMPORT_VERSION, scope: 'local import task only; API contracts and entity versions unchanged', files: Object.fromEntries(paths.map(path => [path, sha256(readFileSync(new URL(path, import.meta.url)))])) }, null, 2)}\n`);
