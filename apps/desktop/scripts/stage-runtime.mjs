import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, realpath, lstat, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { materializePackages, copyRuntimeTree, isLicenseFile, relocateStandaloneConfiguration, relocateNextBuildPaths, includesLocalBuildPath } from '../dist/package-copy.mjs';
import { DOMAIN_RUNTIME_FILES, verifyDomainRuntime } from './verify-domain-runtime.mjs';
import { configureDesktopNextRuntime } from './desktop-next-config.mjs';
import { copyCompiledNextAppRoutes } from './next-app-routes.mjs';
import { copyMarkdownPromptAssets } from './markdown-prompt-assets.mjs';
const desktop=resolve(dirname(fileURLToPath(import.meta.url)),'..'),repo=resolve(desktop,'../..');
const stage=join(desktop,'resources/runtime');
const cleanEnvironment={...process.env,NODE_ENV:'production'};
for(const key of Object.keys(cleanEnvironment))if(/(?:E2E|MOCK|NEXT_PUBLIC_JDLENS_API_BASE|NODE_OPTIONS|NODE_PATH)/u.test(key))delete cleanEnvironment[key];
function run(args){const result=spawnSync('pnpm',args,{cwd:repo,env:cleanEnvironment,stdio:'inherit',shell:process.platform==='win32'});if(result.status!==0)throw Error(`stage build failed: ${args.join(' ')}`);}
if(!process.argv.includes('--built')){run(['--filter','@jdlens/domain','run','build']);run(['--filter','@jdlens/api','run','build']);run(['--filter','@jdlens/web','run','build']);}
assert.equal(relative(desktop,stage).replaceAll('\\','/'),'resources/runtime');
// Only this generated output directory is removed; never a checkout or profile.
await rm(stage,{recursive:true,force:true});await mkdir(stage,{recursive:true});
const standalone=join(repo,'apps/web/.next/standalone');
const webTarget=join(stage,'web/apps/web');
await copyRuntimeTree(join(standalone,'apps/web'),webTarget);
await copyCompiledNextAppRoutes(join(standalone,'apps/web/.next/server'),join(webTarget,'.next/server'),copyRuntimeTree);
const standaloneServer=join(webTarget,'server.js');
await writeFile(standaloneServer,configureDesktopNextRuntime(relocateStandaloneConfiguration(await readFile(standaloneServer,'utf8'))));
await cp(join(repo,'apps/web/.next/static'),join(webTarget,'.next/static'),{recursive:true});
await cp(join(repo,'apps/web/public'),join(webTarget,'public'),{recursive:true});
const traced=new Map(),webRoots=[];
for(const store of await readdir(join(standalone,'node_modules/.pnpm'))){
  const modules=join(standalone,'node_modules/.pnpm',store,'node_modules');if(!existsSync(modules))continue;
  const candidates=[];
  for(const name of await readdir(modules)){if(name.startsWith('@'))for(const sub of await readdir(join(modules,name)))candidates.push(`${name}/${sub}`);else if(!name.startsWith('.'))candidates.push(name);}
  for(const name of candidates){
    const payload=join(modules,name);if((await lstat(payload)).isSymbolicLink())continue;
    const source=join(repo,relative(standalone,payload));if(!existsSync(join(source,'package.json')))continue;
    const canonical=await realpath(source);traced.set(canonical,payload);webRoots.push({name,source:canonical});
  }
}
await materializePackages(webRoots,join(stage,'web/node_modules'),{prunedSource:canonical=>traced.get(canonical)});
// No virtual store or alias links remain. Node finds real packages in ancestors.
const apiTarget=join(stage,'api/apps/api');await mkdir(join(apiTarget,'dist'),{recursive:true});
const copied=new Set();
async function copyApiModule(name){
  if(copied.has(name))return;copied.add(name);
  const text=await readFile(join(repo,'apps/api/dist',name),'utf8');
  await mkdir(dirname(join(apiTarget,'dist',name)),{recursive:true});await writeFile(join(apiTarget,'dist',name),text);
  for(const match of text.matchAll(/(?:from\s*|import\s*\(\s*)["'](\.[^"']+\.js)["']/g))await copyApiModule(join(dirname(name),match[1]));
}
await copyApiModule('app.js');await copyApiModule('server.js');
await cp(join(repo,'apps/api/package.json'),join(apiTarget,'package.json'));
const apiRequire=createRequire(join(repo,'apps/api/package.json'));
const manifest=JSON.parse(await readFile(join(repo,'apps/api/package.json'),'utf8'));
const apiRoots=[];
for(const name of Object.keys(manifest.dependencies)){
  if(name==='@jdlens/contract-client')continue; // compiled API references are type-only
  if(name==='@jdlens/domain'){
    const subset=join(stage,'.domain-payload');await mkdir(subset,{recursive:true});
    await cp(join(repo,'packages/domain/package.json'),join(subset,'package.json'));
    apiRoots.push({name,source:subset});continue;
  }
  apiRoots.push({name,source:dirname(apiRequire.resolve(`${name}/package.json`))});
}
await materializePackages(apiRoots,join(apiTarget,'node_modules'));
// The compiled subpath includes a directory named src. Allow only these two
// built JS files rather than weakening the generic source-directory exclusion.
for(const file of DOMAIN_RUNTIME_FILES){const target=join(apiTarget,'node_modules/@jdlens/domain',file);await mkdir(dirname(target),{recursive:true});await cp(join(repo,'packages/domain',file),target);}
await verifyDomainRuntime(apiTarget);
if(existsSync(join(stage,'.domain-payload')))await rm(join(stage,'.domain-payload'),{recursive:true,force:true});
for(const number of ['04','06','07','08','09','10','11','12'])for(const file of ['system.md','rules.zh-CN.md','rules.en-US.md','examples.json','provider-overrides.json']){
  const path=`apps/api/prompts/api${number}/2.0.0-prompt.1/${file}`;await mkdir(dirname(join(stage,'api',path)),{recursive:true});await cp(join(repo,path),join(stage,'api',path));
}
await copyMarkdownPromptAssets(repo,join(stage,'api'));
for(const path of ['manifest.json','errors/error-codes.v2.json','schemas/v2','schemas/v2.1']){
  const target=join(stage,'api/packages/contracts',path);await mkdir(dirname(target),{recursive:true});await cp(join(repo,'packages/contracts',path),target,{recursive:true});
}
const pdfJsPatch=await readFile(join(desktop,'patches/pdfjs-dist-5.4.149.patch'));
const pdfJsPatchHash=createHash('sha256').update(pdfJsPatch).digest('hex');
const pdfJsRoot=join(apiTarget,'node_modules/pdfjs-dist');
await writeFile(join(pdfJsRoot,'JDLENS-ELECTRON-UTILITY.patch'),pdfJsPatch);
await writeFile(join(pdfJsRoot,'NOTICE.jdlens'),`PDF.js pdfjs-dist 5.4.149 is modified by JDLens.\nOnly the Node environment detector in legacy/build/pdf.mjs and legacy/build/pdf.worker.mjs additionally recognizes Electron process.type === "utility". Electron renderers remain excluded. No parsing/security policy is changed.\nPatch: JDLENS-ELECTRON-UTILITY.patch\nSHA256: ${pdfJsPatchHash}\nOriginal PDF.js copyright and Apache-2.0 license remain in this package.\n`);
const files=[],components=new Map(),notices=[];
async function inspect(directory){
  for(const name of (await readdir(directory)).sort()){
    const path=join(directory,name),info=await lstat(path),canonical=await realpath(path),rel=relative(stage,canonical);
    assert.ok(!isAbsolute(rel)&&!rel.startsWith('..'),'resource escapes runtime');assert.equal(info.isSymbolicLink(),false,'runtime contains a link');
    if(info.isDirectory()){await inspect(path);continue;}
    const portable=relative(stage,path).replaceAll('\\','/');
    assert.ok(!/(^|\/)(\.env[^/]*|test-fixtures|fixtures|__tests__|demo-video|\.github|\.gitlab|\.turbo|\.bin|benchmarks?|evals?|seeds?)(\/|$)/u.test(portable),'forbidden runtime payload');
    assert.ok(!name.toLowerCase().endsWith('.log'),'unexpected build log in runtime');
    let bytes=await readFile(path);
    if(includesLocalBuildPath(bytes,repo)&&
       (portable==='web/apps/web/.next/required-server-files.json'||
        (portable.startsWith('web/apps/web/.next/server/')&&portable.endsWith('.js')))){
      bytes=Buffer.from(relocateNextBuildPaths(bytes.toString('utf8'),repo));
      await writeFile(path,bytes);
    }
    assert.ok(!includesLocalBuildPath(bytes,repo)&&!includesLocalBuildPath(bytes,homedir()),
      'local build path in runtime: '+portable);
    files.push({path:portable,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
    if(name==='package.json'){try{const pkg=JSON.parse(bytes);if(pkg.name&&pkg.version)components.set(`${pkg.name}@${pkg.version}`,{name:pkg.name,version:pkg.version,license:pkg.license??'SEE LICENSE IN PACKAGE',...(pkg.name==='pdfjs-dist'?{modified:true,patch:{path:'api/apps/api/node_modules/pdfjs-dist/JDLENS-ELECTRON-UTILITY.patch',sha256:pdfJsPatchHash}}:{})});}catch{/* non-manifest payload */}}
    if(isLicenseFile(name))notices.push(`\n===== ${portable} =====\n${bytes.toString('utf8')}`);
  }
}
await inspect(stage);
const rootManifest=JSON.parse(await readFile(join(repo,'package.json'),'utf8'));
await writeFile(join(stage,'THIRD-PARTY-NOTICES.txt'),`JDLens ${rootManifest.version}\n${await readFile(join(repo,'LICENSE'),'utf8')}\n${notices.join('\n')}`);
await writeFile(join(stage,'components.json'),JSON.stringify({format:'jdlens-components/v1',components:[...components.values()].sort((a,b)=>a.name.localeCompare(b.name))},null,2)+'\n');
await writeFile(join(stage,'resources-manifest.json'),JSON.stringify({format:'jdlens-runtime/v1',version:rootManifest.version,files},null,2)+'\n');
console.log(JSON.stringify({stage,files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0),links:0,apiModules:copied.size,components:components.size}));
