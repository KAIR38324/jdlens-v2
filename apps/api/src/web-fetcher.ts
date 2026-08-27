import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";
import * as cheerio from "cheerio";
import { Agent, request as undiciRequest } from "undici";
import { ApiError } from "./errors.js";
import { normalizeUrl, resolveUrlTarget, type LookupAll } from "./net-safety.js";

const MAX_REDIRECTS = 5;
const MAX_HEADER_BYTES = 32 * 1024;
const MAX_COMPRESSED_BYTES = 2 * 1024 * 1024;
const MAX_DECOMPRESSED_BYTES = 2 * 1024 * 1024;
const CONNECT_TIMEOUT_MS = 5_000;
const HEADERS_TIMEOUT_MS = 8_000;
const BODY_TIMEOUT_MS = 15_000;
const MAX_TEXT_CHARACTERS = 200_000;
const MAX_TITLE_CHARACTERS = 300;

export type SafeWebFetcherOptions = Readonly<{
  lookupAll?: LookupAll;
  allowDevelopmentLoopbackHttp?: boolean;
  now?: () => Date;
}>;

function redactedUrl(url: URL): URL {
  const result = new URL(url.href);
  for (const name of [...result.searchParams.keys()]) {
    if (/^(?:utm_.+|fbclid|gclid|mc_.+|ref|source)$/iu.test(name)) result.searchParams.delete(name);
  }
  result.hash = "";
  return result;
}

async function readBody(body: AsyncIterable<Uint8Array>, limit: number, signal: AbortSignal): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of body) {
    if (signal.aborted) throw new ApiError("TIMEOUT");
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > limit) throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE", [{ path: null, reason: "compressedBody", limit, stage: "upstream" }]);
    chunks.push(buffer);
  }
  return Buffer.concat(chunks, size);
}

function decompress(bytes: Buffer, encoding: string | undefined): Buffer {
  try {
    const normalized = encoding?.trim().toLowerCase();
    const options = { maxOutputLength: MAX_DECOMPRESSED_BYTES + 1 };
    const output = normalized === "gzip" ? gunzipSync(bytes, options)
      : normalized === "deflate" ? inflateSync(bytes, options)
        : normalized === "br" ? brotliDecompressSync(bytes, options)
          : normalized && normalized !== "identity" ? (() => { throw new ApiError("PARSE_URL_FETCH_FAILED"); })()
            : bytes;
    if (output.length > MAX_DECOMPRESSED_BYTES) throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE", [{ path: null, reason: "decompressedBody", limit: MAX_DECOMPRESSED_BYTES, stage: "upstream" }]);
    return output;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof RangeError) throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE", [{ path: null, reason: "decompressedBody", limit: MAX_DECOMPRESSED_BYTES, stage: "upstream" }]);
    throw new ApiError("PARSE_URL_FETCH_FAILED");
  }
}

function headerSize(headers: Record<string, string | string[] | undefined>): number {
  return Object.entries(headers).reduce((total, [name, value]) => total + Buffer.byteLength(name) + Buffer.byteLength(Array.isArray(value) ? value.join(",") : value ?? ""), 0);
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\u00a0/gu, " ").replace(/[ \t]+/gu, " ").replace(/\n[ \t]+/gu, "\n").replace(/\n{3,}/gu, "\n\n").trim();
}

function characterLength(text: string): number {
  return Array.from(text).length;
}

function safeCanonical(raw: string | undefined, finalUrl: URL): string | null {
  if (!raw) return null;
  try {
    const candidate = new URL(raw, finalUrl);
    if (candidate.origin !== finalUrl.origin || !["http:", "https:"].includes(candidate.protocol) || candidate.username || candidate.password) return null;
    return redactedUrl(candidate).href;
  } catch {
    return null;
  }
}

function extractHtml(html: string, finalUrl: URL): { text: string; titleCandidates: string[]; canonicalUrl: string | null; lowConfidence: boolean; metadataDropped: boolean } {
  const $ = cheerio.load(html, { xmlMode: false });
  $("script,style,noscript,template,iframe,object,embed,svg,canvas,form,nav,aside,footer,header,[hidden],[aria-hidden='true']").remove();
  $("[style]").filter((_index, element) => /(?:display\s*:\s*none|visibility\s*:\s*hidden)/iu.test($(element).attr("style") ?? "")).remove();
  const normalizedTitles = [$("h1").first().text(), $("title").text(), $("meta[property='og:title']").attr("content") ?? ""]
    .map(normalizeWhitespace).filter((value, index, all) => value.length > 0 && all.indexOf(value) === index);
  const titleCandidates = normalizedTitles.filter((value) => characterLength(value) <= MAX_TITLE_CHARACTERS).slice(0, 20);
  const parts: string[] = [];
  $("main h1,main h2,main h3,main h4,main p,main li,article h1,article h2,article h3,article h4,article p,article li,body h1,body h2,body h3,body h4,body p,body li").each((_index, element) => {
    const value = normalizeWhitespace($(element).text());
    if (value && parts.at(-1) !== value) parts.push(value);
  });
  let text = normalizeWhitespace(parts.join("\n"));
  if (!text) text = normalizeWhitespace($("body").text());
  const canonical = $("link[rel~='canonical']").first().attr("href");
  return { text, titleCandidates, canonicalUrl: safeCanonical(canonical, finalUrl), lowConfidence: parts.length < 2, metadataDropped: titleCandidates.length !== normalizedTitles.length };
}

