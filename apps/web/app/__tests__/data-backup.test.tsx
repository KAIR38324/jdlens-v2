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
import { DEFAULT_BACKUP_BUDGETS, exportBackupZip } from "@jdlens/local-data";
import type { ApprovedConflict } from "@jdlens/local-data";

type Row = Record<string, unknown> & { meta: { id: string; revision: number } };

const stubs = vi.hoisted(() => {
  // Literal copy of ENTITY_COLLECTION_KEYS — vi.hoisted runs before imports.
  const KEYS = [
    "resumes",
    "resumeVariants",
    "customResumes",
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
    getCalls: 0,
    restoreError: null as unknown,
    reset() {
      stores.clear();
      meta.clear();
      state.restoreCalls = 0;
      state.getCalls = 0;
      state.restoreError = null;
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
  historyLibraryStatus: async () => ({ enabled: false, canActivate: false, oldEntries: 0 }),
  subscribeBroadcast: () => () => {},
  listAllResumeVersions: async () => [],
  exportLibrarySnapshot: async () => ({ entities: await gatewayStub.exportEntities(), historyEnabled: false, versions: [] }),
  exportEntities: async () => {
    const out: Record<string, Row[]> = {};
    for (const key of ENTITY_COLLECTION_KEYS) out[key] = [...stubs.stores.get(key)!.values()];
    return out as unknown as EntityCollection;
  },
  get: async (collection: string, id: string) => {
    stubs.getCalls += 1;
    return stubs.stores.get(collection)?.get(id);
  },
  setMeta: async (key: string, value: unknown) => void stubs.meta.set(key, value),
  getMeta: async (key: string) => stubs.meta.get(key),
  rebuildSearchIndex: async () => 0,
  clearAll: async () => {
    for (const key of ENTITY_COLLECTION_KEYS) stubs.stores.get(key)!.clear();
  },
  restoreEntities: async (
    entities: EntityCollection,
    plan: { mode: "merge" | "replace"; approvedConflicts?: ApprovedConflict[] },
  ) => {
    stubs.restoreCalls += 1;
    if (stubs.restoreError) throw stubs.restoreError;
    let inserted = 0;
    let overwritten = 0;
    let skipped = 0;
    const cleared = plan.mode === "replace";
    if (cleared) {
      for (const key of ENTITY_COLLECTION_KEYS) stubs.stores.get(key)!.clear();
    }
    // 决议按 collection+entityId 逐条查找（与真实 ApprovedConflict 语义一致）
    const approved = new Map(
      (plan.approvedConflicts ?? []).map((a) => [`${a.collection}${a.entityId}`, a.resolution]),
    );
    for (const key of ENTITY_COLLECTION_KEYS) {
      const store = stubs.stores.get(key)!;
      for (const entity of collectionOf(entities, key)) {
        const existing = store.get(entity.meta.id);
        if (!existing) {
          store.set(entity.meta.id, entity);
          inserted += 1;
        } else if (JSON.stringify(existing) === JSON.stringify(entity)) {
          skipped += 1;
        } else if (plan.mode === "replace" || approved.get(`${key}${entity.meta.id}`) === "use-incoming") {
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

// Controllable worker-client mock (F-R2-B03): lets the race test hold back
// the FIRST inspection while the second runs to completion. Default behavior
// is the real implementation (in-process fallback under jsdom).
const workerControl = vi.hoisted(() => ({
  inspectCalls: 0,
  hook: null as null | ((bytes: Uint8Array, callIndex: number) => Promise<unknown> | undefined),
  reset() {
    workerControl.inspectCalls = 0;
    workerControl.hook = null;
  },
}));

vi.mock("../app/data/_lib/backup-worker-client", async (importOriginal) => {
  const original = await importOriginal<typeof import("../app/data/_lib/backup-worker-client")>();
  return {
    ...original,
    inspectBackupInWorker: (bytes: Uint8Array) => {
      workerControl.inspectCalls += 1;
      const callIndex = workerControl.inspectCalls;
      const override = workerControl.hook?.(bytes, callIndex);
      return override ?? original.inspectBackupInWorker(bytes);
    },
  };
});

import { BackupPanel } from "../app/data/_components/BackupPanel";
import { BackupWorkerTaskError } from "../app/data/_lib/backup-worker-client";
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
  workerControl.reset();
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
    expect(await screen.findByText("检查未通过", {}, { timeout: 10000 })).toBeTruthy();
    expect(screen.getByText(/备份归档不完整或被篡改/)).toBeTruthy();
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
    expect(await screen.findByText("检查未通过", {}, { timeout: 10000 })).toBeTruthy();
    expect(screen.getByText(/文件哈希不匹配/)).toBeTruthy();
    // WR-03：schema 合法但哈希被篡改的包（manifest 非 null、valid false）
    // 不得进入冲突计划——gateway.get 必须零调用
    expect(stubs.getCalls).toBe(0);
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

  it("确认前本地新增冲突 → 计划过期：零写入 + 自动重新检查出最新冲突（F-R3-B01）", async () => {
    const resumeA = makeResume("母版A", "备份里的A");
    const resumeB = makeResume("母版B", "备份里的B");
    stubs.stores.get("resumes")!.set(resumeA.meta.id, resumeA as unknown as Row);
    stubs.stores.get("resumes")!.set(resumeB.meta.id, resumeB as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    // 本地只有 A 与备份不同 → 检查时只有 1 条冲突
    const localA = structuredClone(resumeA);
    localA.content.basics.summary = "本地改过的A";
    localA.meta.revision = 2;
    stubs.stores.get("resumes")!.set(resumeA.meta.id, localA as unknown as Row);

    renderPanel();
    await chooseFile(bytes);
    expect(await screen.findByText("检查通过")).toBeTruthy();
    expect(screen.getByText(/冲突 1 条/)).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "保留现有" }));

    // 用户确认前，本地 B 被改动（其他标签页/流程）→ 成为新的冲突
    const localB = structuredClone(resumeB);
    localB.content.basics.summary = "确认前本地改过的B";
    localB.meta.revision = 2;
    stubs.stores.get("resumes")!.set(resumeB.meta.id, localB as unknown as Row);

    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始恢复" }));

    // 计划过期：toast 提示 + 零写入
    expect(await screen.findByText(/冲突计划已过期/)).toBeTruthy();
    expect(stubs.restoreCalls).toBe(0);
    // 自动用已持有的字节重新检查：列表显示最新的 2 条冲突，决议已清空
    expect(await screen.findByText(/冲突 2 条/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "确认恢复" }) as HTMLButtonElement).disabled).toBe(true);
    // 本地数据未被任何写入触碰
    expect(
      (stubs.stores.get("resumes")!.get(resumeB.meta.id)! as unknown as Resume).content.basics.summary,
    ).toBe("确认前本地改过的B");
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
    fireEvent.change(screen.getByRole("textbox", { name: "请输入“永久清除”以确认" }), { target: { value: "永久清除" } });
    fireEvent.click(await screen.findByRole("button", { name: "永久清除" }));
    await waitFor(() => expect(stubs.stores.get("resumes")!.size).toBe(0));
  });
});

describe("备份选择状态机（F-R2-B03）与读取前预算（WR-01）", () => {
  it("检查期间文件输入被禁用；清除数据后过期的检查结果被丢弃（不可审核 A 恢复 B）", async () => {
    stubs.stores.get("resumes")!.set("a", makeResume("甲A", "总结A") as unknown as Row);
    const { bytes: bytesA } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    stubs.reset();

    // 挂起 worker 检查，直到测试放行。按字节内容匹配 a.zip 的那次
    // inspect 调用（不依赖调用序号），任何时序/并发下 releaseA 都对
    // 应正确的调用；waitFor 保证放行前 releaseA 一定已被赋值。
    let releaseA: ((value: unknown) => void) | null = null;
    const sameBytes = (a: Uint8Array, b: Uint8Array) =>
      a.length === b.length && a.every((value, index) => value === b[index]);
    workerControl.hook = (bytes) => {
      if (!sameBytes(bytes, bytesA)) return undefined;
      return new Promise((resolve) => { releaseA = resolve; });
    };

    renderPanel();
    await chooseFile(bytesA, "a.zip");
    expect(await screen.findByText(/正在检查 a\.zip/)).toBeTruthy();
    await waitFor(() => expect(releaseA).not.toBeNull());
    // 检查期间禁止再选择文件（状态机第一道防线）
    expect((screen.getByLabelText("选择备份 ZIP 文件") as HTMLInputElement).disabled).toBe(true);

    // 检查未完成时清除全部数据：generation 失效
    fireEvent.click(screen.getByRole("button", { name: "清除全部业务数据…" }));
    fireEvent.change(screen.getByRole("textbox", { name: "请输入“永久清除”以确认" }), { target: { value: "永久清除" } });
    fireEvent.click(await screen.findByRole("button", { name: "永久清除" }));
    await waitFor(() => {
      expect(screen.queryByText(/正在检查 a\.zip/)).toBeNull();
    });

    // 放行过期的检查结果——必须被 generation 守卫丢弃
    releaseA!({ valid: true, issues: [], manifest: null, conflicts: [], additions: 0 });
    await waitFor(() => {
      expect(screen.queryByText("检查通过")).toBeNull();
    });
    expect(screen.queryByRole("button", { name: "确认恢复" })).toBeNull();
    expect(stubs.restoreCalls).toBe(0);
  });

  it("确认对话框展示所选文件名与 SHA-256 摘要；恢复的正是审核过的字节", async () => {
    stubs.stores.get("resumes")!.set("b", makeResume("乙B", "总结B") as unknown as Row);
    const { bytes: bytesB } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    stubs.reset();

    renderPanel();
    await chooseFile(bytesB, "b.zip");
    expect(await screen.findByText("检查通过")).toBeTruthy();
    const { sha256Hex } = await import("@jdlens/local-data");
    const expectedDigest = await sha256Hex(bytesB);
    expect(screen.getByText(new RegExp(`文件 b\\.zip · SHA-256`))).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("b.zip");
    expect(dialog.textContent).toContain(expectedDigest.slice(0, 16));
    fireEvent.click(screen.getByRole("button", { name: "开始恢复" }));
    await screen.findByText("恢复报告");
    const names = [...stubs.stores.get("resumes")!.values()].map((row) => row.name);
    expect(names).toEqual(["乙B"]);
  });

  it("超过压缩体积预算的文件在任何读取之前被拒绝，Worker 零调用", async () => {
    renderPanel();
    const oversized = {
      name: "huge.zip",
      size: DEFAULT_BACKUP_BUDGETS.maxCompressedBytes + 1,
    } as File;
    const input = screen.getByLabelText("选择备份 ZIP 文件");
    fireEvent.change(input, { target: { files: [oversized] } });
    expect(await screen.findByText("检查未通过", {}, { timeout: 10000 })).toBeTruthy();
    expect(screen.getByText(/超出备份资源预算：压缩包大小/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "确认恢复" })).toBeNull();
    expect(workerControl.inspectCalls).toBe(0);
    expect(stubs.restoreCalls).toBe(0);
  });
});

describe("无效备份包的冲突规划呈现（WR-02 精度）", () => {
  it("invalid 时显示「无法规划合并冲突」警告与可展开的无效原因，不展示 0 冲突误导", async () => {
    stubs.stores.get("resumes")!.set("r1", makeResume("母版A", "原始") as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    // 篡改实体文件 → schema 合法但哈希不匹配（manifest 非 null、valid false）
    const files = unzipSync(bytes);
    files["entities/resumes.json"] = strToU8(strFromU8(files["entities/resumes.json"]!) + " ");

    renderPanel();
    await chooseFile(zipSync(files), "tampered.zip");
    expect(await screen.findByText("检查未通过", {}, { timeout: 10000 })).toBeTruthy();
    // 明确警告取代「新增 0 条，冲突 0 条」的误导性呈现
    expect(screen.getByText(/备份包无效，无法规划合并冲突/)).toBeTruthy();
    expect(screen.queryByText(/新增 0 条/)).toBeNull();
    expect(screen.queryByText(/冲突 0 条/)).toBeNull();
    // 无效原因通过 <details> 展开可见
    expect(screen.getByText("查看无效原因")).toBeTruthy();
    expect(screen.getByText(/文件哈希不匹配/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "确认恢复" })).toBeNull();
    expect(stubs.restoreCalls).toBe(0);
  });

  it("含系统杂项条目（__MACOSX/.DS_Store）的备份检查通过，并如实披露已忽略条目", async () => {
    stubs.stores.get("resumes")!.set("r1", makeResume("母版A", "原始") as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    const files = unzipSync(bytes);
    files["__MACOSX/._manifest.json"] = strToU8("resource fork");
    files[".DS_Store"] = strToU8("finder");

    renderPanel();
    await chooseFile(zipSync(files), "from-mac.zip");
    expect(await screen.findByText("检查通过", {}, { timeout: 10000 })).toBeTruthy();
    expect(screen.getByText(/已忽略 2 个系统杂项条目/)).toBeTruthy();
    expect(screen.getByText(/未导入/)).toBeTruthy();
  });
});

describe("备份失败提示分类（Worker Operational/Task 错误二分）", () => {
  it("文件不可读：提示读取失败、数据未改动与下一步", async () => {
    renderPanel();
    const unreadable = {
      name: "bad.zip",
      size: 10,
      arrayBuffer: () => Promise.reject(new Error("read denied")),
    } as unknown as File;
    const input = screen.getByLabelText("选择备份 ZIP 文件");
    fireEvent.change(input, { target: { files: [unreadable] } });
    expect(await screen.findByText(/读取文件失败：浏览器无法读取所选文件/)).toBeTruthy();
    expect(screen.getByText(/本地数据未改动，请重新选择文件/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "确认恢复" })).toBeNull();
  });

  it("Worker 任务级失败：提示校验失败，不静默回退重跑", async () => {
    stubs.stores.get("resumes")!.set("r1", makeResume("母版A", "总结") as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });
    workerControl.hook = () => Promise.reject(new BackupWorkerTaskError("模拟任务失败"));

    renderPanel();
    await chooseFile(bytes, "taskfail.zip");
    expect(await screen.findByText(/备份校验失败：模拟任务失败/)).toBeTruthy();
    expect(screen.getByText(/本地数据未改动/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "确认恢复" })).toBeNull();
    expect(stubs.restoreCalls).toBe(0);
  });

  it("恢复写入遇到配额不足：明确说明数据安全（已回滚）与下一步", async () => {
    const resume = makeResume("母版A", "备份里的总结");
    stubs.stores.get("resumes")!.set(resume.meta.id, resume as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });

    renderPanel();
    await chooseFile(bytes);
    await screen.findByText("检查通过");
    stubs.restoreError = new DOMException("quota exceeded", "QuotaExceededError");
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始恢复" }));
    expect(await screen.findByText(/本地存储空间不足（配额已满）/)).toBeTruthy();
    expect(screen.getByText(/原有数据未改动（写入已整体回滚）/)).toBeTruthy();
  });

  it("恢复写入失败（非配额）：提示写入未完成、事务已回滚", async () => {
    const resume = makeResume("母版A", "备份里的总结");
    stubs.stores.get("resumes")!.set(resume.meta.id, resume as unknown as Row);
    const { bytes } = await exportBackupZip(gatewayStub as never, { appVersion: "2.0.0" });

    renderPanel();
    await chooseFile(bytes);
    await screen.findByText("检查通过");
    stubs.restoreError = new Error("disk gone");
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    fireEvent.click(await screen.findByRole("button", { name: "开始恢复" }));
    expect(await screen.findByText(/恢复失败：写入未完成，事务已回滚/)).toBeTruthy();
    // 数据未被部分修改
    const stored = stubs.stores.get("resumes")!.get(resume.meta.id)!;
    expect((stored as unknown as Resume).content.basics.summary).toBe("备份里的总结");
  });
});
