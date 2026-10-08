/** API-12 narrative facts are separate from the evidence authorizing a score. */
const numeric = /(?:[$¥￥]\s*)?\d+(?:[.,]\d+)*\s*(?:亿元|万元|人民币|美元|个百分点|个月|分钟|小时|秒|年|天|人|%|million|billion|years?|months?|minutes?|hours?|seconds?|people|employees?|percent|dollars?)?|[零〇一二两三四五六七八九十百千万亿]+\s*(?:亿元|万元|个月|分钟|小时|秒|年|天|人)|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:years?|months?|minutes?|hours?|seconds?|people|employees?)\b/giu;
const roles = /(?:高级|资深|首席|产品|项目|研发|软件|数据|算法|测试|运营|销售|人力资源|财务){0,4}(?:工程师|经理|总监|专家|顾问|架构师|分析师|设计师|科学家|研究员)|创始人|董事长|\b(?:CTO|CEO|CFO|COO|(?:chief|senior|principal|staff)\s+(?:technology\s+officer|executive\s+officer|engineer|manager|architect)|engineer|manager|director|founder)\b/giu;
const retrospective = /(?:曾|已经|担任|任职|就职|入职|毕业于|带领|创造|主导|完成了|实现了|开发了|上线了|你有.{0,40}(?:工作经历|工作经验|项目经历|项目经验)|你的.{0,24}(?:收入|任期|团队规模|工作年限)|(?:在|于|作为).{0,60}(?:的经历|的经验|任期))|\b(?:you (?:were|worked|led|managed|built|created|achieved)|your.{0,40}(?:tenure|team size|revenue|(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+years?)|(?:at|as|for).{0,60}(?:experience|tenure)|worked|served|graduated|founded|led|managed|built|created|achieved)\b/iu;
const advice = /^(?:建议|请|推荐|可以|尝试|下一步|补充|说明|解释|练习|准备|考虑|如何|怎样|是否|你(?:可以|应当|应该)|(?:please\s+)?(?:add|explain|describe|practice|rehearse|prepare|consider|try|clarify|include|how|what|could|can)\b|you\s+(?:should|can|could)\b)/iu;

function normalize(text: string): string {
  return text.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/gu, "").toLocaleLowerCase("en-US").replace(/\s+/gu, "");
}

function quantity(text: string): string {
  return normalize(text).replace(/minutes?|分钟/gu, "min").replace(/years?|年/gu, "year").replace(/months?|个月/gu, "month")
    .replace(/hours?|小时/gu, "hour").replace(/seconds?|秒/gu, "sec").replace(/people|employees?|人/gu, "people")
    .replace(/percent/gu, "%");
}

function statements(text: string): string[] {
  // Decimal points do not split quantities. Clause locality prevents borrowing
  // a number, employer and role independently from unrelated answers.
  return text.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/gu, "").split(/[。！？!?;；\n，,]+|(?<!\d)\.(?!\d)/u).map((part) => part.trim()).filter(Boolean);
}

function anchors(text: string): string[] {
  const values: string[] = [];
  for (const match of text.matchAll(numeric)) values.push(`quantity:${quantity(match[0])}`);
  for (const match of text.matchAll(roles)) values.push(`role:${normalize(match[0])}`);
  for (const match of text.matchAll(/[\u4e00-\u9fff]{2,24}(?:科技|公司|集团|大学|学院|学校|研究院|研究所|实验室|银行)/gu)) {
    // Discard the attribution prefix, retaining the complete organization.
    const name = match[0].split(/(?:在|于|来自|毕业于)/u).at(-1)!;
    values.push(`name:${normalize(name)}`);
  }
  for (const match of text.matchAll(/\b(?:at|for|from|joined)\s+([A-Z][A-Za-z0-9&'-]*(?:\s+[A-Z][A-Za-z0-9&'-]*){0,4})/gu)) values.push(`name:${normalize(match[1]!)}`);
  for (const match of text.matchAll(/\b[A-Z]{2,}[A-Z0-9]*\b|\b[A-Z][a-z]+(?:[A-Z][A-Za-z0-9]*)+\b/gu)) values.push(`name:${normalize(match[0])}`);
  return values;
}

function direction(text: string): string | undefined {
  if (/(?:降至|降低|下降|减少|缩短|减至|reduced?|decreased?|lowered?|shortened?)/iu.test(text)) return "decrease";
  if (/(?:升至|提高|提升|增长|增加|延长|增至|increased?|raised?|grew|grown|lengthened?)/iu.test(text)) return "increase";
  return undefined;
}

function relations(text: string): string[] {
  const patterns = [
    ["employment", /(?:担任|任职|就职)|\b(?:worked (?:at|for|as)|served as)\b/iu],
    ["leadership", /(?:带领|管理)|\b(?:led|managed)\b/iu],
    ["education", /(?:毕业|就读)|\b(?:graduated|studied)\b/iu],
    ["creation", /(?:创造|创立)|\b(?:created|founded)\b/iu],
  ] as const;
  return patterns.filter(([, pattern]) => pattern.test(text)).map(([kind]) => kind);
}

/**
 * Ordinary assessment language has no protected factual anchors. Prospective
 * practice instructions may introduce a practice duration/count, but a prompt
 * to explain an asserted past experience must still prove that experience.
 * Sources are explicit answer/fact strings, never serialized request metadata.
 */
export function reportNarrativeSupported(text: string, sources: readonly string[], allowAdvice = false): boolean {
  const sourceStatements = sources.flatMap(statements);
  for (const claim of statements(text)) {
    // Future practice instructions may propose tools, roles or a duration.
    // An asserted past experience inside such an instruction is not exempt.
    const claimAnchors = anchors(claim);
    const presupposedExperience = claimAnchors.length > 0 && /(?:你|您)(?:的)?.{0,60}(?:经历|经验|任期|职位)|\byour.{0,60}(?:experience|role|position|job|career)\b/iu.test(claim);
    const prospective = allowAdvice && advice.test(claim) && !retrospective.test(claim) && !presupposedExperience;
    const protectedValues = prospective ? [] : claimAnchors;
    if (protectedValues.length === 0) {
      if (retrospective.test(claim)) {
        // Unquantified achievements still need a source; remove only personal
        // attribution, not the achievement's object or substantive predicate.
        const core = normalize(claim).replace(/^(?:你|您|我|他|她|候选人|应聘者|you|thecandidate)/u, "");
        if (!sourceStatements.some((source) => normalize(source).includes(core))) return false;
      }
      continue;
    }
    const claimDirection = prospective ? undefined : direction(claim);
    const claimRelations = prospective ? [] : relations(claim);
    if (!sourceStatements.some((source) => {
      const supported = new Set(anchors(source));
      const sourceRelations = new Set(relations(source));
      return protectedValues.every((value) => supported.has(value)) && (!claimDirection || direction(source) === claimDirection) && claimRelations.every((relation) => sourceRelations.has(relation));
    })) return false;
  }
  return true;
}