function looksLikeLoginWall(text: string, html: string): boolean {
  const signals = [/(?:登录|登入|sign\s*in|log\s*in)/iu, /(?:验证码|captcha)/iu, /type\s*=\s*["']password["']/iu];
  return signals.filter((pattern) => pattern.test(`${text}\n${html}`)).length >= 2 || (text.length < 80 && signals.some((pattern) => pattern.test(html)));
}

export class SafeWebFetcher {
  constructor(private readonly options: SafeWebFetcherOptions = {}) {}

  async fetch(rawUrl: string, signal: AbortSignal): Promise<unknown> {
    let current = rawUrl;
    const requested = redactedUrl(normalizeUrl(rawUrl, {
      purpose: "fetch",
      allowDevelopmentLoopbackHttp: this.options.allowDevelopmentLoopbackHttp ?? false,
      allowIpLiteral: this.options.allowDevelopmentLoopbackHttp ?? false,
    }));
    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
      let target;
      try {
        target = await resolveUrlTarget(current, {
          purpose: "fetch",
          allowDevelopmentLoopbackHttp: this.options.allowDevelopmentLoopbackHttp ?? false,
          allowIpLiteral: this.options.allowDevelopmentLoopbackHttp ?? false,
        }, this.options.lookupAll, signal);
      } catch (error) {
        if (redirects > 0 && error instanceof ApiError && error.code.startsWith("SECURITY_")) throw new ApiError("SECURITY_REDIRECT_BLOCKED");
        throw error;
      }
      const dispatcher = new Agent({
        connectTimeout: CONNECT_TIMEOUT_MS,
        connect: {
          lookup(hostname, lookupOptions, callback) {
            if (hostname !== target.url.hostname) { callback(new Error("Unexpected fetch hostname"), "", 4); return; }
            if (lookupOptions.all) callback(null, [{ address: target.selected.address, family: target.selected.family }]);
            else callback(null, target.selected.address, target.selected.family);
          },
        },
      });
      let response: Awaited<ReturnType<typeof undiciRequest>> | undefined;
      try {
        response = await undiciRequest(target.url, {
          method: "GET", dispatcher, signal, maxRedirections: 0,
          headersTimeout: HEADERS_TIMEOUT_MS, bodyTimeout: BODY_TIMEOUT_MS,
          headers: { accept: "text/html,application/xhtml+xml,text/plain;q=0.9", "accept-encoding": "gzip, deflate, br", "user-agent": "JDLens/2.0 (+stateless fetch)" },
        });
        if (headerSize(response.headers) > MAX_HEADER_BYTES) throw new ApiError("PARSE_URL_FETCH_FAILED");
        const status = response.statusCode;
        if ([301, 302, 303, 307, 308].includes(status)) {
          const location = response.headers.location;
          await response.body.dump();
          if (redirects >= MAX_REDIRECTS || typeof location !== "string") throw new ApiError("SECURITY_REDIRECT_BLOCKED");
          current = new URL(location, target.url).href;
          continue;
        }
        if (status < 200 || status >= 300) { await response.body.dump(); throw new ApiError("PARSE_URL_FETCH_FAILED"); }
        const declaredLength = Number(response.headers["content-length"] ?? 0);
        if (Number.isFinite(declaredLength) && declaredLength > MAX_COMPRESSED_BYTES) throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE");
        const compressed = await readBody(response.body, MAX_COMPRESSED_BYTES, signal);
        const decoded = decompress(compressed, typeof response.headers["content-encoding"] === "string" ? response.headers["content-encoding"] : undefined);
        const contentType = String(response.headers["content-type"] ?? "").split(";", 1)[0]!.trim().toLowerCase();
        if (!["text/html", "application/xhtml+xml", "text/plain"].includes(contentType)) throw new ApiError("PARSE_URL_FETCH_FAILED");
        const rawText = decoded.toString("utf8");
        const extracted = contentType === "text/plain"
          ? { text: normalizeWhitespace(rawText), titleCandidates: [] as string[], canonicalUrl: null, lowConfidence: false, metadataDropped: false }
          : extractHtml(rawText, target.url);
        if (!extracted.text || looksLikeLoginWall(extracted.text, rawText)) throw new ApiError("PARSE_URL_FETCH_FAILED");
        if (characterLength(extracted.text) > MAX_TEXT_CHARACTERS) {
          throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE", [{ path: "/text", reason: "maxLength", limit: MAX_TEXT_CHARACTERS, stage: "upstream" }]);
        }
        const warnings = [
          ...(extracted.lowConfidence ? [{ code: "FETCH_CONTENT_LOW_CONFIDENCE", message: "网页正文提取可信度较低，请与原页面核对", severity: "review_required", path: null, action: null }] : []),
          ...(extracted.metadataDropped ? [{ code: "NORMALIZATION_APPLIED", message: "超出契约长度的非必要标题元数据已丢弃", severity: "info", path: "/titleCandidates", action: null }] : []),
        ];
        return {
          requestedUrl: requested.href, finalUrl: redactedUrl(target.url).href, canonicalUrl: extracted.canonicalUrl,
          titleCandidates: extracted.titleCandidates, text: extracted.text, contentType,
          fetchedAt: (this.options.now?.() ?? new Date()).toISOString(), redirectCount: redirects, warnings,
        };
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (signal.aborted) throw new ApiError("TIMEOUT");
        throw new ApiError("PARSE_URL_FETCH_FAILED");
      } finally {
        if (response && !response.body.destroyed) await response.body.dump().catch(() => undefined);
        await dispatcher.close();
      }
    }
    throw new ApiError("SECURITY_REDIRECT_BLOCKED");
  }
}
