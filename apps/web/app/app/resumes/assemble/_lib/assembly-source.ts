import { validateVersionedSchema } from "@jdlens/contract-client";
import type { Resume } from "@jdlens/contract-client/generated/current";

export function assemblySource(value: unknown): Resume {
  const version = (value as { meta?: { schemaVersion?: string } } | null)?.meta?.schemaVersion;
  if (!version || !validateVersionedSchema(version, "Resume", value).valid) throw new Error("来源母版未通过对应版本校验");
  return structuredClone(value) as Resume;
}
