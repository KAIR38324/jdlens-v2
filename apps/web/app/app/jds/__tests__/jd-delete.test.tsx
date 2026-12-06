// @vitest-environment jsdom
/**
 * JD 列表页删除流程（F07-AC06 + M2-FE-A04）：有关联实体时必须先列出依赖并
 * 由用户选择 取消 / 解除关联 / 一并删除；删除/解绑通过 gateway 的图级原子
 * 操作 deleteEntityGraph 完成 —— 冲突时全有或全无，不产生部分变更，也不
 * 出现虚假成功提示。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Application, JD } from "@jdlens/contract-client/generated";
import { emptyEntityCollection } from "@jdlens/domain";
import type {
  BusinessGateway,
  DeleteEntityGraphInput,
  DeleteEntityGraphResult,
} from "@jdlens/local-data";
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

type Row = { meta: { id: string; revision: number } } & Record<string, unknown>;

/**
 * In-memory deleteEntityGraph stub with the real gateway's all-or-nothing
 * semantics: every CAS check runs BEFORE any write; a mismatch returns
 * conflict without touching a single row.
 */
function makeGatewayStub(jds: JD[], applications: Application[]) {
  const rows = new Map(jds.map((jd) => [jd.meta.id, jd as unknown as Row]));
  const appRows = new Map(applications.map((a) => [a.meta.id, a as unknown as Row]));
  const calls = { graph: [] as DeleteEntityGraphInput[] };
  const rowOf = (collection: string, id: string) =>
    collection === "jds" ? rows.get(id) : appRows.get(id);
  const gateway = {
    list: async (collection: string) =>
      collection === "jds" ? [...rows.values()] : collection === "applications" ? [...appRows.values()] : [],
    exportEntities: async () => ({
      ...emptyEntityCollection(),
      jds: [...rows.values()] as unknown as JD[],
      applications: [...appRows.values()] as unknown as Application[],
    }),
    get: async (collection: string, id: string) => rowOf(collection, id),
    create: async (collection: string, entity: Row) => {
      (collection === "jds" ? rows : appRows).set(entity.meta.id, entity);
      return { status: "created" as const, entity };
    },
    update: async (collection: string, entity: Row, baseRevision: number) => {
      const stored = rowOf(collection, entity.meta.id);
      if (!stored || stored.meta.revision !== baseRevision) {
        return { status: "conflict" as const };
      }
      (collection === "jds" ? rows : appRows).set(entity.meta.id, entity);
      return { status: "ok" as const, entity, revision: entity.meta.revision };
    },
    deleteEntityGraph: async (input: DeleteEntityGraphInput): Promise<DeleteEntityGraphResult> => {
      calls.graph.push(input);
      const specs = [...(input.dependents ?? []), ...(input.transitiveDependents ?? [])];
      const conflictOn = (collection: string, entityId: string): DeleteEntityGraphResult => ({
        status: "conflict",
        conflict: {
          entityType: collection as never,
          entityId,
          expectedRevision: 0,
          actualRevision: 1,
          localUpdatedAt: "",
          incomingUpdatedAt: "",
          resolution: "pending",
        },
      });
      // Phase 1: verify everything BEFORE any write.
      const target = rowOf(input.target.collection, input.target.entityId);
      if (!target || target.meta.revision !== input.target.expectedRevision) {
        return conflictOn(input.target.collection, input.target.entityId);
      }
      for (const spec of specs) {
        const row = rowOf(spec.collection, spec.entityId);
        if (!row || row.meta.revision !== spec.expectedRevision) {
          return conflictOn(spec.collection, spec.entityId);
        }
      }
      // Phase 2: writes.
      const undo = [];
      if (input.mode === "detach") {
        for (const spec of input.dependents ?? []) {
          const row = rowOf(spec.collection, spec.entityId)!;
          undo.push({ collection: spec.collection, entity: row });
          appRows.set(spec.entityId, {
            ...row,
            [spec.via!]: null,
            meta: { ...row.meta, revision: row.meta.revision + 1 },
          });
        }
      } else {
        for (const spec of specs) {
          undo.push({ collection: spec.collection, entity: rowOf(spec.collection, spec.entityId)! });
          appRows.delete(spec.entityId);
        }
      }
      undo.push({ collection: input.target.collection, entity: target });
      rows.delete(input.target.entityId);
      return { status: "ok", undo } as unknown as DeleteEntityGraphResult;
    },
    search: async () => [],
    calls,
  };
  return { gateway: gateway as unknown as BusinessGateway, calls, rows, appRows };
}

