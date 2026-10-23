import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import type { FileParseResult } from '@jdlens/contract-client/generated';
import { parseResumeFile } from './file-parser.js';
import { emptyResumeContent } from '@jdlens/domain';
import { AiM2Service } from './ai-m2.js';
import { ContractValidator } from './contracts.js';

async function parseObliqueDates(preserveCoordinates: boolean) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([600,800]);
  page.drawText('Alex Example', {x:30,y:750,size:10,font});
  page.drawText('Example University', {x:30,y:730,size:10,font});
  let x = 30;
  for (const char of '2023.09 - 2026.07') {
    page.drawText(char,{x,y:710,size:10,font,ySkew:degrees(17.75)});
    x += font.widthOfTextAtSize(char,10);
  }
  const parsed = await parseResumeFile({fileName:'synthetic-oblique-dates.pdf',mediaType:'application/pdf',bytes:Buffer.from(await doc.save()),options:{preserveCoordinates},signal:new AbortController().signal}) as FileParseResult;
  new ContractValidator().assert('API03SuccessResponse',{requestId:'33333333-3333-4333-8333-333333333333',data:parsed,warnings:parsed.warnings});
  return parsed;
}

test('a horizontal oblique font is joined into intact date text with or without coordinates', async () => {
  for (const preserve of [true,false]) {
    const parsed = await parseObliqueDates(preserve);
    assert.deepEqual(parsed.blocks.map(b=>b.text),['Alex Example','Example University','2023.09 - 2026.07']);
    assert.equal(parsed.blocks[2]!.bbox === null,!preserve);
  }
});

test('actual resume fact validation accepts years evidenced by coalesced oblique glyphs', async () => {
  const parsed = await parseObliqueDates(false);
  let generations = 0;
  const value = {
    draft:{...emptyResumeContent(),basics:{fullName:'Alex Example',summary:''},education:[{itemId:'11111111-1111-4111-8111-111111111111',title:'Example University',startDate:{year:2023,month:9},endDate:{year:2026,month:7},current:false,bullets:[],keywords:[],details:{}}]},
    fieldEvidence:[{entityType:'sourceText',entityId:'22222222-2222-4222-8222-222222222222',itemId:parsed.blocks[0]!.blockId,fieldPath:'/basics/fullName',quote:'Alex Example',range:null}],confidence:0.9,warnings:[],unclassifiedFragments:[],
  };
  new ContractValidator().assert('ResumeStructureResult',value);
  const service = new AiM2Service(new ContractValidator(),{generateJson:async()=>{generations++;return {value};}});
  await service.run('API-04',{provider:{providerId:'deepseek',model:'deepseek-flash'},outputLanguage:'zh-CN',input:{blocks:parsed.blocks}},'synthetic-key',new AbortController().signal);
  assert.equal(generations,1,'literal dates need no factual relaxation or second model call');
});
