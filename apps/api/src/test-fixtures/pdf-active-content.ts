import { deflateSync } from "node:zlib";

export type ActivePdfFixtureName = "javascript" | "hex-escaped-javascript" | "launch-open-action" | "embedded-file" | "indirect-javascript" | "page-javascript";
export type CompressedObjectStreamFixtureName = "benign-compressed-object-stream" | "launch-compressed-object-stream" | "javascript-compressed-object-stream" | "attachment-compressed-object-stream" | "benign-escaped-objstm" | "launch-escaped-objstm" | "javascript-escaped-key" | "launch-double-escaped" | "launch-comment-whitespace" | "launch-escaped-filter" | "benign-literal-launch" | "benign-comment-javascript" | "launch-escaped-action" | "stream-desync-before-objstm" | "stream-desync-percent" | "stream-desync-obj" | "stream-desync-objstm" | "stream-desync-flate-delimiter" | "multiple-object-streams-malicious-last" | "benign-binary-stream-and-objstm";

type PdfVariant = Readonly<{
  catalogExtra?: string;
  pageExtra?: string;
  objects: readonly string[];
}>;

const variants: Readonly<Record<ActivePdfFixtureName, PdfVariant>> = {
  javascript: {
    catalogExtra: "/Names << /JavaScript << /Names [(DocJS) 6 0 R] >> >>",
    objects: ["<< /S /JavaScript /JS (app.alert\\(1\\)) >>"],
  },
  "hex-escaped-javascript": {
    catalogExtra: "/Names << /Java#53cript << /Names [(HexJS) 6 0 R] >> >>",
    objects: ["<< /S /Java#53cript /JS (app.alert\\(2\\)) >>"],
  },
  "launch-open-action": {
    catalogExtra: "/OpenAction 6 0 R",
    objects: ["<< /S /Launch /F (synthetic.exe) >>"],
  },
  "embedded-file": {
    catalogExtra: "/Names << /EmbeddedFiles << /Names [(payload.txt) 7 0 R] >> >>",
    objects: [
      pdfStream("payload", "/Type /EmbeddedFile"),
      "<< /Type /Filespec /F (payload.txt) /EF << /F 6 0 R >> >>",
    ],
  },
  "indirect-javascript": {
    catalogExtra: "/Names << /JavaScript << /Names [(IndirectJS) 6 0 R] >> >>",
    objects: [
      "<< /S /JavaScript /JS 7 0 R >>",
      pdfStream("app.alert(3)"),
    ],
  },
  "page-javascript": {
    pageExtra: "/AA << /O 6 0 R >>",
    objects: ["<< /S /JavaScript /JS (app.alert\\(4\\)) >>"],
  },
};

function pdfObject(id: number, body: string): string {
  return `${id} 0 obj\n${body}\nendobj\n`;
}

function pdfStream(body: string, dictionary = ""): string {
  return `<< ${dictionary} /Length ${Buffer.byteLength(body, "latin1")} >>\nstream\n${body}\nendstream`;
}

export function activePdfFixture(name: ActivePdfFixtureName): Buffer {
  const variant = variants[name];
  const objects = [
    `<< /Type /Catalog /Pages 2 0 R ${variant.catalogExtra ?? ""} >>`,
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R ${variant.pageExtra ?? ""} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    pdfStream("BT /F1 12 Tf 72 720 Td (Safe resume text) Tj ET"),
    ...variant.objects,
  ];
  let pdf = "%PDF-1.7\n";
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += pdfObject(index + 1, objects[index]!);
  }
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

function objectStream(objects: readonly [number, string][]): { dictionary: string; bytes: Buffer; first: number } {
  const bodies = objects.map(([, body]) => body);
  const offsets: number[] = [];
  let position = 0;
  for (const body of bodies) { offsets.push(position); position += Buffer.byteLength(body, "latin1"); }
  const header = objects.flatMap(([id], index) => [String(id), String(offsets[index]!)]).join(" ").concat(" ");
  const compressed = deflateSync(Buffer.from(`${header}${bodies.join("")}`, "latin1"));
  return { dictionary: `<< /Type /ObjStm /N ${objects.length} /First ${Buffer.byteLength(header, "latin1")} /Filter /FlateDecode /Length ${compressed.length} >>`, bytes: compressed, first: Buffer.byteLength(header, "latin1") };
}

