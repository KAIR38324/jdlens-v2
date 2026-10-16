import { createHash } from 'node:crypto';
import { lstat, readFile, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
type Entry={path:string;bytes:number;sha256:string};
/** Full hashes are a packaging gate; startup hashes the critical service/assets. */
export async function verifyRuntime(root:string,version:string,full=false):Promise<void>{
  try{
    const manifest=JSON.parse(await readFile(join(root,'resources-manifest.json'),'utf8')) as {format:string;version:string;files:Entry[]};
    if(manifest.format!=='jdlens-runtime/v1'||manifest.version!==version||!Array.isArray(manifest.files)||manifest.files.length>30_000)throw Error();
    const seen=new Set<string>(),canonicalRoot=await realpath(root);
    const entries=manifest.files.filter(entry=>{
      if(!entry||typeof entry.path!=='string'||entry.path.includes('\\')||isAbsolute(entry.path)||entry.path.split('/').some(v=>!v||v==='.'||v==='..')||seen.has(entry.path)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0||!/^[a-f0-9]{64}$/u.test(entry.sha256))throw Error();
      seen.add(entry.path);
      return full||entry.path.includes('/prompts/')||entry.path.includes('/contracts/')||entry.path.includes('/fonts/pdf/')||entry.path.startsWith('api/apps/api/dist/')||entry.path.endsWith('/server.js')||entry.path.endsWith('/pdf.worker.mjs');
    });
    for(let index=0;index<entries.length;index+=24)await Promise.all(entries.slice(index,index+24).map(async entry=>{
      const file=join(root,entry.path),info=await lstat(file),canonical=await realpath(file),rel=relative(canonicalRoot,canonical);
      if(info.isSymbolicLink()||rel.startsWith('..')||isAbsolute(rel)||info.size!==entry.bytes||createHash('sha256').update(await readFile(file)).digest('hex')!==entry.sha256)throw Error();
    }));
  }catch{throw Error('DESKTOP_RESOURCES_MISSING');}
}
