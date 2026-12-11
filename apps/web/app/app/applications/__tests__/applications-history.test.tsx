// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Application, JD, Resume, ResumeVariant } from "@jdlens/contract-client/generated";
import type { Application as CurrentApplication } from "@jdlens/contract-client/generated/current";
import { ApplicationDetailPanel } from "../_components/ApplicationDetailPanel";
import { CustomResumeReference } from "../_components/CustomResumeReference";
import { lockDocumentScroll } from "../../_lib/scroll-lock";
import type { ApplicationCommandApi } from "../_components/ApplicationsClient";
import { makeApp, TEST_NOW } from "./stub-gateway";

afterEach(cleanup);

const JD_ID = "22222222-2222-4222-8222-222222222222";
const VARIANT_ID = "44444444-4444-4444-8444-444444444444";
const OTHER_ID = "55555555-5555-4555-8555-555555555555";
const jd = JSON.parse(readFileSync(resolve(process.cwd(), "../../packages/contracts/fixtures/v2/common/jd-complete.json"), "utf8")) as JD;
const resume = JSON.parse(readFileSync(resolve(process.cwd(), "../../packages/contracts/fixtures/v2/common/zh-tech-resume.json"), "utf8")) as Resume;
const variant: ResumeVariant = {
  meta: { ...resume.meta, id: VARIANT_ID },
  parentResumeId: resume.meta.id,
  targetJdId: JD_ID,
  name: "当前定向简历",
  content: resume.content,
  presentation: resume.presentation,
  generationMeta: { generatedAt: TEST_NOW, providerId: "kimi", model: "synthetic", promptVersion: "test", strategySummary: "", sourceResumeVersion: "1" },
  acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "v1", exportHistory: [],
};
const api: ApplicationCommandApi = {
  changeStatus: vi.fn(), updateFields: vi.fn(), addEvent: vi.fn(), setNextStep: vi.fn(),
  clearNextStep: vi.fn(), setArchived: vi.fn(), requestDelete: vi.fn(),
  batchChangeStatus: vi.fn(), batchAddTag: vi.fn(), batchSetArchived: vi.fn(), requestBatchDelete: vi.fn(),
};

function snapshot(assetType: "jd" | "resumeVariant", overrides: Partial<Application["linkedAssetSnapshots"][number]> = {}): Application["linkedAssetSnapshots"][number] {
  return { assetType, assetId: assetType === "jd" ? JD_ID : VARIANT_ID, deleted: true, title: assetType === "jd" ? "历史岗位" : "历史定向简历", company: assetType === "jd" ? "历史公司" : null, capturedAt: TEST_NOW, ...overrides };
}

function panel(application: Application, jds: JD[] = [], variants: ResumeVariant[] = []) {
  return <ApplicationDetailPanel application={application} events={[]} reminders={[]} defs={[]} jds={jds} variants={variants} api={api} onClose={vi.fn()} />;
}

function application(overrides: Partial<Application> = {}): Application {
  return { ...makeApp({ company: "合成公司", position: "工程师" }).application, ...overrides };
}

function assetText() {
  return screen.getByRole("region", { name: "关联资产" }).textContent;
}

