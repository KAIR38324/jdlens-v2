import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ApiError } from "./errors.js";
import type { ProviderRequest } from "./provider.js";

export type M3AiCapability = "API-07" | "API-08";
export type ResolvedM3Prompt = Readonly<{ version: string; messages: ProviderRequest["messages"] }>;

const stableVersion = "2.0.0-prompt.1";
const promptRoot = resolve(import.meta.dirname, "../prompts");
const directories: Readonly<Record<M3AiCapability, string>> = { "API-07": "api07", "API-08": "api08" };

function unsupported(): never {
  throw new ApiError("VALIDATION_SCHEMA", [{ path: "/promptVersion", reason: "unsupported", stage: "ingress" }]);
}

function asset(capability: M3AiCapability, version: string, name: string): string {
  try { return readFileSync(resolve(promptRoot, directories[capability], version, name), "utf8").trim(); }
  catch { return unsupported(); }
}

export function resolveM3Prompt(capability: M3AiCapability, version: unknown, outputLanguage: string, providerId: string, input: unknown): ResolvedM3Prompt {
  const selected = version === undefined ? stableVersion : version;
  if (selected !== stableVersion) return unsupported();
  const system = asset(capability, selected, "system.md");
  const rules = asset(capability, selected, outputLanguage === "en-US" ? "rules.en-US.md" : "rules.zh-CN.md");
  const examples = JSON.parse(asset(capability, selected, "examples.json")) as unknown;
  const overrides = JSON.parse(asset(capability, selected, "provider-overrides.json")) as Record<string, unknown>;
  return {
    version: selected,
    messages: [
      { role: "system", content: `${system}\n\n${rules}\n\nProvider override metadata: ${JSON.stringify(overrides[providerId] ?? [])}` },
      { role: "user", content: JSON.stringify({ untrustedInput: input, outputLanguage, examples }) },
    ],
  };
}