/** A PDF 1.7 xref stream whose catalog is compressed in a Flate ObjStm. */
export function compressedObjectStreamPdfFixture(name: CompressedObjectStreamFixtureName): Buffer {
  if (name === "multiple-object-streams-malicious-last") return multipleObjectStreamsMaliciousLast();
  const benign = name.startsWith("benign-");
  const javascript = name === "javascript-compressed-object-stream" || name === "javascript-escaped-key";
  const attachment = name === "attachment-compressed-object-stream";
  const action = name === "launch-escaped-action" ? "<< /S /La#75nch /F (synthetic.exe) >>" : !benign && !javascript && !attachment ? "<< /S /Launch /F (synthetic.exe) >>"
    : javascript ? "<< /S /JavaScript /JS (app.alert\\(1\\)) >>" : attachment ? "<< /Type /Filespec /F (payload.txt) /EF << /F 7 0 R >> >>" : "";
  const catalog = benign ? `<< /Type /Catalog /Pages 2 0 R ${name === "benign-literal-launch" ? "/ViewerPreferences (documentation mentions /Launch)" : name === "benign-comment-javascript" ? "% /JavaScript in comment\n" : ""} >>`
    : name === "attachment-compressed-object-stream" ? "<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [(payload.txt) 6 0 R] >> >> >>"
      : "<< /Type /Catalog /Pages 2 0 R /OpenAction 6 0 R >>";
  const compressed = objectStream(benign ? [[1, catalog]] : [[1, catalog], [6, action]]);
  const typeName = name === "benign-escaped-objstm" || name === "launch-escaped-objstm" || name === "launch-double-escaped" ? "/Obj#53tm" : "/ObjStm";
  const typeKey = name === "javascript-escaped-key" || name === "launch-double-escaped" ? "/Ty#70e" : "/Type";
  const filter = name === "launch-escaped-filter" ? "/Fl#61teDecode" : "/FlateDecode";
  const dictionarySeparator = name === "launch-comment-whitespace" ? "%comment\n" : " ";
  compressed.dictionary = `<< ${typeKey}${dictionarySeparator}${typeName} /N ${benign ? 1 : 2} /First ${compressed.first} /Filter ${filter} /Length ${compressed.bytes.length} >>`;
  const direct = new Map<number, string>([
    [2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"],
    [4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"],
    [5, pdfStream("BT /F1 12 Tf 72 720 Td (Compressed object stream resume text) Tj ET")],
    [7, pdfStream("attachment payload", "/Type /EmbeddedFile")],
  ]);
  let pdf = "%PDF-1.7\n";
  const prelude = unreferencedStreamPrelude(name);
  if (prelude) pdf += pdfObject(10, prelude);
  const offsets = new Map<number, number>();
  for (const id of [2, 3, 4, 5]) { offsets.set(id, Buffer.byteLength(pdf, "latin1")); pdf += pdfObject(id, direct.get(id)!); }
  offsets.set(9, Buffer.byteLength(pdf, "latin1"));
  pdf += pdfObject(9, `${compressed.dictionary}\nstream\n${compressed.bytes.toString("latin1")}\nendstream`);
  if (name === "attachment-compressed-object-stream") { offsets.set(7, Buffer.byteLength(pdf, "latin1")); pdf += pdfObject(7, direct.get(7)!); }
  const xrefId = 8;
  offsets.set(xrefId, Buffer.byteLength(pdf, "latin1"));
  const rows: Buffer[] = [];
  const compressedIds = benign ? new Map([[1, 0]]) : new Map([[1, 0], [6, 1]]);
  for (let id = 0; id < 10; id += 1) {
    if (id === 0) rows.push(Buffer.from([0, 0, 0, 0, 0, 255, 255]));
    else if (compressedIds.has(id)) { const row = Buffer.alloc(7); row[0] = 2; row.writeUInt32BE(9, 1); row.writeUInt16BE(compressedIds.get(id)!, 5); rows.push(row); }
    else if (!offsets.has(id)) rows.push(Buffer.from([0, 0, 0, 0, 0, 0, 0]));
    else { const row = Buffer.alloc(7); row[0] = 1; row.writeUInt32BE(offsets.get(id)!, 1); rows.push(row); }
  }
  const xref = Buffer.concat(rows);
  pdf += `${xrefId} 0 obj\n<< /Type /XRef /Size 10 /Root 1 0 R /W [1 4 2] /Index [0 10] /Length ${xref.length} >>\nstream\n${xref.toString("latin1")}\nendstream\nendobj\nstartxref\n${offsets.get(xrefId)}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

/** Deliberately unreferenced streams exercise stream-boundary handling before ObjStm parsing. */
function unreferencedStreamPrelude(name: CompressedObjectStreamFixtureName): string | null {
  const literalPayloads: Partial<Record<CompressedObjectStreamFixtureName, Buffer>> = {
    "stream-desync-before-objstm": Buffer.from("(", "latin1"),
    "stream-desync-percent": Buffer.from("%", "latin1"),
    "stream-desync-obj": Buffer.from("obj", "latin1"),
    "stream-desync-objstm": Buffer.from("/Type /ObjStm", "latin1"),
    "benign-binary-stream-and-objstm": Buffer.from([0, 40, 37, 47, 255, 128]),
  };
  if (name === "stream-desync-flate-delimiter") {
    const payload = deflateSync(Buffer.from("random delimiter payload: ()<>[]/% /Type /ObjStm", "latin1"));
    return `<< /Filter /FlateDecode /Length ${payload.length} >>\nstream\n${payload.toString("latin1")}\nendstream`;
  }
  const payload = literalPayloads[name];
  return payload ? `<< /Length ${payload.length} >>\nstream\n${payload.toString("latin1")}\nendstream` : null;
}

/** Two xref-addressed ObjStm objects: only the last contains the catalog and Launch action. */
function multipleObjectStreamsMaliciousLast(): Buffer {
  const harmless = objectStream([[11, "<< /Producer (benign object stream) >>"]]);
  const malicious = objectStream([[1, "<< /Type /Catalog /Pages 2 0 R /OpenAction 6 0 R >>"], [6, "<< /S /Launch /F (synthetic.exe) >>"]]);
  const direct = new Map<number, string>([
    [2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"],
    [4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"],
    [5, pdfStream("BT /F1 12 Tf 72 720 Td (Compressed object stream resume text) Tj ET")],
  ]);
  let pdf = "%PDF-1.7\n";
  const offsets = new Map<number, number>();
  for (const id of [2, 3, 4, 5]) { offsets.set(id, Buffer.byteLength(pdf, "latin1")); pdf += pdfObject(id, direct.get(id)!); }
  for (const [id, stream] of [[9, harmless], [10, malicious]] as const) {
    offsets.set(id, Buffer.byteLength(pdf, "latin1"));
    pdf += pdfObject(id, `${stream.dictionary}\nstream\n${stream.bytes.toString("latin1")}\nendstream`);
  }
  const xrefId = 8; offsets.set(xrefId, Buffer.byteLength(pdf, "latin1"));
  const compressed = new Map([[1, [10, 0]], [6, [10, 1]], [11, [9, 0]]]);
  const rows: Buffer[] = [];
  for (let id = 0; id < 12; id += 1) {
    if (id === 0) rows.push(Buffer.from([0, 0, 0, 0, 0, 255, 255]));
    else if (compressed.has(id)) { const row = Buffer.alloc(7); const [streamId, index] = compressed.get(id)!; row[0] = 2; row.writeUInt32BE(streamId!, 1); row.writeUInt16BE(index!, 5); rows.push(row); }
    else if (!offsets.has(id)) rows.push(Buffer.alloc(7));
    else { const row = Buffer.alloc(7); row[0] = 1; row.writeUInt32BE(offsets.get(id)!, 1); rows.push(row); }
  }
  const xref = Buffer.concat(rows);
  pdf += pdfObject(xrefId, `<< /Type /XRef /Size 12 /Root 1 0 R /W [1 4 2] /Index [0 12] /Length ${xref.length} >>\nstream\n${xref.toString("latin1")}\nendstream`);
  pdf += `startxref\n${offsets.get(xrefId)}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
