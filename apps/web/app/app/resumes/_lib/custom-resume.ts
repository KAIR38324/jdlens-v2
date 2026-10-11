import { validateVersionedSchema } from "@jdlens/contract-client";
import type { CustomResume } from "@jdlens/contract-client/generated/current";

export function checkedCustomResume(value: unknown): CustomResume {
  if (!validateVersionedSchema("2.1.0", "CustomResume", value).valid) throw new Error("自定义简历未通过正式 2.1 校验");
  return structuredClone(value) as CustomResume;
}
