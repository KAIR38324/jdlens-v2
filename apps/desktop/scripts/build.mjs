import { build } from 'esbuild';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { updaterNotices } from './updater-notices.mjs';
const version=JSON.parse(await readFile(new URL('../../../package.json',import.meta.url),'utf8')).version;
await mkdir(new URL('../dist',import.meta.url),{recursive:true});
await build({entryPoints:['src/updates/manifest.ts'],outfile:'dist/update-protocol.mjs',bundle:true,platform:'node',target:'node24',format:'esm',sourcemap:false});
await build({entryPoints:['src/updates/config.ts'],outfile:'dist/update-config.mjs',bundle:true,platform:'node',target:'node24',format:'esm',sourcemap:false});
const {buildUpdateConfig}=await import('./update-config.mjs');
const updateConfig=await buildUpdateConfig(version);
for(const [name,format] of [['main','cjs'],['preload','cjs'],['web-service','esm'],['gateway-service','esm'],['bootstrap','cjs'],['package-copy','esm'],['resources','esm'],['gateway','esm'],['extension-inbox','esm']]){
  const input=name==='bootstrap'?'desktop':name;
  const result=await build({entryPoints:[`src/${input}.ts`],outfile:`dist/${name}.${format==='esm'?'mjs':'cjs'}`,bundle:true,platform:'node',target:'node24',format,external:['electron'],define:{JDLENS_VERSION:JSON.stringify(version),JDLENS_UPDATE_CONFIG:JSON.stringify(updateConfig)},sourcemap:false,legalComments:'none',metafile:name==='main'});
  if(name==='main'){await writeFile('dist/main.meta.json',JSON.stringify(result.metafile,null,2)+'\n');await updaterNotices(result.metafile,fileURLToPath(new URL('../',import.meta.url)));}
}
