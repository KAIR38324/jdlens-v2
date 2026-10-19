import {readFile,readdir,writeFile,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire,isBuiltin} from 'node:module';
import {dirname,join,resolve} from 'node:path';
export function checkBundle(meta) {
  for(const output of Object.values(meta.outputs))for(const item of output.imports ?? []){
    if(item.path!=='electron'&&!isBuiltin(item.path))throw Error(`Unbundled update runtime import: ${item.path}`);
  }
}
async function packageRoot(file) {
  let path=dirname(await realpath(file));
  for(;;){try{const data=JSON.parse(await readFile(join(path,'package.json'),'utf8'));if(data.name&&data.version)return {path,data};}catch{}
    const parent=dirname(path);if(parent===path)throw Error('Missing package identity');path=parent;}
}
export async function updaterNotices(meta,desktop) {
  checkBundle(meta);
  const bundled=new Set(),bundledPackages=new Map();
  for(const input of Object.keys(meta.inputs)){
    if(/(?:^|[/\\])(?:__tests__|fixtures)(?:[/\\]|$)/u.test(input))throw Error('Test input in production main');
    if(input.includes('node_modules/')){const p=await packageRoot(resolve(desktop,input)),key=`${p.data.name}@${p.data.version}`;bundled.add(key);bundledPackages.set(key,p);}
  }
  const ownRequire=createRequire(join(desktop,'package.json'));
  const sdk=await packageRoot(ownRequire.resolve('electron-updater'));
  if(sdk.data.version!=='6.8.10'||!bundled.has('electron-updater@6.8.10'))throw Error('Unexpected update SDK bundle');
  const packages=new Map();
  async function visit(p){
    const key=`${p.data.name}@${p.data.version}`;if(packages.has(key))return;packages.set(key,p);
    const require=createRequire(join(p.path,'package.json'));
    const names=new Set([...Object.keys(p.data.dependencies??{}),...Object.keys(p.data.optionalDependencies??{}),...Object.keys(p.data.peerDependencies??{})]);
    for(const name of names){try{await visit(await packageRoot(require.resolve(name)));}catch(error){
      if(name in (p.data.optionalDependencies??{})||p.data.peerDependenciesMeta?.[name]?.optional)continue;throw error;
    }}
  }
  await visit(sdk);
  // Some optional literal requires (debug -> supports-color) are not declared
  // dependencies. Account for actual esbuild inputs as well as the install graph.
  for(const p of bundledPackages.values())await visit(p);
  for(const key of bundled)if(!packages.has(key))throw Error(`Unaccounted bundle license: ${key}`);
  const components=[];let notices='JDLens bundled desktop update runtime: complete third-party notices\n';
  for(const [key,p] of [...packages].sort(([a],[b])=>a.localeCompare(b))){
    const names=(await readdir(p.path)).filter(name=>/^(?:license|licence|copying|notice)(?:[._-].*)?$/iu.test(name)).sort();
    const supplement=key==='lazy-val@1.0.5'&&p.data.author==='Vladimir Krivosheev'&&p.data.license==='MIT';
    if(!names.length&&supplement)names.push('NOTICE.jdlens.txt');
    if(!names.length)throw Error(`Missing update license: ${key}`);
    const licenses=[];
    for(const name of names){const added=supplement&&name==='NOTICE.jdlens.txt';const bytes=await readFile(added?join(desktop,'licenses/lazy-val-1.0.5-NOTICE.txt'):join(p.path,name));licenses.push({name,source:added?'jdlens-distribution-supplement':'npm-archive',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});notices+=`\n===== ${key}/${name} =====\n${bytes.toString('utf8')}\n`;}
    let licenseMetadata;
    if(supplement){
      const bytes=await readFile(join(p.path,'package.json'));notices+=`\n===== ${key}/package.json =====\n${bytes.toString('utf8')}\n`;
      licenseMetadata={name:'package.json',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),registry:'https://registry.npmjs.org/lazy-val/1.0.5',tarballIntegrity:'sha512-0/BnGCCfyUMkBpeDgWihanIAF9JmZhHBgUhEqzvf+adhNGLoP6TaiI5oF8oyb3I45P+PcnrqihSf01M0l0G5+Q==',upstreamCommit:'b69ad4119f1b19bdab13c61ee2fcc88d46b89071'};
    }
    components.push({name:p.data.name,version:p.data.version,license:p.data.license,bundled:bundled.has(key),licenseEvidence:supplement?'package-metadata+supplemental-notice':'npm-license-file',...(licenseMetadata?{licenseMetadata}:{}),licenses});
  }
  const noticeBytes=Buffer.from(notices);
  const info={format:'jdlens-updater-components/v1',sdk:'6.8.10',components,notices:{name:'updater-notices.txt',bytes:noticeBytes.length,sha256:createHash('sha256').update(noticeBytes).digest('hex')}};
  await writeFile(join(desktop,'resources/updates/updater-notices.txt'),noticeBytes);
  await writeFile(join(desktop,'resources/updates/updater-components.json'),JSON.stringify(info,null,2)+'\n');
  return info;
}
