import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ApiError } from "./errors.js";
import type { ProviderRequest } from "./provider.js";

export type M2AiCapability = "API-04" | "API-06";
export type ResolvedM2Prompt = Readonly<{
  version: string;
  messages: ProviderRequest["messages"];
}>;

const stableVersion = "2.0.0-prompt.1";
const promptRoot = resolve(import.meta.dirname, "../prompts");
const directoryByCapability: Readonly<Record<M2AiCapability, string>> = { "API-04": "api04", "API-06": "api06" };
const schemaRoot = resolve(import.meta.dirname, "../../../packages/contracts/schemas/v2");
const markdownSceneVersion = '2.0.0-prompt.1+markdown.1';
let resumeSchemaContext: string | undefined;

export const resumeEvidenceInstructions = "Source-reference rules: prefer literal quote-only EvidenceRef and omit range. Copy itemId exactly from the chosen input block's blockId, not a draft item's ID or blockIndex. Copy quote verbatim from that one block, including whitespace; never join different blocks. A range is optional; if supplied its start/end must be zero-based Unicode code-point offsets (start inclusive, end exclusive) selecting exactly the quote. Do not guess offsets. Keep all supported facts unchanged.";

/** Supply the model with the frozen definitions; schema identifiers alone are not a shape. */
function resumeOutputSchemaContext(): string {
  if (resumeSchemaContext) return resumeSchemaContext;
  const schemas: Record<string, unknown> = {};
  const load = (name: string): void => {
    if (schemas[name]) return;
    const schema = JSON.parse(readFileSync(resolve(schemaRoot, `${name}.schema.json`), "utf8")) as Record<string, unknown>;
    schemas[name] = schema;
    const visit = (value: unknown): void => {
      if (!value || typeof value !== "object") return;
      const reference = (value as Record<string, unknown>).$ref;
      if (typeof reference === "string") {
        const match = /^https:\/\/schemas\.jdlens\.local\/v2\/([A-Za-z0-9]+)\.schema\.json$/u.exec(reference);
        if (!match?.[1]) throw new Error("Unavailable frozen response schema reference");
        load(match[1]);
      }
      for (const item of Object.values(value)) visit(item);
    };
    visit(schema);
  };
  load("ResumeStructureResult");
  const definitions = JSON.stringify({ rootSchema: "ResumeStructureResult", schemas }, (key, value: unknown) => key.startsWith("x-jdlens-") ? undefined : value);
  resumeSchemaContext = `Return only the ResumeStructureResult object, not an HTTP envelope. Resolve schema references using the following frozen definitions; never fetch their URLs.\n\n${definitions}`;
  return resumeSchemaContext;
}

function readAsset(capability: M2AiCapability, version: string, file: string): string {
  try {
    return readFileSync(resolve(promptRoot, directoryByCapability[capability], version, file), "utf8").trim();
  } catch {
    throw new ApiError("VALIDATION_SCHEMA", [{ path: "/promptVersion", reason: "unsupported", stage: "ingress" }]);
  }
}

export function resolveM2Prompt(
  capability: M2AiCapability,
  version: unknown,
  outputLanguage: string,
  providerId: string,
  input: unknown,
): ResolvedM2Prompt {
  const blocks = input !== null && typeof input === 'object' ? (input as Record<string, unknown>).blocks : undefined;
  const block = Array.isArray(blocks) && blocks.length === 1 ? blocks[0] as Record<string, unknown> | undefined : undefined;
  const markdownInput = capability === 'API-04' && block?.pageNumber === null && Array.isArray(block.styleHints) && block.styleHints.includes('source:markdown');
  const selected = version === undefined ? markdownInput ? markdownSceneVersion : stableVersion : version;
  if (selected !== stableVersion && !(markdownInput && selected === markdownSceneVersion)) throw new ApiError("VALIDATION_SCHEMA", [{ path: "/promptVersion", reason: "unsupported", stage: "ingress" }]);
  const system = readAsset(capability, stableVersion, "system.md");
  const rules = readAsset(capability, stableVersion, outputLanguage === "en-US" ? "rules.en-US.md" : "rules.zh-CN.md");
  const examples = JSON.parse(readAsset(capability, stableVersion, "examples.json")) as unknown;
  const overrides = JSON.parse(readAsset(capability, stableVersion, "provider-overrides.json")) as Record<string, unknown>;
  const markdown = selected === markdownSceneVersion;
  const scene = markdown ? readFileSync(resolve(promptRoot, 'api04/markdown-v1', outputLanguage === 'en-US' ? 'scene.en-US.md' : 'scene.zh-CN.md'), 'utf8').trim() : undefined;
  return {
    version: selected,
    messages: [
      { role: "system", content: [system, rules, ...(capability === "API-04" ? [resumeOutputSchemaContext(), resumeEvidenceInstructions] : []), ...(scene ? [scene] : []), `Provider override metadata: ${JSON.stringify(overrides[providerId] ?? [])}`].join("\n\n") },
      { role: "user", content: JSON.stringify({ untrustedInput: input, outputLanguage, examples }) },
    ],
  };
}
