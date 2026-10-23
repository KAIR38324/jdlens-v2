import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import { parseResumeFile } from './file-parser.js';

type Block = { blockId: string; blockIndex: number; pageNumber: number; text: string; bbox: { x: number; y: number; width: number; height: number } | null };
async function glyphPdf() {
  const doc = await PDFDocument.create();
  const fonts = await Promise.all([doc.embedFont(StandardFonts.Helvetica), doc.embedFont(StandardFonts.HelveticaBold)]);
  const page = doc.addPage([600, 800]);
  const line = (text: string, x: number, y: number) => {
    for (const [i, char] of [...text].entries()) {
      const font = fonts[i % 2]!;
      page.drawText(char, { x, y, size: 10, font });
      x += font.widthOfTextAtSize(char, 10);
    }
  };
  line('Alex Example', 30, 750);
  line('Built APIs in 2025: improved 40%.', 30, 730);
  line('Left column', 30, 710);
  line('Right column', 350, 710);
  page.drawText('Rotated', { x: 500, y: 500, size: 10, font: fonts[0], rotate: degrees(90) });
  doc.addPage([600, 800]).drawText('Page two', { x: 30, y: 750, size: 10, font: fonts[0] });
  return Buffer.from(await doc.save());
}
async function parse(preserveCoordinates: boolean) {
  return await parseResumeFile({ fileName: 'synthetic-glyphs.pdf', mediaType: 'application/pdf', bytes: await glyphPdf(), options: { preserveCoordinates }, signal: new AbortController().signal }) as { blocks: Block[]; pageCount: number; warnings: Array<{code: string}> };
}
test('per-glyph PDF reconstructs intact lines, names, years and percentages before AI', async () => {
  const result = await parse(true);
  assert.deepEqual(result.blocks.map(b => b.text), ['Alex Example', 'Built APIs in 2025: improved 40%.', 'Left column', 'Right column', 'Rotated', 'Page two']);
  assert.deepEqual(result.blocks.map(b => b.blockIndex), [0,1,2,3,4,5]);
  assert.equal(new Set(result.blocks.map(b => b.blockId)).size, 6);
  assert.deepEqual(result.blocks.map(b => b.pageNumber), [1,1,1,1,1,2]);
  assert.equal(result.blocks[0]!.bbox!.x, 30);
  assert.ok(result.blocks[0]!.bbox!.width > 55);
});
test('disabling output coordinates still coalesces glyphs without crossing columns or pages', async () => {
  const result = await parse(false);
  assert.deepEqual(result.blocks.map(b => b.text), ['Alex Example', 'Built APIs in 2025: improved 40%.', 'Left column', 'Right column', 'Rotated', 'Page two']);
  assert.ok(result.blocks.every(b => b.bbox === null));
  assert.ok(result.warnings.some(w => w.code === 'PARSE_FILE_ORDER_UNCERTAIN'));
});

test('small baseline shifts cannot accumulate into one false line and merged boxes cover every glyph', async () => {
  const doc = await PDFDocument.create();
  const fonts = await Promise.all([doc.embedFont(StandardFonts.Helvetica), doc.embedFont(StandardFonts.HelveticaBold)]);
  const page = doc.addPage([600, 800]);
  const text = 'ABCDEFGHIJKLMNO';
  const glyphs: Array<{char: string; x: number; y: number; width: number}> = [];
  let x = 30;
  for (const [i, char] of [...text].entries()) {
    const font = fonts[i % 2]!;
    const width = font.widthOfTextAtSize(char, 10);
    const y = 700 + i * 0.8;
    glyphs.push({ char, x, y, width });
    page.drawText(char, { x, y, size: 10, font });
    x += width;
  }
  const result = await parseResumeFile({ fileName: 'synthetic-baselines.pdf', mediaType: 'application/pdf', bytes: Buffer.from(await doc.save()), signal: new AbortController().signal }) as {blocks: Block[]};
  assert.equal(result.blocks.map(b=>b.text).join(''), text);
  assert.ok(result.blocks.length > 1, 'adjacent tolerance must not accumulate across baselines');
  for (const glyph of glyphs) {
    const box = result.blocks.find(b=>b.text.includes(glyph.char))!.bbox!;
    assert.ok(box.x <= glyph.x + 0.001 && box.y <= glyph.y + 0.001);
    assert.ok(box.x + box.width >= glyph.x + glyph.width - 0.001);
    assert.ok(box.y + box.height >= glyph.y + 10 - 0.001);
  }
});
