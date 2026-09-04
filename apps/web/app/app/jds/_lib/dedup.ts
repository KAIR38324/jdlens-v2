/**
 * JD duplicate detection glue (F07-AC03): exact duplicate URLs via the frozen
 * `sourceUrlHash` index, near-duplicate bodies via the domain Dice similarity.
 * Pure glue over the gateway — UI decides merge/copy/cancel, never auto-merge.
 */
import type { JD } from "@jdlens/contract-client/generated";
import {
  JD_TEXT_SIMILARITY_THRESHOLD,
  jdSourceUrlHash,
  jdTextSimilarity,
} from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";

export interface JdDuplicateMatch {
  jd: JD;
  reason: "same-url" | "similar-text";
  /** Dice score for similar-text matches; null for exact URL matches. */
  score: number | null;
}

export interface JdDuplicateCandidate {
  /** Final/canonical URL of the draft (url path only). */
  sourceUrl?: string | null;
  /** Draft body text. */
  rawText?: string;
}

/**
 * Finds existing JDs that collide with a creation draft. URL matches win over
 * text matches for the same entity; the creating entity itself is excluded.
 */
export async function findJdDuplicates(
  gateway: BusinessGateway,
  candidate: JdDuplicateCandidate,
  excludeId?: string,
): Promise<JdDuplicateMatch[]> {
  const matches = new Map<string, JdDuplicateMatch>();

  const hash = jdSourceUrlHash({ sourceUrl: candidate.sourceUrl ?? null });
  if (hash !== "") {
    const hits = await gateway.whereEquals("jds", "sourceUrlHash", hash);
    for (const jd of hits as unknown as JD[]) {
      if (jd.meta.id === excludeId) continue;
      matches.set(jd.meta.id, { jd, reason: "same-url", score: null });
    }
  }

  const rawText = candidate.rawText?.trim() ?? "";
  if (rawText.length > 0) {
    const all = await gateway.list("jds");
    for (const jd of all as unknown as JD[]) {
      if (jd.meta.id === excludeId || matches.has(jd.meta.id)) continue;
      const score = jdTextSimilarity(rawText, jd.rawText);
      if (score >= JD_TEXT_SIMILARITY_THRESHOLD) {
        matches.set(jd.meta.id, { jd, reason: "similar-text", score });
      }
    }
  }

  // URL matches first, then by descending similarity; deterministic tie-break.
  return [...matches.values()].sort((a, b) => {
    if (a.reason !== b.reason) return a.reason === "same-url" ? -1 : 1;
    if (a.score !== b.score) return (b.score ?? 0) - (a.score ?? 0);
    return a.jd.meta.id < b.jd.meta.id ? -1 : 1;
  });
}
