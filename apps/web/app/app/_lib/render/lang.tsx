/**
 * 渲染层语言与文本工具（RS3）。
 *
 * 只 partitioning 用户已提供的文本，绝不翻译或编造内容：
 * - 中英脚本拆分（同衡双语镜像列使用）：拉丁词（≥2 字母）归入英文部，
 *   其余（汉字、数字、中文标点、全角字符）归入中文部；
 * - 英文日期格式化（寰文/同衡右栏）：仅重排既有 PartialDate；
 * - 数字片段高亮 / 指标提取：纯展示层加工，源文本不变。
 */
import type { ReactNode } from "react";
import type { PartialDate } from "@jdlens/contract-client/generated";
import type { RenderModel } from "./model";

/** 文本是否包含 CJK 表意文字（含扩展 A、兼容表意、CJK 标点、全角形式）。 */
export function containsCJK(text: string): boolean {
  return /[㐀-䶿一-鿿豈-﫿　-〿＀-￯]/.test(text);
}

export interface BilingualText {
  zh: string;
  en: string;
}

const CJK_RUN_RE = /[㐀-䶿一-鿿豈-﫿　-〿＀-￯]/;
const HAS_DIGIT_RE = /\d/;

/**
 * 按脚本拆分一段用户文本（run 式，数字跟随语言上下文）：
 * - 拉丁词（含内部连接符，如 "Node.js"、"design-system"）归入 en；
 * - 词后紧跟的西式句读（.,!?）随词归入 en；
 * - 含 CJK 的片段整体归入 zh（数字随中文上下文，如 "30 分钟"）；
 * - 纯数字片段（如英文句中的 "30"）归入 en（前面无拉丁词时归 zh）；
 * - 空白与西式标点等中性片段跟随当前语言侧。
 * 不翻译、不增删字符；无英文内容时 en 为空串（调用方诚实降级）。
 */
export function splitBilingual(text: string): BilingualText {
  const enParts: string[] = [];
  const zhParts: string[] = [];
  let current: "zh" | "en" = "zh";
  const push = (part: string, side: "zh" | "en") => {
    if (!part) return;
    (side === "en" ? enParts : zhParts).push(part);
    current = side;
  };
  // 拉丁词：允许内部连接符（URL、版本号、邮箱）与单字母缩写序列（B.Sc.、Ph.D.）
  const tokenRe = /(?:[A-Za-z]{2,}|[A-Za-z]\.)+(?:[.\-_/:+@#]?[A-Za-z0-9]{1,})*/g;
  let cursor = 0;
  let sawToken = false;
  for (const match of text.matchAll(tokenRe)) {
    const index = match.index ?? 0;
    const between = text.slice(cursor, index);
    if (CJK_RUN_RE.test(between)) {
      push(between, "zh");
    } else if (HAS_DIGIT_RE.test(between)) {
      push(between, sawToken ? "en" : "zh");
    } else {
      push(between, current); // 空白/西式标点等中性片段跟随当前侧
    }
    let token = match[0];
    const tail = /^[.,!?]+/.exec(text.slice(index + token.length));
    if (tail) token += tail[0];
    push(token, "en");
    sawToken = true;
    cursor = index + token.length;
  }
  const trailing = text.slice(cursor);
  if (CJK_RUN_RE.test(trailing)) push(trailing, "zh");
  else if (HAS_DIGIT_RE.test(trailing)) push(trailing, sawToken ? "en" : "zh");
  else push(trailing, current);
  return {
    zh: zhParts.join("").replace(/\s{2,}/g, " ").trim(),
    en: enParts.join(" ").replace(/\s{2,}/g, " ").trim(),
  };
}

/** 简历整体语言倾向：题头/总结完全没有 CJK 时视为英文简历。 */
export function isEnglishResume(model: RenderModel): boolean {
  return !containsCJK(`${model.fullName} ${model.headline} ${model.summary}`);
}

const EN_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** en-US 日期（Apr 2021 或 Apr 15, 2021）；无年份返回空串。 */
export function formatDateEn(date: PartialDate | null | undefined, includeDay = false): string {
  if (!date?.year) return "";
  const month = date.month ? EN_MONTHS[date.month - 1] : undefined;
  if (!month) return String(date.year);
  const day = includeDay && date.day ? `${date.day}, ` : "";
  return `${month} ${day}${date.year}`;
}

/** en-US 区间（Apr 2021 – Present）；与 zh 区间一样容忍单边缺失。 */
export function formatDateRangeEn(
  entry: { startDate?: PartialDate | null; endDate?: PartialDate | null; current?: boolean },
  includeDay = false,
): string | undefined {
  const start = formatDateEn(entry.startDate, includeDay);
  const end = entry.current ? "Present" : formatDateEn(entry.endDate, includeDay);
  if (!start && !end) return undefined;
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

/** 数字片段（含常见量纲后缀）正则，与 D1 原型口径一致。 */
const NUMBER_FRAGMENT_RE =
  /\d[\d.,]*\s*(?:%|ms|s|万|k|K|\+|倍|人|条|页|项|年|FPS|PV|stars)?/g;

/** 提取首个数字片段（产品案大字指标）；没有数字返回 null，不虚构。 */
export function firstNumberFragment(text: string): string | null {
  const match = text.match(NUMBER_FRAGMENT_RE);
  return match ? match[0].trim() : null;
}

/** 增长看板 KPI：提取「数字+%」片段（至少含一个 %）。 */
export function percentFragment(text: string): string | null {
  const match = text.match(/\d[\d.,]*\s*%/);
  return match ? match[0].trim() : null;
}

/**
 * 把 bullet 文本渲染为 React，数字片段加粗展示。
 * 纯展示层加工：不修改源字符串，语义内容不变。
 */
export function boldNumbers(text: string): ReactNode {
  return numberFragments(text, undefined);
}

/**
 * 数字片段以指定样式渲染（其余原文不变），供业绩罗盘等模板把数字做成
 * 主题色加粗而不影响其他文字。
 */
export function numberFragments(text: string, strongStyle?: React.CSSProperties): ReactNode {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  NUMBER_FRAGMENT_RE.lastIndex = 0;
  for (const match of text.matchAll(NUMBER_FRAGMENT_RE)) {
    const index = match.index ?? 0;
    if (index > cursor) nodes.push(text.slice(cursor, index));
    nodes.push(
      <strong key={`${index}-${match[0]}`} className="font-semibold" style={strongStyle}>
        {match[0]}
      </strong>,
    );
    cursor = index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

/** 英文栏目标签（仅界面铬文案的本地化，不动用户内容）。 */
export const SECTION_TITLES_EN: Record<string, string> = {
  work: "Work Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
  certifications: "Certifications",
  awards: "Awards",
  languages: "Languages",
};

export function sectionTitleEn(sectionId: string, zhTitle: string): string {
  return SECTION_TITLES_EN[sectionId] ?? zhTitle;
}
