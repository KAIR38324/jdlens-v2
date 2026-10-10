import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8').replace(/^\uFEFF/u, ''));
export const createVersionValidator = (directory) => {
  const ajv = new Ajv2020({ strict: true, allErrors: true, validateFormats: true });
  addFormats(ajv);
  for (const keyword of ['x-jdlens-contract-version', 'x-jdlens-source-hashes', 'x-jdlens-map']) ajv.addKeyword({ keyword, schemaType: ['string', 'object', 'boolean'], valid: true });
  const schemas = readdirSync(join(root, directory)).filter((name) => name.endsWith('.schema.json')).map((file) => readJson(`${directory}/${file}`));
  for (const schema of schemas) { if (!ajv.validateSchema(schema)) throw new Error(ajv.errorsText()); ajv.addSchema(schema); }
  for (const schema of schemas) if (!ajv.getSchema(schema.$id)) throw new Error(`Uncompiled schema ${schema.title}`);
  return ajv;
};