afterEach(cleanup);

describe("删除依赖提示（F07-AC06）", () => {
  it("删除有关联投递的 JD：列出依赖，解除关联后删除（图级原子 op，FK 置空）", async () => {
    const jd = makeJd("jd-1");
    const application = makeApplication("jd-1");
    const { gateway, calls, rows, appRows } = makeGatewayStub([jd], [application]);

    render(
      <ToastProvider>
        <JdsClient gateway={gateway} />
      </ToastProvider>,
    );

    await screen.findByText("后端工程师");
    fireEvent.click(screen.getByRole("button", { name: "操作：后端工程师" }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    // 对话框列出关联投递，且提供解除关联选项。
    await screen.findByText(/以下实体引用了这份 JD/);
    expect(screen.getByText(/投递（/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "解除关联后删除" }));

    // 一次图级调用：detach 模式，dependent 携带 via=jdId 与 CAS 期望 revision。
    await waitFor(() => expect(calls.graph).toHaveLength(1));
    const call = calls.graph[0]!;
    expect(call.mode).toBe("detach");
    expect(call.target).toMatchObject({ collection: "jds", entityId: "jd-1", expectedRevision: 1 });
    expect(call.dependents).toHaveLength(1);
    expect(call.dependents![0]).toMatchObject({
      collection: "applications",
      entityId: application.meta.id,
      via: "jdId",
      expectedRevision: 1,
    });
    // 投递被保留，仅 jdId 置空（detach），不是删除。
    const kept = appRows.get(application.meta.id)!;
    expect(kept["jdId"]).toBeNull();
    expect(kept.meta.revision).toBe(2);
    expect(rows.has("jd-1")).toBe(false);
  });

  it("无关联 JD 直接确认删除，并提供会话内撤销", async () => {
    const jd = makeJd("jd-2");
    const { gateway, calls, rows } = makeGatewayStub([jd], []);

    render(
      <ToastProvider>
        <JdsClient gateway={gateway} />
      </ToastProvider>,
    );

    await screen.findByText("后端工程师");
    fireEvent.click(screen.getByRole("button", { name: "操作：后端工程师" }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    await screen.findByText(/删除后不可直接恢复/);
    fireEvent.click(screen.getByRole("button", { name: "确认删除" }));

    await waitFor(() => expect(calls.graph).toHaveLength(1));
    expect(calls.graph[0]!.mode).toBe("delete");
    expect(rows.has("jd-2")).toBe(false);
    // 撤销按钮出现在 toast 中（会话内可撤销）。
    await screen.findByRole("button", { name: "撤销" });
  });

  it("图级操作冲突：不删任何东西、无虚假成功提示、JD 仍在列表", async () => {
    const jd = makeJd("jd-3");
    const application = makeApplication("jd-3");
    const { gateway, rows, appRows } = makeGatewayStub([jd], [application]);

    render(
      <ToastProvider>
        <JdsClient gateway={gateway} />
      </ToastProvider>,
    );

    await screen.findByText("后端工程师");
    fireEvent.click(screen.getByRole("button", { name: "操作：后端工程师" }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    await screen.findByText(/以下实体引用了这份 JD/);
    // 计划生成之后、确认之前：另一个写入者改动了投递，CAS 必然冲突。
    appRows.set(application.meta.id, {
      ...appRows.get(application.meta.id)!,
      meta: { ...application.meta, revision: 2 },
    });
    fireEvent.click(screen.getByRole("button", { name: "解除关联后删除" }));

    // 如实失败提示（非成功 toast），且没有撤销入口（没有部分变更可撤销）。
    await screen.findByText(/删除未执行/);
    expect(screen.queryByRole("button", { name: "撤销" })).toBeNull();
    // 全有或全无：JD 与投递均保持原样。
    expect(rows.has("jd-3")).toBe(true);
    expect(appRows.get(application.meta.id)!["jdId"]).toBe("jd-3");
    // 冲突后列表刷新，JD 仍然可见。
    await screen.findByText("后端工程师");
  });
});
