import assert from 'node:assert/strict';
import test from 'node:test';
import { externalLinkRequest } from '../external-link.js';
test('programmatic new windows cannot open externally without an affirmative main-process confirmation',async()=>{
  const opened:string[]=[];let confirm!: (value:boolean)=>void;let prompts=0;
  const request=externalLinkRequest(()=>{prompts++;return new Promise<boolean>(r=>confirm=r);},async value=>{opened.push(value);});
  const pending=request('https://example.invalid/private?marker=synthetic');assert.equal(opened.length,0);
  await request('https://example.invalid/second');assert.equal(prompts,1);
  confirm(false);await pending;assert.equal(opened.length,0);
  const accepted=request('https://example.invalid/help');confirm(true);await accepted;assert.deepEqual(opened,['https://example.invalid/help']);
  for(const url of ['javascript:alert(1)','https://user:secret@example.invalid/','http://example.invalid/','https://example.invalid/'+ 'a'.repeat(2050)])await request(url);
  assert.equal(opened.length,1);assert.equal(prompts,2);
});