describe("QA1-A04 / F10-AC07 投递关联资产历史", () => {
  it("详情打开时锁定背景，嵌套弹窗关闭后仍锁定，详情关闭后恢复", () => {
    document.documentElement.style.overflow = "auto";
    document.body.style.overflow = "scroll";
    const view = render(panel(application()));
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("region", { name: "投递详情内容" }).getAttribute("tabindex")).toBe("0");
    const releaseModal = lockDocumentScroll();
    releaseModal();
    expect(document.documentElement.style.overflow).toBe("hidden");
    view.unmount();
    expect(document.documentElement.style.overflow).toBe("auto");
    expect(document.body.style.overflow).toBe("scroll");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });
  it("从未关联资产时显示未关联，不制造历史或链接", () => {
    render(panel(application()));
    expect(screen.getByText("JD：未关联")).toBeTruthy();
    expect(screen.getByText("简历变体：未关联")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "关联资产" })).queryAllByRole("link")).toHaveLength(0);
  });

  it("删除并解除关联后，JD 与简历分别展示保留的历史快照", () => {
    render(panel(application({ linkedAssetSnapshots: [snapshot("jd"), snapshot("resumeVariant")] })));
    expect(assetText()).toContain("JD：已删除（快照：历史岗位 @ 历史公司）");
    expect(assetText()).toContain("简历变体：已删除（快照：历史定向简历）");
    expect(screen.queryByText(/未关联/)).toBeNull();
    expect(within(screen.getByRole("region", { name: "关联资产" })).queryAllByRole("link")).toHaveLength(0);
  });

  it("解除关联但非 deleted 的旧快照不冒充删除历史", () => {
    render(panel(application({ linkedAssetSnapshots: [snapshot("jd", { deleted: false })] })));
    expect(screen.getByText("JD：未关联")).toBeTruthy();
    expect(screen.queryByText(/历史岗位/)).toBeNull();
  });

  it("有效引用优先呈现真实资产，不使用旧 deleted 快照", () => {
    render(panel(application({ jdId: JD_ID, resumeVariantId: VARIANT_ID, linkedAssetSnapshots: [snapshot("jd"), snapshot("resumeVariant")] }), [jd], [variant]));
    expect(screen.getByText(`JD：${jd.title} @ ${jd.company}`)).toBeTruthy();
    expect(screen.getByText("简历变体：当前定向简历")).toBeTruthy();
    expect(screen.queryByText(/已删除/)).toBeNull();
  });

  it("缺失引用匹配 assetId，不能用同类的其他资产历史冒充", () => {
    render(panel(application({ jdId: JD_ID, linkedAssetSnapshots: [snapshot("jd", { assetId: OTHER_ID, title: "其他资产" }), snapshot("jd")] })));
    expect(assetText()).toContain("JD：已删除（快照：历史岗位 @ 历史公司）");
    expect(screen.queryByText(/其他资产/)).toBeNull();
  });

  it("缺失引用没有对应快照时仍明示已删除，不造快照或链接", () => {
    render(panel(application({ jdId: JD_ID, resumeVariantId: VARIANT_ID, linkedAssetSnapshots: [snapshot("jd", { assetId: OTHER_ID })] })));
    expect(assetText()).toContain("JD：已删除");
    expect(assetText()).toContain("简历变体：已删除");
    expect(screen.queryByText(/快照/)).toBeNull();
  });

  it("同类删除历史有多条时选择最新 capturedAt，而非数组首项", () => {
    render(panel(application({ linkedAssetSnapshots: [snapshot("jd", { assetId: OTHER_ID, title: "更早的岗位", capturedAt: "2026-08-01T08:00:00Z" }), snapshot("jd")] })));
    expect(assetText()).toContain("JD：已删除（快照：历史岗位 @ 历史公司）");
    expect(screen.queryByText(/更早的岗位/)).toBeNull();
  });

  it("重新加载保存的投递实体仍呈现历史，不依赖删除前内存状态", () => {
    const stored = application({ linkedAssetSnapshots: [snapshot("jd"), snapshot("resumeVariant")] });
    const view = render(panel(stored));
    view.unmount();
    render(panel(JSON.parse(JSON.stringify(stored)) as Application));
    expect(assetText()).toContain("JD：已删除（快照：历史岗位 @ 历史公司）");
    expect(assetText()).toContain("简历变体：已删除（快照：历史定向简历）");
  });

  it("先解除关联再保存新快照时，旧预览不会随新关系重新打开", () => {
    const original = JSON.parse(readFileSync(
      resolve(process.cwd(), "../../packages/contracts/fixtures/v2.1/application-custom.json"), "utf8",
    )) as CurrentApplication;
    const unlinked = { ...original, customResumeId: null };
    delete unlinked.customResumeSnapshot;
    const recaptured = structuredClone(original);
    recaptured.customResumeSnapshot!.capturedAt = "2026-10-11T08:00:00Z";
    recaptured.customResumeSnapshot!.resume.name = "重新关联的投递稿";

    const view = render(<CustomResumeReference application={original} customs={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "查看投递稿" }));
    expect(screen.getByRole("dialog", { name: "投递稿" })).toBeTruthy();
    view.rerender(<CustomResumeReference application={unlinked} customs={[]} />);
    expect(screen.queryByRole("dialog", { name: "投递稿" })).toBeNull();
    view.rerender(<CustomResumeReference application={recaptured} customs={[]} />);
    expect(screen.queryByRole("dialog", { name: "投递稿" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "查看投递稿" }));
    expect(within(screen.getByRole("dialog", { name: "投递稿" })).getByText("重新关联的投递稿")).toBeTruthy();
  });
});
