// @vitest-environment jsdom
/**
 * M5-FE-A02-E1/R3 页面级反例：「扩展侧已清除」必须是白名单判定。
 * - 双击取消、首个请求无 ack：按钮互斥锁定，全过程不得出现「已清除」，
 *   JD 库始终为零；
 * - 收到匹配 handoffId+nonce+outcome 但 error=nonce-mismatch 的 BG ack：
 *   BG 不会删除 payload，页面不得声称已清除，JD 库始终为零。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BusinessGateway } from "@jdlens/local-data";
import bossCapture from "../../../../../../packages/contracts/fixtures/v2/extensions/boss.capture.json";
import { ToastProvider } from "../../../app/_components/Toast";
import { HandoffClient } from "../handoff/_components/HandoffClient";

const HANDOFF_ID = "55555555-5555-4555-8555-555555555555";
const NONCE = "0123456789abcdef0123456789abcdef";
/** 未过期的 deliver（取消分类与 TTL 无关，隔离 R2 过期路径）。 */
const FUTURE = "2099-01-01T00:00:00Z";

function makeGatewayStub() {
  const calls = { create: [] as unknown[] };
  const gateway = {
    create: async (_collection: string, entity: unknown) => {
      calls.create.push(entity);
      return { status: "created" as const, entity };
    },
  };
  return { gateway: gateway as unknown as BusinessGateway, calls };
}

function dispatchFromCsw(data: unknown) {
  const event = new MessageEvent("message", { data });
  Object.defineProperty(event, "origin", { value: window.location.origin });
  Object.defineProperty(event, "source", { value: window });
  window.dispatchEvent(event);
}

let postMessageSpy: ReturnType<typeof vi.spyOn>;

function postsOfKind(kind: string) {
  return postMessageSpy.mock.calls.filter(
    (call) => (call[0] as { kind?: string }).kind === kind,
  );
}

async function renderDelivered() {
  const stub = makeGatewayStub();
  render(
    <ToastProvider>
      <HandoffClient handoffId={HANDOFF_ID} gateway={stub.gateway} ackTimeoutMs={30} />
    </ToastProvider>,
  );
  const ready = postsOfKind("handoff-ready").at(-1);
  expect(ready).toBeTruthy();
  const challenge = (ready![0] as { challenge: string }).challenge;
  dispatchFromCsw({
    source: "jdlens-extension",
    version: 1,
    kind: "handoff-deliver",
    handoffId: HANDOFF_ID,
    challenge,
    nonce: NONCE,
    expiresAt: FUTURE,
    payload: structuredClone(bossCapture),
  });
  await screen.findByRole("button", { name: "取消" });
  return stub;
}

beforeEach(() => {
  postMessageSpy = vi.spyOn(window, "postMessage");
});

afterEach(() => {
  cleanup();
  postMessageSpy.mockRestore();
});

describe("R3：取消终局结果分类白名单", () => {
  it("双击取消、首个请求无 ack：按钮锁定为单一终局，全过程不显示已清除，JD 为零", async () => {
    const stub = await renderDelivered();
    postMessageSpy.mockClear();

    const cancelButton = screen.getByRole("button", { name: "取消" });
    fireEvent.click(cancelButton);
    // 开始取消即互斥锁定：第二次点击不再产生并发终局。
    expect((cancelButton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(cancelButton);

    // ack 始终不到达：重试耗尽后必须是状态未知，而不是已清除。
    await screen.findByText(/已发送取消请求，但未收到扩展侧的清除确认/);
    await waitFor(() => {
      expect(postsOfKind("handoff-cancel")).toHaveLength(3); // 单一终局的 1 发 + 2 重试
    });
    expect(screen.queryByText(/扩展侧的内容已清除/)).toBeNull();
    expect(stub.calls.create).toHaveLength(0);
  });

  it("BG ack error=nonce-mismatch（不删 payload）：不得声称已清除，JD 为零", async () => {
    const stub = await renderDelivered();
    postMessageSpy.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(postsOfKind("handoff-cancel")).toHaveLength(1);

    dispatchFromCsw({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-final-ack",
      handoffId: HANDOFF_ID,
      nonce: NONCE,
      outcome: "cancel",
      ok: false,
      error: "nonce-mismatch",
    });

    await screen.findByText(/已发送取消请求，但未收到扩展侧的清除确认/);
    expect(screen.queryByText(/扩展侧的内容已清除/)).toBeNull();
    expect(stub.calls.create).toHaveLength(0);
  });
});
