import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {parseConfig} from '../dist/update-protocol.mjs';
export async function buildUpdateConfig() {
  const config=parseConfig(JSON.parse(await readFile(new URL('../update-config.json',import.meta.url),'utf8')));
  const directory=new URL('../resources/updates/',import.meta.url);
  await mkdir(directory,{recursive:true});
  const publishers=config.enabled&&config.publisherNames.length ? `publisherName: ${JSON.stringify(config.publisherNames)}\n` : '';
  await writeFile(new URL('app-update.yml',directory),`updaterCacheDirName: JDLens-update-cache\n${publishers}`);
  return config;
}
