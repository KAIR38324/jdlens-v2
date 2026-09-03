// @vitest-environment jsdom
/**
 * JD 列表页删除流程（F07-AC06）：有关联实体时必须先列出依赖并由用户选择
 * 取消 / 解除关联 / 一并删除；解除关联通过 CAS 将 FK 置空，禁止静默级联。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Application, JD } from "@jdlens/contract-client/generated";
import { emptyEntityCollection } from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";
import { ToastProvider } from "../../../app/_components/Toast";
import { JdsClient } from "../_components/JdsClient";

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useParams: () => ({ id: "unused" }),
  useSearchParams: () => new URLSearchParams(),
}));

function makeJd(id: string): JD {
  return {
    meta: {
      id,
      schemaVersion: "2.0.0",
      revision: 1,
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
    rawText: "负责 Node.js 服务开发。",
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [],
    parseStatus: "raw",
    confidence: 0,
    warnings: [],
  } as JD;
}

function makeApplication(jdId: string): Application {
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: "2026-08-14T08:00:00Z",
      updatedAt: "2026-08-14T08:00:00Z",
      archivedAt: null,
    },
    jdId,
    company: "合成公司",
    position: "后端工程师",
  } as unknown as Application;
}

function makeGatewayStub(jds: JD[], applications: Application[]) {
  const rows = new Map(jds.map((jd) => [jd.meta.id, jd as unknown as Record<string, unknown>]));
  const appRows = new Map(applications.map((a) => [a.meta.id, a as unknown as Record<string, unknown>]));
  const calls = {
    update: [] as { collection: string; entity: Record<string, unknown> }[],
    remove: [] as { collection: string; id: string }[],
  };
  const gateway = {
    list: async (collection: string) =>
      collection === "jds" ? [...rows.values()] : collection === "applications" ? [...appRows.values()] : [],
    exportEntities: async () => ({
      ...emptyEntityCollection(),
      jds: [...rows.values()] as unknown as JD[],
      applications: [...appRows.values()] as unknown as Application[],
    }),
    get: async (collection: string, id: string) =>
      collection === "jds" ? rows.get(id) : appRows.get(id),
    update: async (collection: string, entity: Record<string, unknown>) => {
      calls.update.push({ collection, entity });
      appRows.set((entity.meta as { id: string }).id, entity);
      return { status: "ok" as const, entity, revision: 2 };
    },
    remove: async (collection: string, id: string) => {
      calls.remove.push({ collection, id });
      rows.delete(id);
      appRows.delete(id);
      return true;
    },
    search: async () => [],
    calls,
  };
  return { gateway: gateway as unknown as BusinessGateway, calls };
}

afterEach(cleanup);

describe("删除依赖提示（F07-AC06）", () => {
  it("删除有关联投递的 JD：列出依赖，解除关联后删除（FK 置空，非级联）", async () => {
    const jd = makeJd("jd-1");
    const application = makeApplication("jd-1");
    const { gateway, calls } = makeGatewayStub([jd], [application]);

    render(
      <ToastProvider>
        <JdsClient gateway={gateway} />
      </ToastProvider>,
    );

    await screen.findByText("后端工程师");
    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    // 对话框列出关联投递，且提供解除关联选项。
    await screen.findByText(/以下实体引用了这份 JD/);
    expect(screen.getByText(/投递（/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "解除关联后删除" }));

    await waitFor(() => expect(calls.remove.some((r) => r.collection === "jds")).toBe(true));
    // 投递被保留，仅 jdId 置空（detach），不是删除。
    const detach = calls.update.find((u) => u.collection === "applications");
    expect(detach).toBeTruthy();
    expect((detach!.entity as { jdId: string | null }).jdId).toBeNull();
    expect(calls.remove.some((r) => r.collection === "applications")).toBe(false);
  });

  it("无关联 JD 直接确认删除，并提供会话内撤销", async () => {
    const jd = makeJd("jd-2");
    const { gateway, calls } = makeGatewayStub([jd], []);

    render(
      <ToastProvider>
        <JdsClient gateway={gateway} />
      </ToastProvider>,
    );

    await screen.findByText("后端工程师");
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    await screen.findByText(/删除后不可直接恢复/);
    fireEvent.click(screen.getByRole("button", { name: "确认删除" }));

    await waitFor(() => expect(calls.remove).toEqual([{ collection: "jds", id: "jd-2" }]));
    // 撤销按钮出现在 toast 中（会话内可撤销）。
    await screen.findByRole("button", { name: "撤销" });
  });
});
