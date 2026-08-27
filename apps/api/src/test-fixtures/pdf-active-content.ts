export type ActivePdfFixtureName = "javascript" | "hex-escaped-javascript" | "launch-open-action" | "embedded-file" | "indirect-javascript" | "page-javascript";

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
