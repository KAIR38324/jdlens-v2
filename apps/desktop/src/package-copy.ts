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
/** Keep Next's server chunks and client reference manifests on the same
 * project-relative identifiers. Only rewrite complete path prefixes. */
function buildPathForms(root:string):string[]{
  if(!root||root==='/'||/^[a-z]:[\\/]?$/iu.test(root))throw Error('DESKTOP_BUILD_ROOT_UNSAFE');
  return [...new Set([JSON.stringify(root).slice(1,-1),root.replaceAll('\\','/'),root])];
}
export function includesLocalBuildPath(source:string|Buffer,root:string):boolean{
  return buildPathForms(root).some(prefix=>source.includes(prefix));
}
export function relocateNextBuildPaths(source:string,root:string):string{
  for(const prefix of buildPathForms(root)){
    source=source.replaceAll(prefix,(match:string,at:number)=>{
      const next=source[at+match.length];
      return next===undefined||/[\\/"'?#]/u.test(next)?'.':match;
    });
  }
  return source;
}
const developmentDirectories=new Set(['node_modules','__tests__','test','tests','fixtures','test-fixtures','examples','docs','.git','.github','.gitlab','.turbo','.bin','src','benchmark','benchmarks','eval','evals','seed','seeds']);
export function isLicenseFile(name:string):boolean{return /^(?:licen[cs]es?|copying|ofl|notices?|third[-_. ]?party[-_. ]?notices?)(?:[._-]|$)/iu.test(name);}
/** Tracing omits legal text; retain licenses from the exact installed package. */
async function copyPackageNotices(source:string,target:string):Promise<void>{
  for(const name of await readdir(source)){
    if(name==='node_modules'||name==='.git'||name==='.github'||name==='.gitlab'||name==='.turbo')continue;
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
    if(name.startsWith('.env')||name.startsWith('.git')||name.endsWith('.map')||name.toLowerCase().endsWith('.log')||name.endsWith('.ts')||/\.(?:test|spec)\.[cm]?js$/u.test(name))return;
    await mkdir(dirname(target),{recursive:true});await cp(source,target);
  }
}
/**
 * Materialize pnpm's exact resolved dependency contexts into ordinary npm-style
 * directories. First collect the complete graph and hoist a canonical package
 * for every dependency name. Only conflicting contexts stay nested, preventing
 * avoidable path growth in NSIS. No install-time junction is required.
 */
export async function materializePackages(roots:PackageRoot[],nodeModules:string,options:Options={}):Promise<void>{
  type Node={payload:string;dependencies:Map<string,string>};
  const graph=new Map<string,Node>();
  const references=new Map<string,Map<string,number>>();
  async function collect(source:string):Promise<string|undefined>{
    const canonical=await realpath(source);
    if(graph.has(canonical))return canonical;
    const payload=options.prunedSource?.(canonical)??(options.prunedSource?undefined:canonical);
    if(!payload)return;
    const manifest=await readManifest(canonical);
    const node:Node={payload,dependencies:new Map()};graph.set(canonical,node);
    for(const name of Object.keys({...manifest.dependencies,...manifest.optionalDependencies,...manifest.peerDependencies}).sort()){
      const dependency=await resolvePackage(canonical,name);
      if(!dependency||!await collect(dependency))continue;
      node.dependencies.set(name,dependency);
      const candidates=references.get(name)??new Map<string,number>();
      candidates.set(dependency,(candidates.get(dependency)??0)+1);references.set(name,candidates);
    }
    return canonical;
  }
  const visible=new Map<string,string>();
  for(const root of roots){const canonical=await collect(root.source);if(canonical&&!visible.has(root.name))visible.set(root.name,canonical);}
  for(const [name,candidates] of references){
    if(!visible.has(name))visible.set(name,[...candidates].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]![0]);
  }
  async function copyPackage(name:string,canonical:string,target:string,ancestors:Map<string,string>,active:Set<string>){
    const node=graph.get(canonical)!;
    const available=new Map(ancestors);available.set(name,canonical);
    const local=[...node.dependencies].filter(([dependency,source])=>available.get(dependency)!==source);
    // All sibling directories will exist at runtime, even if copied later.
    // Plan their overrides first so a nested child never reuses a shadowed root.
    for(const [dependency,source] of local)available.set(dependency,source);
    const context=JSON.stringify([canonical,[...available].sort(([a],[b])=>a.localeCompare(b))]);
    if(active.has(context))throw Error('DESKTOP_DEPENDENCY_CONTEXT_CYCLE');
    const descendants=new Set(active);descendants.add(context);
    await copyRuntimeTree(node.payload,target);
    await copyPackageNotices(canonical,target);
    for(const [dependency,source] of local){
      await copyPackage(dependency,source,join(target,'node_modules',dependency),available,descendants);
    }
  }
  for(const [name,canonical] of [...visible].sort(([a],[b])=>a.localeCompare(b)))await copyPackage(name,canonical,join(nodeModules,name),visible,new Set());
}
