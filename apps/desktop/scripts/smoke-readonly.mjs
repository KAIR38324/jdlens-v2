import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const desktop=resolve(dirname(fileURLToPath(import.meta.url)),'..'),repo=resolve(desktop,'../..');
assert.ok(process.argv[2],'Use the ACL fixture wrapper with an independent resource copy');
const runtimeRoot=resolve(process.argv[2]),profile=await mkdtemp(join(tmpdir(),'JDLens-readonly-profile-'));
const ownRequire=createRequire(join(desktop,'package.json')),webRequire=createRequire(join(repo,'apps/web/package.json'));
const {_electron}=createRequire(webRequire.resolve('@playwright/test'))('playwright');
const harness=join(profile,'harness.cjs'),version=ownRequire('../../package.json').version;
await writeFile(harness,`const {runDesktop}=require(${JSON.stringify(join(desktop,'dist/bootstrap.cjs'))});void runDesktop(${JSON.stringify({runtimeRoot,appData:profile,codeRoot:join(desktop,'dist'),version})});`);
let application;
try{
  application=await _electron.launch({executablePath:ownRequire('electron'),args:[harness],env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP},timeout:30000});
  const page=await application.firstWindow();await page.waitForURL('http://127.0.0.1:31873/',{timeout:35000});
  await page.getByRole('link',{name:'立即开始',exact:true}).first().click();
  await page.waitForURL('http://127.0.0.1:31873/app',{timeout:15000});
  const routes=[];
  for(const path of ['/app/resumes','/app/settings','/app/interview']){
    const response=await page.goto(`http://127.0.0.1:31873${path}`,{waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);routes.push({path,status:response.status()});
  }
  const fixture=JSON.parse(await readFile(join(repo,'packages/contracts/fixtures/v2/api-03/success.request.json'),'utf8'));
  const result=await page.evaluate(async input=>{
    const form=new FormData();form.append('file',new Blob([Uint8Array.from(atob(input.contentBase64),v=>v.charCodeAt(0))],{type:input.mediaType}),input.fileName);
    const parsed=await fetch('/api/v2/files/resumes:parse',{method:'POST',body:form});
    const fonts=[];for(const file of ['metrics.json','NotoSansSC-Regular.subset.ttf.z','NotoSansSC-Bold.subset.ttf.z'])fonts.push((await fetch('/fonts/pdf/'+file)).status);
    return {parseStatus:parsed.status,body:await parsed.text(),fonts};
  },fixture);
  assert.equal(result.parseStatus,200);assert.match(result.body,/Synthetic resume text/u);assert.deepEqual(result.fonts,[200,200,200]);
  const receipt={gate:'author-electron-readonly-resources',runtimeRoot,profile,routes,pdfParse:200,fonts:result.fonts,productionExeUi:'NOT RUN by this command'};
  await mkdir(join(desktop,'.test-profiles'),{recursive:true});await writeFile(join(desktop,'.test-profiles/readonly-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt));
}finally{if(application)await application.close();}
