/**
 * Wizard form-state envelope + relaxed local validation (F-R3-B03).
 *
 * Proves the split: half-filled drafts round-trip through encode/decode
 * (relaxed LOCAL validation), structural constraints stay enforced, legacy
 * bare payloads migrate, and the frozen STRICT validation at the completion
 * gate still rejects anything half-filled.
 */
import { describe, expect, it } from "vitest";
import type { WizardDraft } from "@jdlens/contract-client/generated";
import { validateSchema } from "@jdlens/contract-client";
import { createWizardDraft } from "@jdlens/domain";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { loadResumableDrafts } from "../_lib/draft-storage";
import {
  decodeWizardFormState,
  encodeWizardFormState,
  type WizardFormStateEnvelope,
} from "../_lib/wizard-form-state";

function halfDraft(mutate?: (draft: WizardDraft) => void): WizardDraft {
  const draft = createWizardDraft("2026-08-01T00:00:00.000Z", {
    templateId: "template-ats",
  });
  mutate?.(draft);
  return draft;
}

function envelopeOf(draft: WizardDraft): WizardFormStateEnvelope {
  return encodeWizardFormState(draft) as WizardFormStateEnvelope;
}

describe("wizard-form-state：半填草稿 round-trip（放松校验）", () => {
  it("只填母版名", () => {
    const draft = halfDraft((d) => {
      d.masterResumeName = "只有名字";
    });
    const decoded = decodeWizardFormState(envelopeOf(draft));
    expect(decoded).toEqual({ ok: true, draft });
  });

  it("只填个人总结", () => {
    const draft = halfDraft((d) => {
      d.content.basics.summary = "八年经验。";
    });
    expect(decodeWizardFormState(envelopeOf(draft))).toEqual({ ok: true, draft });
  });

  it("只填邮箱（format: email 已放松，完成时冻结校验仍会拦截坏邮箱）", () => {
    const draft = halfDraft((d) => {
      d.content.basics.email = "not-an-email-yet";
    });
    expect(decodeWizardFormState(envelopeOf(draft))).toEqual({ ok: true, draft });
  });

  it("姓名留空但其他字段有值", () => {
    const draft = halfDraft((d) => {
      d.masterResumeName = "校招母版";
      d.content.basics.fullName = "";
      d.content.basics.headline = "前端工程师";
      d.content.basics.summary = "总结。";
    });
    expect(decodeWizardFormState(envelopeOf(draft))).toEqual({ ok: true, draft });
  });

  it("envelope 带 kind/version/savedAt 元数据", () => {
    const envelope = envelopeOf(halfDraft());
    expect(envelope.kind).toBe("jdlens.wizard-form-state");
    expect(envelope.version).toBe(1);
    expect(typeof envelope.savedAt).toBe("string");
  });
});

describe("wizard-form-state：结构约束不放松", () => {
  it.each<[string, (draft: WizardDraft) => unknown]>([
    ["额外字段（additionalProperties: false）", (d) => ({ ...envelopeOf(d), draft: { ...d, hacker: true } })],
    ["masterResumeName 超 maxLength 200", (d) => ({ ...envelopeOf(d), draft: { ...d, masterResumeName: "x".repeat(201) } })],
    ["坏 uuid taskId（pattern 不放松）", (d) => ({ ...envelopeOf(d), draft: { ...d, taskId: "not-a-uuid" } })],
    ["坏日期 expiresAt（date-time 不放松）", (d) => ({ ...envelopeOf(d), draft: { ...d, expiresAt: "not-a-date" } })],
    [
      "bullets 超 100 条（maxItems 不放松）",
      (d) => ({
        ...envelopeOf(d),
        draft: {
          ...d,
          content: {
            ...d.content,
            work: [{ itemId: crypto.randomUUID(), title: "t", bullets: Array(101).fill("x") }],
          },
        },
      }),
    ],
    ["错类型 currentStep", (d) => ({ ...envelopeOf(d), draft: { ...d, currentStep: "3" } })],
  ])("%s → decode 拒绝", (_label, build) => {
    expect(decodeWizardFormState(build(halfDraft()))).toEqual({ ok: false });
  });
});

describe("wizard-form-state：旧版裸 payload 迁移与垃圾输入", () => {
  it("裸 payload（无 kind 字段的旧版草稿）迁移接受", () => {
    const draft = halfDraft((d) => {
      d.masterResumeName = "旧版草稿";
    });
    expect(decodeWizardFormState(draft)).toEqual({ ok: true, draft });
  });

  it("未知 envelope version → 拒绝", () => {
    const draft = halfDraft();
    expect(
      decodeWizardFormState({ kind: "jdlens.wizard-form-state", version: 2, savedAt: "x", draft }),
    ).toEqual({ ok: false });
  });

  it.each([["乱码字符串", "garbage"], ["数字", 42], ["null", null], ["数组", [1, 2]]])(
    "%s → 拒绝",
    (_label, payload) => {
      expect(decodeWizardFormState(payload)).toEqual({ ok: false });
    },
  );
});

