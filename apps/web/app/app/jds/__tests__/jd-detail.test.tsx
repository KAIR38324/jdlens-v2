// @vitest-environment jsdom
/**
 * JD 详情页（F07-AC02/AC05）：
 * - 画像字段展示 source 徽标（非颜色唯一标识）与证据回看入口；
 * - 字段编辑后 evidence 标记 source=user；
 * - 无 AI 配置时如实说明前置条件；
 * - 差异审核中 source=user 字段受保护、不可采纳。
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { JD, JdAnalysisResult, JdFieldEvidence } from "@jdlens/contract-client/generated";
import type { BusinessGateway } from "@jdlens/local-data";
import { ToastProvider } from "../../../app/_components/Toast";
import { JdDetailClient } from "../[id]/_components/JdDetailClient";
import { JdAnalysisReview } from "../[id]/_components/JdAnalysisReview";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  params: { id: "jd-1" },
  search: "tab=profile",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useParams: () => navigation.params,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

function makeJd(overrides: Partial<JD> = {}): JD {
  return {
    meta: {
      id: "jd-1",
      schemaVersion: "2.0.0",
      revision: 3,
      createdAt: "2026-08-14T08:00:00Z",
      updatedAt: "2026-08-14T08:00:00Z",
      archivedAt: null,
    },
    title: "后端工程师",
    company: "合成公司",
    location: null,
    sourceUrl: null,
    sourceType: "paste",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "负责 Node.js 服务开发，要求 TypeScript 经验。",
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [
      {
        fieldPath: "/title",
        value: "后端工程师",
        confidence: 1,
        source: "user",
        evidenceText: null,
        evidenceRange: null,
        unavailable: false,
      },
    ],
    parseStatus: "raw",
    confidence: 0,
    warnings: [],
    ...overrides,
  } as JD;
}

function makeGatewayStub(jd: JD) {
  let stored = jd;
  const calls = { update: [] as JD[] };
  const gateway = {
    get: async (collection: string, id: string) =>
      collection === "jds" && id === stored.meta.id ? stored : undefined,
    update: async (_collection: string, entity: JD) => {
      calls.update.push(entity);
      stored = entity;
      return { status: "ok" as const, entity, revision: entity.meta.revision + 1 };
    },
    exportEntities: async () => {
      const { emptyEntityCollection } = await import("@jdlens/domain");
      return { ...emptyEntityCollection(), jds: [stored] };
    },
  };
  return { gateway: gateway as unknown as BusinessGateway, calls };
}

afterEach(() => { cleanup(); navigation.search = "tab=profile"; });

describe("岗位证据的可读来源", () => {
  const evidence: JdFieldEvidence[] = [
    { fieldPath: "/title", source: "user", confidence: 1, unavailable: false, evidenceText: null, evidenceRange: null },
    { fieldPath: "/hardSkills/0", source: "extracted", confidence: 0.75, unavailable: false, evidenceText: "TypeScript", evidenceRange: null },
    { fieldPath: "/hardSkills/1", source: "user", confidence: 1, unavailable: false, evidenceText: null, evidenceRange: null },
    { fieldPath: "/requirements/0", source: "inferred", confidence: 0.4, unavailable: false, evidenceText: null, evidenceRange: null },
    { fieldPath: "/future~1field/0", source: "unknown", confidence: 0.2, unavailable: false, evidenceText: null, evidenceRange: null },
    { fieldPath: "/experienceYears", source: "unavailable", confidence: 0, unavailable: true, evidenceText: null, evidenceRange: null },
    { fieldPath: "/hardSkills/01", source: "unknown", confidence: 0, unavailable: false, evidenceText: null, evidenceRange: null },
  ];

  it("原文逐条显示字段名称、来源和可定位引文，保留未知路径", async () => {
    navigation.search = "";
    const { gateway } = makeGatewayStub(makeJd({ evidence }));
    render(<ToastProvider><JdDetailClient gateway={gateway} checkAiProvider={async () => null} /></ToastProvider>);
    const section = (await screen.findByText("字段证据")).parentElement!;
    const rows = within(section).getAllByRole("listitem");
    expect(rows[0]!.textContent).toContain("岗位标题");
    expect(rows[0]!.textContent).toContain("我的输入");
    expect(rows[0]!.textContent).not.toContain("置信度");
    expect(rows[1]!.textContent).toContain("硬技能 · 第 1 项");
    expect(rows[1]!.textContent).toContain("原文提取");
    expect(rows[1]!.textContent).toContain("75%");
    expect(rows[2]!.textContent).toContain("硬技能 · 第 2 项");
    expect(rows[2]!.textContent).not.toContain("置信度");
    expect(rows[3]!.textContent).toContain("推断");
    expect(rows[4]!.textContent).toContain("未知来源");
    expect(rows[4]!.textContent).toContain("/future~1field/0");
    expect(rows[5]!.textContent).toContain("经验要求");
    expect(rows[5]!.textContent).toContain("未识别");
    expect(rows[6]!.textContent).toContain("/hardSkills/01");
    fireEvent.click(within(rows[1]!).getByRole("button", { name: /回看原文.*TypeScript/ }));
    expect(document.querySelector("mark")?.textContent).toBe("TypeScript");
  });

  it("画像的混合来源逐条标明，不将手工项与模型分数平均", async () => {
    const { gateway } = makeGatewayStub(makeJd({ evidence, hardSkills: ["TypeScript", "SQL"] }));
    render(<ToastProvider><JdDetailClient gateway={gateway} checkAiProvider={async () => null} /></ToastProvider>);
    const title = await screen.findByText("后端工程师", { selector: "p" });
    expect(title.parentElement!.textContent).not.toContain("置信度");
    const skills = screen.getByText("TypeScript；SQL").parentElement!;
    const rows = within(skills).getAllByRole("listitem");
    expect(rows[0]!.textContent).toContain("原文提取");
    expect(rows[0]!.textContent).toContain("75%");
    expect(rows[1]!.textContent).toContain("我的输入");
    expect(rows[1]!.textContent).not.toContain("置信度");
    expect(skills.textContent).not.toContain("88%");
  });
});

describe("详情页画像与编辑", () => {
  it("画像字段展示 source 徽标；编辑后 evidence 标记 source=user", async () => {
    const jd = makeJd();
    const { gateway, calls } = makeGatewayStub(jd);
    render(
      <ToastProvider>
        <JdDetailClient gateway={gateway} checkAiProvider={async () => null} />
      </ToastProvider>,
    );

    // 画像 tab（URL 恢复）：标题字段显示「我的修改」徽标。
    const titleCard = await screen.findByText("后端工程师", { selector: "p" });
    expect(titleCard).toBeTruthy();
    expect(screen.getAllByText("我的修改").length).toBeGreaterThan(0);

    // 编辑公司字段 → evidence source=user。
    const companyLabel = screen.getByText("公司", { selector: "span" });
    const companyCard = companyLabel.closest("div")!.parentElement as HTMLElement;
    fireEvent.click(within(companyCard).getByRole("button", { name: "编辑" }));
    const dialog = await screen.findByRole("dialog");
    const input = dialog.querySelector("input")!;
    fireEvent.change(input, { target: { value: "改后的公司" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    await waitFor(() => expect(calls.update.length).toBe(1));
    const saved = calls.update[0]!;
    expect(saved.company).toBe("改后的公司");
    expect(saved.evidence.some((e: JdFieldEvidence) => e.fieldPath === "/company" && e.source === "user")).toBe(true);
    // CAS：携带读取时的 revision。
    expect(saved.meta.revision).toBe(3);
  });

  it("字段编辑 Escape 取消并返回触发按钮，不写入本地", async () => {
    const { gateway, calls } = makeGatewayStub(makeJd());
    render(<ToastProvider><JdDetailClient gateway={gateway} checkAiProvider={async () => null} /></ToastProvider>);
    const companyLabel = await screen.findByText("公司", { selector: "span" });
    const companyCard = companyLabel.closest("div")!.parentElement as HTMLElement;
    const button = within(companyCard).getByRole("button", { name: "编辑" });
    button.focus(); fireEvent.click(button);
    const dialog = await screen.findByRole("dialog", { name: "编辑公司" });
    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "未保存名称" } });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "编辑公司" })).toBeNull();
    expect(document.activeElement).toBe(button);
    expect(calls.update).toHaveLength(0);
  });

  it("无 AI 配置时如实说明前置条件，不伪装可分析", async () => {
    const { gateway } = makeGatewayStub(makeJd());
    render(
      <ToastProvider>
        <JdDetailClient gateway={gateway} checkAiProvider={async () => null} />
      </ToastProvider>,
    );
    await screen.findByText(/^分析需要 AI 配置。/);
    expect(screen.queryByRole("button", { name: /开始分析|重新分析/ })).toBeNull();
    expect(screen.getByRole("link", { name: "前往 AI 设置" }).getAttribute("href")).toBe("/app/settings");
  });
});

describe("差异审核的 source=user 保护（F07-AC05）", () => {
  it("user 字段显示保留提示且无采纳复选框；普通字段可采纳", () => {
    const jd = makeJd();
    const result: JdAnalysisResult = {
      title: { fieldPath: "/title", value: "AI 标题", confidence: 0.9, source: "extracted", evidenceText: "AI 标题", evidenceRange: null, unavailable: false },
      company: { fieldPath: "/company", value: "合成公司", confidence: 0.9, source: "extracted", evidenceText: null, evidenceRange: null, unavailable: false },
      responsibilities: [],
      requirements: [],
      preferredQualifications: [],
      hardSkills: [
        { fieldPath: "/hardSkills/0", value: "TypeScript", confidence: 0.9, source: "extracted", evidenceText: "TypeScript", evidenceRange: null, unavailable: false },
      ],
      softSkills: [],
      education: [],
      experienceYears: { fieldPath: "/experienceYears", value: null, confidence: 0, source: "unavailable", evidenceText: null, evidenceRange: null, unavailable: true },
      languageRequirements: [],
      keywords: [],
      warnings: [],
    };
    const onToggle = vi.fn();
    render(
      <ToastProvider>
        <JdAnalysisReview
          jd={jd}
          result={result}
          adopted={new Set()}
          onToggle={onToggle}
          onAdoptAll={() => {}}
          onApply={() => {}}
          onDiscard={() => {}}
          busy={false}
        />
      </ToastProvider>,
    );

    // user 保护字段：保留提示，无复选框。
    expect(screen.getByText(/已保留我的修改/)).toBeTruthy();
    // 可采纳字段（硬技能）有复选框。
    const checkboxes = screen.getAllByRole("checkbox");
    // 1 个「显示未变化的字段」+ 1 个「采纳候选值」（hardSkills）
    expect(checkboxes.length).toBe(2);
    fireEvent.click(checkboxes[1]!);
    expect(onToggle).toHaveBeenCalledWith("/hardSkills", true);
  });
});
