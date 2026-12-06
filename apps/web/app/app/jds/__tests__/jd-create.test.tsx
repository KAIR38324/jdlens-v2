// @vitest-environment jsdom
/**
 * JD 创建页组件测试（F07-AC01/AC03/AC04）：
 * - 粘贴保存不依赖 AI（parseStatus=raw, sourceType=paste）；
 * - 重复 URL 命中后三选（合并 / 另存为副本 / 取消）；
 * - 非 http(s) 输入本地阻断（SECURITY_URL_SCHEME_BLOCKED 语义，不发请求）；
 * - 抓取失败分类展示 + 粘贴兜底入口。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JD } from "@jdlens/contract-client/generated";
import { ContractError, type ContractClient } from "@jdlens/contract-client";
import { emptyEntityCollection, jdSourceUrlHash } from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";
import { ToastProvider } from "../../../app/_components/Toast";
import { JdNewClient } from "../new/_components/JdNewClient";

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useParams: () => ({ id: "unused" }),
  useSearchParams: () => new URLSearchParams(),
}));

function makeJd(overrides: Partial<JD> = {}): JD {
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: "2026-08-14T08:00:00Z",
      updatedAt: "2026-08-14T08:00:00Z",
      archivedAt: null,
    },
    title: "已有 JD",
    company: "合成公司",
    location: null,
    sourceUrl: "https://example.com/jobs/1",
    sourceType: "url",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "已有正文。",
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
    ...overrides,
  } as JD;
}

/** In-memory gateway stub with faithful create/whereEquals/list semantics. */
function makeGatewayStub(initial: JD[] = []) {
  const rows = new Map(initial.map((jd) => [jd.meta.id, jd]));
  const calls = { create: [] as JD[] };
  const gateway = {
    list: async (collection: string) => (collection === "jds" ? [...rows.values()] : []),
    whereEquals: async (collection: string, index: string, value: string) =>
      collection === "jds" && index === "sourceUrlHash"
        ? [...rows.values()].filter((jd) => jdSourceUrlHash(jd) === value)
        : [],
    create: async (_collection: string, entity: JD) => {
      calls.create.push(entity);
      rows.set(entity.meta.id, entity);
      return { status: "created" as const, entity };
    },
    exportEntities: async () => ({ ...emptyEntityCollection(), jds: [...rows.values()] }),
    calls,
  };
  return { gateway: gateway as unknown as BusinessGateway, calls, rows };
}

function makeClientStub(behavior: {
  result?: unknown;
  error?: unknown;
}): { client: ContractClient; calls: { url: string }[] } {
  const calls: { url: string }[] = [];
  const client = {
    fetchJd: async (body: { url: string }) => {
      calls.push(body);
      if (behavior.error) throw behavior.error;
      return behavior.result;
    },
  } as unknown as ContractClient;
  return { client, calls };
}

const FETCH_RESULT = {
  data: {
    requestedUrl: "https://example.com/jobs/1",
    finalUrl: "https://example.com/jobs/1",
    canonicalUrl: null,
    titleCandidates: ["后端工程师"],
    text: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
    contentType: "text/html",
    fetchedAt: "2026-08-14T08:00:00Z",
    redirectCount: 0,
    warnings: [],
  },
};

beforeEach(() => {
  navigation.push.mockReset();
});
afterEach(cleanup);

describe("粘贴创建（F07-AC01）", () => {
  it("不依赖 AI 直接保存：parseStatus=raw，sourceType=paste", async () => {
    const { gateway, calls } = makeGatewayStub();
    const onCreated = vi.fn();
    render(
      <ToastProvider>
        <JdNewClient initialTab="paste" gateway={gateway} onCreated={onCreated} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByLabelText(/岗位正文/), {
      target: { value: "粘贴的岗位正文，不需要任何 AI。" },
    });
    fireEvent.change(screen.getByLabelText("岗位标题"), { target: { value: "后端工程师" } });
    fireEvent.change(screen.getByLabelText("公司"), { target: { value: "合成公司" } });
    fireEvent.click(screen.getByRole("button", { name: "保存 JD" }));

    await waitFor(() => expect(calls.create.length).toBe(1));
    const jd = calls.create[0]!;
    expect(jd.parseStatus).toBe("raw");
    expect(jd.sourceType).toBe("paste");
    expect(jd.title).toBe("后端工程师");
    // 用户输入的标题/公司记录为 source=user 证据（F07-AC05 保护基座）。
    expect(jd.evidence.some((e) => e.fieldPath === "/title" && e.source === "user")).toBe(true);
    expect(onCreated).toHaveBeenCalledWith(jd.meta.id);
  });
});

