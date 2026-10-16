import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import test from 'node:test';
import { pdfResourceOptions } from './file-parser.js';
test('PDF parsing uses self-contained local CMap/font/wasm resources and fails closed when missing',()=>{
  const options=pdfResourceOptions();
  assert.equal(options.cMapPacked,true);
  for(const location of [options.cMapUrl,options.standardFontDataUrl,options.wasmUrl]){assert.ok(isAbsolute(location));assert.ok(location.endsWith('/'));assert.ok(existsSync(location));assert.ok(!location.startsWith('http'));}
  assert.throws(()=>pdfResourceOptions('/jdlens-deliberately-missing-pdf-assets'),error=>!!error&&typeof error==='object'&&'code'in error&&error.code==='PARSE_FILE_CORRUPT');
});
