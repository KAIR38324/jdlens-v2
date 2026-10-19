import { build } from 'esbuild';
import { mkdir,readFile } from 'node:fs/promises';
const version=JSON.parse(await readFile(new URL('../../../package.json',import.meta.url),'utf8')).version;
await mkdir(new URL('../dist',import.meta.url),{recursive:true});
await build({entryPoints:['src/updates/manifest.ts'],outfile:'dist/update-protocol.mjs',bundle:true,platform:'node',target:'node24',format:'esm',sourcemap:false});
const {buildUpdateConfig}=await import('./update-config.mjs');
const updateConfig=await buildUpdateConfig();
for(const [name,format] of [['main','cjs'],['preload','cjs'],['web-service','esm'],['gateway-service','esm'],['bootstrap','cjs'],['package-copy','esm'],['resources','esm'],['gateway','esm']]){
  const input=name==='bootstrap'?'desktop':name;
  await build({entryPoints:[`src/${input}.ts`],outfile:`dist/${name}.${format==='esm'?'mjs':'cjs'}`,bundle:true,platform:'node',target:'node24',format,external:['electron'],define:{JDLENS_VERSION:JSON.stringify(version),JDLENS_UPDATE_CONFIG:JSON.stringify(updateConfig)},sourcemap:false,legalComments:'none'});
}
