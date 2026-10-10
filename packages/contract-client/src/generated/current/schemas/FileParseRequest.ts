/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Fixture representation of the multipart request. Real HTTP uses a binary file part; syntheticContent avoids committing very large or malicious binaries.
 */
export type FileParseRequest = {
  fileName: string;
  mediaType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  sizeBytes: number;
  contentBase64?: string;
  syntheticContent?: {
    kind: "size-boundary" | "encrypted" | "corrupt" | "scanned" | "mime-spoof" | "zip-bomb" | "unknown";
    sha256: string;
  };
  options?: FileParseOptions;
} & (
  | {
      contentBase64: unknown;
      [k: string]: unknown;
    }
  | {
      syntheticContent: unknown;
      [k: string]: unknown;
    }
);

export interface FileParseOptions {
  preserveCoordinates?: boolean;
  includeStyleHints?: boolean;
  languageHint?: "zh-CN" | "en-US" | "mixed" | "unknown";
}
