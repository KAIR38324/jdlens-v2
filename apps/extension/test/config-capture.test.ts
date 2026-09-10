import { describe, expect, it } from "vitest";
import { checkWebOrigin, isTrustedWebOrigin } from "../src/lib/web-origin";
import { buildCapturePayload, checkConfirmable, summarizeRawText } from "../src/lib/capture";

describe("webOrigin 校验（ADR §3.1）", () => {
  it("https origin 通过并去尾斜杠", () => {
    expect(checkWebOrigin("https://jdlens.example.com/")).toEqual({
      ok: true,
      origin: "https://jdlens.example.com",
      isDevLoopback: false,
      reason: null,
    });
    expect(checkWebOrigin("https://jdlens.example.com:8443").ok).toBe(true);
  });

  it("http loopback 标记为开发模式；其余 http 拒绝", () => {
    expect(checkWebOrigin("http://localhost:3000")).toMatchObject({ ok: true, isDevLoopback: true });
    expect(checkWebOrigin("http://127.0.0.1").isDevLoopback).toBe(true);
    expect(checkWebOrigin("http://jdlens.example.com").ok).toBe(false);
  });

  it("路径/查询/片段/非法端口拒绝", () => {
    expect(checkWebOrigin("https://jdlens.example.com/app").ok).toBe(false);
    expect(checkWebOrigin("https://jdlens.example.com?x=1").ok).toBe(false);
    expect(checkWebOrigin("https://jdlens.example.com#f").ok).toBe(false);
    expect(checkWebOrigin("https://jdlens.example.com:0").ok).toBe(false);
    expect(checkWebOrigin("javascript:alert(1)").ok).toBe(false);
  });

  it("可信判定：dev loopback 需显式确认", () => {
    expect(isTrustedWebOrigin("https://jdlens.example.com", false).trusted).toBe(true);
    expect(isTrustedWebOrigin("http://localhost:3000", false).trusted).toBe(false);
    expect(isTrustedWebOrigin("http://localhost:3000", true).trusted).toBe(true);
  });
});

describe("CapturePayload 组装与确认门（ADR §2.3/§2.4）", () => {
  const draft = {
    title: "前端工程师",
    company: "某公司",
    location: null as string | null,
    rawText: "岗位职责：……",
    adapterId: "boss-v1",
    sourceType: "site-adapter" as const,
  };

  it("摘要为前 500 字并报告总长度", () => {
    const long = "x".repeat(800);
    expect(summarizeRawText(long)).toEqual({ summary: "x".repeat(500), totalLength: 800 });
  });

  it("确认门：空正文/超长/title/company 超限", () => {
    expect(checkConfirmable(draft).ok).toBe(true);
    expect(checkConfirmable({ ...draft, rawText: "" }).ok).toBe(false);
    expect(checkConfirmable({ ...draft, rawText: "x".repeat(200_001) }).ok).toBe(false);
    expect(checkConfirmable({ ...draft, title: "t".repeat(301) }).ok).toBe(false);
    expect(checkConfirmable({ ...draft, company: "c".repeat(301) }).ok).toBe(false);
  });

  it("buildCapturePayload 置 userConfirmed=true 且字段齐全", () => {
    const payload = buildCapturePayload({
      draft,
      sourceUrl: "https://www.zhipin.com/job_detail/abc.html",
      captureId: "3f6b3f8a-9b0f-4c7c-9d1e-2a3b4c5d6e7f",
      capturedAt: "2026-02-01T08:00:00.000Z",
    });
    expect(payload.userConfirmed).toBe(true);
    expect(payload.sourceType).toBe("site-adapter");
    expect(payload.adapterId).toBe("boss-v1");
  });
});
