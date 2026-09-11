import type { CaptureDraft } from "../lib/capture";
import { bossAdapter } from "./boss-v1";
import { extractGeneric } from "./generic";
import { lagouAdapter } from "./lagou-v1";
import { liepinAdapter } from "./liepin-v1";
import { linkedinAdapter } from "./linkedin-v1";
import type { AdapterContext, SiteAdapter } from "./types";

export const SITE_ADAPTERS: readonly SiteAdapter[] = [
  bossAdapter,
  liepinAdapter,
  lagouAdapter,
  linkedinAdapter,
];

export function pickAdapter(hostname: string): SiteAdapter | null {
  return SITE_ADAPTERS.find((adapter) => adapter.hosts.test(hostname)) ?? null;
}

export interface ExtractionResult {
  draft: CaptureDraft;
  /** 实际产出内容的来源：站点适配器 id 或 "generic"。 */
  via: string;
}

/**
 * 提取入口（ADR §2.2）：按 URL host 路由站点适配器；无适配器或适配器失败 →
 * 通用兜底；仍失败返回 null（popup 进入手工补录）。适配器抛错按失败处理，
 * 绝不向页面传播异常。
 */
export function extractFromDocument(ctx: AdapterContext): ExtractionResult | null {
  let hostname = "";
  try {
    hostname = new URL(ctx.url).hostname;
  } catch {
    hostname = "";
  }
  const adapter = pickAdapter(hostname);
  if (adapter) {
    try {
      const draft = adapter.extract(ctx);
      if (draft) return { draft, via: adapter.id };
    } catch {
      // 适配器失败 → 通用兜底（ADR §6 fail closed）
    }
  }
  const fallback = extractGeneric(ctx);
  if (fallback) return { draft: fallback, via: "generic" };
  return null;
}
