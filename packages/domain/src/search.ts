/**
 * Local full-text search (TRD §5.2 searchDocuments, M0 deferred item).
 *
 * Tokenizer: latin/digit runs become lowercase word tokens; CJK runs become
 * bigrams (single-character runs stay single). Query matching is an AND of
 * prefix matches, so a single CJK character matches any bigram starting with
 * it and latin prefixes match longer words.
 *
 * SEARCH_INDEX_VERSION is stored in the business DB meta store; when the
 * tokenizer or extraction rules change, bump it and the gateway rebuilds the
 * index from the authoritative entities (TRD §5.3: index is rebuildable).
 */

import type { EntityCollectionKey } from "./types.js";

export const SEARCH_INDEX_VERSION = "2";

const CJK_RE = /[㐀-䶿一-鿿豈-﫿]/;
const LATIN_RE = /[a-z0-9]/;

/** Tokenize free text into index tokens (deduplicated, order-free). */
export function tokenize(text: string): string[] {
  const tokens = new Set<string>();
  if (!text) return [];
  let latin = "";
  let cjk = "";
  const flushLatin = () => {
    // length-1 latin fragments ("c" from "C++") are too noisy to index.
    if (latin.length >= 2) tokens.add(latin);
    latin = "";
  };
  const flushCjk = () => {
    if (cjk.length === 1) {
      tokens.add(cjk);
    } else {
      for (let i = 0; i + 2 <= cjk.length; i += 1) {
        tokens.add(cjk.slice(i, i + 2));
      }
    }
    cjk = "";
  };
  for (const ch of text.toLowerCase()) {
    if (CJK_RE.test(ch)) {
      flushLatin();
      cjk += ch;
    } else if (LATIN_RE.test(ch)) {
      flushCjk();
      latin += ch;
    } else {
      flushLatin();
      flushCjk();
    }
  }
  flushLatin();
  flushCjk();
  return [...tokens];
}

/** Tokens of a user query; empty query yields []. */
export function queryTokens(query: string): string[] {
  return tokenize(query);
}

/** AND of prefix matches: every query token must prefix-match a doc token. */
export function documentMatches(docTokens: readonly string[], query: string): boolean {
  const wanted = queryTokens(query);
  if (wanted.length === 0) return false;
  return wanted.every((needle) => docTokens.some((token) => token.startsWith(needle)));
}

// ---------------------------------------------------------------------------
// Per-entity text extraction
// ---------------------------------------------------------------------------

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Collect searchable text from a resume-shaped `content` object. */
function contentTexts(content: unknown): string[] {
  const c = asRecord(content);
  if (!c) return [];
  const texts: string[] = [];
  const basics = asRecord(c.basics);
  if (basics) {
    texts.push(asString(basics.fullName), asString(basics.headline), asString(basics.summary));
    for (const link of asArray(basics.links)) {
      const l = asRecord(link);
      if (l) texts.push(asString(l.label));
    }
  }
  const entryKeys = ["work", "projects", "education", "skills", "certifications", "awards", "languages"];
  const readEntry = (entry: unknown) => {
    const e = asRecord(entry);
    if (!e) return;
    texts.push(asString(e.title), asString(e.subtitle));
    for (const bullet of asArray(e.bullets)) texts.push(asString(bullet));
    for (const keyword of asArray(e.keywords)) texts.push(asString(keyword));
  };
  for (const key of entryKeys) {
    for (const entry of asArray(c[key])) readEntry(entry);
  }
  for (const section of asArray(c.customSections)) {
    const s = asRecord(section);
    if (!s) continue;
    texts.push(asString(s.title));
    for (const item of asArray(s.items)) readEntry(item);
  }
  return texts;
}

/**
 * Extract the searchable text of an entity, per collection:
 * name / company / position / body text (TRD §6.4: 搜索覆盖名称、公司、
 * 岗位与正文). Unknown collections yield no tokens.
 */
export function extractSearchTexts(collection: EntityCollectionKey, entity: unknown): string[] {
  const e = asRecord(entity);
  if (!e) return [];
  switch (collection) {
    case "resumes":
      return [asString(e.name), ...asArray(e.targetRoles).map(asString), ...contentTexts(e.content)];
    case "resumeVariants":
      return [
        asString(e.name),
        asString(e.versionLabel),
        ...contentTexts(e.content),
      ];
    case "customResumes": {
      const direction = asRecord(e.direction);
      return [asString(e.name), asString(direction?.functionCategory), asString(direction?.role), asString(direction?.industry), ...contentTexts(e.content)];
    }
    case "jds":
      return [
        asString(e.title),
        asString(e.company),
        asString(e.location),
        asString(e.rawText),
      ];
    case "applications":
      return [asString(e.company), asString(e.position), asString(e.notes)];
    case "questions":
      return [asString(e.question), asString(e.answerOutline)];
    default:
      return [];
  }
}

/** Index tokens for one entity; empty when the collection is not searchable. */
export function buildSearchTokens(collection: EntityCollectionKey, entity: unknown): string[] {
  const tokens = new Set<string>();
  for (const text of extractSearchTexts(collection, entity)) {
    for (const token of tokenize(text)) tokens.add(token);
  }
  return [...tokens];
}
