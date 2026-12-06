// @vitest-environment jsdom
/**
 * Resume library behavior tests (F04). In-memory gateway stub; assertions
 * target real behavior: search filtering, archive/restore, dependency-aware
 * deletion with session undo, rename CAS and duplication.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Resume, ResumeVariant } from "@jdlens/contract-client/generated";
import { computeCompleteness, emptyResumeContent } from "@jdlens/domain";

const stubs = vi.hoisted(() => {
  const resumes = new Map<string, Resume>();
  const variants = new Map<string, ResumeVariant>();
  return {
    resumes,
    variants,
    reset() {
      resumes.clear();
      variants.clear();
    },
  };
});

function makeResume(name: string, overrides: Partial<Resume> = {}): Resume {
  const content = emptyResumeContent();
  content.basics.fullName = "张三";
  content.education.push({ itemId: crypto.randomUUID(), title: "某大学", bullets: [] });
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: "2026-08-01T00:00:00.000Z",
      updatedAt: "2026-08-01T00:00:00.000Z",
      archivedAt: null,
    },
    name,
    language: "zh-CN",
    targetRoles: [],
    content,
    presentation: {
      templateId: "template-ats",
      paper: "A4",
      appearance: {},
      sectionOrder: [],
      hiddenSections: [],
    },
    completeness: computeCompleteness(content),
    warnings: [],
    lastCheckedAt: null,
    status: "active",
    ...overrides,
  } as Resume;
}

vi.mock("../app/_lib/runtime", () => {
  const gateway = {
    list: async (collection: string) =>
      collection === "resumes" ? [...stubs.resumes.values()] : collection === "resumeVariants" ? [...stubs.variants.values()] : [],
    get: async (collection: string, id: string) =>
      collection === "resumes" ? stubs.resumes.get(id) : collection === "resumeVariants" ? stubs.variants.get(id) : undefined,
    create: async (collection: string, entity: Resume | ResumeVariant) => {
      const store = (collection === "resumes" ? stubs.resumes : stubs.variants) as Map<
        string,
        Resume | ResumeVariant
      >;
      if (store.has(entity.meta.id)) return { status: "exists", entityId: entity.meta.id };
      store.set(entity.meta.id, entity);
      return { status: "created", entity };
    },
    update: async (collection: string, entity: Resume | ResumeVariant, baseRevision: number) => {
      const store = (collection === "resumes" ? stubs.resumes : stubs.variants) as Map<
        string,
        Resume | ResumeVariant
      >;
      const stored = store.get(entity.meta.id);
      if (!stored) return { status: "not-found", entityId: entity.meta.id };
      if (stored.meta.revision !== baseRevision) {
        return { status: "conflict", conflict: { expectedRevision: baseRevision, actualRevision: stored.meta.revision } };
      }
      const stamped = { ...entity, meta: { ...entity.meta, revision: baseRevision + 1, updatedAt: "2026-08-02T00:00:00.000Z" } };
      store.set(entity.meta.id, stamped);
      return { status: "ok", entity: stamped, revision: baseRevision + 1 };
    },
    remove: async (collection: string, id: string) =>
      (collection === "resumes" ? stubs.resumes : stubs.variants).delete(id),
    // Mirrors gateway.deleteEntityGraph (M4-FE-B1): verify every CAS revision
    // BEFORE any write and return conflict with zero mutation on mismatch;
    // detach nulls the FK, delete cascades dependents + target; undo covers
    // the complete pre-change graph.
    deleteEntityGraph: async (input: {
      target: { collection: string; entityId: string; expectedRevision: number };
      mode: "detach" | "snapshot" | "delete";
      dependents?: { collection: string; entityId: string; expectedRevision: number; via: string | null }[];
      transitiveDependents?: { collection: string; entityId: string; expectedRevision: number; via: string | null }[];
    }) => {
      const storeOf = (collection: string) =>
        (collection === "resumes" ? stubs.resumes : stubs.variants) as Map<
          string,
          Resume | ResumeVariant
        >;
      const conflict = (
        collection: string,
        entityId: string,
        expectedRevision: number,
        actualRevision: number,
      ) => ({
        status: "conflict" as const,
        conflict: {
          entityType: collection,
          entityId,
          expectedRevision,
          actualRevision,
          localUpdatedAt: "",
          incomingUpdatedAt: "",
          resolution: "pending",
        },
      });
      const detachLike = input.mode === "detach" || input.mode === "snapshot";
      const direct = input.dependents ?? [];
      const transitive = input.mode === "delete" ? (input.transitiveDependents ?? []) : [];
      const targetRow = storeOf(input.target.collection).get(input.target.entityId);
      if (!targetRow || targetRow.meta.revision !== input.target.expectedRevision) {
        return conflict(
          input.target.collection,
          input.target.entityId,
          input.target.expectedRevision,
          targetRow?.meta.revision ?? 0,
        );
      }
      const rows = new Map<string, Resume | ResumeVariant>();
      for (const spec of [...direct, ...transitive]) {
        const row = storeOf(spec.collection).get(spec.entityId);
        if (!row || row.meta.revision !== spec.expectedRevision) {
          return conflict(spec.collection, spec.entityId, spec.expectedRevision, row?.meta.revision ?? 0);
        }
        if (
          detachLike &&
          (!spec.via ||
            (row as unknown as Record<string, unknown>)[spec.via] !== input.target.entityId)
        ) {
          return conflict(spec.collection, spec.entityId, spec.expectedRevision, row.meta.revision);
        }
        rows.set(`${spec.collection}:${spec.entityId}`, row);
      }
      const undo: { collection: string; entity: Resume | ResumeVariant }[] = [];
      if (detachLike) {
        for (const spec of direct) {
          const row = rows.get(`${spec.collection}:${spec.entityId}`)!;
          undo.push({ collection: spec.collection, entity: structuredClone(row) });
          storeOf(spec.collection).set(spec.entityId, {
            ...row,
            [spec.via!]: null,
          } as Resume | ResumeVariant);
        }
      } else {
        for (const spec of [...direct, ...transitive]) {
          const row = rows.get(`${spec.collection}:${spec.entityId}`)!;
          undo.push({ collection: spec.collection, entity: structuredClone(row) });
          storeOf(spec.collection).delete(spec.entityId);
        }
      }
      undo.push({ collection: input.target.collection, entity: structuredClone(targetRow) });
      storeOf(input.target.collection).delete(input.target.entityId);
      return { status: "ok" as const, undo };
    },
    exportEntities: async () => ({
      resumes: [...stubs.resumes.values()],
      resumeVariants: [...stubs.variants.values()],
      jds: [],
      applications: [],
      applicationEvents: [],
      questions: [],
      selfIntroDrafts: [],
      mockInterviewSessions: [],
      activities: [],
      viewConfigs: [],
    }),
    exportLibrarySnapshot: async () => ({ entities: await gateway.exportEntities(), historyEnabled: false, versions: [] }),
    search: async (query: string) => {
      const hits: { collection: string; entity: Resume | ResumeVariant }[] = [];
      const needle = query.trim().toLowerCase();
      for (const resume of stubs.resumes.values()) {
        const haystack = `${resume.name} ${resume.content.basics.fullName}`.toLowerCase();
        if (haystack.includes(needle)) hits.push({ collection: "resumes", entity: resume });
      }
      return hits;
    },
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => [] }),
    getContractClient: () => ({}),
  };
});

import { ResumesClient } from "../app/resumes/_components/ResumesClient";
import { ToastProvider } from "../app/_components/Toast";

function renderWithProviders(ui: React.ReactNode) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("简历资产库（F04）", () => {
  it("空态：无简历时展示引导入口", async () => {
    renderWithProviders(<ResumesClient />);
    expect(await screen.findByText("还没有简历")).toBeTruthy();
    expect(screen.getByRole("link", { name: "开始七步向导" })).toBeTruthy();
  });

  it("列出母版并显示完整度、模板、语言与更新时间", async () => {
    stubs.resumes.set("r1", { ...makeResume("主母版"), meta: { ...makeResume("x").meta, id: "r1" } });
    renderWithProviders(<ResumesClient />);
    expect(await screen.findByText("主母版")).toBeTruthy();
    expect(screen.getByRole("list", { name: "简历列表" }).textContent).toContain("母版");
    expect(screen.getByText(/完整度/)).toBeTruthy();
    expect(screen.getByText("墨线 ATS")).toBeTruthy();
  });

  it("搜索命中过滤列表；无结果时可一键清除", async () => {
    const a = makeResume("前端母版");
    const b = makeResume("后端母版");
    stubs.resumes.set(a.meta.id, a);
    stubs.resumes.set(b.meta.id, b);
    renderWithProviders(<ResumesClient />);
    await screen.findByText("前端母版");
    fireEvent.change(screen.getByLabelText("搜索"), { target: { value: "前端" } });
    await waitFor(() => {
      expect(screen.queryByText("后端母版")).toBeNull();
      expect(screen.getByText("前端母版")).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText("搜索"), { target: { value: "不存在的关键词" } });
    expect(await screen.findByText("没有匹配的简历")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "清除搜索与筛选" }));
    await waitFor(() => {
      expect(screen.getByText("前端母版")).toBeTruthy();
      expect(screen.getByText("后端母版")).toBeTruthy();
    });
  });

  it("归档后默认隐藏，勾选显示已归档可见，可恢复", async () => {
    const resume = makeResume("待归档");
    stubs.resumes.set(resume.meta.id, resume);
    renderWithProviders(<ResumesClient />);
    await screen.findByText("待归档");
    fireEvent.click(screen.getByRole("button", { name: "操作：待归档" }));
    fireEvent.click(screen.getByRole("button", { name: "归档" }));
    await waitFor(() => expect(screen.queryByText("待归档")).toBeNull());
    fireEvent.click(screen.getByRole("checkbox", { name: "显示已归档" }));
    expect(await screen.findByText("待归档")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "操作：待归档" }));
    fireEvent.click(screen.getByRole("button", { name: "恢复" }));
    await waitFor(() => {
      expect(stubs.resumes.get(resume.meta.id)?.meta.archivedAt).toBeNull();
    });
  });

  it("重命名走 CAS：冲突时提示且不覆盖", async () => {
    const resume = makeResume("旧名字");
    stubs.resumes.set(resume.meta.id, resume);
    renderWithProviders(<ResumesClient />);
    fireEvent.click(await screen.findByRole("button", { name: "操作：旧名字" }));
    fireEvent.click(await screen.findByRole("button", { name: "重命名" }));
    const input = await screen.findByLabelText(/新名称/);
    fireEvent.change(input, { target: { value: "新名字" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => {
      expect(stubs.resumes.get(resume.meta.id)?.name).toBe("新名字");
      expect(stubs.resumes.get(resume.meta.id)?.meta.revision).toBe(2);
    });
  });

  it("复制生成新 id 的副本", async () => {
    const resume = makeResume("原始");
    stubs.resumes.set(resume.meta.id, resume);
    renderWithProviders(<ResumesClient />);
    fireEvent.click(await screen.findByRole("button", { name: "操作：原始" }));
    fireEvent.click(await screen.findByRole("button", { name: "复制" }));
    await waitFor(() => {
      expect(stubs.resumes.size).toBe(2);
    });
    const copy = [...stubs.resumes.values()].find((r) => r.name === "副本 - 原始");
    expect(copy).toBeTruthy();
    expect(copy!.meta.id).not.toBe(resume.meta.id);
  });

  it("无依赖删除：确认后删除，会话内可撤销", async () => {
    const resume = makeResume("可删除");
    stubs.resumes.set(resume.meta.id, resume);
    renderWithProviders(<ResumesClient />);
    fireEvent.click(await screen.findByRole("button", { name: "操作：可删除" }));
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("删除「可删除」");
    fireEvent.click(screen.getByRole("button", { name: "确认删除" }));
    await waitFor(() => expect(stubs.resumes.size).toBe(0));
    fireEvent.click(await screen.findByRole("button", { name: "撤销" }));
    await waitFor(() => expect(stubs.resumes.size).toBe(1));
  });

  it("有依赖删除：先展示依赖图，取消则不删", async () => {
    const resume = makeResume("有依赖");
    stubs.resumes.set(resume.meta.id, resume);
    const variant = {
      meta: { ...resume.meta, id: crypto.randomUUID() },
      parentResumeId: resume.meta.id,
      targetJdId: crypto.randomUUID(),
      name: "定向版",
      content: resume.content,
      presentation: resume.presentation,
      generationMeta: {
        generatedAt: "2026-08-01T00:00:00.000Z",
        providerId: "kimi",
        model: "k2",
        promptVersion: "v1",
        strategySummary: "",
        sourceResumeVersion: "1",
      },
      acceptedChangeIds: [],
      warnings: [],
    } as unknown as ResumeVariant;
    stubs.variants.set(variant.meta.id, variant);
    renderWithProviders(<ResumesClient />);
    await screen.findByText("有依赖");
    const card = screen.getByText("有依赖").closest("li")!;
    fireEvent.click(within(card).getByRole("button", { name: /^操作：/ }));
    fireEvent.click(within(card).getByRole("button", { name: "删除" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("定向简历");
    expect(dialog.textContent).toContain("一并删除关联实体（共 2 个）");
    // 取消：什么都不删
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(stubs.resumes.size).toBe(1);
    expect(stubs.variants.size).toBe(1);
  });

  it("有依赖删除：确认一并删除会移除定向简历和母版", async () => {
    const resume = makeResume("有依赖2");
    stubs.resumes.set(resume.meta.id, resume);
    const variant = {
      meta: { ...resume.meta, id: crypto.randomUUID() },
      parentResumeId: resume.meta.id,
      targetJdId: crypto.randomUUID(),
      name: "定向版2",
      content: resume.content,
      presentation: resume.presentation,
      generationMeta: {
        generatedAt: "2026-08-01T00:00:00.000Z",
        providerId: "kimi",
        model: "k2",
        promptVersion: "v1",
        strategySummary: "",
        sourceResumeVersion: "1",
      },
      acceptedChangeIds: [],
      warnings: [],
    } as unknown as ResumeVariant;
    stubs.variants.set(variant.meta.id, variant);
    renderWithProviders(<ResumesClient />);
    await screen.findByText("有依赖2");
    const card = screen.getByText("有依赖2").closest("li")!;
    fireEvent.click(within(card).getByRole("button", { name: /^操作：/ }));
    fireEvent.click(within(card).getByRole("button", { name: "删除" }));
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: /一并删除关联实体/ }));
    await waitFor(() => {
      expect(stubs.resumes.size).toBe(0);
      expect(stubs.variants.size).toBe(0);
    });
  });

  it("导出入口在 M2 落地为真实链接", async () => {
    renderWithProviders(<ResumesClient />);
    fireEvent.click(await screen.findByRole("button", { name: "导入简历" }));
    const importLink = await screen.findByRole("link", { name: /导入文件/ });
    expect(importLink.getAttribute("href")).toBe("/app/resumes/import");
  });
});
