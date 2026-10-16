import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyRuntime } from '../resources.js';
test('runtime resources reject missing, changed and escaping manifest entries before loading services',async()=>{
  const root=await mkdtemp(join(tmpdir(),'jdlens-resource-test-'));
  await mkdir(join(root,'api/apps/api/dist'),{recursive:true});await writeFile(join(root,'api/apps/api/dist/app.js'),'valid');
  const entry={path:'api/apps/api/dist/app.js',bytes:5,sha256:createHash('sha256').update('valid').digest('hex')};
  const manifest=(files:unknown[])=>writeFile(join(root,'resources-manifest.json'),JSON.stringify({format:'jdlens-runtime/v1',version:'2.0.0-alpha.0',files}));
  await manifest([entry]);await verifyRuntime(root,'2.0.0-alpha.0',true);
  await writeFile(join(root,entry.path),'changed');await assert.rejects(verifyRuntime(root,'2.0.0-alpha.0',true),/DESKTOP_RESOURCES_MISSING/u);
  await manifest([{...entry,path:'../escape.js'}]);await assert.rejects(verifyRuntime(root,'2.0.0-alpha.0',true),/DESKTOP_RESOURCES_MISSING/u);
  await manifest([{...entry,path:'missing.js'}]);await assert.rejects(verifyRuntime(root,'2.0.0-alpha.0',true),/DESKTOP_RESOURCES_MISSING/u);
});
