/**
 * Read the text operations, in stream order, from JDLens's own PDF output.
 * The writer uses uncompressed page streams and identity CIDs. Uploaded PDFs
 * use the separate document parser.
 */
export function readGeneratedPdfText(bytes: Uint8Array): string[] {
  const decode = new TextDecoder();
  const trailer = decode.decode(bytes.subarray(Math.max(0, bytes.length - 128)));
  const xrefOffset = Number(trailer.match(/\nstartxref\n(\d+)\n%%EOF\n$/)?.[1]);
  if (!Number.isSafeInteger(xrefOffset) || xrefOffset <= 0 || xrefOffset >= bytes.length) {
    throw new Error("无法读取当前 PDF 的文字层，请重新生成。");
  }

  const xref = decode.decode(bytes.subarray(xrefOffset)).split("\n");
  const objectCount = Number(xref[1]?.match(/^0 (\d+)$/)?.[1]);
  const rootId = Number(trailer.match(/\/Root (\d+) 0 R/)?.[1]);
  const loadObject = (id: number) => {
    const start = Number(xref[id + 2]?.match(/^(\d{10}) 00000 n /)?.[1]);
    const end = id + 1 === objectCount ? xrefOffset : Number(xref[id + 3]?.match(/^(\d{10}) 00000 n /)?.[1]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start <= 0 || end <= start || end > xrefOffset) {
      throw new Error("无法读取当前 PDF 的文字层，请重新生成。");
    }
    return decode.decode(bytes.subarray(start, end));
  };

  const catalog = loadObject(rootId);
  const pageTree = loadObject(Number(catalog.match(/\/Pages (\d+) 0 R/)?.[1]));
  const kids = pageTree.match(/\/Kids \[([^\]]*)\]/)?.[1] ?? "";
  const pages = Array.from(kids.matchAll(/(\d+) 0 R/g), match => Number(match[1]));
  if (pages.length === 0) throw new Error("当前 PDF 没有可读取的页面。");
  return pages.map(pageId => {
    const page = loadObject(pageId);
    const contents = loadObject(Number(page.match(/\/Contents (\d+) 0 R/)?.[1]));
    const stream = contents.match(/\nstream\n([\s\S]*?)\nendstream\nendobj\n$/)?.[1];
    if (stream === undefined) throw new Error("无法读取当前 PDF 的文字层，请重新生成。");
    return Array.from(stream.matchAll(/<([\dA-Fa-f]+)> Tj/g), ([, hex]) =>
      (hex?.match(/.{4}/g) ?? []).map(code => String.fromCodePoint(Number.parseInt(code, 16))).join(""),
    ).join("\n");
  });
}