describe("wizard-form-state：envelope 顶层严格形状校验（F-R4 顺手项）", () => {
  it("缺失 savedAt → 拒绝", () => {
    const envelope = envelopeOf(halfDraft()) as unknown as Record<string, unknown>;
    delete envelope["savedAt"];
    expect(decodeWizardFormState(envelope)).toEqual({ ok: false });
  });

  it("savedAt 非合法日期字符串 → 拒绝", () => {
    expect(
      decodeWizardFormState({ ...envelopeOf(halfDraft()), savedAt: "not-a-date" }),
    ).toEqual({ ok: false });
  });

  it("envelope 顶层额外字段 → 拒绝", () => {
    expect(
      decodeWizardFormState({ ...envelopeOf(halfDraft()), hacker: true }),
    ).toEqual({ ok: false });
  });
});

describe("loadResumableDrafts：draft 与 rowUpdatedAt 原子配对 + 损坏分流", () => {
  it("配对来自同一行读取，损坏行携带同行 stamp 进入 corrupt", async () => {
    const good = halfDraft((d) => {
      d.masterResumeName = "好草稿";
    });
    const legacy = halfDraft((d) => {
      d.masterResumeName = "旧版好草稿";
    });
    const rows: TaskStateRow[] = [
      {
        id: good.taskId,
        kind: "wizardDraft",
        status: "in-progress",
        updatedAt: "2026-08-01T01:00:00.000Z",
        expiresAt: good.expiresAt,
        payload: envelopeOf(good) as unknown as Record<string, unknown>,
      },
      {
        id: legacy.taskId,
        kind: "wizardDraft",
        status: "in-progress",
        updatedAt: "2026-08-01T02:00:00.000Z",
        expiresAt: legacy.expiresAt,
        payload: legacy as unknown as Record<string, unknown>,
      },
      {
        id: "corrupt-row",
        kind: "wizardDraft",
        status: "in-progress",
        updatedAt: "2026-08-01T03:00:00.000Z",
        expiresAt: null,
        payload: { garbage: true },
      },
    ];
    const gateway = {
      getResumableTaskStates: async (kind: string) =>
        rows.filter((row) => row.kind === kind && row.status === "in-progress"),
    } as unknown as BusinessGateway;

    const { items, corrupt } = await loadResumableDrafts(gateway);
    expect(corrupt).toEqual([{ id: "corrupt-row", rowUpdatedAt: "2026-08-01T03:00:00.000Z" }]);
    expect(items).toHaveLength(2);
    // 每对的 draft 与 rowUpdatedAt 必须来自同一行（不可错位）
    expect(items[0]).toEqual({ draft: good, rowUpdatedAt: "2026-08-01T01:00:00.000Z" });
    expect(items[1]).toEqual({ draft: legacy, rowUpdatedAt: "2026-08-01T02:00:00.000Z" });
  });
});

describe("完成门槛：冻结严格校验拒绝半填草稿", () => {
  it("空姓名的半填草稿过不了 validateSchema(WizardDraft)", () => {
    const draft = halfDraft((d) => {
      d.masterResumeName = "半填母版";
    });
    // 放松校验接受（可持久化）…
    expect(decodeWizardFormState(envelopeOf(draft)).ok).toBe(true);
    // …但完成时冻结严格校验拒绝（fullName minLength 1）
    const strict = validateSchema("WizardDraft", draft);
    expect(strict.valid).toBe(false);
    expect(strict.errors.some((issue) => issue.path.includes("fullName"))).toBe(true);
  });

  it("坏邮箱过不了完成门槛（format: email 在冻结校验中仍然有效）", () => {
    const draft = halfDraft((d) => {
      d.masterResumeName = "半填母版";
      d.content.basics.fullName = "张三";
      d.content.basics.email = "not-an-email";
    });
    expect(decodeWizardFormState(envelopeOf(draft)).ok).toBe(true);
    expect(validateSchema("WizardDraft", draft).valid).toBe(false);
  });

  it("完整草稿通过冻结严格校验", () => {
    const draft = halfDraft((d) => {
      d.masterResumeName = "完整母版";
      d.content.basics.fullName = "张三";
    });
    expect(validateSchema("WizardDraft", draft).valid).toBe(true);
  });
});
