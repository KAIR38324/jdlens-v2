/**
 * F08 交接确认后的 JD 构建：与 domain 的 buildJdFromPaste 同一约定
 * （parseStatus=raw，用户在第二次确认页确认的标题/公司记为 source=user 证据），
 * 差异在 sourceType="extension"、sourceUrl/location 取自 CapturePayload。
 */
import { userEvidence } from "@jdlens/domain";
import type { CapturePayload, JD, JdFieldEvidence } from "@jdlens/contract-client/generated";

export interface BuildJdFromHandoffInput {
  id: string;
  now: string;
  payload: CapturePayload;
  /** 第二次确认页上用户确认（可能编辑过）的标题/公司。 */
  title: string;
  company: string;
}

export function buildJdFromHandoff(input: BuildJdFromHandoffInput): JD {
  const { payload } = input;
  const evidence: JdFieldEvidence[] = [];
  const title = input.title.trim();
  const company = input.company.trim();
  if (title) evidence.push(userEvidence("/title", title));
  if (company) evidence.push(userEvidence("/company", company));

  return {
    meta: {
      id: input.id,
      schemaVersion: "2.0.0",
      revision: 0,
      createdAt: input.now,
      updatedAt: input.now,
      archivedAt: null,
    },
    title: title || "未命名岗位",
    company: company || "未填写公司",
    location: payload.location,
    sourceUrl: payload.sourceUrl,
    sourceType: "extension",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: payload.rawText,
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence,
    parseStatus: "raw",
    confidence: 0,
    warnings: [],
  };
}
