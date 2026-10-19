import {createHash,randomBytes} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile,lstat,writeFile,rename,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
export function checkFuses(fuses){
  const policy={version:'1',runAsNode:false,nodeOptions:false,inspect:false,asarIntegrity:true,onlyAsar:true,fileProtocolPrivileges:false};
  if(Object.keys(fuses).sort().join(',')!==Object.keys(policy).sort().join(',')||Object.entries(policy).some(([key,value])=>fuses[key]!==value))throw Error('Unsafe package fuse policy');
}
export function sourceIdentity(root){
  const env={...process.env};for(const key of Object.keys(env))if(key.startsWith('GIT_'))delete env[key];
  const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',env}).trim();
  if(git('status','--porcelain'))throw Error('Package provenance requires a clean source tree');
  return git('rev-parse','HEAD');
}
export async function invalidateProvenance(desktop){
  try{await unlink(join(desktop,'release/update-provenance.json'));}catch(error){if(error.code!=='ENOENT')throw error;}
}
async function hashFile(path){
  const before=await lstat(path);if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1)throw Error('Non-ordinary package artifact');
  const sha256=createHash('sha256'),sha512=createHash('sha512');let bytes=0;
  for await(const chunk of createReadStream(path)){bytes+=chunk.length;sha256.update(chunk);sha512.update(chunk);}
  const after=await lstat(path);if(bytes!==before.size||after.ino!==before.ino||after.size!==before.size||after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs)throw Error('Changed package artifact');
  return {bytes,sha256:sha256.digest('hex'),sha512:sha512.digest('base64')};
}
export async function writeProvenance(desktop,head,fuses,startedAt){
  checkFuses(fuses);const root=resolve(desktop,'../..');
  if(sourceIdentity(root)!==head)throw Error('Package source changed during build');
  const version=JSON.parse(await readFile(join(root,'package.json'),'utf8')).version;
  const name=`JDLens-${version}-x64-Setup.exe`,release=join(desktop,'release'),resources=join(release,'win-unpacked/resources');
  if((await lstat(join(release,name))).mtimeMs<startedAt)throw Error('Stale setup cannot receive fresh provenance');
  const setup=await hashFile(join(release,name)),asar=await hashFile(join(resources,'app.asar'));
  const digest=async path=>(await hashFile(path)).sha256;
  const receipt={format:'jdlens-desktop-provenance/v1',sourceHead:head,sourceClean:true,buildMode:'fresh-default',productVersion:version,
    lockSha256:await digest(join(root,'pnpm-lock.yaml')),updateConfigSha256:await digest(join(desktop,'update-config.json')),
    setup:{name,...setup},asar:{bytes:asar.bytes,sha256:asar.sha256},runtimeManifestSha256:await digest(join(resources,'runtime/resources-manifest.json')),
    runtimeComponentsSha256:await digest(join(resources,'runtime/components.json')),updaterComponentsSha256:await digest(join(resources,'updater-components.json')),
    fuses,smoke:{native:0},builtAtUtc:new Date().toISOString()};
  if(sourceIdentity(root)!==head)throw Error('Package source changed before receipt commit');
  const file=join(release,'update-provenance.json'),temp=`${file}.tmp-${randomBytes(8).toString('hex')}`;
  await writeFile(temp,JSON.stringify(receipt,null,2)+'\n',{flag:'wx',mode:0o600});await rename(temp,file);return receipt;
}
