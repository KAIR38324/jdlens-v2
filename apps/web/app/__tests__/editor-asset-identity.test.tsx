// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { CustomResume, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
const state = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../app/_lib/runtime", () => ({ getBusinessGateway: () => ({ get: state.get }) }));
import { AssetIdentity } from "../app/resumes/[id]/edit/_components/AssetIdentity";
afterEach(() => { cleanup(); state.get.mockReset(); });

it("distinguishes all three collection identities and exposes only a real existing source master", async () => {
  const master = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
  const custom = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/custom-facts.json", "utf8")) as CustomResume;
  custom.parentResumeId = master.meta.id;
  const variant: ResumeVariant = { meta: { ...master.meta, id: crypto.randomUUID() }, name: "岗位版", parentResumeId: master.meta.id, targetJdId: crypto.randomUUID(), content: structuredClone(master.content), presentation: structuredClone(master.presentation), generationMeta: { generatedAt: master.meta.createdAt, providerId: "kimi", model: "synthetic", promptVersion: "test-1", strategySummary: "合成", sourceResumeVersion: "1" }, acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "首版", exportHistory: [] };
  state.get.mockResolvedValue(master);
  const view = render(<AssetIdentity asset={{ kind: "master", collection: "resumes", entity: master }} />);
  expect(screen.getByText("母版", { exact: true })).toBeTruthy(); expect(state.get).not.toHaveBeenCalled();
  view.rerender(<AssetIdentity asset={{ kind: "variant", collection: "resumeVariants", entity: variant }} />);
  expect(await screen.findByRole("link", { name: `来源母版：${master.name}` })).toHaveProperty("href", `http://localhost:3000/app/resumes/${master.meta.id}/edit`);
  expect(screen.getByText("定向简历")).toBeTruthy(); expect(state.get).toHaveBeenCalledWith("resumes", master.meta.id);
  view.rerender(<AssetIdentity asset={{ kind: "custom", collection: "customResumes", entity: custom }} />);
  expect(screen.getByText("自定义简历")).toBeTruthy(); expect(screen.getByRole("link")).toBeTruthy();
  state.get.mockResolvedValue(null);
  view.rerender(<AssetIdentity asset={{ kind: "custom", collection: "customResumes", entity: { ...custom, parentResumeId: crypto.randomUUID() } }} />);
  expect(await screen.findByText(/来源母版已删除或不可用/)).toBeTruthy(); expect(screen.queryByRole("link")).toBeNull();
});
