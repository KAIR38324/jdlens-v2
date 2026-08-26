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
  const selected = version === undefined ? stableVersion : version;
  if (selected !== stableVersion) throw new ApiError("VALIDATION_SCHEMA", [{ path: "/promptVersion", reason: "unsupported", stage: "ingress" }]);
  const system = readAsset(capability, selected, "system.md");
  const rules = readAsset(capability, selected, outputLanguage === "en-US" ? "rules.en-US.md" : "rules.zh-CN.md");
  const examples = JSON.parse(readAsset(capability, selected, "examples.json")) as unknown;
  const overrides = JSON.parse(readAsset(capability, selected, "provider-overrides.json")) as Record<string, unknown>;
  return {
    version: selected,
    messages: [
      { role: "system", content: [system, rules, `Provider override metadata: ${JSON.stringify(overrides[providerId] ?? [])}`].join("\n\n") },
      { role: "user", content: JSON.stringify({ untrustedInput: input, outputLanguage, examples }) },
    ],
  };
}
