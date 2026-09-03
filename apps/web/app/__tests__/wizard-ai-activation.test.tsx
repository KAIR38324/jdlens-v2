// @vitest-environment jsdom
/**
 * F12 接线测试：向导载入默认 AI 配置后，必须在任何 AI 请求发起前通过
 * setActiveAiConfigId 激活该配置，使契约客户端的 getAuthToken 在请求时从
 * 密钥库解析正确的 Key（runtime.ts 的请求时 Key 通道）。
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const stubs = vi.hoisted(() => ({
  activated: undefined as string | null | undefined,
  providers: [] as {
    id: string;
    providerId: string;
    model: string;
    baseUrl: string | null;
    hasApiKey: boolean;
    isDefault: boolean;
  }[],
  reset() {
    stubs.activated = undefined;
    stubs.providers = [];
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {} }),
  useParams: () => ({}),
  usePathname: () => "/app/resumes/new",
}));

vi.mock("../app/_lib/runtime", () => ({
  getBusinessGateway: () => ({
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async () => [],
    subscribeBroadcast: () => () => {},
  }),
  getSecretsGateway: () => ({ listMasked: async () => stubs.providers }),
  getContractClient: () => ({}),
  setActiveAiConfigId: (id: string | null) => {
    stubs.activated = id;
  },
}));

import { WizardClient } from "../app/resumes/new/_components/WizardClient";

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("向导 AI 配置激活（F12 接线）", () => {
  it("载入后激活默认配置 id，getAuthToken 才能注入正确的 Key", async () => {
    stubs.providers = [
      {
        id: "cfg-wizard-default",
        providerId: "kimi",
        model: "kimi-k2-0711-preview",
        baseUrl: null,
        hasApiKey: true,
        isDefault: true,
      },
      {
        id: "cfg-wizard-other",
        providerId: "deepseek",
        model: "deepseek-chat",
        baseUrl: null,
        hasApiKey: true,
        isDefault: false,
      },
    ];
    render(<WizardClient />);
    // 向导本身可正常使用（无草稿时直接进入第 1 步）
    expect(await screen.findByLabelText(/母版名称/)).toBeTruthy();
    await waitFor(() => {
      expect(stubs.activated).toBe("cfg-wizard-default");
    });
  });

  it("无任何配置时激活 null（请求时通道回退为无 Key）", async () => {
    render(<WizardClient />);
    expect(await screen.findByLabelText(/母版名称/)).toBeTruthy();
    await waitFor(() => {
      expect(stubs.activated).toBeNull();
    });
  });
});