describe("URL 抓取（F07-AC04）", () => {
  it("抓取确认可阅读并保存超过 2000 字符的完整原文", async () => {
    const text = `${"岗位原文".repeat(650)}\n末尾证据`;
    const { gateway, calls } = makeGatewayStub();
    const { client } = makeClientStub({ result: { data: { ...FETCH_RESULT.data, text } } });
    render(<ToastProvider><JdNewClient initialTab="url" gateway={gateway} client={client} /></ToastProvider>);
    fireEvent.change(screen.getByLabelText(/招聘页面 URL/), { target: { value: "https://example.com/jobs/long" } });
    fireEvent.click(screen.getByRole("button", { name: "抓取" }));
    const original = await screen.findByRole("region", { name: "抓取的岗位正文全文" });
    expect(original.textContent).toBe(text);
    expect(original.tabIndex).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "查看原文" }));
    expect(document.activeElement).toBe(original);
    expect(calls.create).toHaveLength(0);
    expect(screen.queryByLabelText(/招聘页面 URL/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "返回修改 URL" }));
    const urlInput = screen.getByLabelText(/招聘页面 URL/) as HTMLInputElement;
    expect(urlInput.value).toBe("https://example.com/jobs/long");
    expect(document.activeElement).toBe(urlInput);
    fireEvent.click(screen.getByRole("button", { name: "抓取" }));
    await screen.findByRole("region", { name: "抓取的岗位正文全文" });
    fireEvent.click(screen.getByRole("button", { name: "确认并保存" }));
    await waitFor(() => expect(calls.create[0]?.rawText).toBe(text));
  });

  it("返回时确认放弃已有输入，取消保留表单与焦点", async () => {
    const { gateway } = makeGatewayStub();
    render(<ToastProvider><JdNewClient gateway={gateway} /></ToastProvider>);
    fireEvent.change(screen.getByLabelText(/岗位正文/), { target: { value: "尚未保存的岗位" } });
    const back = screen.getByRole("link", { name: "返回 JD 库" });
    back.focus();
    fireEvent.click(back);
    expect(screen.getByRole("dialog", { name: "放弃尚未保存的输入？" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "继续编辑" }));
    expect((screen.getByLabelText(/岗位正文/) as HTMLTextAreaElement).value).toBe("尚未保存的岗位");
    expect(document.activeElement).toBe(back);
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it("非 http(s) 输入本地阻断，不发出任何请求", async () => {
    const { gateway } = makeGatewayStub();
    const { client, calls } = makeClientStub({ result: FETCH_RESULT });
    render(
      <ToastProvider>
        <JdNewClient initialTab="url" gateway={gateway} client={client} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByLabelText(/招聘页面 URL/), { target: { value: "ftp://example.com/j" } });
    fireEvent.click(screen.getByRole("button", { name: "抓取" }));

    await screen.findByText(/仅支持 HTTP\/HTTPS 链接/);
    expect(screen.getByText(/SECURITY_URL_SCHEME_BLOCKED/)).toBeTruthy();
    expect(calls.length).toBe(0);
  });

  it("抓取失败按冻结错误码分类展示，并提供粘贴兜底", async () => {
    const { gateway } = makeGatewayStub();
    const { client } = makeClientStub({
      error: new ContractError({
        code: "SECURITY_PRIVATE_ADDRESS_BLOCKED",
        message: "blocked",
        retryable: false,
      }),
    });
    render(
      <ToastProvider>
        <JdNewClient initialTab="url" gateway={gateway} client={client} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByLabelText(/招聘页面 URL/), {
      target: { value: "https://192.168.0.1/internal" },
    });
    fireEvent.click(screen.getByRole("button", { name: "抓取" }));

    await screen.findByText(/内网或保留地址被安全策略阻断/);
    expect(screen.getByText(/SECURITY_PRIVATE_ADDRESS_BLOCKED/)).toBeTruthy();
    // 兜底入口存在：切换到粘贴页。
    fireEvent.click(screen.getByRole("button", { name: "改为粘贴正文" }));
    await screen.findByLabelText(/岗位正文/);
  });
});

describe("重复检测三选（F07-AC03）", () => {
  async function triggerDuplicateDialog(choiceLabel: string) {
    const existing = makeJd();
    const { gateway, calls } = makeGatewayStub([existing]);
    const { client } = makeClientStub({ result: FETCH_RESULT });
    const onCreated = vi.fn();
    render(
      <ToastProvider>
        <JdNewClient initialTab="url" gateway={gateway} client={client} onCreated={onCreated} />
      </ToastProvider>,
    );

    fireEvent.change(screen.getByLabelText(/招聘页面 URL/), {
      target: { value: "https://example.com/jobs/1?utm_source=feed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "抓取" }));
    // 确认页出现后才创建
    await screen.findByText("确认抓取结果");
    fireEvent.change(screen.getByLabelText(/公司/), { target: { value: "合成公司" } });
    fireEvent.click(screen.getByRole("button", { name: "确认并保存" }));

    await screen.findByText("发现可能重复的 JD");
    fireEvent.click(screen.getByRole("button", { name: choiceLabel }));
    return { calls, existing, onCreated };
  }

  it("合并：丢弃草稿并跳转已有详情，不创建新实体", async () => {
    const { calls, existing, onCreated } = await triggerDuplicateDialog("合并到已有 JD");
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(existing.meta.id));
    expect(calls.create.length).toBe(0);
  });

  it("另存为副本：显式创建独立记录", async () => {
    const { calls, existing, onCreated } = await triggerDuplicateDialog("仍另存为副本");
    await waitFor(() => expect(calls.create.length).toBe(1));
    expect(calls.create[0]!.meta.id).not.toBe(existing.meta.id);
    expect(calls.create[0]!.sourceType).toBe("url");
    expect(onCreated).toHaveBeenCalledWith(calls.create[0]!.meta.id);
  });

  it("取消：关闭对话框且不创建", async () => {
    const { calls, onCreated } = await triggerDuplicateDialog("取消");
    await waitFor(() =>
      expect(screen.queryByText("发现可能重复的 JD")).toBeNull(),
    );
    expect(calls.create.length).toBe(0);
    expect(onCreated).not.toHaveBeenCalled();
  });
});
