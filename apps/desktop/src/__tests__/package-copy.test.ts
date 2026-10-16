import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, readdir, lstat, rename, access } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { materializePackages, relocateStandaloneConfiguration } from '../package-copy.js';
import { runInNewContext } from 'node:vm';
import path from 'node:path';
test('materialized packages survive a move, resolve conflicting versions, and contain no source junctions',async()=>{
  const root=await mkdtemp(join(tmpdir(),'jdlens-pack-test-')),source=join(root,'source'),target=join(root,'portable');
  async function pkg(path:string,name:string,version:string,dependencies:Record<string,string>,value:string){await mkdir(path,{recursive:true});await writeFile(join(path,'package.json'),JSON.stringify({name,version,main:'index.js',dependencies}));await writeFile(join(path,'index.js'),value);}
  await pkg(join(source,'a'),'a','1',{'x':'1'},"module.exports=require('x')");
  await pkg(join(source,'a/node_modules/x'),'x','1',{},"module.exports='one'");
  await pkg(join(source,'x'),'x','2',{},"module.exports='two'");
  await materializePackages([{name:'a',source:join(source,'a')},{name:'x',source:join(source,'x')}],join(target,'node_modules'));
  await rename(target,join(root,'moved'));
  const req=createRequire(join(root,'moved/package.json'));assert.equal(req('a'),'one');assert.equal(req('x'),'two');
  async function check(dir:string){for(const name of await readdir(dir)){const path=join(dir,name),info=await lstat(path);assert.equal(info.isSymbolicLink(),false);if(info.isDirectory())await check(path);}}
  await check(join(root,'moved'));
});
test('pruned payload retains canonical root and embedded licenses while development payload is excluded',async()=>{
  const root=await mkdtemp(join(tmpdir(),'jdlens-notices-test-')),canonical=join(root,'canonical'),pruned=join(root,'pruned'),output=join(root,'output');
  for(const directory of [canonical,pruned,join(canonical,'dist/compiled/vendor'),join(pruned,'benchmarks')])await mkdir(directory,{recursive:true});
  const manifest=JSON.stringify({name:'pruned-package',version:'1.0.0',main:'index.js'});
  for(const directory of [canonical,pruned])await writeFile(join(directory,'package.json'),manifest);
  await writeFile(join(pruned,'index.js'),'module.exports=true');
  await writeFile(join(pruned,'.gitkeep'),'');
  await writeFile(join(pruned,'benchmarks/package.json'),JSON.stringify({name:'benchmarks',version:'1.0.0'}));
  await writeFile(join(canonical,'LICENSE.md'),'root-license');
  await writeFile(join(canonical,'dist/compiled/vendor/LICENSE_FOXIT'),'embedded-license');
  await materializePackages([{name:'pruned-package',source:canonical}],output,{prunedSource:()=>pruned});
  assert.equal(await readFile(join(output,'pruned-package/LICENSE.md'),'utf8'),'root-license');
  assert.equal(await readFile(join(output,'pruned-package/dist/compiled/vendor/LICENSE_FOXIT'),'utf8'),'embedded-license');
  await assert.rejects(access(join(output,'pruned-package/benchmarks')));
  await assert.rejects(access(join(output,'pruned-package/.gitkeep')));
});
test('standalone configuration keeps public settings but resolves build roots within the deployed layout',()=>{
  const configuration={outputFileTracingRoot:'C:/private/source',repoRoot:'C:/private/source',turbopack:{root:'C:/private/source'},env:{},output:'standalone',images:{remotePatterns:[]}};
  const source=`const nextConfig = ${JSON.stringify(configuration)}\nglobalThis.configuration = nextConfig;`;
  const relocated=relocateStandaloneConfiguration(source),context={path,__dirname:join(tmpdir(),'安装 web/apps/web'),configuration:undefined as typeof configuration|undefined};
  runInNewContext(relocated,context);
  assert.equal(context.configuration?.repoRoot,path.resolve(context.__dirname,'../..'));
  assert.equal(context.configuration?.outputFileTracingRoot,context.configuration?.repoRoot);
  assert.equal(context.configuration?.turbopack.root,context.configuration?.repoRoot);
  assert.equal(context.configuration?.output,'standalone');
  assert.equal(relocated.includes('C:/private/source'),false);
});
