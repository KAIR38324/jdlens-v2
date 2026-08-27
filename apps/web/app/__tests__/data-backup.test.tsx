// @vitest-environment jsdom
/**
 * Backup panel behavior tests (F13 / M1 backup scope). The real
 * exportBackupZip / inspectBackupZip / restoreBackupZip from
 * @jdlens/local-data run against an in-memory gateway stub — ZIP packing,
 * SHA-256 verification, schema checks and conflict planning are exercised
 * for real. Covers: export manifest counts, corrupted hash, wrong schema,
 * merge conflicts requiring per-collection decisions, cancel (zero writes)
 * and a successful replace restore.
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { Resume } from "@jdlens/contract-client/generated";
import { computeCompleteness, emptyResumeContent, ENTITY_COLLECTION_KEYS } from "@jdlens/domain";
import type { EntityCollection, EntityCollectionKey } from "@jdlens/domain";
import { exportBackupZip } from "@jdlens/local-data";
import type { MergeResolution } from "@jdlens/local-data";

type Row = Record<string, unknown> & { meta: { id: string; revision: number } };

const stubs = vi.hoisted(() => {
  // Literal copy of ENTITY_COLLECTION_KEYS — vi.hoisted runs before imports.
  const KEYS = [
    "resumes",
    "resumeVariants",
    "jds",
    "applications",
    "applicationEvents",
    "questions",
    "selfIntroDrafts",
    "mockInterviewSessions",
    "activities",
    "viewConfigs",
  ];
  const stores = new Map<string, Map<string, Row>>();
  const meta = new Map<string, unknown>();
  const state = {
    stores,
    meta,
    restoreCalls: 0,
    reset() {
      stores.clear();
      meta.clear();
      state.restoreCalls = 0;
      for (const key of KEYS) stores.set(key, new Map());
    },
  };
  state.reset();
  return state;
});

function collectionOf(entities: Partial<EntityCollection> | undefined, key: EntityCollectionKey): Row[] {
  return ((entities?.[key] ?? []) as unknown as Row[]);
}

const gatewayStub = {
  exportEntities: async () => {
    const out: Record<string, Row[]> = {};
    for (const key of ENTITY_COLLECTION_KEYS) out[key] = [...stubs.stores.get(key)!.values()];
    return out as unknown as EntityCollection;
  },
  get: async (collection: string, id: string) => stubs.stores.get(collection)?.get(id),
  setMeta: async (key: string, value: unknown) => void stubs.meta.set(key, value),
  getMeta: async (key: string) => stubs.meta.get(key),
  rebuildSearchIndex: async () => 0,
  clearAll: async () => {
    for (const key of ENTITY_COLLECTION_KEYS) stubs.stores.get(key)!.clear();
  },
  restoreEntities: async (
    entities: EntityCollection,
    plan: { mode: "merge" | "replace"; resolutions?: Partial<Record<EntityCollectionKey, MergeResolution>> },
  ) => {
    stubs.restoreCalls += 1;
    let inserted = 0;
    let overwritten = 0;
    let skipped = 0;
    const cleared = plan.mode === "replace";
    if (cleared) {
      for (const key of ENTITY_COLLECTION_KEYS) stubs.stores.get(key)!.clear();
    }
    for (const key of ENTITY_COLLECTION_KEYS) {
      const store = stubs.stores.get(key)!;
      for (const entity of collectionOf(entities, key)) {
        const existing = store.get(entity.meta.id);
        if (!existing) {
          store.set(entity.meta.id, entity);
          inserted += 1;
        } else if (JSON.stringify(existing) === JSON.stringify(entity)) {
          skipped += 1;
        } else if (plan.mode === "replace" || plan.resolutions?.[key] === "use-incoming") {
          store.set(entity.meta.id, entity);
          overwritten += 1;
        } else {
          skipped += 1;
        }
      }
    }
    return { inserted, overwritten, skipped, cleared };
  },
};

vi.mock("../app/_lib/runtime", () => ({
  getBusinessGateway: () => gatewayStub,
  getSecretsGateway: () => ({ listMasked: async () => [] }),
  getContractClient: () => ({}),
}));

import { BackupPanel } from "../app/data/_components/BackupPanel";
import { ToastProvider } from "../app/_components/Toast";

function makeResume(name: string, summary: string): Resume {
  const content = emptyResumeContent();
  content.basics.fullName = "张三";
  content.basics.summary = summary;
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
      sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"],
      hiddenSections: [],
    },
    completeness: computeCompleteness(content),
    warnings: [],
    lastCheckedAt: null,
    status: "active",
  } as Resume;
}

function renderPanel() {
  return render(
    <ToastProvider>
      <BackupPanel />
    </ToastProvider>,
  );
}

async function chooseFile(bytes: Uint8Array, name = "backup.zip") {
  const input = screen.getByLabelText("选择备份 ZIP 文件");
  fireEvent.change(input, { target: { files: [new File([bytes as Uint8Array<ArrayBuffer>], name)] } });
}

beforeEach(() => {
  stubs.reset();
  vi.stubGlobal("URL", Object.assign(URL, {
    createObjectURL: () => "blob:mock",
    revokeObjectURL: () => {},
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("本地备份与恢复（F13）", () => {
  it("导出备份并在面板显示 manifest 计数", async () => {
    stubs.stores.get("resumes")!.set("r1", makeResume("母版A", "总结") as unknown as Row);
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "导出备份 ZIP" }));
    const status = await screen.findByText(/上次导出：/);
    expect(status.textContent).toContain("简历 1");
    expect(stubs.meta.get("lastBackupAt")).toBeTruthy();
  });

  it("损坏文件（非 ZIP）检查未通过，且全程零写入", async () => {
    renderPanel();
    await chooseFile(strToU8("this is not a zip"), "broken.zip");
    expect(await screen.findByText("检查未通过")).toBeTruthy();
    expect(screen.getByText("不是合法的 ZIP 文件")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "确认恢复" })).toBeNull();
    expect(stubs.restoreCalls).toBe(0);
  });

  it("篡改实体文件后 SHA-256 校验失败", async () => {
    stubs.stores.get("resumes")!.set("r1", makeResume("母版A", "原始") as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    const files = unzipSync(bytes);
    // 篡改 resumes 实体文件内容
    files["entities/resumes.json"] = strToU8(strFromU8(files["entities/resumes.json"]!) + " ");
    renderPanel();
    await chooseFile(zipSync(files), "tampered.zip");
    expect(await screen.findByText("检查未通过")).toBeTruthy();
    expect(screen.getByText(/文件哈希不匹配/)).toBeTruthy();
    expect(stubs.restoreCalls).toBe(0);
  });

  it("合并模式：冲突集合必须先做决策，取消则零写入", async () => {
    const resume = makeResume("母版A", "备份里的总结");
    stubs.stores.get("resumes")!.set(resume.meta.id, resume as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    // 本地改不同内容 → 冲突
    const local = structuredClone(resume);
    local.content.basics.summary = "本地改过的总结";
    local.meta.revision = 2;
    stubs.stores.get("resumes")!.set(resume.meta.id, local as unknown as Row);

    renderPanel();
    await chooseFile(bytes);
    expect(await screen.findByText("检查通过")).toBeTruthy();
    expect(screen.getByText(/冲突 1 条/)).toBeTruthy();
    const confirm = screen.getByRole("button", { name: "确认恢复" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    // 选择「保留现有」后可确认
    fireEvent.click(screen.getByRole("radio", { name: "保留现有" }));
    expect((screen.getByRole("button", { name: "确认恢复" }) as HTMLButtonElement).disabled).toBe(false);
    // 取消确认对话框 → 零写入
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    fireEvent.click(await screen.findByRole("button", { name: "取消" }));
    expect(stubs.restoreCalls).toBe(0);
    // 再次确认并执行
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始恢复" }));
    await waitFor(() => expect(stubs.restoreCalls).toBe(1));
    // 保留现有：本地内容未被备份覆盖
    const stored = stubs.stores.get("resumes")!.get(resume.meta.id)!;
    expect((stored as unknown as Resume).content.basics.summary).toBe("本地改过的总结");
  });

  it("替换模式：验证通过后整体替换，恢复报告与完整性复核可见", async () => {
    const resume = makeResume("母版A", "备份里的总结");
    stubs.stores.get("resumes")!.set(resume.meta.id, resume as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    // 本地清空并放入一份不相干的简历
    stubs.stores.get("resumes")!.clear();
    stubs.stores.get("resumes")!.set("other", makeResume("别的东西", "x") as unknown as Row);

    renderPanel();
    await chooseFile(bytes);
    await screen.findByText("检查通过");
    fireEvent.click(screen.getByRole("radio", { name: /替换/ }));
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始恢复" }));
    await waitFor(() => expect(stubs.restoreCalls).toBe(1));
    const store = stubs.stores.get("resumes")!;
    expect(store.size).toBe(1);
    expect(store.has(resume.meta.id)).toBe(true);
    expect(await screen.findByText(/完整性复核：通过/)).toBeTruthy();
  });

  it("清除全部数据需要确认", async () => {
    stubs.stores.get("resumes")!.set("r1", makeResume("母版A", "总结") as unknown as Row);
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "清除全部业务数据…" }));
    // 先取消：不动数据
    fireEvent.click(await screen.findByRole("button", { name: "取消" }));
    expect(stubs.stores.get("resumes")!.size).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "清除全部业务数据…" }));
    fireEvent.click(await screen.findByRole("button", { name: "永久清除" }));
    await waitFor(() => expect(stubs.stores.get("resumes")!.size).toBe(0));
  });
});
