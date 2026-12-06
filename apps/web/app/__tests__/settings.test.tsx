// @vitest-environment jsdom
/**
 * F12 AI 设置页组件测试。runtime 模块被替换为内存桩（与 wizard.test.tsx 同
 * 一范式），secrets 桩忠实复刻真实 gateway 语义：掩码读取、Key 保留式
 * update、全局唯一默认、capabilities 写回。
 *
 * 安全断言主线：完整 Key 任何时候都不出现在 DOM / 错误态里。
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContractError } from "@jdlens/contract-client";
import { ToastProvider } from "../app/_components/Toast";

const FULL_KEY = "sk-kimi-test-key-1234abcd";

interface StoredConfig {
  id: string;
  providerId: string;
  displayName: string;
  baseUrl: string | null;
  model: string;
  apiKey: string;
  isDefault: boolean;
  capabilities: string[];
  lastTestedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const stubs = vi.hoisted(() => {
  const configs = new Map<string, StoredConfig>();
  const state = {
    configs,
    activeId: null as string | null,
    testResult: null as unknown,
    testError: null as unknown,
    saveError: null as unknown,
    testCalls: [] as unknown[],
    reset() {
      configs.clear();
      state.activeId = null;
      state.testResult = null;
      state.testError = null;
      state.saveError = null;
      state.testCalls = [];
    },
  };
  return state;
});

vi.mock("../app/_lib/runtime", () => {
  const maskKey = (apiKey: string): string =>
    apiKey.length > 0 ? `••••${apiKey.slice(-4)}` : "";
  const toMasked = (record: StoredConfig) => ({
    id: record.id,
    providerId: record.providerId,
    displayName: record.displayName,
    baseUrl: record.baseUrl,
    model: record.model,
    hasApiKey: record.apiKey.length > 0,
    apiKeyPreview: maskKey(record.apiKey),
    isDefault: record.isDefault,
    capabilities: [...record.capabilities],
    lastTestedAt: record.lastTestedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });
  // 内存 secrets 桩：语义与真实 SecretsGateway 一致（全局唯一默认在同事务降级）。
  const secrets = {
    listMasked: async (providerId?: string) =>
      [...stubs.configs.values()]
        .filter((record) => !providerId || record.providerId === providerId)
        .map(toMasked),
    getMasked: async (id: string) => {
      const record = stubs.configs.get(id);
      return record ? toMasked(record) : undefined;
    },
    getApiKey: async (id: string) => stubs.configs.get(id)?.apiKey ?? null,
    putProviderConfig: async (input: Omit<StoredConfig, "capabilities" | "lastTestedAt" | "createdAt" | "updatedAt"> & Partial<StoredConfig>) => {
      if (stubs.saveError) throw stubs.saveError;
      if (input.isDefault) {
        for (const record of stubs.configs.values()) {
          if (record.id !== input.id && record.isDefault) record.isDefault = false;
        }
      }
      const existing = stubs.configs.get(input.id);
      const now = new Date().toISOString();
      const record: StoredConfig = {
        capabilities: existing?.capabilities ?? [],
        lastTestedAt: existing?.lastTestedAt ?? null,
        ...input,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      stubs.configs.set(record.id, record);
      return toMasked(record);
    },
    updateProviderConfig: async (id: string, patch: Partial<StoredConfig>) => {
      if (stubs.saveError) throw stubs.saveError;
      const existing = stubs.configs.get(id);
      if (!existing) return undefined;
      if (patch.isDefault) {
        for (const record of stubs.configs.values()) {
          if (record.id !== id && record.isDefault) record.isDefault = false;
        }
      }
      // apiKey 缺省（undefined）保留旧值 —— 与真实 gateway 一致
      const { apiKey, ...rest } = patch;
      Object.assign(existing, rest);
      if (apiKey !== undefined) existing.apiKey = apiKey;
      existing.updatedAt = new Date().toISOString();
      return toMasked(existing);
    },
    deleteProviderConfig: async (id: string) => stubs.configs.delete(id),
  };
  return {
    getSecretsGateway: () => secrets,
    getContractClient: () => ({
      testConnection: async (body: unknown) => {
        stubs.testCalls.push(body);
        if (stubs.testError) throw stubs.testError;
        return stubs.testResult;
      },
    }),
    setActiveAiConfigId: (id: string | null) => {
      stubs.activeId = id;
    },
    getActiveAiConfigId: () => stubs.activeId,
    emitAiConfigChanged: () => {},
    // M5-C API 服务区的 runtime 依赖：设置测试不演练该区，给最小行为桩。
    API_BASE_OVERRIDE_STORAGE_KEY: "jdlens.apiBaseOverride",
    resetContractClient: () => {},
    resolveApiBase: () => ({ baseUrl: "", source: "same-origin" }),
    validateApiBaseOverride: (raw: string) => ({ ok: true, url: raw.trim() }),
  };
});

import { SettingsClient } from "../app/settings/_components/SettingsClient";

function seedConfig(overrides: Partial<StoredConfig> = {}): StoredConfig {
  const now = "2026-08-01T00:00:00.000Z";
  const record: StoredConfig = {
    id: crypto.randomUUID(),
    providerId: "kimi",
    displayName: "Kimi 配置",
    baseUrl: "https://api.moonshot.cn/v1",
    model: "kimi-k2-0711-preview",
    apiKey: FULL_KEY,
    isDefault: false,
    capabilities: [],
    lastTestedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
  stubs.configs.set(record.id, record);
  return record;
}

function renderPage() {
  return render(
    <ToastProvider>
      <SettingsClient />
    </ToastProvider>,
  );
}

async function openCreateDialog(presetLabel: string) {
  fireEvent.click(await screen.findByRole("button", { name: "新增配置" }));
  const picker = await screen.findByRole("dialog");
  fireEvent.click(within(picker).getByRole("button", { name: presetLabel }));
  return await screen.findByRole("dialog");
}

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("F12 AI 设置页", () => {
  it("配置菜单 Escape 返回触发按钮，删除后焦点回配置标题", async () => {
    seedConfig({ isDefault: true });
    renderPage();
    const trigger = await screen.findByRole("button", { name: "配置操作：Kimi 配置" });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "确认删除" }));
    await screen.findByText("未配置 AI");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "AI 配置" })));
  });

  it("a successfully saved replacement Key is cleared from the edit dialog even when its connection test fails", async () => {
    const original = seedConfig();
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "编辑" }));
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText(/API Key/) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "replacement-synthetic-9876" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存并测试连接" }));
    await waitFor(() => expect(stubs.configs.get(original.id)?.apiKey).toBe("replacement-synthetic-9876"));
    expect(input.value).toBe("");
    expect(document.body.innerHTML).not.toContain("replacement-synthetic-9876");
  });

  it("desktop settings close API overrides and explain local protection", async () => {
    window.jdlensDesktop = { version: 1, protect: async () => ({ ok: true, value: "cipher" }), unprotect: async () => ({ ok: true, value: FULL_KEY }) };
    try {
      renderPage();
      expect(await screen.findByText("内置 API 服务")).toBeTruthy();
      expect(screen.queryByLabelText("覆盖 API 地址")).toBeNull();
      expect(screen.queryByRole("button", { name: "保存覆盖" })).toBeNull();
      expect(screen.getByText(/业务简历数据未加密/)).toBeTruthy();
    } finally { delete window.jdlensDesktop; }
  });

  it("desktop protection failure keeps the editor recoverable and never echoes raw IPC errors", async () => {
    stubs.saveError = Object.assign(new Error(`DPAPI ${FULL_KEY}`), { name: "SecretProtectionError", code: "SECRET_ENCRYPT_FAILED" });
    renderPage();
    const dialog = await openCreateDialog("Kimi（月之暗面）");
    fireEvent.change(within(dialog).getByLabelText(/模型 ID/), { target: { value: "synthetic-model" } });
    fireEvent.change(within(dialog).getByLabelText(/API Key/), { target: { value: FULL_KEY } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));
    const alert = await within(dialog).findByRole("alert");
    expect(alert.textContent).toContain("SECRET_ENCRYPT_FAILED");
    expect(alert.textContent).toContain("重新");
    expect(stubs.configs.size).toBe(0);
    expect(document.body.innerHTML).not.toContain(FULL_KEY);
    expect(document.body.innerHTML).not.toContain("DPAPI");
    expect(within(dialog).getByRole("button", { name: "保存" })).not.toHaveProperty("disabled", true);
  });

  it("a failed decrypt is diagnosed as local Key recovery rather than a network outage", async () => {
    seedConfig({ isDefault: true });
    stubs.testError = Object.assign(new Error(FULL_KEY), { name: "SecretProtectionError", code: "SECRET_DECRYPT_FAILED" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(screen.getByRole("button", { name: "连接测试" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("SECRET_DECRYPT_FAILED");
    expect(alert.textContent).toContain("重新输入");
    expect(alert.textContent).not.toContain("网络连接失败");
    expect(document.body.innerHTML).not.toContain(FULL_KEY);
  });

  it("空态如实说明未配置，且不影响非 AI 功能", async () => {
    renderPage();
    expect(await screen.findByText("未配置 AI")).toBeTruthy();
    expect(screen.getByText(/不影响任何手工流程/)).toBeTruthy();
  });

  it("新建 Kimi 配置：保存后只显示掩码，完整 Key 不出现在 DOM", async () => {
    renderPage();
    const dialog = await openCreateDialog("Kimi（月之暗面）");
    fireEvent.change(within(dialog).getByLabelText(/模型 ID/), {
      target: { value: "kimi-k2-0711-preview" },
    });
    fireEvent.change(within(dialog).getByLabelText(/API Key/), {
      target: { value: FULL_KEY },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));

    expect((await screen.findAllByText("Kimi（月之暗面）")).length).toBeGreaterThan(0);
    expect(screen.getByText("••••abcd")).toBeTruthy();
    // Key 零泄漏：完整值不出现在页面的任何位置
    expect(document.body.innerHTML).not.toContain(FULL_KEY);
    const saved = [...stubs.configs.values()][0]!;
    expect(saved.apiKey).toBe(FULL_KEY);
    expect(saved.providerId).toBe("kimi");
  });

  it("新建 DeepSeek 配置时预填并保存官方地址和 V4.1 Flash 模型", async () => {
    renderPage();
    const dialog = await openCreateDialog("DeepSeek");
    expect(within(dialog).getByLabelText("Base URL")).toHaveProperty("value", "https://api.deepseek.com");
    expect(within(dialog).getByLabelText(/模型 ID/)).toHaveProperty("value", "deepseek-flash");
    fireEvent.change(within(dialog).getByLabelText(/API Key/), {
      target: { value: FULL_KEY },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));

    await waitFor(() => expect([...stubs.configs.values()]).toMatchObject([
      { providerId: "deepseek", baseUrl: "https://api.deepseek.com", model: "deepseek-flash" },
    ]));
  });

  it("编辑 DeepSeek 配置时沿用已保存的地址和模型", async () => {
    seedConfig({
      providerId: "deepseek",
      displayName: "DeepSeek 配置",
      baseUrl: "https://api.deepseek.com/v1",
      model: "deepseek-v4-pro",
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "编辑" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Base URL")).toHaveProperty("value", "https://api.deepseek.com/v1");
    expect(within(dialog).getByLabelText(/模型 ID/)).toHaveProperty("value", "deepseek-v4-pro");
  });

  it("编辑配置不输入 Key 时保留原 Key（掩码与更新时间照常显示）", async () => {
    const existing = seedConfig();
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "编辑" }));
    const dialog = await screen.findByRole("dialog");
    // Key 输入框不回显已存值
    const keyInput = within(dialog).getByLabelText(/API Key/) as HTMLInputElement;
    expect(keyInput.value).toBe("");
    expect(within(dialog).getByText(/已保存 Key：••••abcd/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(/模型 ID/), {
      target: { value: "kimi-k2-0905-preview" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));

    await waitFor(() => {
      expect(screen.getByText("kimi-k2-0905-preview")).toBeTruthy();
    });
    expect(stubs.configs.get(existing.id)?.apiKey).toBe(FULL_KEY);
    expect(stubs.configs.get(existing.id)?.model).toBe("kimi-k2-0905-preview");
    expect(document.body.innerHTML).not.toContain(FULL_KEY);
  });

  it("设为默认全局唯一：第二个配置设为默认后第一个被降级", async () => {
    const first = seedConfig({ isDefault: true });
    const second = seedConfig({
      providerId: "deepseek",
      displayName: "DeepSeek 配置",
      baseUrl: "https://api.deepseek.com/v1",
      model: "deepseek-chat",
      apiKey: "sk-deepseek-another-key-zz99",
    });
    renderPage();
    const card = (await screen.findByText("DeepSeek 配置")).closest("li")!;
    fireEvent.click(within(card).getByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(within(card).getByRole("button", { name: "设为默认" }));

    await waitFor(() => {
      expect(stubs.configs.get(second.id)?.isDefault).toBe(true);
      expect(stubs.configs.get(first.id)?.isDefault).toBe(false);
    });
  });

  it("删除默认配置：不选替代不能确认；选择替代后替代配置成为默认", async () => {
    const first = seedConfig({ isDefault: true });
    const second = seedConfig({
      providerId: "glm",
      displayName: "GLM 配置",
      baseUrl: "https://open.bigmodel.cn/api/paas/v4",
      model: "glm-4-flash",
      apiKey: "glm-key-0000-wxyz",
    });
    renderPage();
    const card = (await screen.findByText("Kimi 配置")).closest("li")!;
    fireEvent.click(within(card).getByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(within(card).getByRole("button", { name: "删除" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/删除前请选择替代默认/)).toBeTruthy();
    // 未做任何选择：确认被拒绝并给出提示
    fireEvent.click(within(dialog).getByRole("button", { name: "确认删除" }));
    expect((await within(dialog).findByRole("alert")).textContent).toMatch(
      /请选择替代默认配置，或明确选择进入未配置状态/,
    );
    expect(stubs.configs.has(first.id)).toBe(true);

    fireEvent.click(within(dialog).getByLabelText(/GLM 配置/));
    fireEvent.click(within(dialog).getByRole("button", { name: "确认删除" }));

    await waitFor(() => {
      expect(stubs.configs.has(first.id)).toBe(false);
      expect(stubs.configs.get(second.id)?.isDefault).toBe(true);
    });
  });

  it("删除唯一默认配置：确认后进入未配置状态", async () => {
    const only = seedConfig({ isDefault: true });
    stubs.activeId = only.id;
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/删除后 AI 将进入未配置状态/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "确认删除" }));

    expect(await screen.findByText("未配置 AI")).toBeTruthy();
    expect(stubs.configs.size).toBe(0);
    // 请求时 Key 通道不再指向已删除的配置
    expect(stubs.activeId).toBeNull();
  });

  it("删除默认配置时可明确选择进入未配置状态", async () => {
    const first = seedConfig({ isDefault: true });
    seedConfig({ providerId: "qwen", displayName: "Qwen 配置", apiKey: "qwen-key-1234" });
    renderPage();
    const card = (await screen.findByText("Kimi 配置")).closest("li")!;
    fireEvent.click(within(card).getByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(within(card).getByRole("button", { name: "删除" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByLabelText(/不设置默认/));
    fireEvent.click(within(dialog).getByRole("button", { name: "确认删除" }));

    await waitFor(() => {
      expect(stubs.configs.has(first.id)).toBe(false);
      expect([...stubs.configs.values()].every((config) => !config.isDefault)).toBe(true);
    });
  });

  it("连接测试成功：展示连通性/模型/延迟/能力，并写回 capabilities 与 lastTestedAt", async () => {
    const config = seedConfig({ isDefault: true });
    stubs.testResult = {
      requestId: "req-1",
      data: {
        providerId: "kimi",
        model: "kimi-k2-0711-preview",
        latencyMs: 42,
        capabilities: ["json", "streaming"],
        diagnosticWarnings: [
          { code: "PROVIDER_CAPABILITY_LIMITED", message: "长上下文未验证", severity: "info" },
        ],
      },
      warnings: [],
      provider: "kimi",
      model: "kimi-k2-0711-preview",
      promptVersion: "settings-connection-test-v1",
    };
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(screen.getByRole("button", { name: "连接测试" }));

    expect(await screen.findByText("连接成功")).toBeTruthy();
    const successAlert = screen.getByText("连接成功").closest(".jd-alert")!;
    expect(successAlert.textContent).toContain("延迟 42ms");
    expect(successAlert.textContent).toContain("JSON 模式、流式输出");
    expect(successAlert.textContent).toContain("PROVIDER_CAPABILITY_LIMITED");

    // 请求体：最小合成探针，不含任何用户正文
    const body = stubs.testCalls[0] as {
      provider: { providerId: string; model: string; baseUrl?: string };
      probe: { requireJson: boolean; requireStreaming: boolean };
    };
    expect(body.provider).toMatchObject({
      providerId: "kimi",
      model: "kimi-k2-0711-preview",
      baseUrl: "https://api.moonshot.cn/v1",
    });
    expect(body.probe).toEqual({ requireJson: true, requireStreaming: true });
    // 请求时 Key 通道激活了被测配置
    expect(stubs.activeId).toBe(config.id);

    // 写回 secrets 记录
    await waitFor(() => {
      const record = stubs.configs.get(config.id)!;
      expect(record.capabilities).toEqual(["json", "streaming"]);
      expect(record.lastTestedAt).toBeTruthy();
    });
    expect(document.body.innerHTML).not.toContain(FULL_KEY);
  });

  it.each([
    ["AI_KEY_INVALID", false, "AI Key 无效", /重新输入 Key/],
    ["AI_KEY_PERMISSION_DENIED", false, "AI Key 权限不足", /检查该 Key 的权限范围/],
    ["PROVIDER_MODEL_NOT_FOUND", false, "模型不存在", /修改模型 ID/],
    ["PROVIDER_BALANCE_INSUFFICIENT", false, "余额不足", /充值或调整额度/],
    ["RATE_LIMITED", true, "请求被限流", /稍等片刻后重试/],
    ["TIMEOUT", true, "请求超时", /检查网络后重试/],
    ["PROVIDER_UNAVAILABLE", true, "厂商服务暂不可用", /稍后重试/],
    ["PROVIDER_RESPONSE_INVALID", true, "响应结构不兼容", /可重试一次/],
  ] as const)("错误诊断：%s 有独立文案与下一步动作", async (code, retryable, title, nextStep) => {
    seedConfig({ isDefault: true });
    stubs.testError = new ContractError({ code, message: "raw upstream message", retryable });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(screen.getByRole("button", { name: "连接测试" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(title);
    expect(alert.textContent).toMatch(nextStep);
    expect(alert.textContent).toContain(code);
    expect(alert.textContent).toContain(retryable ? "可重试" : "不可直接重试");
  });

  it("错误态不回显服务端原始报文，Key 不会借错误信息泄漏", async () => {
    seedConfig({ isDefault: true });
    // 模拟恶意/异常上游：错误 message 里拼接了完整 Key
    stubs.testError = new ContractError({
      code: "AI_KEY_INVALID",
      message: `upstream rejected key ${FULL_KEY}`,
      retryable: false,
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(screen.getByRole("button", { name: "连接测试" }));

    expect(await screen.findByText("AI Key 无效")).toBeTruthy();
    expect(document.body.innerHTML).not.toContain(FULL_KEY);
    expect(document.body.innerHTML).not.toContain("upstream rejected key");
  });

  it("非法协议的自定义端点在本地阻断（SECURITY_ENDPOINT_BLOCKED 语义），不发出请求", async () => {
    renderPage();
    const dialog = await openCreateDialog("自定义（OpenAI 兼容端点）");
    fireEvent.change(within(dialog).getByLabelText(/Base URL/), {
      target: { value: "http://api.evil.example.com/v1" },
    });
    fireEvent.change(within(dialog).getByLabelText(/模型 ID/), { target: { value: "m" } });
    fireEvent.change(within(dialog).getByLabelText(/API Key/), { target: { value: FULL_KEY } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存并测试连接" }));

    expect(
      await within(dialog).findByText(/必须使用 HTTPS（本地开发仅允许|必须使用 HTTPS/),
    ).toBeTruthy();
    expect(within(dialog).getByText(/SECURITY_ENDPOINT_BLOCKED/)).toBeTruthy();
    expect(stubs.testCalls).toHaveLength(0);
    expect(stubs.configs.size).toBe(0);
  });

  it("本地开发环回地址 http://127.0.0.1 允许通过校验", async () => {
    renderPage();
    const dialog = await openCreateDialog("自定义（OpenAI 兼容端点）");
    fireEvent.change(within(dialog).getByLabelText(/配置名称/), {
      target: { value: "本机 Mock" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Base URL/), {
      target: { value: "http://127.0.0.1:4010" },
    });
    fireEvent.change(within(dialog).getByLabelText(/模型 ID/), { target: { value: "mock-model" } });
    fireEvent.change(within(dialog).getByLabelText(/API Key/), { target: { value: FULL_KEY } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));

    await waitFor(() => {
      expect(stubs.configs.size).toBe(1);
    });
    expect([...stubs.configs.values()][0]!.baseUrl).toBe("http://127.0.0.1:4010");
  });

  it("无 Key 配置发起测试时给出 AI_KEY_MISSING 本地诊断，不发请求", async () => {
    seedConfig({ apiKey: "", isDefault: true });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /^配置操作：/ }));
    fireEvent.click(screen.getByRole("button", { name: "连接测试" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("未提供 AI Key");
    expect(alert.textContent).toContain("AI_KEY_MISSING");
    expect(stubs.testCalls).toHaveLength(0);
  });
});
