import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {join,extname,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {changeDemoStatus, computeStats, filterRecords} from '../src/demo-model.mjs';
import {DEMO_PATH} from './demo-page.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..','dist');
const files=[];
async function visit(p){for(const e of await readdir(p,{withFileTypes:true})){const q=join(p,e.name);if(e.isDirectory())await visit(q);else files.push(q);}}
await visit(root);
const pages=files.filter(f=>f.endsWith('.html'));
const htmlByFile=new Map(await Promise.all(pages.map(async f=>[f,await readFile(f,'utf8')])));
const idsByFile=new Map([...htmlByFile].map(([f,h])=>[f,new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))]));
let links=0,images=0;
async function assertLink(href,pathname){
 if(/^(mailto:|tel:|https?:)/.test(href))return;
 const url=new URL(href,'https://site.test'+pathname);
 const file=join(root,decodeURIComponent(url.pathname).replace(/^\//,'')+(url.pathname.endsWith('/')?'index.html':''));
 assert.ok((await stat(file).catch(()=>null))?.isFile(),`Broken target ${href} from ${pathname}`);
 if(url.hash)assert.ok(idsByFile.get(file)?.has(decodeURIComponent(url.hash.slice(1))),`Broken anchor ${href} from ${pathname}`);
 links++;
}
for(const [file,html] of htmlByFile){
 const route='/'+file.slice(root.length+1).replaceAll('\\','/').replace(/index\.html$/,'');
 assert.equal([...html.matchAll(/<main\b/g)].length,1,route+' must have one main');
 assert.equal([...html.matchAll(/<h1\b/g)].length,1,route+' must have one h1');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'Duplicate ID in '+route);
 for(const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g))await assertLink(match[1],route);
 for(const match of html.matchAll(/<img\b[^>]*>/g)){assert.match(match[0],/\balt="[^"]*"/);images++;}
 assert.ok(!/<(?:script|iframe)[^>]+src="https?:/i.test(html),'Unexpected third-party embed');
}
const index=JSON.parse(await readFile(join(root,'search-index.json'),'utf8'));
for(const item of index)await assertLink(item.url,'/');
const manifest=JSON.parse(await readFile(join(root,'build-manifest.json'),'utf8'));
assert.equal(pages.length,24);assert.equal(manifest.chapters,16);assert.equal(manifest.steps,94);
assert.ok(manifest.pages.some(page => page.path === DEMO_PATH));
const demoFile=join(root,'demo/applications/index.html');
assert.match(htmlByFile.get(demoFile),/<noscript>/);
assert.match(htmlByFile.get(demoFile),/\/assets\/demo\.js/);
assert.match(htmlByFile.get(join(root,'index.html')),/id="home-application-demo"/);
assert.match(htmlByFile.get(join(root,'guide/applications/index.html')),/href="\/demo\/applications\/"[^>]*>打开投递演示/);
assert.ok(index.some(item => item.url === DEMO_PATH));
for(const module of ['demo-model.mjs','demo-views.mjs'])await assertLink('/assets/'+module,DEMO_PATH);
await assertLink('/demo-data.json',DEMO_PATH);
const provenance=JSON.parse(await readFile(join(root,'../content/asset-provenance.json'),'utf8'));
assert.equal(provenance.length,94);assert.ok(provenance.every(p=>p.synthetic));
for(const file of files){
 assert.ok(['.html','.css','.js','.mjs','.json','.xml','.txt','.png','.ico','.md','.pdf'].includes(extname(file)),'Unexpected output '+file);
 if(['.html','.css','.js','.mjs','.json','.md','.txt'].includes(extname(file))){const text=await readFile(file,'utf8');assert.doesNotMatch(text,/(?:[CD]:[\\/](?:Users|1A-HSL)|sk-[a-f0-9]{24,})/i,'Private local content in '+file);}
}
assert.match(htmlByFile.get(join(root,'guide/import-markdown/index.html')),/本章适用于开发预览/);
assert.match(htmlByFile.get(join(root,'guide/editor/index.html')),/本章适用于开发预览/);
const {reference,records}=JSON.parse(await readFile(join(root,'demo-data.json'),'utf8'));
assert.equal(records.length,60);
assert.equal(new Set(records.map(record => record.id)).size,60);
for(const record of records){
 assert.match(record.id,/^demo-\d{3}$/);
 assert.ok(record.events.every((event,i,events) => event.at <= reference && (!i || event.at >= events[i-1].at)));
 assert.equal(record.events.filter(event => event.status).at(-1).status,record.status);
}
const stats=computeStats(records,reference);
assert.deepEqual(stats.funnel.map(stage => stage.count),[55,33,22,4]);
assert.equal(stats.weeks.length,12);
assert.equal(stats.channels.reduce((total,channel) => total+channel.total,0),60);
assert.equal(filterRecords(records,{query:'no such company'},reference).length,0);
const saved=records.find(record => record.status==='saved');
assert.equal(changeDemoStatus(saved,'offer',reference),true);
assert.equal(saved.appliedAt,null);
assert.equal(computeStats(records,reference).offered,stats.offered+1);
assert.equal(changeDemoStatus(saved,'offer',reference),false);
assert.equal(changeDemoStatus(saved,'invalid',reference),false);
assert.equal(changeDemoStatus(saved,'applied',reference),true);
assert.equal(saved.appliedAt,reference);
console.log(JSON.stringify({pages:pages.length,internalLinksAndAnchors:links,imageTags:images,searchEntries:index.length,reviewedSyntheticScreenshots:provenance.length,demoRecords:records.length,outputFiles:files.length,checks:'PASS'}));
