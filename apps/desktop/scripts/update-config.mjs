import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {assertUpdateChannel,parseConfig,localUpdateConfig} from '../dist/update-protocol.mjs';
export async function buildUpdateConfig(version) {
  const config=parseConfig(JSON.parse(await readFile(new URL('../update-config.json',import.meta.url),'utf8')));
  if(config.enabled){
    assertUpdateChannel(version,config.channel);
    const desktop=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
    if(desktop.version!==version)throw Error('UPDATE_VERSION');
  }
  const directory=new URL('../resources/updates/',import.meta.url);
  await mkdir(directory,{recursive:true});
  await writeFile(new URL('app-update.yml',directory),localUpdateConfig(config));
  return config;
}
