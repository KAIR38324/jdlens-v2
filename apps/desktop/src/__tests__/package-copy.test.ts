import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, readdir, lstat, rename, access } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { materializePackages, relocateStandaloneConfiguration, relocateNextBuildPaths, includesLocalBuildPath } from '../package-copy.js';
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
  await mkdir(join(pruned,'.turbo'));
  await writeFile(join(pruned,'.turbo','turbo-test.log'),'private worktree');
  await writeFile(join(pruned,'debug.LOG'),'private workspace');
  for(const name of ['.github','.gitlab']){
    await mkdir(join(pruned,name),{recursive:true});await writeFile(join(pruned,name,'ci.yml'),'development-only');
    await mkdir(join(canonical,name),{recursive:true});await writeFile(join(canonical,name,'LICENSE'),'unused-ci-license');
  }
  await mkdir(join(pruned,'.next'),{recursive:true});await writeFile(join(pruned,'.next/runtime.json'),'required-runtime');
  await writeFile(join(pruned,'benchmarks/package.json'),JSON.stringify({name:'benchmarks',version:'1.0.0'}));
  await writeFile(join(canonical,'LICENSE.md'),'root-license');
  await writeFile(join(canonical,'dist/compiled/vendor/LICENSE_FOXIT'),'embedded-license');
  await materializePackages([{name:'pruned-package',source:canonical}],output,{prunedSource:()=>pruned});
  assert.equal(await readFile(join(output,'pruned-package/LICENSE.md'),'utf8'),'root-license');
  assert.equal(await readFile(join(output,'pruned-package/dist/compiled/vendor/LICENSE_FOXIT'),'utf8'),'embedded-license');
  await assert.rejects(access(join(output,'pruned-package/benchmarks')));
  await assert.rejects(access(join(output,'pruned-package/.gitkeep')));
  for(const name of ['.github','.gitlab','.turbo','debug.LOG'])await assert.rejects(access(join(output,'pruned-package',name)));
  assert.equal(await readFile(join(output,'pruned-package/.next/runtime.json'),'utf8'),'required-runtime');
});
test('all nonconflicting transitive packages are hoisted to bound installer path depth',async()=>{
  const root=await mkdtemp(join(tmpdir(),'jdlens-flat-pack-test-')),source=join(root,'source'),target=join(root,'portable');
  let directory=source;
  for(const [index,name] of ['a','b','c','d','e'].entries()){
    if(index)directory=join(directory,'node_modules',name);
    await mkdir(directory,{recursive:true});await writeFile(join(directory,'package.json'),JSON.stringify({name,version:'1',main:'index.js',...(name!=='e'?{dependencies:{[String.fromCharCode(name.charCodeAt(0)+1)]:'1'}}:{})}));
    await writeFile(join(directory,'index.js'),name==='e'?"module.exports='end'":`module.exports=require('${String.fromCharCode(name.charCodeAt(0)+1)}')`);
  }
  await materializePackages([{name:'a',source}],join(target,'node_modules'));
  for(const name of ['a','b','c','d','e'])assert.ok((await readFile(join(target,'node_modules',name,'index.js'))).length);
  assert.equal(createRequire(join(target,'package.json'))('a'),'end');
});
test('planned sibling overrides cannot change a nested package canonical dependency context',async()=>{
  const root=await mkdtemp(join(tmpdir(),'jdlens-context-pack-test-')),source=join(root,'source'),target=join(root,'portable');
  async function pkg(directory:string,name:string,version:string,dependencies:Record<string,string>,value:string){await mkdir(directory,{recursive:true});await writeFile(join(directory,'package.json'),JSON.stringify({name,version,main:'index.js',dependencies}));await writeFile(join(directory,'index.js'),value);}
  await pkg(join(source,'a'),'a','1',{b:'1',x:'1'},"module.exports={child:require('b'),own:require('x')}");
  await pkg(join(source,'a/node_modules/b'),'b','1',{x:'2'},"module.exports=require('x')");
  await pkg(join(source,'a/node_modules/b/node_modules/x'),'x','2',{},"module.exports='two'");
  await pkg(join(source,'a/node_modules/x'),'x','1',{},"module.exports='one'");
  await pkg(join(source,'b'),'b','2',{},"module.exports='sidecar'");
  // One real canonical x@2 is visible both at root and in b@1's source context.
  const x=join(source,'a/node_modules/b/node_modules/x');
  await materializePackages([{name:'a',source:join(source,'a')},{name:'b',source:join(source,'b')},{name:'x',source:x}],join(target,'node_modules'));
  assert.deepEqual(createRequire(join(target,'package.json'))('a'),{child:'two',own:'one'});
});
test('desktop relocates both halves of Next module references without touching similarly named directories',()=>{
  for(const project of ['C:\\build\\project','/work/project']){
    const sep=project.includes('\\')?'\\':'/';
    const id=project+sep+'apps'+sep+'web'+sep+'Card.tsx';
    const manifest=JSON.stringify({repoRoot:project,modules:{[id]:1},sibling:project+'-two'});
    const result=JSON.parse(relocateNextBuildPaths(manifest,project));
    const chunk=relocateNextBuildPaths('register('+JSON.stringify(id)+')',project);
    assert.equal(result.repoRoot,'.');
    assert.equal(result.sibling,project+'-two');
    assert.equal(result.modules[JSON.parse(chunk.slice(9,-1))],1);
    assert.equal(includesLocalBuildPath(chunk,project),false);
    assert.equal(includesLocalBuildPath(manifest,project),true);
    assert.equal(includesLocalBuildPath(project.replaceAll('\\','/')+'/check.txt',project),true);
    assert.equal(includesLocalBuildPath('https://example.org/assets',project),false);
  }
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
