// @vitest-environment jsdom
/**
 * JdNewClient URL tab 离线门禁与取消路径测试（F14）：
 * - 离线时抓取按钮禁用 + 提示可见，且不发出任何请求；
 * - 抓取请求携带 AbortSignal，「取消」后不报错、不残留 review 状态。
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContractClient } from "@jdlens/contract-client";
import type { BusinessGateway } from "@jdlens/local-data";
import { bindBrowserNetworkEvents, reportApiSuccess } from "../_lib/network-status";
import { ToastProvider } from "../_components/Toast";
import { JdNewClient } from "../jds/new/_components/JdNewClient";

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useParams: () => ({ id: "unused" }),
  useSearchParams: () => new URLSearchParams(),
}));

/** URL tab 测试用不到保存路径；提供最小 gateway 即可。 */
function makeGatewayStub(): BusinessGateway {
  return {
    list: async () => [],
    whereEquals: async () => [],
    create: async (_collection: string, entity: unknown) => ({
      status: "created" as const,
      entity,
    }),
  } as unknown as BusinessGateway;
}

interface FetchCall {
  body: { url: string };
  options?: { signal?: AbortSignal };
}

/** fetchJd 挂起直到 signal abort —— 用于观测取消路径与 signal 传递。 */
function makeHangingFetchStub() {
  const calls: FetchCall[] = [];
  const client = {
    fetchJd: (body: { url: string }, options?: { signal?: AbortSignal }) => {
      calls.push({ body, options });
      return new Promise((_resolve, reject) => {
        options?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("The operation was aborted.", "AbortError")),
          { once: true },
        );
      });
    },
  } as unknown as ContractClient;
  return { client, calls };
}

function renderUrlTab(client: ContractClient) {
  return render(
    <ToastProvider>
      <JdNewClient initialTab="url" gateway={makeGatewayStub()} client={client} />
    </ToastProvider>,
  );
}

function fillUrl(value: string) {
  fireEvent.change(screen.getByLabelText(/招聘页面 URL/), { target: { value } });
}

beforeEach(() => {
  navigation.push.mockReset();
});

afterEach(() => {
  cleanup();
  // 恢复监控单例到 online，避免跨用例泄漏。
  act(() => reportApiSuccess());
});

describe("URL 抓取离线门禁（F14）", () => {
  it("离线时抓取按钮禁用、提示可见，且不发出任何请求", () => {
    const unbind = bindBrowserNetworkEvents();
    try {
      act(() => {
        window.dispatchEvent(new Event("offline"));
      });
      const { client, calls } = makeHangingFetchStub();
      renderUrlTab(client);
      fillUrl("https://example.com/jobs/1");

      expect(
        screen.getByText(/离线期间无法抓取 URL，可改用粘贴正文/),
      ).toBeTruthy();
      const fetchButton = screen.getByRole("button", { name: "抓取" }) as HTMLButtonElement;
      expect(fetchButton.disabled).toBe(true);
      fireEvent.click(fetchButton);
      expect(calls.length).toBe(0);
    } finally {
      unbind();
    }
  });

  it("在线时抓取按钮可用", () => {
    const { client } = makeHangingFetchStub();
    renderUrlTab(client);
    fillUrl("https://example.com/jobs/1");
    const fetchButton = screen.getByRole("button", { name: "抓取" }) as HTMLButtonElement;
    expect(fetchButton.disabled).toBe(false);
  });
});

describe("URL 抓取取消（F14）", () => {
  it("请求携带 AbortSignal；取消后不报错、不残留 review、按钮恢复", async () => {
    const { client, calls } = makeHangingFetchStub();
    renderUrlTab(client);
    fillUrl("https://example.com/jobs/1");
    fireEvent.click(screen.getByRole("button", { name: "抓取" }));

    // 抓取进行中：出现「取消」按钮。
    const cancelButton = await screen.findByRole("button", { name: "取消" });
    expect(calls.length).toBe(1);
    expect(calls[0]!.options?.signal).toBeInstanceOf(AbortSignal);

    fireEvent.click(cancelButton);

    // 取消完成：无错误提示、无 review 残留、抓取按钮恢复可用。
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "取消" })).toBeNull();
    });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("确认抓取结果")).toBeNull();
    expect(screen.queryByText(/已保存/)).toBeNull();
    const fetchButton = screen.getByRole("button", { name: "抓取" }) as HTMLButtonElement;
    expect(fetchButton.disabled).toBe(false);
  });
});
