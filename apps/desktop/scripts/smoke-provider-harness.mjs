import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { createGateway } from '../dist/gateway.mjs';

// Test-only composition. This file and its fixture Provider are excluded from
// the production ASAR. No production SSRF, env, CLI, or transport setting changes.
const desktop=resolve(dirname(fileURLToPath(import.meta.url)),'..'),repo=resolve(desktop,'../..');
const root=resolve(process.argv[2]??join(desktop,'resources/runtime'));
const load=name=>import(pathToFileURL(join(root,'api/apps/api/dist',name)).href);
const {buildApp}=await load('app.js'),{ApiError}=await load('errors.js'),{classifyProviderStatus}=await load('provider.js');
const fixture=async name=>JSON.parse(await readFile(join(repo,'packages/contracts/fixtures/v2/api-12',name),'utf8'));
const request=await fixture('success.request.json'),valid=(await fixture('success.response.json')).data;
let mode='success',aborted=0,calls=0;
const provider={generateJson:async call=>{
  const behavior=mode;calls++;
  if(call.apiKey==='synthetic-wrong-key')throw classifyProviderStatus(401);
  if(behavior==='disconnect')throw new ApiError('PROVIDER_UNAVAILABLE');
  if(behavior==='timeout')await delay(1000,undefined,{signal:call.signal});
  if(behavior==='cancel-late'){
    call.signal.addEventListener('abort',()=>{aborted++;},{once:true});
    await delay(350); // deliberately ignores cancellation to exercise late return
  }
  const value=structuredClone(valid);
  if(behavior==='unsupported-fact')value.perTurn[0].quotedAnswerExcerpt='Invented answer not supplied by the candidate';
  return {value};
}};
const app=buildApp({provider,timeoutMs:200});await app.ready();
const token=randomBytes(32).toString('hex');
const gateway=createGateway({token,port:0,nextPort:1,api:(req,res)=>app.routing(req,res)});
await new Promise((resolve_,reject)=>{gateway.once('error',reject);gateway.listen(0,'127.0.0.1',resolve_);});
const address=gateway.address();assert.ok(address&&typeof address==='object');
const base=`http://127.0.0.1:${address.port}`;
const post=(key='synthetic-harness-key',signal)=>fetch(`${base}/api/v2/ai/interview/reports:generate`,{method:'POST',headers:{'content-type':'application/json',accept:'text/event-stream',authorization:`Bearer ${key}`,'x-jdlens-desktop-session':token},body:JSON.stringify(request),...(signal?{signal}:{})});
function events(text){return text.split(/\r?\n\r?\n/u).filter(Boolean).map(frame=>JSON.parse(frame.split(/\r?\n/u).find(line=>line.startsWith('data: ')).slice(6)));}
const results=[];
try{
  assert.equal(app.server.listening,false,'Fastify must not expose another listener');
  for(const [scenario,error] of [['success',undefined],['key-invalid','AI_KEY_INVALID'],['timeout','TIMEOUT'],['disconnect','PROVIDER_UNAVAILABLE'],['unsupported-fact','PARSE_AI_OUTPUT_INVALID']]){
    mode=scenario;
    const response=await post(scenario==='key-invalid'?'synthetic-wrong-key':undefined),frames=events(await response.text());
    assert.equal(frames[0].type,'started');assert.equal(frames.filter(frame=>['failed','completed'].includes(frame.type)).length,1);
    frames.forEach((frame,index)=>{assert.equal(frame.sequence,index);assert.equal(frame.requestId,response.headers.get('x-request-id'));assert.equal(frame.capability,'API-12');});
    assert.equal(frames.at(-1).type,error?'failed':'completed');
    if(error)assert.equal(frames.at(-1).error.code,error);
    results.push({scenario,terminal:frames.at(-1).type,...(error?{error}:{}),frames:frames.length});
  }
  mode='cancel-late';const controller=new AbortController(),response=await post(undefined,controller.signal),reader=response.body.getReader();
  const first=await reader.read();assert.equal(first.done,false);controller.abort();
  await assert.rejects(reader.read());await delay(500);assert.equal(aborted,1);
  mode='success';const fresh=events(await(await post()).text());assert.equal(fresh.at(-1).type,'completed');
  results.push({scenario:'cancel-late',client:'aborted',providerObservedAbort:aborted,freshRequest:'completed'});
  const receipt={gate:'synthetic-provider-di-over-real-staged-api-and-gateway',root,results,calls,paidProvider:'NOT RUN',installedExeUi:'NOT RUN by this command',transport:'synthetic Provider DI; no live Provider transport or SSRF exception'};
  await mkdir(join(desktop,'.test-profiles'),{recursive:true});await writeFile(join(desktop,'.test-profiles/provider-harness-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt));
}finally{
  app.beginShutdown();app.abortInFlight();gateway.closeAllConnections();await new Promise(resolve_=>gateway.close(resolve_));await app.close();
}
