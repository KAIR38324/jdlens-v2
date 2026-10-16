import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyFuses } from './verify-fuses.mjs';
const desktop=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const environment={...process.env,CSC_IDENTITY_AUTO_DISCOVERY:'false'};
for(const name of Object.keys(environment))if(/(?:^(?:WIN_)?CSC_|^AZURE_|^AWS_|^NODE_OPTIONS$|^NODE_PATH$|E2E|MOCK|API_KEY|TOKEN)/u.test(name)&&name!=='CSC_IDENTITY_AUTO_DISCOVERY')delete environment[name];
function node(script,args=[]){const result=spawnSync(process.execPath,[join(desktop,'scripts',script),...args],{cwd:desktop,stdio:'inherit',env:environment});if(result.status!==0)process.exit(result.status??1);}
node('build.mjs');
if(!process.argv.includes('--staged'))node('stage-runtime.mjs');
const ownRequire=createRequire(import.meta.url);
const webRequire=createRequire(join(desktop,'../web/package.json'));
const nextRequire=createRequire(webRequire.resolve('next'));
const sharp=nextRequire('sharp');
const svg=await readFile(join(desktop,'../web/app/icon.svg'));
const sizes=[16,24,32,48,64,128,256],images=[];
for(const size of sizes)images.push(await sharp(svg).resize(size,size).png().toBuffer());
const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
for(let i=0;i<sizes.length;i++){const start=6+i*16;header[start]=sizes[i]===256?0:sizes[i];header[start+1]=header[start];header.writeUInt16LE(1,start+4);header.writeUInt16LE(32,start+6);header.writeUInt32LE(images[i].length,start+8);header.writeUInt32LE(offset,start+12);offset+=images[i].length;}
await writeFile(join(desktop,'resources/icon.ico'),Buffer.concat([header,...images]));
const cli=ownRequire.resolve('electron-builder/cli.js');
const result=spawnSync(process.execPath,[cli,'--config',join(desktop,'electron-builder.yml'),'--win','--x64','--publish','never'],{cwd:desktop,stdio:'inherit',env:environment});
if(result.status!==0)process.exit(result.status??1);
node('smoke-packaged.mjs',['--verify-only']);
const fuses=await verifyFuses(join(desktop,'release/win-unpacked/JDLens.exe'));
const sums=[];
for(const file of await readdir(join(desktop,'release'))){if(!file.endsWith('.exe'))continue;const bytes=await readFile(join(desktop,'release',file));sums.push(`${createHash('sha256').update(bytes).digest('hex')}  ${file}`);}
await writeFile(join(desktop,'release/SHA256SUMS'),sums.join('\n')+'\n');
await writeFile(join(desktop,'release/fuses.json'),JSON.stringify(fuses,null,2)+'\n');
console.log(JSON.stringify({fuses,checksums:sums}));
