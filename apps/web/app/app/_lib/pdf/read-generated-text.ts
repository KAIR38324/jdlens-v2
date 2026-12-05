/**
 * Read the text operations, in stream order, from JDLens's own PDF output.
 * The writer uses uncompressed page streams and a ToUnicode map for each
 * font. Uploaded PDFs use the separate document parser.
 */
const unreadablePdfText = () => new Error("无法读取当前 PDF 的文字层，请重新生成。");

export function readGeneratedPdfText(bytes: Uint8Array): string[] {
  const decode = new TextDecoder();
  const utf16be = new TextDecoder("utf-16be", { fatal: true, ignoreBOM: true });
  const trailer = decode.decode(bytes.subarray(Math.max(0, bytes.length - 128)));
  const xrefOffset = Number(trailer.match(/\nstartxref\n(\d+)\n%%EOF\n$/)?.[1]);
  if (!Number.isSafeInteger(xrefOffset) || xrefOffset <= 0 || xrefOffset >= bytes.length) {
    throw unreadablePdfText();
  }

  const xref = decode.decode(bytes.subarray(xrefOffset)).split("\n");
  const objectCount = Number(xref[1]?.match(/^0 (\d+)$/)?.[1]);
  const rootId = Number(trailer.match(/\/Root (\d+) 0 R/)?.[1]);
  const loadObject = (id: number) => {
    const start = Number(xref[id + 2]?.match(/^(\d{10}) 00000 n /)?.[1]);
    const end = id + 1 === objectCount ? xrefOffset : Number(xref[id + 3]?.match(/^(\d{10}) 00000 n /)?.[1]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start <= 0 || end <= start || end > xrefOffset) {
      throw unreadablePdfText();
    }
    return decode.decode(bytes.subarray(start, end));
  };
  const maps = new Map<number, Map<string, string>>();
  const loadFontMap = (fontId: number) => {
    const cached = maps.get(fontId);
    if (cached) return cached;
    const font = loadObject(fontId);
    const cmap = loadObject(Number(font.match(/\/ToUnicode (\d+) 0 R/)?.[1]));
    const mapping = new Map<string, string>();
    for (const [, entries] of cmap.matchAll(/\bbeginbfchar\s+([\s\S]*?)\bendbfchar/g)) {
      for (const [, cid, target] of (entries ?? "").matchAll(/<([\da-f]{4})>\s+<((?:[\da-f]{4})+)>/gi)) {
        const units = Uint8Array.from((target?.match(/.{2}/g) ?? []).map(unit => Number.parseInt(unit, 16)));
        try {
          mapping.set(cid!.toLowerCase(), utf16be.decode(units));
        } catch {
          throw unreadablePdfText();
        }
      }
    }
    maps.set(fontId, mapping);
    return mapping;
  };

  const catalog = loadObject(rootId);
  const pageTree = loadObject(Number(catalog.match(/\/Pages (\d+) 0 R/)?.[1]));
  const kids = pageTree.match(/\/Kids \[([^\]]*)\]/)?.[1] ?? "";
  const pages = Array.from(kids.matchAll(/(\d+) 0 R/g), match => Number(match[1]));
  if (pages.length === 0) throw new Error("当前 PDF 没有可读取的页面。");
  return pages.map(pageId => {
    const page = loadObject(pageId);
    const resources = page.match(/\/Font\s*<<([^>]*)>>/)?.[1] ?? "";
    const fonts = new Map(Array.from(resources.matchAll(/\/(F\d+) (\d+) 0 R/g), ([, tag, id]) => [tag, Number(id)]));
    const contents = loadObject(Number(page.match(/\/Contents (\d+) 0 R/)?.[1]));
    const stream = contents.match(/\nstream\n([\s\S]*?)\nendstream\nendobj\n$/)?.[1];
    if (stream === undefined) throw unreadablePdfText();
    const text: string[] = [];
    let mapping: Map<string, string> | undefined;
    for (const [, tag, hex] of stream.matchAll(/\/(F\d+) \S+ Tf|<([\da-f]+)> Tj/gi)) {
      if (tag) {
        const fontId = fonts.get(tag);
        if (fontId === undefined) throw unreadablePdfText();
        mapping = loadFontMap(fontId);
        continue;
      }
      if (!hex || hex.length % 4 !== 0) throw unreadablePdfText();
      let line = "";
      for (const code of hex.match(/.{4}/g) ?? []) {
        if (mapping) {
          const value = mapping.get(code.toLowerCase());
          if (value === undefined) throw unreadablePdfText();
          line += value;
        } else {
          const cid = Number.parseInt(code, 16);
          if (cid >= 0xd800 && cid <= 0xdfff) throw unreadablePdfText();
          line += String.fromCharCode(cid);
        }
      }
      text.push(line);
    }
    return text.join("\n");
  });
}
