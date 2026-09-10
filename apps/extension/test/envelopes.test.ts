/**
 * 冻结 Schema 校验器（Ajv standalone 预编译产物）与本地信封 Schema 测试。
 */
import { describe, expect, it } from "vitest";
import type { CapturePayload } from "@jdlens/contract-client/generated";
import {
  validateCapturePayload,
  validateExtensionHandoff,
  validateHandoffReady,
  validateHandoffDeliver,
  validateHandoffAccept,
  validateHandoffCancel,
  validateHandoffUnavailable,
  matchEnvelope,
  describeErrors,
} from "../src/generated/validators";

const UUID_V4 = "3f6b3f8a-9b0f-4c7c-9d1e-2a3b4c5d6e7f";
const HEX32 = "0123456789abcdef0123456789abcdef";

function goodPayload(): CapturePayload {
  return {
    captureId: UUID_V4,
    capturedAt: "2026-01-01T00:00:00.000Z",
    sourceUrl: "https://www.zhipin.com/job_detail/abc.html",
    sourceType: "site-adapter",
    adapterId: "boss-v1",
    title: "前端工程师",
    company: "某公司",
    location: "上海",
    rawText: "岗位职责：……",
    userConfirmed: true,
  };
}

describe("CapturePayload 冻结校验", () => {
  it("正例通过", () => {
    expect(validateCapturePayload(goodPayload())).toBe(true);
  });

  it("拒绝未知字段（additionalProperties: false）", () => {
    expect(validateCapturePayload({ ...goodPayload(), hack: 1 })).toBe(false);
  });

  it("userConfirmed 必须为 true（确认门）", () => {
    expect(validateCapturePayload({ ...goodPayload(), userConfirmed: false })).toBe(false);
  });

  it("captureId 必须是 UUID v4", () => {
    expect(validateCapturePayload({ ...goodPayload(), captureId: "not-a-uuid" })).toBe(false);
    // v1 UUID（版本位非 4）同样拒绝
    expect(
      validateCapturePayload({ ...goodPayload(), captureId: "3f6b3f8a-9b0f-1c7c-9d1e-2a3b4c5d6e7f" }),
    ).toBe(false);
  });

  it("sourceUrl 必须是 URI，rawText 长度受限，title/company 上限 300", () => {
    expect(validateCapturePayload({ ...goodPayload(), sourceUrl: "not a uri" })).toBe(false);
    expect(validateCapturePayload({ ...goodPayload(), rawText: "" })).toBe(false);
    expect(validateCapturePayload({ ...goodPayload(), rawText: "x".repeat(200_001) })).toBe(false);
    expect(validateCapturePayload({ ...goodPayload(), title: "t".repeat(301) })).toBe(false);
  });

  it("sourceType 枚举与 location 可空", () => {
    expect(validateCapturePayload({ ...goodPayload(), sourceType: "manual" as never })).toBe(true);
    expect(validateCapturePayload({ ...goodPayload(), sourceType: "wat" as never })).toBe(false);
    expect(validateCapturePayload({ ...goodPayload(), location: null })).toBe(true);
  });

  it("describeErrors 输出可读描述", () => {
    validateCapturePayload({ ...goodPayload(), rawText: "" });
    expect(describeErrors(validateCapturePayload).join(" ")).toContain("rawText");
  });
});

describe("信封 Schema（本地协议 v1）", () => {
  const base = { source: "jdlens-extension", version: 1, handoffId: UUID_V4 };

  it("ready 正例/缺 challenge/未知字段", () => {
    expect(validateHandoffReady({ ...base, kind: "handoff-ready", challenge: HEX32 })).toBe(true);
    expect(validateHandoffReady({ ...base, kind: "handoff-ready" })).toBe(false);
    expect(validateHandoffReady({ ...base, kind: "handoff-ready", challenge: HEX32, x: 1 })).toBe(false);
    expect(validateHandoffReady({ ...base, kind: "handoff-ready", challenge: "zz" })).toBe(false);
  });

  it("deliver 正例（含 expiresAt）与缺 nonce/expiresAt", () => {
    const deliver = {
      ...base,
      kind: "handoff-deliver",
      challenge: HEX32,
      nonce: HEX32,
      expiresAt: "2026-01-01T00:10:00.000Z",
      payload: goodPayload(),
    };
    expect(validateHandoffDeliver(deliver)).toBe(true);
    expect(validateHandoffDeliver({ ...deliver, nonce: undefined })).toBe(false);
    expect(validateHandoffDeliver({ ...deliver, expiresAt: undefined })).toBe(false);
    expect(validateHandoffDeliver({ ...deliver, payload: { ...goodPayload(), userConfirmed: false } })).toBe(false);
  });

  it("accept/cancel 正例与 nonce 形状", () => {
    expect(validateHandoffAccept({ ...base, kind: "handoff-accept", nonce: HEX32 })).toBe(true);
    expect(validateHandoffCancel({ ...base, kind: "handoff-cancel", nonce: HEX32 })).toBe(true);
    expect(validateHandoffAccept({ ...base, kind: "handoff-accept", nonce: "ABC" })).toBe(false);
  });

  it("unavailable 的 reason 枚举", () => {
    for (const reason of ["not-found", "consumed", "cancelled", "expired", "origin-mismatch"]) {
      expect(
        validateHandoffUnavailable({ ...base, kind: "handoff-unavailable", challenge: HEX32, reason }),
      ).toBe(true);
    }
    expect(
      validateHandoffUnavailable({ ...base, kind: "handoff-unavailable", challenge: HEX32, reason: "hacked" }),
    ).toBe(false);
  });

  it("matchEnvelope 返回 kind 或对非法信封返回 null", () => {
    expect(matchEnvelope({ ...base, kind: "handoff-accept", nonce: HEX32 })).toBe("handoff-accept");
    expect(matchEnvelope({ ...base, kind: "handoff-hack" })).toBeNull();
    expect(matchEnvelope(null)).toBeNull();
  });
});

describe("ExtensionHandoff 冻结校验", () => {
  it("正例通过；http 非 loopback origin 拒绝", () => {
    const record = {
      nonce: HEX32,
      targetOrigin: "https://jdlens.example.com",
      handoffId: UUID_V4,
      createdAt: "2026-01-01T00:00:00.000Z",
      expiresAt: "2026-01-01T00:10:00.000Z",
      payload: goodPayload(),
      consumedAt: null,
    };
    expect(validateExtensionHandoff(record)).toBe(true);
    expect(validateExtensionHandoff({ ...record, targetOrigin: "http://evil.example.com" })).toBe(false);
    expect(validateExtensionHandoff({ ...record, targetOrigin: "https://jdlens.example.com/path" })).toBe(false);
    expect(validateExtensionHandoff({ ...record, targetOrigin: "http://localhost:3000" })).toBe(true);
  });
});
