import { cp, lstat, mkdir, readFile, realpath, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, basename } from 'node:path';
type PackageRoot={name:string;source:string};
type Manifest={name:string;version:string;dependencies?:Record<string,string>;optionalDependencies?:Record<string,string>;peerDependencies?:Record<string,string>};
type Options={prunedSource?:(canonical:string)=>string|undefined};
export function relocateStandaloneConfiguration(source:string):string{
  const match=source.match(/^const nextConfig = ([^\r\n]+)\r?$/mu);
  if(!match)throw Error('DESKTOP_STANDALONE_CONFIG_UNSUPPORTED');
  const configuration=JSON.parse(match[1]!) as Record<string,unknown>;
  if(typeof configuration.outputFileTracingRoot!=='string'||typeof configuration.repoRoot!=='string'||!configuration.turbopack||typeof configuration.turbopack!=='object')throw Error('DESKTOP_STANDALONE_CONFIG_UNSUPPORTED');
  configuration.outputFileTracingRoot='.';configuration.repoRoot='.';
  configuration.turbopack={...configuration.turbopack,root:'.'};
  return source.replace(match[0],`const nextConfig = ${JSON.stringify(configuration)}\nnextConfig.outputFileTracingRoot = path.resolve(__dirname, '../..')\nnextConfig.repoRoot = nextConfig.outputFileTracingRoot\nnextConfig.turbopack.root = nextConfig.outputFileTracingRoot`);
}
const developmentDirectories=new Set(['node_modules','__tests__','test','tests','fixtures','test-fixtures','examples','docs','.git','.bin','src','benchmark','benchmarks','eval','evals','seed','seeds']);
export function isLicenseFile(name:string):boolean{return /^(?:licen[cs]es?|copying|ofl|notices?|third[-_. ]?party[-_. ]?notices?)(?:[._-]|$)/iu.test(name);}
/** Tracing omits legal text; retain licenses from the exact installed package. */
async function copyPackageNotices(source:string,target:string):Promise<void>{
  for(const name of await readdir(source)){
    if(name==='node_modules'||name==='.git')continue;
    const from=join(source,name),to=join(target,name),info=await lstat(from);
    if(info.isSymbolicLink())throw Error('DESKTOP_RESOURCE_LINK');
    if(info.isDirectory())await copyPackageNotices(from,to);
    else if(isLicenseFile(name)){await mkdir(dirname(to),{recursive:true});await cp(from,to);}
  }
}
async function readManifest(root:string):Promise<Manifest>{return JSON.parse(await readFile(join(root,'package.json'),'utf8')) as Manifest;}
async function resolvePackage(context:string,name:string):Promise<string|undefined>{
  const require=createRequire(join(context,'package.json'));
  try{return await realpath(dirname(require.resolve(`${name}/package.json`)));}catch{/* exports may hide package.json */}
  let directory:string;
  try{directory=dirname(require.resolve(name));}catch{return undefined;}
  for(;;){try{if((await readManifest(directory)).name===name)return await realpath(directory);}catch{/* continue to package root */}const parent=dirname(directory);if(parent===directory)return undefined;directory=parent;}
}
/** Copy file payload, never a package's dependency links, tests or source maps. */
export async function copyRuntimeTree(source:string,target:string,relative=''):Promise<void>{
  const info=await lstat(source);
  if(info.isSymbolicLink())throw Error('DESKTOP_RESOURCE_LINK');
  if(info.isDirectory()){
    const name=basename(source);
    if(relative&&developmentDirectories.has(name))return;
    await mkdir(target,{recursive:true});
    for(const entry of await readdir(source))await copyRuntimeTree(join(source,entry),join(target,entry),relative?`${relative}/${entry}`:entry);
  }else{
    const name=basename(source);
    if(name.startsWith('.env')||name.startsWith('.git')||name.endsWith('.map')||name.endsWith('.ts')||/\.(?:test|spec)\.[cm]?js$/u.test(name))return;
    await mkdir(dirname(target),{recursive:true});await cp(source,target);
  }
}
/**
 * Materialize pnpm's exact resolved dependency contexts into ordinary npm-style
 * directories. Equal canonical packages already visible in ancestors are reused;
 * conflicting versions stay nested. No install-time junction is required.
 */
export async function materializePackages(roots:PackageRoot[],nodeModules:string,options:Options={}):Promise<void>{
  const visible=new Map<string,string>();
  for(const root of roots)visible.set(root.name,await realpath(root.source));
  async function copyPackage(canonical:string,target:string,ancestors:Map<string,string>){
    const payload=options.prunedSource?.(canonical)??(options.prunedSource?undefined:canonical);
    if(!payload)return;
    const manifest=await readManifest(canonical);
    await copyRuntimeTree(payload,target);
    await copyPackageNotices(canonical,target);
    const available=new Map(ancestors);available.set(manifest.name,canonical);
    for(const name of Object.keys({...manifest.dependencies,...manifest.optionalDependencies,...manifest.peerDependencies}).sort()){
      const dependency=await resolvePackage(canonical,name);
      if(!dependency||available.get(name)===dependency)continue;
      if(options.prunedSource&&!options.prunedSource(dependency))continue;
      await copyPackage(dependency,join(target,'node_modules',name),available);
    }
  }
  for(const root of roots)await copyPackage(visible.get(root.name)!,join(nodeModules,root.name),visible);
}
