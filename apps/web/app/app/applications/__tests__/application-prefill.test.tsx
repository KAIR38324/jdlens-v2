// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { JD, Resume, ResumeVariant } from "@jdlens/contract-client/generated";
import { ApplicationCreateDialog } from "../_components/ApplicationCreateDialog";

const sourceJd = JSON.parse(readFileSync(resolve(process.cwd(), "../../packages/contracts/fixtures/v2/common/jd-complete.json"), "utf8")) as JD;
const resume = JSON.parse(readFileSync(resolve(process.cwd(), "../../packages/contracts/fixtures/v2/common/zh-tech-resume.json"), "utf8")) as Resume;
const jd = { ...sourceJd, meta: { ...sourceJd.meta, archivedAt: null } };
const variant: ResumeVariant = {
  meta: { ...resume.meta, id: "44444444-4444-4444-8444-444444444444", archivedAt: null },
  parentResumeId: resume.meta.id, targetJdId: jd.meta.id, name: "目标定向稿", content: resume.content,
  presentation: resume.presentation, generationMeta: { generatedAt: "2026-09-01T08:00:00.000Z", providerId: "kimi", model: "synthetic", promptVersion: "test", strategySummary: "", sourceResumeVersion: "1" },
  acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "v1", exportHistory: [],
};
const props = { open: true, jds: [jd], variants: [variant], prefillJdId: jd.meta.id, onClose: vi.fn(), onSubmit: vi.fn().mockResolvedValue(null) };
const withVariant = (id: string) => ({ prefillVariantId: id } as object);
afterEach(cleanup);

describe("application source prefill", () => {
  it("selects the exact active matching variant without creating an application", () => {
    render(<ApplicationCreateDialog {...props} {...withVariant(variant.meta.id)} />);
    expect((screen.getByLabelText("关联 JD") as HTMLSelectElement).value).toBe(jd.meta.id);
    expect((screen.getByLabelText("使用简历变体") as HTMLSelectElement).value).toBe(variant.meta.id);
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("does not preselect a different-JD or archived variant and excludes archived jobs", () => {
    const archived = { ...jd, title: "已归档岗位", meta: { ...jd.meta, id: "55555555-5555-4555-8555-555555555555", archivedAt: "2026-10-01T00:00:00.000Z" } };
    const other = { ...variant, targetJdId: archived.meta.id };
    render(<ApplicationCreateDialog {...props} jds={[jd, archived]} variants={[other]} {...withVariant(other.meta.id)} />);
    expect((screen.getByLabelText("使用简历变体") as HTMLSelectElement).value).toBe("");
    expect(within(screen.getByLabelText("关联 JD")).queryByRole("option", { name: `${archived.title} @ ${archived.company}` })).toBeNull();
  });

  it("keeps edits when the loaded source arrays refresh while the dialog stays open", () => {
    const { rerender } = render(<ApplicationCreateDialog {...props} {...withVariant(variant.meta.id)} />);
    fireEvent.change(screen.getByRole("textbox", { name: /^公司/ }), { target: { value: "用户输入公司" } });
    rerender(<ApplicationCreateDialog {...props} jds={[{ ...jd }]} {...withVariant(variant.meta.id)} />);
    expect((screen.getByRole("textbox", { name: /^公司/ }) as HTMLInputElement).value).toBe("用户输入公司");
  });
});
